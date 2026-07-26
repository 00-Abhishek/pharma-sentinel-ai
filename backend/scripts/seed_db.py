import sys
import os
import datetime

# Add root directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import SessionLocal, init_db
from app.models.complaint import Complaint, ComplaintStatus, PriorityLevel, SeverityLevel
from app.models.risk_assessment import RiskAssessment
from app.models.audit import AuditLog

SAMPLE_COMPLAINTS = [
    {
        "tracking_number": "CMP-20260720-001",
        "customer_name": "St. Jude Memorial Hospital Pharmacy",
        "customer_contact": "Dr. Sarah Jenkins, Director of Pharmacy",
        "customer_type": "Hospital",
        "product_name": "Ciprofloxacin IV Infusion 400mg/200mL",
        "ndc_number": "00409-4765-02",
        "batch_number": "BATCH-CIPRO-8842",
        "manufacturing_site": "Raleigh Sterile Injectable Facility - Line 3",
        "dosage_form": "Injectable Solution",
        "expiration_date": "2027-11-30",
        "event_date": datetime.datetime.utcnow() - datetime.timedelta(days=5),
        "defect_category": "Contamination / Particulate Matter",
        "description": "Hospital clinical staff observed translucent floating particulate matter in 3 unopened IV bags prior to patient administration.",
        "status": ComplaintStatus.CAPA_REQUIRED.value,
        "priority": PriorityLevel.P1_CRITICAL.value,
        "severity": SeverityLevel.CRITICAL.value,
        "confidence_score": 0.98,
        "ai_summary": "Critical particulate contamination reported in Ciprofloxacin IV Infusion 400mg/200mL (Batch BATCH-CIPRO-8842).",
        "recommended_action": "Quarantine remaining lot inventory. Initiate 24-hour FDA Field Alert Report (FAR).",
        "capa_recommendation": "1. Immediate quarantine of lot BATCH-CIPRO-8842.\n2. Perform SEM/EDX elemental analysis on particulate.\n3. Inspect Filling Line 3 peristaltic pump tubing integrity.",
        "root_cause_analysis": "Polymer tubing degradation during extended sterilization cycle.",
        "patient_safety_risk": "CRITICAL",
        "fda_reportable": True,
        "far_required": True,
        "mdr_required": True,
        "overall_risk_score": 96.0,
        "severity_reasoning": "High patient safety hazard: Injectable particulate matter risks pulmonary embolism or systemic inflammatory response under FDA 21 CFR 211.160.",
        "containment_plan": "Issue nationwide voluntary quarantine for lot BATCH-CIPRO-8842."
    },
    {
        "tracking_number": "CMP-20260722-002",
        "customer_name": "CVS Pharmacy Distributing Center #4",
        "customer_contact": "Mark Stevens, Quality Assurance Lead",
        "customer_type": "Distributor",
        "product_name": "Atorvastatin Calcium Tablets 20mg",
        "ndc_number": "00071-0155-23",
        "batch_number": "BATCH-ATOR-9910",
        "manufacturing_site": "Solid Oral Dosage Plant - Hyderabad",
        "dosage_form": "Oral Tablet",
        "expiration_date": "2028-04-15",
        "event_date": datetime.datetime.utcnow() - datetime.timedelta(days=3),
        "defect_category": "Dissolution Failure / Subpotency",
        "description": "Routine QC testing at receiving warehouse flagged out-of-specification (OOS) dissolution rate at Stage 1 testing (Q < 75% at 30 min).",
        "status": ComplaintStatus.UNDER_INVESTIGATION.value,
        "priority": PriorityLevel.P2_HIGH.value,
        "severity": SeverityLevel.MAJOR.value,
        "confidence_score": 0.92,
        "ai_summary": "Major dissolution rate failure at S1 testing for Atorvastatin 20mg (Batch BATCH-ATOR-9910).",
        "recommended_action": "Hold batch receiving at distribution centers. Re-test retain samples at manufacturing site.",
        "capa_recommendation": "1. Perform Stage 2 (S2) dissolution testing on 12 additional units.\n2. Audit raw material disintegrant vendor Certificate of Analysis (CoA).",
        "root_cause_analysis": "Inconsistent lubrication blending time resulting in hydrophobic film over-coating.",
        "patient_safety_risk": "HIGH",
        "fda_reportable": True,
        "far_required": False,
        "mdr_required": False,
        "overall_risk_score": 78.0,
        "severity_reasoning": "Sub-optimal bioavailability risking therapeutic failure in hyperlipidemia management.",
        "containment_plan": "Place distribution hold on BATCH-ATOR-9910."
    },
    {
        "tracking_number": "CMP-20260724-003",
        "customer_name": "Walgreens Specialty Pharmacy #12",
        "customer_contact": "Rachel Vance, PharmD",
        "customer_type": "Pharmacy",
        "product_name": "Insulin Glargine Pen Injectable 100 U/mL",
        "ndc_number": "00088-2220-33",
        "batch_number": "BATCH-INS-3321",
        "manufacturing_site": "Frankfurt Biologics Assembly Line",
        "dosage_form": "Pre-filled Pen",
        "expiration_date": "2026-12-31",
        "event_date": datetime.datetime.utcnow() - datetime.timedelta(days=1),
        "defect_category": "Packaging / Container Integrity",
        "description": "Customer reported 2 pre-filled pens in a 5-pack carton had broken glass cartridges inside the pen housing upon opening.",
        "status": ComplaintStatus.NEW.value,
        "priority": PriorityLevel.P2_HIGH.value,
        "severity": SeverityLevel.MAJOR.value,
        "confidence_score": 0.94,
        "ai_summary": "Broken internal glass cartridge in Insulin Glargine pre-filled pens (Batch BATCH-INS-3321).",
        "recommended_action": "Inspect retain units from same carton lot for mechanical shock damage.",
        "capa_recommendation": "1. Review drop test compliance during automated pen assembly.\n2. Inspect shipping container shock sensors.",
        "root_cause_analysis": "Excessive insertion torque on automated pen assembly workstation 4.",
        "patient_safety_risk": "HIGH",
        "fda_reportable": False,
        "far_required": False,
        "mdr_required": False,
        "overall_risk_score": 72.0,
        "severity_reasoning": "Risk of glass exposure or inability to deliver insulin dose.",
        "containment_plan": "Inspect warehouse retain samples for cartridge fracture."
    }
]


