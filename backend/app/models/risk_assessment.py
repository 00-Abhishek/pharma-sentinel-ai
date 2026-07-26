import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, Float, Boolean, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base


class RiskAssessment(Base):
    __tablename__ = "risk_assessments"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    complaint_id = Column(String(36), ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    
    patient_safety_risk = Column(String(50), nullable=False)  # CRITICAL, HIGH, MEDIUM, LOW
    fda_reportable = Column(Boolean, default=False)
    far_required = Column(Boolean, default=False)  # Field Alert Report
    mdr_required = Column(Boolean, default=False)  # Medical Device/Adverse Event Report
    
    overall_risk_score = Column(Float, default=0.0)  # 0 to 100 scale
    hazard_description = Column(Text, nullable=True)
    severity_reasoning = Column(Text, nullable=False)
    regulatory_impact = Column(Text, nullable=True)
    containment_plan = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    complaint = relationship("Complaint", back_populates="risk_assessment")
