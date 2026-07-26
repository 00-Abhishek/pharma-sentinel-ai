from datetime import datetime
from typing import Optional, Dict, Any, List
from pydantic import BaseModel, ConfigDict


class AuditLogResponse(BaseModel):
    id: str
    entity_type: str
    entity_id: str
    action: str
    performed_by: str
    changes_json: Optional[Dict[str, Any]] = None
    timestamp: datetime

    model_config = ConfigDict(from_attributes=True)


class AnalyticsSummaryResponse(BaseModel):
    total_complaints: int
    new_complaints: int
    under_investigation: int
    capa_required: int
    resolved_complaints: int
    critical_severity_count: int
    major_severity_count: int
    minor_severity_count: int
    fda_reportable_count: int
    average_resolution_days: float
    top_defect_categories: List[Dict[str, Any]]
