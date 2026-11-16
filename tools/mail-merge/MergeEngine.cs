using System.Data;
using System.Globalization;
using System.IO.Compression;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using DocumentFormat.OpenXml.Packaging;
using ExcelDataReader;

namespace MailMergeHelper;

public enum MergeOutputFormat
{
    Docx,
    Pdf
}

public static class MergeEngine
{
    private const int WdExportFormatPdf = 17;
    public const string Version = "0.4.0-web";
    private const int WdFormatXmlDocument = 12; // .docx

    public static bool IsWordAvailable() =>
        Type.GetTypeFromProgID("Word.Application") != null;

    public static bool IsWordTemplate(string? fileName)
    {
        var ext = Path.GetExtension(fileName ?? "");
        return ext.Equals(".docx", StringComparison.OrdinalIgnoreCase)
            || ext.Equals(".doc", StringComparison.OrdinalIgnoreCase);
    }

    public static bool IsLegacyDoc(string? fileName) =>
        Path.GetExtension(fileName ?? "").Equals(".doc", StringComparison.OrdinalIgnoreCase);

    /// <summary>
    /// Returns a path to an Open XML (.docx) template. Legacy .doc is converted via Word COM.
    /// </summary>
    public static string EnsureDocxTemplate(string templatePath, string workDir)
    {
        if (!File.Exists(templatePath))
            throw new FileNotFoundException("Word template not found.", templatePath);

        if (!IsLegacyDoc(templatePath))
            return templatePath;

        if (!IsWordAvailable())
            throw new InvalidOperationException(
                "Microsoft Word must be installed to use legacy .doc templates. Save the file as .docx, or install Word.");

        Directory.CreateDirectory(workDir);
        string docxPath = Path.Combine(
            workDir,
            Path.GetFileNameWithoutExtension(templatePath) + ".docx");
        ConvertDocToDocx(templatePath, docxPath);
        return docxPath;
    }

    public static void ConvertDocToDocx(string docPath, string docxPath)
    {
        Type? wordType = Type.GetTypeFromProgID("Word.Application");
        if (wordType == null)
            throw new InvalidOperationException("Microsoft Word is not available.");

        dynamic wordApp = Activator.CreateInstance(wordType)!;
        wordApp.Visible = false;
        wordApp.DisplayAlerts = false;
        dynamic documents = wordApp.Documents;
        dynamic? wordDoc = null;

        try
        {
            wordDoc = documents.Open(Path.GetFullPath(docPath), false, true);
            // 12 = wdFormatXMLDocument (.docx)
            wordDoc.SaveAs2(Path.GetFullPath(docxPath), WdFormatXmlDocument);
            wordDoc.Close(false);
        }
        finally
        {
            if (wordDoc != null) Marshal.ReleaseComObject(wordDoc);
            if (documents != null) Marshal.ReleaseComObject(documents);
            if (wordApp != null)
            {
                wordApp.Quit(false);
                Marshal.ReleaseComObject(wordApp);
            }
        }

        if (!File.Exists(docxPath))
            throw new InvalidOperationException("Word failed to convert .doc to .docx.");
    }

    public static List<string> ParseWordFields(Stream docxStream)
    {
        var fields = new List<string>();
        using var doc = WordprocessingDocument.Open(docxStream, false);
        var body = doc.MainDocumentPart?.Document.Body;
        if (body == null) return fields;

        foreach (Match match in Regex.Matches(body.InnerText, @"\[(.*?)\]"))
        {
            if (!fields.Contains(match.Value))
                fields.Add(match.Value);
        }
        return fields;
    }

    public static List<string> ParseWordFieldsFromPath(string docxPath)
    {
        using var fs = File.OpenRead(docxPath);
        return ParseWordFields(fs);
    }

    public static DataTable LoadExcel(Stream excelStream)
    {
        using var reader = ExcelReaderFactory.CreateReader(excelStream);
        var config = new ExcelDataSetConfiguration
        {
            ConfigureDataTable = _ => new ExcelDataTableConfiguration { UseHeaderRow = true }
        };
        var dataSet = reader.AsDataSet(config);
        if (dataSet.Tables.Count == 0)
            throw new InvalidOperationException("Excel file has no worksheets.");
        return dataSet.Tables[0];
    }

