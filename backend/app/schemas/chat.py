from typing import Optional, Dict, Any, List
from pydantic import BaseModel
from app.schemas.complaint import ComplaintResponse


class ChatMessageRequest(BaseModel):
    session_id: str
    message: str
    complaint_id: Optional[str] = None
    document_id: Optional[str] = None
    provider: Optional[str] = None
    model_name: Optional[str] = None
    api_key: Optional[str] = None


class ChatMessageResponse(BaseModel):
    session_id: str
    assistant_message: str
    intent: Optional[str] = None
    extracted_complaint: Optional[Dict[str, Any]] = None
    complaint: Optional[ComplaintResponse] = None
    risk_assessment: Optional[Dict[str, Any]] = None
    confidence_score: float = 0.95


class ModelOption(BaseModel):
    id: str
    name: str
    provider: str
    model_name: str
    is_local: bool
