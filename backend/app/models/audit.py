import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, JSON
from app.core.database import Base


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    entity_type = Column(String(50), nullable=False, index=True)  # COMPLAINT, RISK_ASSESSMENT, DOCUMENT, AI_WORKFLOW
    entity_id = Column(String(36), nullable=False, index=True)
    action = Column(String(50), nullable=False, index=True)  # CREATE, UPDATE, DELETE, RISK_EVALUATED, EXTRACTED
    performed_by = Column(String(100), default="SYSTEM_AGENT")
    changes_json = Column(JSON, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
