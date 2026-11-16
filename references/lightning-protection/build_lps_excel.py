#!/usr/bin/env python3
"""
Build MS IEC 62305-2 LPS risk analysis workbook (openpyxl).
Fully configurable inputs with dropdowns; all derived values are Excel formulas.
"""

from __future__ import annotations

from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.worksheet.page import PageMargins

OUT = "lps-risk-analysis.xlsx"

# Styles
FONT = "Arial"
BLUE = Font(name=FONT, size=10, color="0000FF")  # inputs
BLACK = Font(name=FONT, size=10, color="000000")
GREEN = Font(name=FONT, size=10, color="008000")  # cross-sheet
BOLD = Font(name=FONT, size=10, bold=True, color="000000")
TITLE = Font(name=FONT, size=16, bold=True, color="1C2430")
H1 = Font(name=FONT, size=12, bold=True, color="1C2430")
H2 = Font(name=FONT, size=10, bold=True, color="1C2430")
MUTED = Font(name=FONT, size=9, color="5A626E")
WHITE_BOLD = Font(name=FONT, size=9, bold=True, color="FFFFFF")
HDR_FILL = PatternFill("solid", fgColor="1C2430")
SEC_FILL = PatternFill("solid", fgColor="E8EEF4")
IN_FILL = PatternFill("solid", fgColor="FFFDE7")  # yellow key inputs
ALT_FILL = PatternFill("solid", fgColor="F8FAFC")
OK_FILL = PatternFill("solid", fgColor="E6F4EA")
FAIL_FILL = PatternFill("solid", fgColor="FCE8E6")
THIN = Border(
    left=Side(style="thin", color="C8CED6"),
    right=Side(style="thin", color="C8CED6"),
    top=Side(style="thin", color="C8CED6"),
    bottom=Side(style="thin", color="C8CED6"),
)
SCI = "0.00E+00"
NUM6 = "0.000000"
NUM2 = "0.00"


def style_input(cell, value=None):
    if value is not None:
        cell.value = value
    cell.font = BLUE
    cell.fill = IN_FILL
    cell.border = THIN
    cell.alignment = Alignment(vertical="center")


def style_formula(cell, formula, number_format=None, cross=False):
    cell.value = formula
    cell.font = GREEN if cross else BLACK
    cell.border = THIN
    cell.alignment = Alignment(vertical="center")
    if number_format:
        cell.number_format = number_format


def style_label(cell, text, bold=False):
    cell.value = text
    cell.font = BOLD if bold else Font(name=FONT, size=10)
    cell.alignment = Alignment(vertical="center", wrap_text=True)


def set_print(ws, title, page_num, total=2):
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.orientation = "portrait"
    ws.page_setup.fitToPage = True
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.page_margins = PageMargins(left=0.5, right=0.5, top=0.6, bottom=0.6, header=0.25, footer=0.25)
    ws.print_title_rows = "1:2"
    ws.oddHeader.left.text = title
    ws.oddHeader.left.font = "Arial,Bold"
    ws.oddHeader.left.size = 9
    ws.oddHeader.right.text = "MS IEC 62305-2:2010"
    ws.oddHeader.right.font = "Arial"
    ws.oddHeader.right.size = 9
    ws.oddFooter.left.text = "Report Date: &D"
    ws.oddFooter.right.text = f"Page {page_num} of {total}"
    ws.print_options.horizontalCentered = True


