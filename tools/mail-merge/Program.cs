using System.Data;
using System.Text;
using System.Text.Json;
using MailMergeHelper;

Encoding.RegisterProvider(CodePagesEncodingProvider.Instance);

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.UseUrls("http://127.0.0.1:8766");

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.SetIsOriginAllowed(origin =>
                origin.StartsWith("http://localhost:", StringComparison.OrdinalIgnoreCase) ||
                origin.StartsWith("http://127.0.0.1:", StringComparison.OrdinalIgnoreCase))
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var app = builder.Build();
app.UseCors();

app.MapGet("/", () => Results.Text(
    "Mail Merge Helper is running. Use /health, /parse/template, /parse/data, /merge/docx, /merge/pdf."));

app.MapGet("/health", () => Results.Json(new
{
    ok = true,
    wordAvailable = MergeEngine.IsWordAvailable(),
    version = MergeEngine.Version,
    port = 8766
}));

app.MapPost("/parse/template", async (HttpRequest request) =>
{
    string? workDir = null;
    try
    {
        var form = await request.ReadFormAsync();
        var file = form.Files.GetFile("template") ?? form.Files.FirstOrDefault();
        if (file == null || file.Length == 0)
            return Results.BadRequest(new { error = "Missing Word template (.doc or .docx)." });

        if (!MergeEngine.IsWordTemplate(file.FileName))
            return Results.BadRequest(new { error = "Template must be a .doc or .docx file." });

        if (MergeEngine.IsLegacyDoc(file.FileName) && !MergeEngine.IsWordAvailable())
            return Results.BadRequest(new
            {
                error = "Microsoft Word must be installed to parse legacy .doc templates. Save as .docx, or install Word."
            });

        workDir = Path.Combine(Path.GetTempPath(), "MailMergeHelper", "parse-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(workDir);

        string uploadedPath = Path.Combine(workDir, SanitizeUploadName(file.FileName, "template.docx"));
        await using (var fs = File.Create(uploadedPath))
            await file.CopyToAsync(fs);

        string docxPath = MergeEngine.EnsureDocxTemplate(uploadedPath, workDir);
        var fields = MergeEngine.ParseWordFieldsFromPath(docxPath);
        return Results.Json(new
        {
            fields,
            fileName = file.FileName,
            convertedFromDoc = MergeEngine.IsLegacyDoc(file.FileName)
        });
    }
    catch (Exception ex)
    {
        return Results.BadRequest(new { error = $"Failed parsing Word file: {ex.Message}" });
    }
    finally
    {
        if (workDir != null)
        {
            try { Directory.Delete(workDir, true); } catch { /* ignore */ }
        }
    }
});

app.MapPost("/parse/data", async (HttpRequest request) =>
{
    try
    {
        var form = await request.ReadFormAsync();
        var file = form.Files.GetFile("data") ?? form.Files.FirstOrDefault();
        if (file == null || file.Length == 0)
            return Results.BadRequest(new { error = "Missing Excel data (.xlsx / .xls)." });

        await using var stream = file.OpenReadStream();
        using var ms = new MemoryStream();
        await stream.CopyToAsync(ms);
        ms.Position = 0;

        DataTable table = MergeEngine.LoadExcel(ms);
        var columns = table.Columns.Cast<DataColumn>().Select(c => c.ColumnName).ToList();
        var rows = new List<Dictionary<string, string?>>();

        foreach (DataRow row in table.Rows)
        {
            var dict = new Dictionary<string, string?>();
            foreach (DataColumn col in table.Columns)
            {
                object? val = row[col];
                if (val == null || val == DBNull.Value)
                    dict[col.ColumnName] = "";
                else if (val is DateTime dt)
                    dict[col.ColumnName] = dt.ToString("yyyy-MM-dd");
                else
                    dict[col.ColumnName] = val.ToString();
            }
            rows.Add(dict);
        }

        return Results.Json(new { columns, rows, fileName = file.FileName, rowCount = rows.Count });
    }
    catch (Exception ex)
    {
        return Results.BadRequest(new { error = $"Failed to parse Excel: {ex.Message}" });
    }
});

app.MapPost("/merge/docx", (HttpRequest request) => MergeAsync(request, MergeOutputFormat.Docx));
app.MapPost("/merge/pdf", (HttpRequest request) => MergeAsync(request, MergeOutputFormat.Pdf));

app.Run();

static async Task<IResult> MergeAsync(HttpRequest request, MergeOutputFormat format)
{
    string? workDir = null;
    try
    {
        if (format == MergeOutputFormat.Pdf && !MergeEngine.IsWordAvailable())
            return Results.BadRequest(new { error = "Microsoft Word must be installed on this computer to print to PDF." });

        var form = await request.ReadFormAsync();
        var template = form.Files.GetFile("template");
        var data = form.Files.GetFile("data");
        if (template == null || template.Length == 0)
            return Results.BadRequest(new { error = "Please load a valid Word template first." });
        if (data == null || data.Length == 0)
            return Results.BadRequest(new { error = "Please load valid Excel data first." });
        if (!MergeEngine.IsWordTemplate(template.FileName))
            return Results.BadRequest(new { error = "Template must be a .doc or .docx file." });
        if (MergeEngine.IsLegacyDoc(template.FileName) && !MergeEngine.IsWordAvailable())
            return Results.BadRequest(new
            {
                error = "Microsoft Word must be installed to merge legacy .doc templates. Save as .docx, or install Word."
            });

        bool combined = string.Equals(form["combined"].ToString(), "true", StringComparison.OrdinalIgnoreCase)
                        || form["combined"].ToString() == "1";
        int namingIndex = 0;
        _ = int.TryParse(form["namingIndex"].ToString(), out namingIndex);

        var fields = ParseFields(form["fields"].ToString());
        var selected = ParseSelectedRows(form["selectedRows"].ToString());

        workDir = Path.Combine(Path.GetTempPath(), "MailMergeHelper", "upload-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(workDir);

        string uploadedTemplate = Path.Combine(
            workDir,
            SanitizeUploadName(template.FileName, MergeEngine.IsLegacyDoc(template.FileName) ? "template.doc" : "template.docx"));
        string dataPath = Path.Combine(workDir, SanitizeUploadName(data.FileName, "data.xlsx"));

        await using (var fs = File.Create(uploadedTemplate))
            await template.CopyToAsync(fs);
        await using (var fs = File.Create(dataPath))
            await data.CopyToAsync(fs);

        string templatePath = MergeEngine.EnsureDocxTemplate(uploadedTemplate, workDir);

        await using var excelStream = File.OpenRead(dataPath);
        DataTable table = MergeEngine.LoadExcel(excelStream);

        if (fields.Count == 0)
            fields = MergeEngine.ParseWordFieldsFromPath(templatePath);

        if (selected.Count == 0)
            selected = Enumerable.Range(0, table.Rows.Count).ToList();

        byte[] zipBytes = MergeEngine.ExecuteToZip(
            templatePath,
            table,
            selected,
            fields,
            combined,
            namingIndex,
            format);

        string stamp = DateTime.Now.ToString("yyyyMMdd_HHmmss");
        string downloadName = format == MergeOutputFormat.Pdf
            ? $"mail-merge-pdf-{stamp}.zip"
            : $"mail-merge-docx-{stamp}.zip";

        return Results.File(zipBytes, "application/zip", downloadName);
    }
    catch (Exception ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
    finally
    {
        if (workDir != null)
        {
            try { Directory.Delete(workDir, true); } catch { /* ignore */ }
        }
    }
}

static List<string> ParseFields(string? raw)
{
    if (string.IsNullOrWhiteSpace(raw)) return new List<string>();

    raw = raw.Trim();
    if (raw.StartsWith('['))
    {
        try
        {
            var list = JsonSerializer.Deserialize<List<string>>(raw);
            if (list != null)
            {
                return list
                    .Select(NormalizeField)
                    .Where(f => f.Length > 2)
                    .Distinct(StringComparer.Ordinal)
                    .ToList();
            }
        }
        catch
        {
            /* fall through */
        }
    }

    return raw.Split(new[] { ',', '|', '\n', '\r' }, StringSplitOptions.RemoveEmptyEntries)
        .Select(NormalizeField)
        .Where(f => f.Length > 2)
        .Distinct(StringComparer.Ordinal)
        .ToList();
}

static string NormalizeField(string input)
{
    string clean = input.Trim();
    if (!clean.StartsWith('[')) clean = "[" + clean;
    if (!clean.EndsWith(']')) clean += "]";
    return clean;
}

static List<int> ParseSelectedRows(string? raw)
{
    var result = new List<int>();
    if (string.IsNullOrWhiteSpace(raw)) return result;

    raw = raw.Trim();
    if (raw.StartsWith('['))
    {
        try
        {
            var list = JsonSerializer.Deserialize<List<int>>(raw);
            if (list != null) return list.Where(i => i >= 0).Distinct().ToList();
        }
        catch
        {
            /* fall through */
        }
    }

    foreach (var part in raw.Split(new[] { ',', ' ', ';' }, StringSplitOptions.RemoveEmptyEntries))
    {
        if (int.TryParse(part, out int idx) && idx >= 0)
            result.Add(idx);
    }
    return result.Distinct().ToList();
}

static string SanitizeUploadName(string? name, string fallback)
{
    if (string.IsNullOrWhiteSpace(name)) return fallback;
    foreach (char c in Path.GetInvalidFileNameChars())
        name = name.Replace(c, '_');
    return string.IsNullOrWhiteSpace(name) ? fallback : name;
}
