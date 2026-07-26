import uuid
import enum
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, Enum, ForeignKey, Float, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base


class ComplaintStatus(str, enum.Enum):
    NEW = "NEW"
    UNDER_INVESTIGATION = "UNDER_INVESTIGATION"
    PENDING_RISK_ASSESSMENT = "PENDING_RISK_ASSESSMENT"
    CAPA_REQUIRED = "CAPA_REQUIRED"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"


class PriorityLevel(str, enum.Enum):
    P1_CRITICAL = "P1_CRITICAL"
    P2_HIGH = "P2_HIGH"
    P3_MEDIUM = "P3_MEDIUM"
    P4_LOW = "P4_LOW"


class SeverityLevel(str, enum.Enum):
    CRITICAL = "CRITICAL"
    MAJOR = "MAJOR"
    MINOR = "MINOR"


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    tracking_number = Column(String(50), unique=True, nullable=False, index=True)
    
    # Customer / Reporter Info
    customer_name = Column(String(255), nullable=True)
    customer_contact = Column(String(255), nullable=True)
    customer_type = Column(String(100), nullable=True)  # Hospital, Pharmacy, Patient, Distributor
    
    # Product Details
    product_name = Column(String(255), nullable=False, index=True)
    ndc_number = Column(String(50), nullable=True)
    batch_number = Column(String(100), nullable=False, index=True)
    manufacturing_site = Column(String(255), nullable=True)
    dosage_form = Column(String(100), nullable=True)
    expiration_date = Column(String(50), nullable=True)
    
    # Event & Defect Details
    event_date = Column(DateTime, nullable=True)
    defect_category = Column(String(100), nullable=False, index=True)  # Contamination, Dissolution, Labeling, Packaging, Subpotent
    description = Column(Text, nullable=False)
    
    # Classification & Status
    status = Column(String(50), default=ComplaintStatus.NEW.value, index=True)
    priority = Column(String(50), default=PriorityLevel.P3_MEDIUM.value, index=True)
    severity = Column(String(50), default=SeverityLevel.MAJOR.value, index=True)
    
    # AI Analysis & Intelligence
    confidence_score = Column(Float, default=0.0)
    ai_summary = Column(Text, nullable=True)
    recommended_action = Column(Text, nullable=True)
    capa_recommendation = Column(Text, nullable=True)
    root_cause_analysis = Column(Text, nullable=True)
    duplicate_of_id = Column(String(36), nullable=True)
    similarity_score = Column(Float, nullable=True)
    
    # Metadata & Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    risk_assessment = relationship("RiskAssessment", back_populates="complaint", uselist=False, cascade="all, delete-orphan")
    documents = relationship("UploadedDocument", back_populates="complaint", cascade="all, delete-orphan")
