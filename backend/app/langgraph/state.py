from typing import TypedDict, Optional, Dict, Any, List


class ComplaintGraphState(TypedDict):
    session_id: str
    user_input: str
    complaint_id: Optional[str]
    document_id: Optional[str]
    document_text: Optional[str]
    
    # LLM Provider & Model Selection
    provider: Optional[str]      # ollama, lmstudio, groq, offline
    model_name: Optional[str]    # llama3, gemma2-9b-it, etc.
    api_key: Optional[str]       # Custom Groq or OpenAI API Key
    
    # Conversation history for multi-turn context
    conversation_history: Optional[List[Dict[str, str]]]

    # Intent
    intent: Optional[str]        # GREETING, LOG_COMPLAINT, EDIT_COMPLAINT, QUERY_COMPLAINT, DOCUMENT_UPLOAD, GENERAL_CHAT

    # Extracted data
    extracted_fields: Optional[Dict[str, Any]]
    schema_errors: Optional[List[str]]
    is_valid: bool
    
    # Risk Assessment
    risk_assessment: Optional[Dict[str, Any]]
    
    # AI Advanced Intelligence
    capa_recommendation: Optional[str]
    root_cause_analysis: Optional[str]
    duplicate_info: Optional[Dict[str, Any]]
    confidence_score: float
    
    # Execution status & Outputs
    database_record_id: Optional[str]
    assistant_message: str
    retry_count: int
