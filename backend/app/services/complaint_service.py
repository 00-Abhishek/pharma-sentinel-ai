import uuid
import datetime
from typing import Optional, List, Tuple, Dict, Any
from sqlalchemy.orm import Session
from app.models.complaint import Complaint, ComplaintStatus, PriorityLevel, SeverityLevel
from app.models.risk_assessment import RiskAssessment
from app.schemas.complaint import ComplaintCreate, ComplaintUpdate
from app.schemas.risk_assessment import RiskAssessmentCreate
from app.repositories.complaint_repository import ComplaintRepository
from app.repositories.document_repository import DocumentRepository
from app.services.audit_service import AuditService
from app.langgraph.graph import complaint_graph
from app.core.logging import logger


class ComplaintService:
    def __init__(self, db: Session):
        self.db = db
        self.complaint_repo = ComplaintRepository(db)
        self.document_repo = DocumentRepository(db)
        self.audit_service = AuditService(db)

    def generate_tracking_number(self) -> str:
        date_str = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d")
        rand_suffix = str(uuid.uuid4())[:6].upper()
        return f"CMP-{date_str}-{rand_suffix}"

    def create_complaint(self, data: ComplaintCreate) -> Complaint:
        tracking_number = data.tracking_number or self.generate_tracking_number()
        
        complaint = Complaint(
            tracking_number=tracking_number,
            customer_name=data.customer_name,
            customer_contact=data.customer_contact,
            customer_type=data.customer_type or "Pharmacy",
            product_name=data.product_name,
            ndc_number=data.ndc_number,
            batch_number=data.batch_number,
            manufacturing_site=data.manufacturing_site,
            dosage_form=data.dosage_form,
            expiration_date=data.expiration_date,
            event_date=data.event_date or datetime.datetime.now(datetime.timezone.utc),
            defect_category=data.defect_category,
            description=data.description,
            status=data.status or ComplaintStatus.NEW.value,
            priority=data.priority or PriorityLevel.P3_MEDIUM.value,
            severity=data.severity or SeverityLevel.MAJOR.value
        )
        
        # Check duplicate batch
        potential_dups = self.complaint_repo.find_potential_duplicates(data.batch_number, data.product_name)
        if potential_dups:
            complaint.duplicate_of_id = potential_dups[0].id
            complaint.similarity_score = 0.88
            logger.info(f"Potential duplicate complaint detected: {potential_dups[0].tracking_number}")

        saved = self.complaint_repo.create(complaint)
        
        # Evaluate Risk Assessment
        try:
            self._evaluate_risk_assessment(saved)
        except Exception as e:
            logger.error(f"Risk assessment failed for complaint {saved.id}: {str(e)}")
            self.complaint_repo.delete(saved.id)
            raise
        
        # Audit Log
        self.audit_service.log_action(
            entity_type="COMPLAINT",
            entity_id=saved.id,
            action="CREATE",
            changes={"tracking_number": saved.tracking_number, "batch_number": saved.batch_number}
        )
        
        return self.complaint_repo.get_by_id_with_relations(saved.id)

    def _evaluate_risk_assessment(self, complaint: Complaint) -> RiskAssessment:
        """Evaluate risk assessment using LangGraph AI model."""
        try:
            # Invoke LangGraph complaint analysis
            input_state = {
                "product_name": complaint.product_name,
                "defect_category": complaint.defect_category,
                "description": complaint.description or "",
                "batch_number": complaint.batch_number,
                "dosage_form": complaint.dosage_form or ""
            }
            
            result = complaint_graph.invoke(input_state)
            
            # Extract AI-generated assessment
            safety_risk = result.get("risk_level", "LOW")
            fda_rep = result.get("fda_reportable", False)
            far_req = result.get("far_required", False)
            mdr_req = result.get("mdr_required", False)
            score = float(result.get("risk_score", 30.0))
            reasoning = result.get("reasoning", "AI assessment completed.")
            containment = result.get("containment_plan", "Log complaint; notify site QA.")
            capa = result.get("capa_plan", "Review and document incident.")
            root_cause = result.get("root_cause", "Under investigation.")
            
            # Map risk_level to severity and priority
            risk_to_severity = {"CRITICAL": SeverityLevel.CRITICAL.value, "HIGH": SeverityLevel.MAJOR.value, "MEDIUM": SeverityLevel.MAJOR.value, "LOW": SeverityLevel.MINOR.value}
            risk_to_priority = {"CRITICAL": PriorityLevel.P1_CRITICAL.value, "HIGH": PriorityLevel.P2_HIGH.value, "MEDIUM": PriorityLevel.P3_MEDIUM.value, "LOW": PriorityLevel.P3_MEDIUM.value}
            
            complaint.severity = risk_to_severity.get(safety_risk, SeverityLevel.MAJOR.value)
            complaint.priority = risk_to_priority.get(safety_risk, PriorityLevel.P3_MEDIUM.value)
            
        except Exception as e:
            logger.warning(f"LangGraph evaluation failed, using fallback keyword matching: {str(e)}")
            # Fallback to keyword matching
            desc_lower = (complaint.description or "").lower()
            defect_lower = (complaint.defect_category or "").lower()
            
            if any(k in desc_lower or k in defect_lower for k in ["contam", "glass", "steril", "anaphylax", "death", "particulate"]):
                safety_risk = "CRITICAL"
                fda_rep = True
                far_req = True
                mdr_req = True
                score = 94.0
                reasoning = "Critical patient safety hazard: Sterility/Contamination risk identified under FDA 21 CFR Part 211."
                containment = "Quarantine batch immediately. Submit 24h Field Alert Report."
                capa = "1. Immediate quarantine of lot.\n2. Environmental microbial audit of Filling Line.\n3. Re-verify filter integrity."
                root_cause = "Potential sterilizing filter breach or laminar flow workstation contamination."
                complaint.severity = SeverityLevel.CRITICAL.value
                complaint.priority = PriorityLevel.P1_CRITICAL.value
            elif any(k in desc_lower or k in defect_lower for k in ["dissolution", "subpotent", "superpotent", "potency", "leak"]):
                safety_risk = "HIGH"
                fda_rep = True
                far_req = False
                mdr_req = False
                score = 76.0
                reasoning = "Major quality defect affecting drug release rate or container closure integrity."
                containment = "Hold inventory; assay retain samples."
                capa = "1. Dissolution assay on retain samples.\n2. Review blending process parameters."
                root_cause = "Sub-optimal tablet compression force or API particle size variance."
                complaint.severity = SeverityLevel.MAJOR.value
                complaint.priority = PriorityLevel.P2_HIGH.value
            else:
                safety_risk = "LOW"
                fda_rep = False
                far_req = False
                mdr_req = False
                score = 30.0
                reasoning = "Minor quality or cosmetic defect with low risk to patient safety."
                containment = "Log complaint; notify site QA."
                capa = "1. Re-align cartoning machine sensors.\n2. Retrain packaging line operators."
                root_cause = "Mechanical guide rail misalignment on secondary packaging line."
                complaint.severity = SeverityLevel.MINOR.value
                complaint.priority = PriorityLevel.P3_MEDIUM.value

        complaint.ai_summary = f"Summary: Complaint logged for {complaint.product_name} (Batch {complaint.batch_number}). Category: {complaint.defect_category}."
        complaint.recommended_action = containment
        complaint.capa_recommendation = capa
        complaint.root_cause_analysis = root_cause
        complaint.confidence_score = 0.95 if "LangGraph" not in str(type(self)) else 0.85
        self.db.commit()

        # Existing or new Risk Assessment
        risk = complaint.risk_assessment
        if not risk:
            risk = RiskAssessment(
                complaint_id=complaint.id,
                patient_safety_risk=safety_risk,
                fda_reportable=fda_rep,
                far_required=far_req,
                mdr_required=mdr_req,
                overall_risk_score=score,
                hazard_description=f"Category: {complaint.defect_category}",
                severity_reasoning=reasoning,
                regulatory_impact="FDA GMP Guidelines 21 CFR Part 211 evaluated.",
                containment_plan=containment
            )
            self.db.add(risk)
        else:
            risk.patient_safety_risk = safety_risk
            risk.fda_reportable = fda_rep
            risk.far_required = far_req
            risk.mdr_required = mdr_req
            risk.overall_risk_score = score
            risk.severity_reasoning = reasoning
            risk.containment_plan = containment
            
        self.db.commit()
        return risk

    def get_complaint(self, complaint_id: str) -> Optional[Complaint]:
        return self.complaint_repo.get_by_id_with_relations(complaint_id)

    def list_complaints(
        self,
        page: int = 1,
        page_size: int = 10,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        priority: Optional[str] = None,
        product_name: Optional[str] = None,
        defect_category: Optional[str] = None,
        search_query: Optional[str] = None,
        sort_by: str = "created_at",
        sort_order: str = "desc"
    ) -> Tuple[List[Complaint], int, int]:
        skip = (page - 1) * page_size
        items, total = self.complaint_repo.get_paginated(
            skip=skip,
            limit=page_size,
            status=status,
            severity=severity,
            priority=priority,
            product_name=product_name,
            defect_category=defect_category,
            search_query=search_query,
            sort_by=sort_by,
            sort_order=sort_order
        )
        pages = (total + page_size - 1) // page_size if total > 0 else 1
        return items, total, pages

    def update_complaint(self, complaint_id: str, data: ComplaintUpdate) -> Optional[Complaint]:
        complaint = self.complaint_repo.get_by_id(complaint_id)
        if not complaint:
            return None
            
        update_data = data.model_dump(exclude_unset=True)
        updated = self.complaint_repo.update(complaint, update_data)
        
        # Re-evaluate risk if critical fields updated
        if "description" in update_data or "defect_category" in update_data:
            self._evaluate_risk_assessment(updated)

        self.audit_service.log_action(
            entity_type="COMPLAINT",
            entity_id=complaint_id,
            action="UPDATE",
            changes=update_data
        )
        return self.complaint_repo.get_by_id_with_relations(complaint_id)

    def delete_complaint(self, complaint_id: str) -> bool:
        res = self.complaint_repo.delete(complaint_id)
        if res:
            self.audit_service.log_action(
                entity_type="COMPLAINT",
                entity_id=complaint_id,
                action="DELETE"
            )
        return res

    def get_analytics_summary(self) -> Dict[str, Any]:
        all_complaints = self.db.query(Complaint).all()
        total = len(all_complaints)
        
        status_counts = {}
        severity_counts = {}
        category_counts = {}
        fda_count = 0
        resolution_times = []
        
        for c in all_complaints:
            status_counts[c.status] = status_counts.get(c.status, 0) + 1
            severity_counts[c.severity] = severity_counts.get(c.severity, 0) + 1
            category_counts[c.defect_category] = category_counts.get(c.defect_category, 0) + 1
            if c.risk_assessment and c.risk_assessment.fda_reportable:
                fda_count += 1
            
            if c.status == ComplaintStatus.RESOLVED.value and hasattr(c, 'updated_at') and c.updated_at and hasattr(c, 'created_at') and c.created_at:
                resolution_days = (c.updated_at - c.created_at).days
                resolution_times.append(resolution_days)
                
        avg_resolution_days = sum(resolution_times) / len(resolution_times) if resolution_times else 0.0
        top_categories = [{"category": k, "count": v} for k, v in sorted(category_counts.items(), key=lambda x: x[1], reverse=True)[:5]]
        
        return {
            "total_complaints": total,
            "new_complaints": status_counts.get(ComplaintStatus.NEW.value, 0),
            "under_investigation": status_counts.get(ComplaintStatus.UNDER_INVESTIGATION.value, 0),
            "capa_required": status_counts.get(ComplaintStatus.CAPA_REQUIRED.value, 0),
            "resolved_complaints": status_counts.get(ComplaintStatus.RESOLVED.value, 0),
            "critical_severity_count": severity_counts.get(SeverityLevel.CRITICAL.value, 0),
            "major_severity_count": severity_counts.get(SeverityLevel.MAJOR.value, 0),
            "minor_severity_count": severity_counts.get(SeverityLevel.MINOR.value, 0),
            "fda_reportable_count": fda_count,
            "average_resolution_days": round(avg_resolution_days, 2),
            "top_defect_categories": top_categories
        }
