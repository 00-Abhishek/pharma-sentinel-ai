from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict
from app.models.complaint import ComplaintStatus, PriorityLevel, SeverityLevel
from app.schemas.risk_assessment import RiskAssessmentResponse


class ComplaintBase(BaseModel):
    customer_name: Optional[str] = None
    customer_contact: Optional[str] = None
    customer_type: Optional[str] = "Pharmacy"
    
    product_name: str = Field(..., min_length=2)
    ndc_number: Optional[str] = None
    batch_number: str = Field(..., min_length=2)
    manufacturing_site: Optional[str] = None
    dosage_form: Optional[str] = None
    expiration_date: Optional[str] = None
    
    event_date: Optional[datetime] = None
    defect_category: str = Field(..., min_length=2)
    description: str = Field(..., min_length=5)
    
    status: Optional[str] = ComplaintStatus.NEW.value
    priority: Optional[str] = PriorityLevel.P3_MEDIUM.value
    severity: Optional[str] = SeverityLevel.MAJOR.value


class ComplaintCreate(ComplaintBase):
    tracking_number: Optional[str] = None


class ComplaintUpdate(BaseModel):
    customer_name: Optional[str] = None
    customer_contact: Optional[str] = None
    customer_type: Optional[str] = None
    
    product_name: Optional[str] = None
    ndc_number: Optional[str] = None
    batch_number: Optional[str] = None
    manufacturing_site: Optional[str] = None
    dosage_form: Optional[str] = None
    expiration_date: Optional[str] = None
    
    event_date: Optional[datetime] = None
    defect_category: Optional[str] = None
    description: Optional[str] = None
    
    status: Optional[str] = None
    priority: Optional[str] = None
    severity: Optional[str] = None
    
    ai_summary: Optional[str] = None
    recommended_action: Optional[str] = None
    capa_recommendation: Optional[str] = None
    root_cause_analysis: Optional[str] = None


class ComplaintResponse(ComplaintBase):
    id: str
    tracking_number: str
    confidence_score: float = 0.0
    ai_summary: Optional[str] = None
    recommended_action: Optional[str] = None
    capa_recommendation: Optional[str] = None
    root_cause_analysis: Optional[str] = None
    duplicate_of_id: Optional[str] = None
    similarity_score: Optional[float] = None
    
    created_at: datetime
    updated_at: datetime
    
    risk_assessment: Optional[RiskAssessmentResponse] = None

    model_config = ConfigDict(from_attributes=True)


class ComplaintPaginatedResponse(BaseModel):
    items: List[ComplaintResponse]
    total: int
    page: int
    page_size: int
    pages: int
