import os
from pypdf import PdfReader
from docx import Document

def extract_text(file_path: str) -> str:
    """
    Extracts text from PDF or DOCX files based on extension.
    """
    ext = os.path.splitext(file_path)[1].lower()
    
    if ext == ".pdf":
        return _read_pdf(file_path)
    elif ext == ".docx":
        return _read_docx(file_path)
    elif ext == ".txt":
        return _read_txt(file_path)
    else:
        raise ValueError(f"Unsupported file format: {ext}")

def _read_pdf(file_path: str) -> str:
    text = ""
    try:
        reader = PdfReader(file_path)
        for page in reader.pages:
            content = page.extract_text()
            if content:
                text += content + "\n"
    except Exception as e:
        print(f"Error reading PDF: {e}")
    return text

def _read_docx(file_path: str) -> str:
    text = ""
    try:
        doc = Document(file_path)
        for para in doc.paragraphs:
            text += para.text + "\n"
    except Exception as e:
        print(f"Error reading DOCX: {e}")
    return text

def _read_txt(file_path: str) -> str:
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            return f.read()
    except Exception as e:
        print(f"Error reading TXT: {e}")
        return ""

def chunk_text(text: str, chunk_size: int = 4000) -> list[str]:
    """
    Splits text into chunks to fit API context windows.
    Simple character count splitting for now.
    """
    return [text[i:i+chunk_size] for i in range(0, len(text), chunk_size)]
