from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class RiskAssessmentBase(BaseModel):
    patient_safety_risk: str
    fda_reportable: bool = False
    far_required: bool = False
    mdr_required: bool = False
    overall_risk_score: float = 0.0
    hazard_description: Optional[str] = None
    severity_reasoning: str
    regulatory_impact: Optional[str] = None
    containment_plan: Optional[str] = None


class RiskAssessmentCreate(RiskAssessmentBase):
    complaint_id: str


class RiskAssessmentUpdate(BaseModel):
    patient_safety_risk: Optional[str] = None
    fda_reportable: Optional[bool] = None
    far_required: Optional[bool] = None
    mdr_required: Optional[bool] = None
    overall_risk_score: Optional[float] = None
    hazard_description: Optional[str] = None
    severity_reasoning: Optional[str] = None
    regulatory_impact: Optional[str] = None
    containment_plan: Optional[str] = None


class RiskAssessmentResponse(RiskAssessmentBase):
    id: str
    complaint_id: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
