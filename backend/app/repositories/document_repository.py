from typing import Optional, List
from sqlalchemy.orm import Session
from app.models.document import UploadedDocument
from app.models.conversation import ConversationHistory
from app.models.audit import AuditLog
from app.repositories.base import BaseRepository


class DocumentRepository(BaseRepository[UploadedDocument]):
    def __init__(self, db: Session):
        super().__init__(UploadedDocument, db)

    def get_by_complaint_id(self, complaint_id: str) -> List[UploadedDocument]:
        return self.db.query(UploadedDocument).filter(UploadedDocument.complaint_id == complaint_id).all()


class ConversationRepository(BaseRepository[ConversationHistory]):
    def __init__(self, db: Session):
        super().__init__(ConversationHistory, db)

    def get_session_history(self, session_id: str, limit: int = 50) -> List[ConversationHistory]:
        return (
            self.db.query(ConversationHistory)
            .filter(ConversationHistory.session_id == session_id)
            .order_by(ConversationHistory.created_at.asc())
            .limit(limit)
            .all()
        )


class AuditRepository(BaseRepository[AuditLog]):
    def __init__(self, db: Session):
        super().__init__(AuditLog, db)

    def get_by_entity(self, entity_type: str, entity_id: str) -> List[AuditLog]:
        return (
            self.db.query(AuditLog)
            .filter(AuditLog.entity_type == entity_type, AuditLog.entity_id == entity_id)
            .order_by(AuditLog.timestamp.desc())
            .all()
        )