def build_lists(wb: Workbook):
    ws = wb.create_sheet("_Lists", 0)
    # Danger: A label, B hz
    ws["A1"] = "Danger"
    ws["B1"] = "hz"
    danger = [
        ("No special hazard", 1),
        ("Low panic (< 3 floors, < 100 people)", 2),
        ("Difficult evacuation / immobilised people", 5),
        ("Average panic (100–1000 people)", 5),
        ("High panic (> 1000 people)", 10),
        ("Hazard to surroundings / environment", 20),
        ("Contamination of surroundings", 50),
    ]
    for i, (lab, hz) in enumerate(danger, 2):
        ws[f"A{i}"] = lab
        ws[f"B{i}"] = hz

    # Occupation: D label, E lf1, F lo1, G lf3
    ws["D1"] = "Occupation"
    ws["E1"] = "lf1"
    ws["F1"] = "lo1"
    ws["G1"] = "lf3"
    occ = [
        ("Hospital, hotel, school, civic building", 0.1, 0.001, 0),
        ("Industrial, commercial", 0.05, 0, 0),
        ("Public entertainment, church, museum", 0.02, 0, 0.1),
        ("Other", 0.01, 0, 0),
        ("Risk of explosion", 0.1, 0.1, 0),
    ]
    for i, row in enumerate(occ, 2):
        ws[f"D{i}"], ws[f"E{i}"], ws[f"F{i}"], ws[f"G{i}"] = row

    # Line: I label, J ci, K ce, L cld, M cli
    ws["I1"] = "ElectricalLine"
    ws["J1"] = "ci"
    ws["K1"] = "ce"
    ws["L1"] = "cld"
    ws["M1"] = "cli"
    lines = [
        ("No external power / telecom line", 0, 0, 0, 0),
        ("Overhead line (aerial)", 1, 1, 1, 1),
        ("Overhead line with HV/LV transformer", 1, 1, 1, 1),
        ("Buried line", 0.5, 1, 1, 1),
    ]
    for i, row in enumerate(lines, 2):
        ws[f"I{i}"], ws[f"J{i}"], ws[f"K{i}"], ws[f"L{i}"], ws[f"M{i}"] = row

    # Surrounding: O label, P cd, Q ce_surr
    ws["O1"] = "Surrounding"
    ws["P1"] = "cd"
    ws["Q1"] = "ce_surr"
    surr = [
        ("Among same or taller buildings / trees (Cd = 0.25)", 0.25, 0),
        ("Surrounded by lower structures (Cd = 0.5)", 0.5, 0.5),
        ("Isolated — no objects in vicinity (Cd = 1.0)", 1, 1),
        ("Hilltop / knoll (Cd = 2.0)", 2, 1),
    ]
    for i, row in enumerate(surr, 2):
        ws[f"O{i}"], ws[f"P{i}"], ws[f"Q{i}"] = row

    # Fire: S label, T rf
    ws["S1"] = "FireRisk"
    ws["T1"] = "rf"
    fire = [
        ("High fire or mechanical risk", 0.1),
        ("Ordinary combustible construction", 0.01),
        ("Low risk — reinforced concrete", 0.001),
        ("Negligible — all-metal structure", 0),
    ]
    for i, row in enumerate(fire, 2):
        ws[f"S{i}"], ws[f"T{i}"] = row

    # Service: V label, W lf2, X lo2
    ws["V1"] = "Service"
    ws["W1"] = "lf2"
    ws["X1"] = "lo2"
    svc = [
        ("No essential public service", 0, 0),
        ("Gas or water supply", 0.1, 0.01),
        ("Power, telecom, radio/TV, railway", 0.01, 0.001),
    ]
    for i, row in enumerate(svc, 2):
        ws[f"V{i}"], ws[f"W{i}"], ws[f"X{i}"] = row

    # SPD: Z label, AA coordinated (1/0)
    ws["Z1"] = "SPD"
    ws["AA1"] = "coordinated"
    spd = [
        ("No coordinated SPD system", 0),
        ("SPDs at service entrances (equipotential bonding)", 1),
        ("Coordinated SPD set (IEC 62305-4)", 1),
    ]
    for i, row in enumerate(spd, 2):
        ws[f"Z{i}"], ws[f"AA{i}"] = row

    # LPS: AC label, AD key, AE Pb, AF PSPD, AG PEB
    ws["AC1"] = "LPS"
    ws["AD1"] = "key"
    ws["AE1"] = "Pb"
    ws["AF1"] = "PSPD"
    ws["AG1"] = "PEB"
    lps = [
        ("No LPS installed", "none", 1, 1, 1),
        ("LPS Class IV / LPL IV", "IV", 0.2, 0.05, 0.05),
        ("LPS Class III / LPL III", "III", 0.1, 0.05, 0.05),
        ("LPS Class II / LPL II", "II", 0.05, 0.02, 0.02),
        ("LPS Class I / LPL I", "I", 0.02, 0.01, 0.01),
    ]
    for i, row in enumerate(lps, 2):
        ws[f"AC{i}"], ws[f"AD{i}"], ws[f"AE{i}"], ws[f"AF{i}"], ws[f"AG{i}"] = row

    # UW / PLI: AI UW, AJ PLI (power lines Table B.9)
    ws["AI1"] = "UW_kV"
    ws["AJ1"] = "PLI"
    for i, (uw, pli) in enumerate([(1, 1), (1.5, 0.6), (2.5, 0.16), (4, 0.1), (6, 0.1)], 2):
        ws[f"AI{i}"] = uw
        ws[f"AJ{i}"] = pli

    # Named ranges for DV (use sheet refs in DV formulas)
    ws.sheet_state = "hidden"
    return {
        "danger": f"'_Lists'!$A$2:$A${1+len(danger)}",
        "occupation": f"'_Lists'!$D$2:$D${1+len(occ)}",
        "line": f"'_Lists'!$I$2:$I${1+len(lines)}",
        "surrounding": f"'_Lists'!$O$2:$O${1+len(surr)}",
        "fire": f"'_Lists'!$S$2:$S${1+len(fire)}",
        "service": f"'_Lists'!$V$2:$V${1+len(svc)}",
        "spd": f"'_Lists'!$Z$2:$Z${1+len(spd)}",
        "lps": f"'_Lists'!$AC$2:$AC${1+len(lps)}",
        "uw": f"'_Lists'!$AI$2:$AI$6",
    }


def add_dv(ws, ranges: dict):
    specs = [
        ("B12", ranges["danger"]),
        ("B13", ranges["occupation"]),
        ("B14", ranges["line"]),
        ("B15", ranges["surrounding"]),
        ("B16", ranges["fire"]),
        ("B17", ranges["service"]),
        ("B18", ranges["spd"]),
        ("B19", ranges["lps"]),
        ("B11", ranges["uw"]),
    ]
    for sqref, formula in specs:
        dv = DataValidation(
            type="list",
            formula1=formula,
            allow_blank=False,
            showDropDown=False,
            showErrorMessage=True,
            errorTitle="Invalid selection",
            error="Choose a value from the drop-down list.",
            promptTitle="Select option",
            prompt="Use the drop-down to change this input.",
        )
        ws.add_data_validation(dv)
        dv.add(sqref)


