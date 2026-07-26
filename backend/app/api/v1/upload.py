import os
import uuid
import hashlib
from typing import Optional
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.config import settings
from app.core.logging import logger
from app.schemas.document import DocumentUploadResponse
from app.models.document import UploadedDocument
from app.repositories.document_repository import DocumentRepository
from app.services.document_parser import DocumentParserService
from app.langgraph.graph import complaint_graph
from app.services.audit_service import AuditService

router = APIRouter()


@router.post("", response_model=DocumentUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    complaint_id: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    # Validate file size & extension
    ext = os.path.splitext(file.filename)[1].lower().strip(".")
    if ext not in ["pdf", "docx", "txt", "eml", "msg"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format '.{ext}'. Allowed: pdf, docx, txt, eml."
        )

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    unique_filename = f"{uuid.uuid4()}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)

    content = await file.read()
    if len(content) > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File exceeds maximum size of {settings.MAX_FILE_SIZE_MB}MB."
        )

    with open(file_path, "wb") as f:
        f.write(content)

    checksum = hashlib.sha256(content).hexdigest()

    # Extract text & metadata
    try:
        extracted_text, metadata = DocumentParserService.parse_file(file_path, ext)
    except Exception as e:
        logger.error(f"Extraction error: {str(e)}")
        extracted_text = f"Error extracting document text: {str(e)}"
        metadata = {"error": str(e)}

    # Save UploadedDocument record
    doc_repo = DocumentRepository(db)
    doc_record = UploadedDocument(
        complaint_id=complaint_id,
        filename=unique_filename,
        original_filename=file.filename,
        file_path=file_path,
        file_type=ext,
        file_size_bytes=len(content),
        checksum=checksum,
        extracted_text=extracted_text,
        extracted_metadata=metadata
    )
    saved = doc_repo.create(doc_record)

    # Run through LangGraph for structured complaint extraction
    graph_input = {
        "session_id": str(uuid.uuid4()),
        "user_input": f"Extract details from document {file.filename}",
        "document_text": extracted_text,
        "conversation_history": [],
        "retry_count": 0
    }
    graph_output = complaint_graph.invoke(graph_input)
    saved.extracted_metadata = {
        **(metadata or {}),
        "langgraph_extraction": graph_output.get("extracted_fields"),
        "risk_assessment": graph_output.get("risk_assessment")
    }
    db.commit()

    # Audit Log
    AuditService(db).log_action(
        entity_type="DOCUMENT",
        entity_id=saved.id,
        action="UPLOAD",
        changes={"filename": file.filename, "file_type": ext}
    )

    return saved
