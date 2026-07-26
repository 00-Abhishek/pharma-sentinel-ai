from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.chat import ChatMessageRequest, ChatMessageResponse, ModelOption
from app.models.conversation import ConversationHistory
from app.repositories.document_repository import ConversationRepository, DocumentRepository
from app.langgraph.graph import complaint_graph
from app.services.complaint_service import ComplaintService
from app.services.local_llm_service import LocalLLMDetectorService

router = APIRouter()


@router.get("/models", response_model=List[ModelOption])
async def get_available_models():
    """Detects and returns all available local on-device (Ollama/LM Studio) and cloud models."""
    return await LocalLLMDetectorService.detect_available_models()


@router.get("/history/{session_id}")
def get_chat_history(session_id: str, db: Session = Depends(get_db)):
    """Fetch complete conversation history for a given session ID in chronological order."""
    conv_repo = ConversationRepository(db)
    history = conv_repo.get_session_history(session_id)
    return [
        {
            "id": item.id,
            "session_id": item.session_id,
            "role": item.role,
            "content": item.content,
            "metadata_json": item.metadata_json,
            "created_at": item.created_at.isoformat() if item.created_at else None
        }
        for item in history
    ]


@router.delete("/history/{session_id}")
def clear_chat_history(session_id: str, db: Session = Depends(get_db)):
    """Clear conversation history for a given session ID."""
    db.query(ConversationHistory).filter(ConversationHistory.session_id == session_id).delete()
    db.commit()
    return {"status": "success", "message": f"Cleared history for session {session_id}"}


@router.post("", response_model=ChatMessageResponse)
def chat_copilot(
    payload: ChatMessageRequest,
    db: Session = Depends(get_db)
):
    conv_repo = ConversationRepository(db)
    doc_repo = DocumentRepository(db)
    
    # Save user message
    user_msg = ConversationHistory(
        session_id=payload.session_id,
        role="user",
        content=payload.message,
        metadata_json={
            "complaint_id": payload.complaint_id,
            "document_id": payload.document_id,
            "provider": payload.provider,
            "model_name": payload.model_name
        }
    )
    conv_repo.create(user_msg)
    
    # Fetch optional document text and pre-extracted fields
    doc_text = None
    pre_extracted_fields = None
    if payload.document_id:
        doc = doc_repo.get_by_id(payload.document_id)
        if doc:
            doc_text = doc.extracted_text
            meta = doc.extracted_metadata or {}
            pre_extracted_fields = meta.get("langgraph_extraction") or None

    # Load conversation history for multi-turn context
    session_history = conv_repo.get_session_history(payload.session_id, limit=20)
    history_for_graph = [
        {"role": h.role, "content": h.content}
        for h in session_history
    ]

    # Execute LangGraph Workflow with selected LLM
    graph_input = {
        "session_id": payload.session_id,
        "user_input": payload.message,
        "complaint_id": payload.complaint_id,
        "document_id": payload.document_id,
        "document_text": doc_text,                   # Full PDF text passed to LLM context
        "extracted_fields": pre_extracted_fields,    # Extracted metadata fields
        "provider": payload.provider,
        "model_name": payload.model_name,
        "api_key": payload.api_key,
        "conversation_history": history_for_graph,
        "retry_count": 0
    }

    
    graph_output = complaint_graph.invoke(graph_input)
    
    assistant_msg_text = graph_output.get("assistant_message", "I have processed your request.")
    extracted = graph_output.get("extracted_fields")
    risk = graph_output.get("risk_assessment")
    
    # Save assistant message
    asst_msg = ConversationHistory(
        session_id=payload.session_id,
        role="assistant",
        content=assistant_msg_text,
        metadata_json={
            "intent": graph_output.get("intent"),
            "risk_assessment": risk,
            "provider": payload.provider,
            "model_name": payload.model_name,
            "extracted_fields": extracted
        }
    )
    conv_repo.create(asst_msg)

    complaint_obj = None
    if payload.complaint_id:
        complaint_obj = ComplaintService(db).get_complaint(payload.complaint_id)

    return {
        "session_id": payload.session_id,
        "assistant_message": assistant_msg_text,
        "intent": graph_output.get("intent"),
        "extracted_complaint": extracted,
        "complaint": complaint_obj,
        "risk_assessment": risk,
        "confidence_score": graph_output.get("confidence_score", 0.95)
    }
