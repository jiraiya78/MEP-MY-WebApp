"""Locate Tesseract OCR binary and configure pytesseract."""
from __future__ import annotations

import os
import shutil
from pathlib import Path

_CACHED: str | None | bool = False  # False=unset, None=missing, str=path


def candidate_paths() -> list[str]:
    env = os.environ.get("TESSERACT_CMD") or os.environ.get("CAD_TRACE_TESSERACT")
    home = Path.home()
    pf = os.environ.get("ProgramFiles", r"C:\Program Files")
    pf86 = os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)")
    local = os.environ.get("LOCALAPPDATA", str(home / "AppData" / "Local"))
    cands = [
        env,
        shutil.which("tesseract"),
        # Stock installer
        str(Path(pf) / "Tesseract-OCR" / "tesseract.exe"),
        str(Path(pf86) / "Tesseract-OCR" / "tesseract.exe"),
        # PDF24 bundles a full Tesseract 5.x
        str(Path(pf) / "PDF24" / "tesseract" / "tesseract.exe"),
        str(Path(pf86) / "PDF24" / "tesseract" / "tesseract.exe"),
        # User / package managers
        str(Path(local) / "Tesseract-OCR" / "tesseract.exe"),
        str(Path(local) / "Programs" / "Tesseract-OCR" / "tesseract.exe"),
        str(home / "scoop" / "apps" / "tesseract" / "current" / "tesseract.exe"),
        str(home / "AppData" / "Local" / "Programs" / "Tesseract-OCR" / "tesseract.exe"),
        r"C:\msys64\mingw64\bin\tesseract.exe",
        r"C:\tools\tesseract\tesseract.exe",
    ]
    # UB Mannheim winget sometimes lands under Program Files\Tesseract-OCR only —
    # also scan a few sibling folders once.
    for root in (pf, pf86):
        try:
            base = Path(root)
            if not base.is_dir():
                continue
            for child in base.iterdir():
                if not child.is_dir():
                    continue
                name = child.name.lower()
                if "tesseract" in name or name == "pdf24":
                    exe = child / "tesseract.exe"
                    if exe.is_file():
                        cands.append(str(exe))
                    nested = child / "tesseract" / "tesseract.exe"
                    if nested.is_file():
                        cands.append(str(nested))
        except OSError:
            pass
    # de-dupe preserve order
    seen: set[str] = set()
    out: list[str] = []
    for c in cands:
        if not c:
            continue
        key = c.lower()
        if key in seen:
            continue
        seen.add(key)
        out.append(c)
    return out


def find_tesseract(explicit: str | None = None) -> str | None:
    global _CACHED
    if explicit:
        p = Path(explicit.strip().strip('"'))
        if p.is_file():
            _CACHED = str(p)
            return _CACHED
        # allow directory that contains tesseract.exe
        if p.is_dir():
            exe = p / "tesseract.exe"
            if exe.is_file():
                _CACHED = str(exe)
                return _CACHED
    if isinstance(_CACHED, str):
        if Path(_CACHED).is_file():
            return _CACHED
        _CACHED = False
    if _CACHED is None:
        # force re-scan if previously missing (user may have installed since)
        _CACHED = False
    for c in candidate_paths():
        if c and Path(c).is_file():
            _CACHED = str(Path(c))
            return _CACHED
    _CACHED = None
    return None


def _resolve_tessdata(exe_path: str) -> Path | None:
    """Prefer bundled eng.traineddata (cad-trace/tessdata), then beside the exe."""
    local = Path(__file__).resolve().parent / "tessdata"
    if (local / "eng.traineddata").is_file():
        return local
    beside = Path(exe_path).parent / "tessdata"
    if (beside / "eng.traineddata").is_file():
        return beside
    # PDF24 sometimes has an empty tessdata dir — still return local if we can
    if local.is_dir():
        return local
    if beside.is_dir():
        return beside
    return None


def configure_pytesseract(explicit: str | None = None) -> dict:
    """Returns status dict; configures pytesseract.tesseract_cmd when found."""
    global _CACHED
    # Allow empty string → auto-discover; force refresh when explicit given
    if explicit:
        _CACHED = False
    path = find_tesseract(explicit if explicit else None)
    out = {
        "ok": False,
        "path": path,
        "version": None,
        "tessdata": None,
        "error": None,
    }
    if not path:
        out["error"] = (
            "tesseract.exe not found — install Tesseract-OCR / PDF24, "
            "or set TESSERACT_CMD / UI path"
        )
        return out
    try:
        import pytesseract

        pytesseract.pytesseract.tesseract_cmd = path
        tessdata = _resolve_tessdata(path)
        if tessdata is not None:
            # Must end with path sep for some Tesseract builds
            prefix = str(tessdata)
            if not prefix.endswith(("\\", "/")):
                prefix += os.sep
            os.environ["TESSDATA_PREFIX"] = prefix
            out["tessdata"] = str(tessdata)
        out["version"] = str(pytesseract.get_tesseract_version())
        # Verify language data actually loads (PDF24 binary often lacks eng.traineddata)
        langs = pytesseract.get_languages(config="")
        if "eng" not in langs:
            out["error"] = (
                "tesseract found but eng.traineddata missing — "
                f"place it in {Path(__file__).resolve().parent / 'tessdata'}"
            )
            return out
        out["ok"] = True
        out["langs"] = langs
    except Exception as exc:  # noqa: BLE001
        out["error"] = str(exc)
    return out