    public static byte[] ExecuteToZip(
        string templatePath,
        DataTable dataTable,
        IReadOnlyList<int> selectedRowIndexes,
        IReadOnlyList<string> mergeFields,
        bool isCombined,
        int namingFormatIdx,
        MergeOutputFormat format)
    {
        if (selectedRowIndexes.Count == 0)
            throw new InvalidOperationException("No target data records were highlighted for printing.");

        var rows = new List<DataRow>();
        foreach (var index in selectedRowIndexes)
        {
            if (index < 0 || index >= dataTable.Rows.Count)
                throw new InvalidOperationException($"Row index {index} is out of range.");
            rows.Add(dataTable.Rows[index]);
        }

        string workRoot = Path.Combine(Path.GetTempPath(), "MailMergeHelper", Guid.NewGuid().ToString("N"));
        string outputDir = Path.Combine(workRoot, "out");
        string tempDir = Path.Combine(outputDir, "TempMergeCache");
        Directory.CreateDirectory(tempDir);

        try
        {
            if (format == MergeOutputFormat.Pdf)
                ExecutePdf(rows, dataTable, mergeFields, templatePath, outputDir, tempDir, isCombined, namingFormatIdx);
            else
                ExecuteDocx(rows, dataTable, mergeFields, templatePath, outputDir, tempDir, isCombined, namingFormatIdx);

            return ZipDirectory(outputDir, excludeTemp: true);
        }
        finally
        {
            try
            {
                if (Directory.Exists(workRoot))
                    Directory.Delete(workRoot, true);
            }
            catch
            {
                /* ignore cleanup locks */
            }
        }
    }

    private static void ExecuteDocx(
        List<DataRow> rows,
        DataTable dataTable,
        IReadOnlyList<string> mergeFields,
        string templatePath,
        string outputDir,
        string tempDir,
        bool isCombined,
        int namingFormatIdx)
    {
        if (isCombined)
        {
            string outPath = Path.Combine(outputDir, $"Combined_Merge_{DateTime.Now:yyyyMMdd_HHmmss}.docx");
            BuildCombinedDocx(rows, dataTable, mergeFields, templatePath, outPath);
            return;
        }

        string baseWordName = Path.GetFileNameWithoutExtension(templatePath);
        int counter = 1;
        foreach (var row in rows)
        {
            string calculatedName = ParseFilename(namingFormatIdx, counter, baseWordName, row, dataTable);
            string outPath = Path.Combine(outputDir, calculatedName + ".docx");
            BuildSingleDocx(row, dataTable, mergeFields, templatePath, outPath);
            counter++;
        }
    }

