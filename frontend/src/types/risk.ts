export interface RiskAssessment {
  id: string;
  complaint_id: string;
  patient_safety_risk: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  fda_reportable: boolean;
  far_required: boolean;
  mdr_required: boolean;
  overall_risk_score: number;
  hazard_description?: string;
  severity_reasoning: string;
  regulatory_impact?: string;
  containment_plan?: string;
  created_at: string;
  updated_at: string;
}
