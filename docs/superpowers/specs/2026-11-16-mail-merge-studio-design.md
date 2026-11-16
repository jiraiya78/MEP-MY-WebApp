# Mail Merge Studio — Design Spec

**Date:** 2026-11-16  
**Status:** Approved for implementation  
**Utility id:** `mail-merge-studio`  
**Desktop source:** `D:\AppDev\WordBatchLetter` (Simplified Mail Merge Studio v0.3)

## 1. Intent

Add the desktop mail-merge workflow to **WebApp Utility** as a Utilities card: Word `.docx` template with `[TOKEN]` placeholders + Excel data → downloadable **DOCX** or **PDF** (separate buttons), via a local C# helper that reuses MergeEngine logic + Word COM for PDF.

### Success

- Same merge rules as desktop (OpenXML replace, ordinal dates, line breaks, naming, combined mode)
- Two buttons: **Generate DOCX** and **Generate PDF**
- Helper bat + UI Start helper / health chip
- ZIP download (or single file when combined)

### Non-goals

- Multi-user auth / cloud storage
- Browser-only PDF (no Word)
- Reimplementing merge in JavaScript

## 2. Architecture

```
utilities/mail-merge-studio/  (static UI on :8080)
        │ multipart
        ▼
tools/mail-merge/  (.NET helper on 127.0.0.1:8766)
  GET  /health
  POST /parse/template
  POST /parse/data
  POST /merge/docx
  POST /merge/pdf
```

## 3. UI

Single page: Word pane | Excel pane | output options | Generate DOCX / Generate PDF | helper status + Start helper (copy bat path + recheck).

## 4. Parity

Desktop MergeEngine behaviour preserved; MessageBox → HTTP errors; folder picker → ZIP download.
