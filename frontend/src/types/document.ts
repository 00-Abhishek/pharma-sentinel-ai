export interface UploadedDocument {
  id: string;
  complaint_id?: string;
  filename: string;
  original_filename: string;
  file_type: string;
  file_size_bytes: number;
  extracted_text?: string;
  extracted_metadata?: {
    langgraph_extraction?: Record<string, any>;
    risk_assessment?: Record<string, any>;
    [key: string]: any;
  };
  uploaded_at: string;
}
