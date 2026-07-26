from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel, ConfigDict


class DocumentUploadResponse(BaseModel):
    id: str
    complaint_id: Optional[str] = None
    filename: str
    original_filename: str
    file_type: str
    file_size_bytes: int
    extracted_text: Optional[str] = None
    extracted_metadata: Optional[Dict[str, Any]] = None
    uploaded_at: datetime

    model_config = ConfigDict(from_attributes=True)