def seed():
    init_db()
    db = SessionLocal()
    try:
        existing = db.query(Complaint).first()
        if existing:
            print("Database already contains seed data. Skipping seeding.")
            return

        print("Seeding sample pharmaceutical complaints...")
        for data in SAMPLE_COMPLAINTS:
            c = Complaint(
                tracking_number=data["tracking_number"],
                customer_name=data["customer_name"],
                customer_contact=data["customer_contact"],
                customer_type=data["customer_type"],
                product_name=data["product_name"],
                ndc_number=data["ndc_number"],
                batch_number=data["batch_number"],
                manufacturing_site=data["manufacturing_site"],
                dosage_form=data["dosage_form"],
                expiration_date=data["expiration_date"],
                event_date=data["event_date"],
                defect_category=data["defect_category"],
                description=data["description"],
                status=data["status"],
                priority=data["priority"],
                severity=data["severity"],
                confidence_score=data["confidence_score"],
                ai_summary=data["ai_summary"],
                recommended_action=data["recommended_action"],
                capa_recommendation=data["capa_recommendation"],
                root_cause_analysis=data["root_cause_analysis"]
            )
            db.add(c)
            db.flush()

            r = RiskAssessment(
                complaint_id=c.id,
                patient_safety_risk=data["patient_safety_risk"],
                fda_reportable=data["fda_reportable"],
                far_required=data["far_required"],
                mdr_required=data["mdr_required"],
                overall_risk_score=data["overall_risk_score"],
                hazard_description=f"Category: {data['defect_category']}",
                severity_reasoning=data["severity_reasoning"],
                regulatory_impact="FDA 21 CFR Part 211 / GMP Regulatory Guidelines evaluated.",
                containment_plan=data["containment_plan"]
            )
            db.add(r)

            a = AuditLog(
                entity_type="COMPLAINT",
                entity_id=c.id,
                action="SEED",
                performed_by="SYSTEM_SEED_SCRIPT",
                changes_json={"tracking_number": c.tracking_number}
            )
            db.add(a)

        db.commit()
        print("Successfully seeded 3 pharmaceutical complaints with FDA risk assessments!")
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
