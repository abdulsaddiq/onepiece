import csv
from pathlib import Path
import re

from docx import Document
import openpyxl
from pypdf import PdfReader

from ..core.config import settings


def extract_document_text(file_path: str, file_extension: str) -> str:
    path = Path(file_path)
    if not path.is_file():
        raise ValueError("Document file is missing from storage.")
    ext = file_extension.lower()
    try:
        if ext == ".txt":
            return path.read_text(encoding="utf-8", errors="replace").strip()
        if ext == ".csv":
            return _extract_csv(path)
        if ext == ".pdf":
            return _extract_pdf(path)
        if ext == ".docx":
            return _extract_docx(path)
        if ext == ".xlsx":
            return _extract_xlsx(path)
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError(f"Could not extract text from '{ext}' document.") from exc
    raise ValueError(f"Unsupported document format: '{ext}'.")


def _extract_pdf(path: Path) -> str:
    reader = PdfReader(str(path))
    pages = []
    for idx, page in enumerate(reader.pages, start=1):
        text = (page.extract_text() or "").strip()
        if text:
            pages.append(f"[Page {idx}]\n{text}")
    return "\n\n".join(pages).strip()


def _extract_docx(path: Path) -> str:
    doc = Document(str(path))
    parts = []
    for para in doc.paragraphs:
        text = para.text.strip()
        if not text:
            continue
        style_name = (para.style.name or "").lower() if para.style else ""
        if "heading" in style_name:
            parts.append(f"## {text}")
        else:
            parts.append(text)
    return "\n\n".join(parts).strip()


def _extract_csv(path: Path) -> str:
    rows = []
    with path.open("r", encoding="utf-8", errors="replace", newline="") as f:
        reader = csv.reader(f)
        for idx, row in enumerate(reader):
            if idx >= 500:
                rows.append("... (truncated after 500 rows)")
                break
            rows.append(" | ".join(cell.strip() for cell in row))
    return "\n".join(rows).strip()


def _extract_xlsx(path: Path) -> str:
    wb = openpyxl.load_workbook(str(path), read_only=True, data_only=True)
    sections = []
    try:
        for sheet_name in wb.sheetnames:
            ws = wb[sheet_name]
            sheet_rows = []
            for idx, row in enumerate(ws.iter_rows(values_only=True)):
                if idx >= 300:
                    sheet_rows.append("... (truncated after 300 rows)")
                    break
                vals = ["" if v is None else str(v).strip() for v in row]
                if any(vals):
                    sheet_rows.append(" | ".join(vals))
            if sheet_rows:
                sections.append(f"[Sheet: {sheet_name}]\n" + "\n".join(sheet_rows))
    finally:
        wb.close()
    return "\n\n".join(sections).strip()


def select_relevant_chunks(text: str, query: str, max_chars: int | None = None) -> str:
    limit = max_chars or settings.max_doc_context_chars
    if not text:
        return ""
    if len(text) <= limit:
        return text

    chunk_size = 1200
    chunks = [text[i : i + chunk_size] for i in range(0, len(text), chunk_size)]
    terms = {t for t in re.findall(r"[a-zA-Z0-9_]{3,}", query.lower())}

    if not terms:
        return text[:limit] + "\n... (truncated)"

    scored = []
    for idx, chunk in enumerate(chunks):
        lower = chunk.lower()
        score = sum(1 for term in terms if term in lower)
        scored.append((score, -idx, idx, chunk))

    scored.sort(reverse=True)
    selected_indices = []
    total = 0
    for _, _, idx, chunk in scored:
        if total + len(chunk) + 20 > limit and selected_indices:
            break
        selected_indices.append(idx)
        total += len(chunk) + 20

    selected_indices.sort()
    return "\n\n---\n\n".join(chunks[i] for i in selected_indices)