    private static void ExecutePdf(
        List<DataRow> rows,
        DataTable dataTable,
        IReadOnlyList<string> mergeFields,
        string templatePath,
        string outputDir,
        string tempDir,
        bool isCombined,
        int namingFormatIdx)
    {
        Type? wordType = Type.GetTypeFromProgID("Word.Application");
        if (wordType == null)
            throw new InvalidOperationException("Microsoft Word must be installed on this computer to print to PDF.");

        dynamic wordApp = Activator.CreateInstance(wordType)!;
        wordApp.Visible = false;
        wordApp.DisplayAlerts = false;
        dynamic documents = wordApp.Documents;

        try
        {
            if (isCombined)
            {
                string tempDocxPath = Path.Combine(tempDir, "Combined_Temp.docx");
                string finalPdfPath = Path.Combine(outputDir, $"Combined_Merge_{DateTime.Now:yyyyMMdd_HHmmss}.pdf");
                BuildCombinedDocx(rows, dataTable, mergeFields, templatePath, tempDocxPath);

                dynamic wordDoc = documents.Open(tempDocxPath);
                wordDoc.ExportAsFixedFormat(finalPdfPath, WdExportFormatPdf);
                wordDoc.Close(false);
                Marshal.ReleaseComObject(wordDoc);
            }
            else
            {
                string baseWordName = Path.GetFileNameWithoutExtension(templatePath);
                int counter = 1;
                foreach (var row in rows)
                {
                    string calculatedName = ParseFilename(namingFormatIdx, counter, baseWordName, row, dataTable);
                    string tempDocxPath = Path.Combine(tempDir, calculatedName + "_temp.docx");
                    string finalPdfPath = Path.Combine(outputDir, calculatedName + ".pdf");
                    BuildSingleDocx(row, dataTable, mergeFields, templatePath, tempDocxPath);

                    dynamic wordDoc = documents.Open(tempDocxPath);
                    wordDoc.ExportAsFixedFormat(finalPdfPath, WdExportFormatPdf);
                    wordDoc.Close(false);
                    Marshal.ReleaseComObject(wordDoc);
                    counter++;
                }
            }
        }
        finally
        {
            if (documents != null) Marshal.ReleaseComObject(documents);
            if (wordApp != null)
            {
                wordApp.Quit(false);
                Marshal.ReleaseComObject(wordApp);
            }

            try
            {
                if (Directory.Exists(tempDir))
                    Directory.Delete(tempDir, true);
            }
            catch { /* ignore */ }
        }
    }

    private static void BuildCombinedDocx(
        List<DataRow> rows,
        DataTable dataTable,
        IReadOnlyList<string> mergeFields,
        string templatePath,
        string outPath)
    {
        string templateXml;
        using (WordprocessingDocument doc = WordprocessingDocument.Open(templatePath, false))
        {
            templateXml = doc.MainDocumentPart!.Document.Body!.OuterXml;
        }

        File.Copy(templatePath, outPath, true);

        using WordprocessingDocument masterDoc = WordprocessingDocument.Open(outPath, true);
        var mainBody = masterDoc.MainDocumentPart!.Document.Body!;
        mainBody.RemoveAllChildren();
        string combinedBodyXml = "";

        for (int i = 0; i < rows.Count; i++)
        {
            string dynamicInstanceXml = ApplyReplacements(templateXml, mergeFields, rows[i], dataTable);
            combinedBodyXml += dynamicInstanceXml;
            if (i < rows.Count - 1)
                combinedBodyXml += "<w:p><w:r><w:br w:type=\"page\"/></w:r></w:p>";
        }

        mainBody.InnerXml = combinedBodyXml;
        masterDoc.MainDocumentPart.Document.Save();
        DisableJustifyStretchOnLineBreaks(masterDoc);
    }

    private static void BuildSingleDocx(
        DataRow row,
        DataTable dataTable,
        IReadOnlyList<string> mergeFields,
        string templatePath,
        string outPath)
    {
        File.Copy(templatePath, outPath, true);

        using WordprocessingDocument doc = WordprocessingDocument.Open(outPath, true);
        string documentContent;
        using (var sr = new StreamReader(doc.MainDocumentPart!.GetStream()))
            documentContent = sr.ReadToEnd();

        documentContent = ApplyReplacements(documentContent, mergeFields, row, dataTable);

        using (var sw = new StreamWriter(doc.MainDocumentPart.GetStream(FileMode.Create, FileAccess.Write)))
            sw.Write(documentContent);

        DisableJustifyStretchOnLineBreaks(doc);
    }

    private static string ApplyReplacements(
        string xml,
        IReadOnlyList<string> mergeFields,
        DataRow row,
        DataTable dataTable)
    {
        foreach (var token in mergeFields)
        {
            string columnClean = token.Replace("[", "").Replace("]", "");
            if (!dataTable.Columns.Contains(columnClean))
                continue;

            string dbValue = FormatCellValue(row[columnClean]);
            dbValue = BuildMergeReplacementXml(dbValue);
            xml = xml.Replace(token, dbValue);
        }
        return xml;
    }

    private static string FormatCellValue(object? rawValue)
    {
        if (rawValue == null || rawValue == DBNull.Value)
            return string.Empty;

        if (rawValue is DateTime dt)
            return FormatOrdinalDate(dt);

        return rawValue.ToString() ?? string.Empty;
    }