def build_analysis(wb: Workbook, ranges: dict):
    ws = wb.create_sheet("Page 2 - Analysis", 1)
    ws.sheet_view.showGridLines = False

    # Column widths
    ws.column_dimensions["A"].width = 44
    ws.column_dimensions["B"].width = 52
    ws.column_dimensions["C"].width = 14
    ws.column_dimensions["D"].width = 36
    ws.column_dimensions["E"].width = 14
    ws.column_dimensions["F"].width = 14
    ws.column_dimensions["G"].width = 14
    ws.column_dimensions["H"].width = 12

    # Header band
    ws.merge_cells("A1:D1")
    ws["A1"] = "LPS RISK ANALYSIS — CONFIGURABLE MODEL"
    ws["A1"].font = WHITE_BOLD
    ws["A1"].fill = HDR_FILL
    ws["A1"].alignment = Alignment(vertical="center")
    ws.row_dimensions[1].height = 22

    ws.merge_cells("A2:D2")
    ws["A2"] = "MS IEC 62305-2:2010 Clause 6.9.2 (single-zone). Yellow/blue cells = editable inputs. Black = formulas. Change any input or drop-down; results recalculate."
    ws["A2"].font = MUTED
    ws["A2"].alignment = Alignment(wrap_text=True)
    ws.row_dimensions[2].height = 32

    # Legend
    ws["A3"] = "LEGEND"
    ws["A3"].font = H2
    ws["B3"] = "Yellow + blue text = edit / drop-down"
    ws["B3"].font = BLUE
    ws["B3"].fill = IN_FILL
    ws["C3"] = "Formula"
    ws["C3"].font = BLACK
    ws["D3"] = "Source: MS IEC 62305-2:2010 Annex A–C, Table 4"
    ws["D3"].font = MUTED

    # --- INPUTS ---
    ws.merge_cells("A5:D5")
    ws["A5"] = "1.0 INPUTS (edit these)"
    ws["A5"].font = H1
    ws["A5"].fill = SEC_FILL

    rows_in = [
        (6, "Assessment name", "LPS Risk Assessment", "Report title"),
        (7, "L — Structure length (m)", 20, "Geometry"),
        (8, "W — Structure width (m)", 15, "Geometry"),
        (9, "H — Structure height (m)", 10, "Geometry"),
        (10, "Ht — Tower / protrusion (m)", 0, "0 if none"),
        (11, "UW — Equipment impulse withstand (kV)", 2.5, "Table B.9 → PLI"),
        (12, "Danger classification", "No special hazard", "Table C.6 hz"),
        (13, "Occupation of structure", "Other", "Table C.2 Lf/Lo"),
        (14, "Electrical line", "No external power / telecom line", "Annex A / Table B.4"),
        (15, "Surrounding structures", "Isolated — no objects in vicinity (Cd = 1.0)", "Table A.1 Cd"),
        (16, "Fire / mechanical risk", "Low risk — reinforced concrete", "Table C.5 rf"),
        (17, "Essential public service", "No essential public service", "R2 loss factors"),
        (18, "SPD protection", "No coordinated SPD system", "Table B.3 / B.7"),
        (19, "Protection level (LPS)", "No LPS installed", "Table B.2 Pb"),
        (20, "Ng — Ground flash density (1/km²/year)", 8, "Site; MY often 7–14"),
        (21, "LL — Connected line length (m)", 1000, "Annex A default if unknown"),
    ]
    for r, label, val, note in rows_in:
        style_label(ws[f"A{r}"], label, bold=True)
        style_input(ws[f"B{r}"], val)
        style_label(ws[f"D{r}"], note)
        ws[f"D{r}"].font = MUTED

    ws["B7"].number_format = NUM2
    ws["B8"].number_format = NUM2
    ws["B9"].number_format = NUM2
    ws["B10"].number_format = NUM2
    ws["B11"].number_format = "0.0"
    ws["B20"].number_format = "0.0"
    ws["B21"].number_format = "0"

    # Advanced constants (still editable)
    ws.merge_cells("A23:D23")
    ws["A23"] = "1.1 ADVANCED CONSTANTS (normally leave defaults)"
    ws["A23"].font = H2
    ws["A23"].fill = SEC_FILL

    adv = [
        (24, "d — Near-structure collection distance (m)", 500, "Eq. A.7"),
        (25, "AL factor (m² per m of line)", 40, "Annex A"),
        (26, "AI factor (m² per m of line)", 4000, "Annex A"),
        (27, "CT — Line type factor", 1, "Table A.4"),
        (28, "PTA — Touch/step measure factor", 1, "Table B.1"),
        (29, "PTU — Line touch measure factor", 1, "Table B.6"),
        (30, "rt — Floor surface factor", 0.01, "Table C.3"),
        (31, "LT — Loss due to touch voltage", 0.01, "Table C.2"),
        (32, "rp — Fire consequence reduction", 1, "Table C.4"),
        (33, "PMS — Internal systems factor", 1, "Eq. B.4 defaults"),
        (34, "PLD — Line direct flash factor", 1, "Table B.8 unshielded"),
    ]
    for r, label, val, note in adv:
        style_label(ws[f"A{r}"], label)
        style_input(ws[f"B{r}"], val)
        style_label(ws[f"D{r}"], note)
        ws[f"D{r}"].font = MUTED

    add_dv(ws, ranges)

    # Comments on key inputs
    ws["B21"].comment = Comment(
        "Source: IEC 62305-2 Annex A.4/A.5 — when LL unknown, 1000 m is assumed.",
        "LPS Model",
    )
    ws["B11"].comment = Comment(
        "Source: IEC 62305-2 Table B.9 — PLI for power lines vs UW.",
        "LPS Model",
    )

    # --- LOOKUPS ---
    ws.merge_cells("A36:D36")
    ws["A36"] = "2.0 LOOKED-UP FACTORS (from drop-downs)"
    ws["A36"].font = H1
    ws["A36"].fill = SEC_FILL

    # Helper MATCH rows on _Lists
    # hz
    style_label(ws["A37"], "hz", True)
    style_formula(ws["B37"], '=IFERROR(INDEX(\'_Lists\'!$B$2:$B$8,MATCH(B12,\'_Lists\'!$A$2:$A$8,0)),1)')
    style_label(ws["D37"], "Table C.6")

    style_label(ws["A38"], "Lf1", True)
    style_formula(ws["B38"], '=IFERROR(INDEX(\'_Lists\'!$E$2:$E$6,MATCH(B13,\'_Lists\'!$D$2:$D$6,0)),0.01)')
    style_label(ws["A39"], "Lo1", True)
    style_formula(ws["B39"], '=IFERROR(INDEX(\'_Lists\'!$F$2:$F$6,MATCH(B13,\'_Lists\'!$D$2:$D$6,0)),0)')
    style_label(ws["A40"], "Lf3", True)
    style_formula(ws["B40"], '=IFERROR(INDEX(\'_Lists\'!$G$2:$G$6,MATCH(B13,\'_Lists\'!$D$2:$D$6,0)),0)')

    style_label(ws["A41"], "CI", True)
    style_formula(ws["B41"], '=IFERROR(INDEX(\'_Lists\'!$J$2:$J$5,MATCH(B14,\'_Lists\'!$I$2:$I$5,0)),0)')
    style_label(ws["A42"], "CE_line", True)
    style_formula(ws["B42"], '=IFERROR(INDEX(\'_Lists\'!$K$2:$K$5,MATCH(B14,\'_Lists\'!$I$2:$I$5,0)),0)')
    style_label(ws["A43"], "CLD", True)
    style_formula(ws["B43"], '=IFERROR(INDEX(\'_Lists\'!$L$2:$L$5,MATCH(B14,\'_Lists\'!$I$2:$I$5,0)),0)')
    style_label(ws["A44"], "CLI", True)
    style_formula(ws["B44"], '=IFERROR(INDEX(\'_Lists\'!$M$2:$M$5,MATCH(B14,\'_Lists\'!$I$2:$I$5,0)),0)')

    style_label(ws["A45"], "Cd", True)
    style_formula(ws["B45"], '=IFERROR(INDEX(\'_Lists\'!$P$2:$P$5,MATCH(B15,\'_Lists\'!$O$2:$O$5,0)),1)')
    style_label(ws["A46"], "CE_surr", True)
    style_formula(ws["B46"], '=IFERROR(INDEX(\'_Lists\'!$Q$2:$Q$5,MATCH(B15,\'_Lists\'!$O$2:$O$5,0)),1)')
    style_label(ws["A47"], "CE (used in NL/NI)", True)
    style_formula(ws["B47"], "=IF(B41<=0,0,IF(B42>0,B42,B46))")
    style_label(ws["D47"], "line.ce else surrounding.ce")

    style_label(ws["A48"], "rf", True)
    style_formula(ws["B48"], '=IFERROR(INDEX(\'_Lists\'!$T$2:$T$5,MATCH(B16,\'_Lists\'!$S$2:$S$5,0)),0.001)')

    style_label(ws["A49"], "Lf2", True)
    style_formula(ws["B49"], '=IFERROR(INDEX(\'_Lists\'!$W$2:$W$4,MATCH(B17,\'_Lists\'!$V$2:$V$4,0)),0)')
    style_label(ws["A50"], "Lo2", True)
    style_formula(ws["B50"], '=IFERROR(INDEX(\'_Lists\'!$X$2:$X$4,MATCH(B17,\'_Lists\'!$V$2:$V$4,0)),0)')

    style_label(ws["A51"], "SPD coordinated (0/1)", True)
    style_formula(ws["B51"], '=IFERROR(INDEX(\'_Lists\'!$AA$2:$AA$4,MATCH(B18,\'_Lists\'!$Z$2:$Z$4,0)),0)')

    style_label(ws["A52"], "Pb", True)
    style_formula(ws["B52"], '=IFERROR(INDEX(\'_Lists\'!$AE$2:$AE$6,MATCH(B19,\'_Lists\'!$AC$2:$AC$6,0)),1)')
    style_label(ws["D52"], "Table B.2")

    # PSPD / PEB: if not coordinated → 1; if LPS none → use Class IV row values; else selected LPS
    style_label(ws["A53"], "PSPD", True)
    style_formula(
        ws["B53"],
        '=IF(B51=0,1,IFERROR(INDEX(\'_Lists\'!$AF$2:$AF$6,MATCH(IF(B19="No LPS installed","LPS Class IV / LPL IV",B19),\'_Lists\'!$AC$2:$AC$6,0)),1))',
    )
    style_label(ws["D53"], "Table B.3")

    style_label(ws["A54"], "PEB", True)
    style_formula(
        ws["B54"],
        '=IF(B51=0,1,IFERROR(INDEX(\'_Lists\'!$AG$2:$AG$6,MATCH(IF(B19="No LPS installed","LPS Class IV / LPL IV",B19),\'_Lists\'!$AC$2:$AC$6,0)),1))',
    )
    style_label(ws["D54"], "Table B.7")

    style_label(ws["A55"], "PLI", True)
    style_formula(ws["B55"], '=IFERROR(INDEX(\'_Lists\'!$AJ$2:$AJ$6,MATCH(B11,\'_Lists\'!$AI$2:$AI$6,0)),0.16)')
    style_label(ws["D55"], "Table B.9")

    # --- GEOMETRY ---
    ws.merge_cells("A57:D57")
    ws["A57"] = "3.0 GEOMETRY & DANGEROUS EVENTS"
    ws["A57"].font = H1
    ws["A57"].fill = SEC_FILL

    style_label(ws["A58"], "Heff = H + Ht (m)", True)
    style_formula(ws["B58"], "=B9+B10", NUM2)

    style_label(ws["A59"], "AD_base (m²)", True)
    style_formula(ws["B59"], "=B7*B8+2*(3*B9)*(B7+B8)+PI()*(3*B9)^2", NUM2)
    style_label(ws["D59"], "Eq. A.2")

    style_label(ws["A60"], "AD_envelope (m²)", True)
    style_formula(ws["B60"], "=B7*B8+2*(3*B58)*(B7+B8)+PI()*(3*B58)^2", NUM2)

    style_label(ws["A61"], "AD_protrusion (m²)", True)
    style_formula(ws["B61"], "=IF(B10<=0,0,PI()*(3*B10)^2)", NUM2)
    style_label(ws["D61"], "Eq. A.3")

    style_label(ws["A62"], "AD (m²)", True)
    style_formula(ws["B62"], "=MAX(B59,B60,B61)", NUM2)

    style_label(ws["A63"], "AM (m²)", True)
    style_formula(ws["B63"], "=2*B24*(B7+B8)+PI()*B24^2", NUM2)
    style_label(ws["D63"], "Eq. A.7")

    style_label(ws["A64"], "ND (1/year)", True)
    style_formula(ws["B64"], "=B20*B62*B45*10^-6", NUM6)
    style_label(ws["D64"], "Eq. A.4")

    style_label(ws["A65"], "NM (1/year)", True)
    style_formula(ws["B65"], "=B20*B63*10^-6", NUM6)
    style_label(ws["D65"], "Eq. A.6")

    style_label(ws["A66"], "AL (m²)", True)
    style_formula(ws["B66"], "=B25*B21", NUM2)

    style_label(ws["A67"], "AI (m²)", True)
    style_formula(ws["B67"], "=B26*B21", NUM2)

    style_label(ws["A68"], "NL (1/year)", True)
    style_formula(ws["B68"], "=IF(B41<=0,0,B20*B66*B41*B47*B27*10^-6)", NUM6)
    style_label(ws["D68"], "Eq. A.8")

    style_label(ws["A69"], "NI (1/year)", True)
    style_formula(ws["B69"], "=IF(B41<=0,0,B20*B67*B41*B47*B27*10^-6)", NUM6)
    style_label(ws["D69"], "Eq. A.10")

    # --- PROB / LOSS ---
    ws.merge_cells("A71:D71")
    ws["A71"] = "4.0 PROBABILITIES & LOSSES"
    ws["A71"].font = H1
    ws["A71"].fill = SEC_FILL

    style_label(ws["A72"], "PA = PTA × Pb", True)
    style_formula(ws["B72"], "=B28*B52")
    style_label(ws["D72"], "Eq. B.1")

    style_label(ws["A73"], "PC = PSPD × CLD", True)
    style_formula(ws["B73"], "=B53*B43")
    style_label(ws["D73"], "Eq. B.2")

    style_label(ws["A74"], "PM = PSPD × PMS", True)
    style_formula(ws["B74"], "=B53*B33")
    style_label(ws["D74"], "Eq. B.3")

    style_label(ws["A75"], "PU = PTU × PEB × PLD × CLD", True)
    style_formula(ws["B75"], "=B29*B54*B34*B43")
    style_label(ws["D75"], "Eq. B.8")

    style_label(ws["A76"], "PV = PEB × PLD × CLD", True)
    style_formula(ws["B76"], "=B54*B34*B43")
    style_label(ws["D76"], "Eq. B.9")

    style_label(ws["A77"], "PW = PSPD × PLD × CLD", True)
    style_formula(ws["B77"], "=B53*B34*B43")
    style_label(ws["D77"], "Eq. B.10")

    style_label(ws["A78"], "PZ = PSPD × PLI × CLI", True)
    style_formula(ws["B78"], "=B53*B55*B44")
    style_label(ws["D78"], "Eq. B.11")

    style_label(ws["A79"], "LA = rt × LT", True)
    style_formula(ws["B79"], "=B30*B31", SCI)
    style_label(ws["D79"], "Eq. C.1")

    style_label(ws["A80"], "LB1 = rp × rf × hz × Lf1", True)
    style_formula(ws["B80"], "=B32*B48*B37*B38", SCI)
    style_label(ws["D80"], "Eq. C.3")

    style_label(ws["A81"], "LC1 = Lo1", True)
    style_formula(ws["B81"], "=B39", SCI)

    style_label(ws["A82"], "LB2 = rp × rf × Lf2", True)
    style_formula(ws["B82"], "=B32*B48*B49", SCI)

    style_label(ws["A83"], "LC2 = Lo2", True)
    style_formula(ws["B83"], "=B50", SCI)

    style_label(ws["A84"], "LB3 = rp × rf × Lf3", True)
    style_formula(ws["B84"], "=B32*B48*B40", SCI)

    # --- R1 ---
    ws.merge_cells("A86:D86")
    ws["A86"] = "5.0 RISK COMPONENTS  (RX = NX × PX × LX)"
    ws["A86"].font = H1
    ws["A86"].fill = SEC_FILL

    comps = [
        (87, "RA1", "=B64*B72*B79"),
        (88, "RB1", "=B64*B52*B80"),
        (89, "RC1", "=B64*B73*B81"),
        (90, "RM1", "=B65*B74*B81"),
        (91, "RU1", "=B68*B75*B79"),
        (92, "RV1", "=B68*B76*B80"),
        (93, "RW1", "=B68*B77*B81"),
        (94, "RZ1", "=B69*B78*B81"),
    ]
    for r, name, f in comps:
        style_label(ws[f"A{r}"], name, True)
        style_formula(ws[f"B{r}"], f, SCI)

    style_label(ws["A95"], "R1 Total", True)
    style_formula(ws["B95"], "=B87+B88+B89+B90+B91+B92+B93+B94", SCI)
    style_label(ws["A96"], "RT1", True)
    style_input(ws["B96"], 1e-5)
    ws["B96"].number_format = SCI
    style_label(ws["D96"], "Table 4 (editable)")
    style_label(ws["A97"], "R1 status", True)
    style_formula(ws["B97"], '=IF(B95<=B96,"Within Tolerable Risk","Exceeds Tolerable Risk")')

    comps2 = [
        (99, "RB2", "=B64*B52*B82"),
        (100, "RC2", "=B64*B73*B83"),
        (101, "RM2", "=B65*B74*B83"),
        (102, "RV2", "=B68*B76*B82"),
        (103, "RW2", "=B68*B77*B50"),
        (104, "RZ2", "=B69*B78*B83"),
    ]
    style_label(ws["A98"], "R2 components", True)
    ws["A98"].font = H2
    for r, name, f in comps2:
        style_label(ws[f"A{r}"], name, True)
        style_formula(ws[f"B{r}"], f, SCI)

    style_label(ws["A105"], "R2 Total", True)
    style_formula(ws["B105"], "=B99+B100+B101+B102+B103+B104", SCI)
    style_label(ws["A106"], "RT2", True)
    style_input(ws["B106"], 1e-3)
    ws["B106"].number_format = SCI
    style_label(ws["A107"], "R2 status", True)
    style_formula(ws["B107"], '=IF(B105<=B106,"Within Tolerable Risk","Exceeds Tolerable Risk")')

    style_label(ws["A109"], "RB3", True)
    style_formula(ws["B109"], "=B64*B52*B84", SCI)
    style_label(ws["A110"], "RV3", True)
    style_formula(ws["B110"], "=B68*B76*B84", SCI)
    style_label(ws["A111"], "R3 Total", True)
    style_formula(ws["B111"], "=B109+B110", SCI)
    style_label(ws["A112"], "RT3", True)
    style_input(ws["B112"], 1e-4)
    ws["B112"].number_format = SCI
    style_label(ws["A113"], "R3 status", True)
    style_formula(ws["B113"], '=IF(B111<=B112,"Within Tolerable Risk","Exceeds Tolerable Risk")')

    # Conditional formatting for status
    ws.conditional_formatting.add(
        "B97",
        FormulaRule(formula=['ISNUMBER(SEARCH("Within",B97))'], fill=OK_FILL),
    )
    ws.conditional_formatting.add(
        "B97",
        FormulaRule(formula=['ISNUMBER(SEARCH("Exceeds",B97))'], fill=FAIL_FILL),
    )
    ws.conditional_formatting.add(
        "B107",
        FormulaRule(formula=['ISNUMBER(SEARCH("Within",B107))'], fill=OK_FILL),
    )
    ws.conditional_formatting.add(
        "B107",
        FormulaRule(formula=['ISNUMBER(SEARCH("Exceeds",B107))'], fill=FAIL_FILL),
    )
    ws.conditional_formatting.add(
        "B113",
        FormulaRule(formula=['ISNUMBER(SEARCH("Within",B113))'], fill=OK_FILL),
    )
    ws.conditional_formatting.add(
        "B113",
        FormulaRule(formula=['ISNUMBER(SEARCH("Exceeds",B113))'], fill=FAIL_FILL),
    )

    # --- LPL SENSITIVITY ---
    ws.merge_cells("A115:H115")
    ws["A115"] = "6.0 LPL SENSITIVITY — recomputed Pb / PSPD / PEB (other inputs held)"
    ws["A115"].font = H1
    ws["A115"].fill = SEC_FILL

    headers = ["LPL", "Pb", "PSPD", "PEB", "R1", "R2", "R3", "All RT Met"]
    for i, h in enumerate(headers, 1):
        cell = ws.cell(116, i, h)
        cell.font = WHITE_BOLD
        cell.fill = HDR_FILL
        cell.border = THIN

    # Rows 117-121: None, IV, III, II, I — use _Lists AE/AF/AG
    # For each LPL, compute R1/R2/R3 with that Pb/PSPD/PEB while using same ND,NM,NL,NI, losses, CLD, CLI, PLI, PTA, etc.
    # PA = PTA*Pb; PC=PSPD*CLD; PM=PSPD*PMS; PU=PTU*PEB*PLD*CLD; PV=PEB*PLD*CLD; PW=PSPD*PLD*CLD; PZ=PSPD*PLI*CLI
    lpl_rows = [
        (117, "No LPS installed"),
        (118, "LPS Class IV / LPL IV"),
        (119, "LPS Class III / LPL III"),
        (120, "LPS Class II / LPL II"),
        (121, "LPS Class I / LPL I"),
    ]
    for r, name in lpl_rows:
        ws[f"A{r}"] = name
        ws[f"A{r}"].font = BLACK
        ws[f"A{r}"].border = THIN
        # Pb, PSPD, PEB from lists — for sensitivity use table values directly (PSPD/PEB as listed; none row has 1)
        style_formula(
            ws[f"B{r}"],
            f"=IFERROR(INDEX('_Lists'!$AE$2:$AE$6,MATCH(A{r},'_Lists'!$AC$2:$AC$6,0)),1)",
        )
        style_formula(
            ws[f"C{r}"],
            f"=IFERROR(INDEX('_Lists'!$AF$2:$AF$6,MATCH(A{r},'_Lists'!$AC$2:$AC$6,0)),1)",
        )
        style_formula(
            ws[f"D{r}"],
            f"=IFERROR(INDEX('_Lists'!$AG$2:$AG$6,MATCH(A{r},'_Lists'!$AC$2:$AC$6,0)),1)",
        )
        # Effective PSPD/PEB for sensitivity: if current SPD not coordinated, force 1; else use row PSPD/PEB
        # Mirror app: sensitivity varies LPS class only, with SPD state from B51
        # Pspd_eff = IF($B$51=0,1,C{r}) but for "none" LPS with SPD on, app uses IV — for scan each level uses its own PSPD from table
        # Match assessRiskDetailed: for each level, resolvePSPD(spd, level)
        # pspd = if not coordinated: 1; else if level none: IV's 0.05; else level's pspd
        # In scan, protectionLevel is set to each level, so for "none" with SPD: IV values
        pspd_eff = f'IF($B$51=0,1,IF(A{r}="No LPS installed",INDEX(\'_Lists\'!$AF$2:$AF$6,MATCH("LPS Class IV / LPL IV",\'_Lists\'!$AC$2:$AC$6,0)),C{r}))'
        peb_eff = f'IF($B$51=0,1,IF(A{r}="No LPS installed",INDEX(\'_Lists\'!$AG$2:$AG$6,MATCH("LPS Class IV / LPL IV",\'_Lists\'!$AC$2:$AC$6,0)),D{r}))'
        pa = f"$B$28*B{r}"
        pc = f"({pspd_eff})*$B$43"
        pm = f"({pspd_eff})*$B$33"
        pu = f"$B$29*({peb_eff})*$B$34*$B$43"
        pv = f"({peb_eff})*$B$34*$B$43"
        pw = f"({pspd_eff})*$B$34*$B$43"
        pz = f"({pspd_eff})*$B$55*$B$44"
        r1 = (
            f"=$B$64*{pa}*$B$79+$B$64*B{r}*$B$80+$B$64*{pc}*$B$81+$B$65*{pm}*$B$81"
            f"+$B$68*{pu}*$B$79+$B$68*{pv}*$B$80+$B$68*{pw}*$B$81+$B$69*{pz}*$B$81"
        )
        r2 = (
            f"=$B$64*B{r}*$B$82+$B$64*{pc}*$B$83+$B$65*{pm}*$B$83"
            f"+$B$68*{pv}*$B$82+$B$68*{pw}*$B$50+$B$69*{pz}*$B$83"
        )
        r3 = f"=$B$64*B{r}*$B$84+$B$68*{pv}*$B$84"
        style_formula(ws[f"E{r}"], r1, SCI)
        style_formula(ws[f"F{r}"], r2, SCI)
        style_formula(ws[f"G{r}"], r3, SCI)
        style_formula(
            ws[f"H{r}"],
            f'=IF(AND(E{r}<=$B$96,F{r}<=$B$106,G{r}<=$B$112),"Yes","No")',
        )

    # Required LPS recommendation
    style_label(ws["A123"], "Required LPS (first class with all R ≤ RT)", True)
    style_formula(
        ws["B123"],
        '=IF(H117="Yes","No LPS Required (R <= RT)",'
        'IF(H118="Yes","LPL IV / Class IV",'
        'IF(H119="Yes","LPL III / Class III",'
        'IF(H120="Yes","LPL II / Class II",'
        'IF(H121="Yes","LPL I / Class I","LPL I (Additional Measures May Be Required)")))))',
    )
    ws.merge_cells("B123:D123")

    ws["A125"] = (
        "Assumptions documented in column D and cell comments. "
        "PLD default = 1 (unshielded line, Table B.8). "
        "Single-zone model only."
    )
    ws["A125"].font = MUTED
    ws.merge_cells("A125:D125")

    set_print(ws, "LPS Risk Analysis", 2)
    ws.print_area = "A1:H125"
    ws.freeze_panes = "A6"
    return ws


