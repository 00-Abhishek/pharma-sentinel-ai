from typing import Optional, List, Tuple
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, desc, asc
from app.models.complaint import Complaint
from app.models.risk_assessment import RiskAssessment
from app.repositories.base import BaseRepository


class ComplaintRepository(BaseRepository[Complaint]):
    def __init__(self, db: Session):
        super().__init__(Complaint, db)

    def get_by_id_with_relations(self, complaint_id: str) -> Optional[Complaint]:
        return (
            self.db.query(Complaint)
            .options(
                joinedload(Complaint.risk_assessment),
                joinedload(Complaint.documents)
            )
            .filter(Complaint.id == complaint_id)
            .first()
        )

    def get_by_tracking_number(self, tracking_number: str) -> Optional[Complaint]:
        return self.db.query(Complaint).filter(Complaint.tracking_number == tracking_number).first()

    def get_paginated(
        self,
        skip: int = 0,
        limit: int = 10,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        priority: Optional[str] = None,
        product_name: Optional[str] = None,
        defect_category: Optional[str] = None,
        search_query: Optional[str] = None,
        sort_by: str = "created_at",
        sort_order: str = "desc"
    ) -> Tuple[List[Complaint], int]:
        query = self.db.query(Complaint).options(joinedload(Complaint.risk_assessment))

        # Filtering
        if status:
            query = query.filter(Complaint.status == status)
        if severity:
            query = query.filter(Complaint.severity == severity)
        if priority:
            query = query.filter(Complaint.priority == priority)
        if product_name:
            query = query.filter(Complaint.product_name.ilike(f"%{product_name}%"))
        if defect_category:
            query = query.filter(Complaint.defect_category == defect_category)

        # Search Query across product, batch, customer, description, tracking_number
        if search_query:
            pattern = f"%{search_query}%"
            query = query.filter(
                or_(
                    Complaint.tracking_number.ilike(pattern),
                    Complaint.product_name.ilike(pattern),
                    Complaint.batch_number.ilike(pattern),
                    Complaint.customer_name.ilike(pattern),
                    Complaint.description.ilike(pattern),
                    Complaint.defect_category.ilike(pattern)
                )
            )

        total = query.count()

        # Sorting
        sort_column = getattr(Complaint, sort_by, Complaint.created_at)
        if sort_order.lower() == "desc":
            query = query.order_by(desc(sort_column))
        else:
            query = query.order_by(asc(sort_column))

        items = query.offset(skip).limit(limit).all()
        return items, total

    def find_potential_duplicates(self, batch_number: str, product_name: str, current_id: Optional[str] = None) -> List[Complaint]:
        query = self.db.query(Complaint).filter(
            Complaint.batch_number == batch_number,
            Complaint.product_name == product_name
        )
        if current_id:
            query = query.filter(Complaint.id != current_id)
        return query.all()