    private static string FormatOrdinalDate(DateTime dt)
    {
        int day = dt.Day;
        string suffix =
            (day % 10 == 1 && day != 11) ? "st" :
            (day % 10 == 2 && day != 12) ? "nd" :
            (day % 10 == 3 && day != 13) ? "rd" : "th";

        return $"{day}{suffix} {dt.ToString("MMMM yyyy", CultureInfo.InvariantCulture)}";
    }

    private static string BuildMergeReplacementXml(string rawValue)
    {
        if (string.IsNullOrEmpty(rawValue)) return string.Empty;

        string escaped = rawValue
            .Replace("&", "&amp;")
            .Replace("<", "&lt;")
            .Replace(">", "&gt;");

        escaped = escaped.Replace("\r\n", "\n").Replace("\r", "\n");
        return escaped.Replace("\n", "</w:t><w:br/><w:t xml:space=\"preserve\">");
    }

    private static void DisableJustifyStretchOnLineBreaks(WordprocessingDocument doc)
    {
        var mainPart = doc.MainDocumentPart!;
        var settingsPart = mainPart.DocumentSettingsPart;

        if (settingsPart == null)
        {
            settingsPart = mainPart.AddNewPart<DocumentSettingsPart>();
            using var writer = new StreamWriter(settingsPart.GetStream(FileMode.Create, FileAccess.Write));
            writer.Write(
                "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
                "<w:settings xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\">" +
                "<w:compat><w:doNotExpandShiftReturn/></w:compat></w:settings>");
            return;
        }

        string xml;
        using (var reader = new StreamReader(settingsPart.GetStream(FileMode.Open, FileAccess.Read)))
            xml = reader.ReadToEnd();

        if (xml.Contains("doNotExpandShiftReturn")) return;

        if (xml.Contains("<w:compat/>"))
            xml = xml.Replace("<w:compat/>", "<w:compat><w:doNotExpandShiftReturn/></w:compat>");
        else if (xml.Contains("<w:compat>"))
            xml = xml.Replace("<w:compat>", "<w:compat><w:doNotExpandShiftReturn/>");
        else
            xml = xml.Replace("</w:settings>", "<w:compat><w:doNotExpandShiftReturn/></w:compat></w:settings>");

        using (var writer = new StreamWriter(settingsPart.GetStream(FileMode.Create, FileAccess.Write)))
            writer.Write(xml);
    }

    private static string ParseFilename(int choice, int index, string baseWord, DataRow row, DataTable table)
    {
        string refNo = table.Columns.Contains("REFNO") ? row["REFNO"]?.ToString() ?? "MissingREFNO" : "MissingREFNO";
        string name = table.Columns.Contains("NAME") ? row["NAME"]?.ToString() ?? "MissingNAME" : "MissingNAME";

        refNo = SanitizeFileName(refNo);
        name = SanitizeFileName(name);

        return choice switch
        {
            0 => $"{index}_{baseWord}",
            1 => refNo,
            2 => $"{baseWord}_{name}",
            _ => $"{index}_MergeDocument"
        };
    }

    private static string SanitizeFileName(string input)
    {
        foreach (char c in Path.GetInvalidFileNameChars())
            input = input.Replace(c, '_');
        return input.Replace(" ", "_");
    }

    private static byte[] ZipDirectory(string directory, bool excludeTemp)
    {
        using var ms = new MemoryStream();
        using (var archive = new ZipArchive(ms, ZipArchiveMode.Create, leaveOpen: true))
        {
            foreach (string filePath in Directory.GetFiles(directory, "*", SearchOption.AllDirectories))
            {
                if (excludeTemp && filePath.Contains("TempMergeCache", StringComparison.OrdinalIgnoreCase))
                    continue;

                string entryName = Path.GetRelativePath(directory, filePath).Replace('\\', '/');
                archive.CreateEntryFromFile(filePath, entryName, CompressionLevel.Fastest);
            }
        }
        return ms.ToArray();
    }
}
