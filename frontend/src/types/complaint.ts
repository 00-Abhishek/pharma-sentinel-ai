import { RiskAssessment } from './risk';

export type ComplaintStatus = 'NEW' | 'UNDER_INVESTIGATION' | 'PENDING_RISK_ASSESSMENT' | 'CAPA_REQUIRED' | 'RESOLVED' | 'CLOSED';
export type PriorityLevel = 'P1_CRITICAL' | 'P2_HIGH' | 'P3_MEDIUM' | 'P4_LOW';
export type SeverityLevel = 'CRITICAL' | 'MAJOR' | 'MINOR';

export interface Complaint {
  id: string;
  tracking_number: string;
  customer_name?: string;
  customer_contact?: string;
  customer_type?: string;
  complaint_source?: string;
  
  product_name: string;
  product_strength?: string;
  ndc_number?: string;
  batch_number: string;
  manufacturing_site?: string;
  dosage_form?: string;
  manufacturing_date?: string;
  expiration_date?: string;
  quantity_affected?: string;
  
  event_date?: string;
  defect_category: string;
  description: string;
  
  status: ComplaintStatus | string;
  priority: PriorityLevel | string;
  severity: SeverityLevel | string;
  
  confidence_score: number;
  ai_summary?: string;
  recommended_action?: string;
  capa_recommendation?: string;
  root_cause_analysis?: string;
  duplicate_of_id?: string;
  similarity_score?: number;
  
  created_at: string;
  updated_at: string;
  
  risk_assessment?: RiskAssessment;
}

export interface ComplaintFormData {
  customer_name?: string;
  customer_contact?: string;
  customer_type?: string;
  complaint_source?: string;
  product_name: string;
  product_strength?: string;
  ndc_number?: string;
  batch_number: string;
  manufacturing_site?: string;
  dosage_form?: string;
  manufacturing_date?: string;
  expiration_date?: string;
  quantity_affected?: string;
  event_date?: string;
  defect_category: string;
  description: string;
  status?: string;
  priority?: string;
  severity?: string;
  recommended_action?: string;
}

export interface ComplaintPaginatedResponse {
  items: Complaint[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}