def build_summary(wb: Workbook):
    ws = wb.create_sheet("Page 1 - Summary", 2)
    ws.sheet_view.showGridLines = False
    for col, w in zip("ABCD", [34, 56, 18, 28]):
        ws.column_dimensions[col].width = w

    # Move summary to first visible position after build - reorder later
    ws.merge_cells("A1:D1")
    ws["A1"] = "='Page 2 - Analysis'!B6"
    ws["A1"].font = TITLE
    ws["A1"].alignment = Alignment(vertical="center")
    ws.row_dimensions[1].height = 28

    ws.merge_cells("A2:D2")
    ws["A2"] = "Lightning Protection Risk Assessment"
    ws["A2"].font = H1

    ws.merge_cells("A3:D3")
    ws["A3"] = "MS IEC 62305-2:2010 — Single-Zone Structure"
    ws["A3"].font = MUTED

    # Banner
    ws.merge_cells("A5:D5")
    ws["A5"] = "1.0 INPUT DATA"
    ws["A5"].font = WHITE_BOLD
    ws["A5"].fill = HDR_FILL

    labels = [
        (6, "Structure Length (m)", "='Page 2 - Analysis'!B7"),
        (7, "Structure Width (m)", "='Page 2 - Analysis'!B8"),
        (8, "Structure Height (m)", "='Page 2 - Analysis'!B9"),
        (9, "Tower / Protrusion (m)", "='Page 2 - Analysis'!B10"),
        (10, "Effective Height (m)", "='Page 2 - Analysis'!B58"),
        (11, "Ground Flash Density Ng", "='Page 2 - Analysis'!B20"),
        (12, "Danger Classification", "='Page 2 - Analysis'!B12"),
        (13, "Occupation of Structure", "='Page 2 - Analysis'!B13"),
        (14, "Electrical Line", "='Page 2 - Analysis'!B14"),
        (15, "Surrounding Structures", "='Page 2 - Analysis'!B15"),
        (16, "Fire / Mechanical Risk", "='Page 2 - Analysis'!B16"),
        (17, "Essential Public Service", "='Page 2 - Analysis'!B17"),
        (18, "SPD Protection", "='Page 2 - Analysis'!B18"),
        (19, "Existing LPS Class", "='Page 2 - Analysis'!B19"),
        (20, "Line Length LL (m)", "='Page 2 - Analysis'!B21"),
        (21, "Equipment UW (kV)", "='Page 2 - Analysis'!B11"),
    ]
    ws["A5"].font = WHITE_BOLD
    for r, lab, f in labels:
        style_label(ws[f"A{r}"], lab, True)
        style_formula(ws[f"B{r}"], f, cross=True)
        ws[f"A{r}"].border = THIN
        if r <= 11 or r >= 20:
            if r in (6, 7, 8, 9, 10):
                ws[f"B{r}"].number_format = NUM2
            if r == 11:
                ws[f"B{r}"].number_format = "0.0"
            if r == 20:
                ws[f"B{r}"].number_format = "0"
            if r == 21:
                ws[f"B{r}"].number_format = "0.0"

    ws.merge_cells("A23:D23")
    ws["A23"] = "2.0 ASSESSMENT SUMMARY"
    ws["A23"].font = WHITE_BOLD
    ws["A23"].fill = HDR_FILL

    style_label(ws["A24"], "Collection Area AD (m²)", True)
    style_formula(ws["B24"], "='Page 2 - Analysis'!B62", NUM2, cross=True)
    style_label(ws["A25"], "ND (events/year)", True)
    style_formula(ws["B25"], "='Page 2 - Analysis'!B64", NUM6, cross=True)
    style_label(ws["A26"], "Pb (LPS factor)", True)
    style_formula(ws["B26"], "='Page 2 - Analysis'!B52", cross=True)
    style_label(ws["A27"], "Required LPS (R ≤ RT)", True)
    style_formula(ws["B27"], "='Page 2 - Analysis'!B123", cross=True)
    ws.merge_cells("B27:D27")
    ws["B27"].font = Font(name=FONT, size=11, bold=True, color="008000")

    # Outcome table
    for i, h in enumerate(["Risk Parameter", "Calculated R", "Tolerable RT", "Assessment"], 1):
        cell = ws.cell(29, i, h)
        cell.font = WHITE_BOLD
        cell.fill = HDR_FILL
        cell.border = THIN

    outcomes = [
        (30, "R1 - Loss of Human Life", "='Page 2 - Analysis'!B95", "='Page 2 - Analysis'!B96", "='Page 2 - Analysis'!B97"),
        (31, "R2 - Loss of Essential Service", "='Page 2 - Analysis'!B105", "='Page 2 - Analysis'!B106", "='Page 2 - Analysis'!B107"),
        (32, "R3 - Loss of Cultural Heritage", "='Page 2 - Analysis'!B111", "='Page 2 - Analysis'!B112", "='Page 2 - Analysis'!B113"),
    ]
    for r, name, rv, rt, st in outcomes:
        style_label(ws[f"A{r}"], name, True)
        ws[f"A{r}"].border = THIN
        style_formula(ws[f"B{r}"], rv, SCI, cross=True)
        style_formula(ws[f"C{r}"], rt, SCI, cross=True)
        style_formula(ws[f"D{r}"], st, cross=True)

    for addr in ("D30", "D31", "D32"):
        ws.conditional_formatting.add(
            addr,
            FormulaRule(formula=[f'ISNUMBER(SEARCH("Within",{addr}))'], fill=OK_FILL),
        )
        ws.conditional_formatting.add(
            addr,
            FormulaRule(formula=[f'ISNUMBER(SEARCH("Exceeds",{addr}))'], fill=FAIL_FILL),
        )

    ws.merge_cells("A34:D34")
    ws["A34"] = "STANDARD BASIS"
    ws["A34"].font = H2
    ws["A34"].fill = SEC_FILL
    ws.merge_cells("A35:D37")
    ws["A35"] = (
        "Risk components per MS IEC 62305-2:2010 Clause 6.9.2 (single zone). "
        "ND/NM/NL/NI per Annex A; PA–PZ per Annex B; loss factors per Annex C; "
        "tolerable risk RT per Table 4. Edit all inputs and drop-downs on "
        "'Page 2 - Analysis'. This summary sheet is print-ready (A4)."
    )
    ws["A35"].font = MUTED
    ws["A35"].alignment = Alignment(wrap_text=True, vertical="top")
    ws.row_dimensions[35].height = 48

    ws.merge_cells("A39:D39")
    ws["A39"] = "How to use: open Page 2 - Analysis → change yellow cells / drop-downs → return here to print the summary."
    ws["A39"].font = Font(name=FONT, size=9, italic=True, color="1C2430")

    set_print(ws, "LPS Risk Assessment", 1)
    ws.print_area = "A1:D39"
    return ws


def main():
    wb = Workbook()
    # remove default
    default = wb.active
    wb.remove(default)

    ranges = build_lists(wb)
    build_analysis(wb, ranges)
    build_summary(wb)

    # Order: Summary, Analysis, Lists(hidden)
    wb.move_sheet("Page 1 - Summary", offset=-1)
    # Desired: Page1, Page2, _Lists
    # Currently after create: _Lists, Page2, Page1 then move Page1 left → Page1, _Lists, Page2?
    # Safer: set sheet order explicitly
    sheets = {s.title: s for s in wb._sheets}
    wb._sheets = [
        sheets["Page 1 - Summary"],
        sheets["Page 2 - Analysis"],
        sheets["_Lists"],
    ]

    wb.properties.title = "LPS Risk Assessment — MS IEC 62305-2"
    wb.properties.subject = "Configurable single-zone lightning risk analysis"
    wb.properties.creator = "WebApp Utility"
    wb.active = wb["Page 1 - Summary"]

    wb.save(OUT)
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
