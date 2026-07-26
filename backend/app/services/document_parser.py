import os
import io
import email
from email import policy
from typing import Dict, Any, Tuple
import pdfplumber
from pypdf import PdfReader
import docx
from app.core.logging import logger


class DocumentParserService:
    @staticmethod
    def parse_file(file_path: str, file_type: str) -> Tuple[str, Dict[str, Any]]:
        """Extract text and metadata from PDF, DOCX, TXT, or EML file."""
        file_type = file_type.lower().strip(".")
        logger.info(f"========== [STAGE 1 - FILE RECEIVED] ==========")
        logger.info(f"File Path: {file_path} | Type: {file_type}")
        
        if file_type == "pdf":
            text, meta = DocumentParserService._parse_pdf(file_path)
        elif file_type == "docx":
            text, meta = DocumentParserService._parse_docx(file_path)
        elif file_type in ["eml", "msg"]:
            text, meta = DocumentParserService._parse_eml(file_path)
        elif file_type in ["txt", "log", "csv"]:
            text, meta = DocumentParserService._parse_txt(file_path)
        else:
            raise ValueError(f"Unsupported file type: {file_type}")

        logger.info(f"========== [STAGE 2 - TEXT EXTRACTED] ==========")
        logger.info(f"Extracted Text Length: {len(text)} characters")
        logger.info(f"Extracted Text Preview:\n{text[:300]}...")
        logger.info(f"==================================================")
        return text, meta

    @staticmethod
    def _parse_pdf(file_path: str) -> Tuple[str, Dict[str, Any]]:
        extracted_text = []
        page_count = 0
        
        try:
            with pdfplumber.open(file_path) as pdf:
                page_count = len(pdf.pages)
                for i, page in enumerate(pdf.pages):
                    text = page.extract_text()
                    if text:
                        extracted_text.append(f"--- Page {i+1} ---\n{text}")
            
            full_text = "\n\n".join(extracted_text)
            if not full_text.strip():
                logger.warning("pdfplumber returned empty text, trying PyPDF fallback...")
                reader = PdfReader(file_path)
                page_count = len(reader.pages)
                full_text = "\n\n".join([page.extract_text() or "" for page in reader.pages])
                
            metadata = {
                "page_count": page_count,
                "parser": "pdfplumber/pypdf"
            }
            return full_text.strip(), metadata
        except Exception as e:
            logger.error(f"Error parsing PDF {file_path}: {str(e)}")
            raise e

    @staticmethod
    def _parse_docx(file_path: str) -> Tuple[str, Dict[str, Any]]:
        try:
            doc = docx.Document(file_path)
            paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
            full_text = "\n".join(paragraphs)
            metadata = {
                "paragraph_count": len(paragraphs),
                "parser": "python-docx"
            }
            return full_text.strip(), metadata
        except Exception as e:
            logger.error(f"Error parsing DOCX {file_path}: {str(e)}")
            raise e

    @staticmethod
    def _parse_eml(file_path: str) -> Tuple[str, Dict[str, Any]]:
        try:
            with open(file_path, "rb") as f:
                try:
                    msg = email.message_from_binary_file(f, policy=policy.default)
                except Exception as e:
                    logger.warning(f"Failed to parse email with policy.default, trying basic parser: {str(e)}")
                    f.seek(0)
                    msg = email.message_from_binary_file(f, policy=policy.compat32)
            
            sender = msg.get("from", "")
            subject = msg.get("subject", "")
            date = msg.get("date", "")
            
            body = ""
            if msg.is_multipart():
                for part in msg.walk():
                    if part.get_content_type() == "text/plain":
                        try:
                            body += part.get_payload(decode=True).decode(part.get_content_charset() or "utf-8", errors="replace")
                        except Exception as e:
                            logger.warning(f"Failed to decode email part: {str(e)}")
            else:
                try:
                    body = msg.get_payload(decode=True).decode(msg.get_content_charset() or "utf-8", errors="replace")
                except Exception as e:
                    logger.warning(f"Failed to decode email body: {str(e)}")
                    body = msg.get_payload()
            
            full_text = f"Subject: {subject}\nFrom: {sender}\nDate: {date}\n\n{body}"
            metadata = {
                "sender": str(sender),
                "subject": str(subject),
                "date": str(date),
                "parser": "email.policy.default"
            }
            return full_text.strip(), metadata
        except Exception as e:
            logger.error(f"Error parsing EML {file_path}: {str(e)}")
            raise e

    @staticmethod
    def _parse_txt(file_path: str) -> Tuple[str, Dict[str, Any]]:
        try:
            try:
                with open(file_path, "r", encoding="utf-8") as f:
                    text = f.read()
            except UnicodeDecodeError:
                logger.warning(f"UTF-8 decode failed for {file_path}, trying latin-1")
                with open(file_path, "r", encoding="latin-1") as f:
                    text = f.read()
            metadata = {
                "char_count": len(text),
                "parser": "utf-8/latin-1"
            }
            return text.strip(), metadata
        except Exception as e:
            logger.error(f"Error parsing TXT {file_path}: {str(e)}")
            raise e
