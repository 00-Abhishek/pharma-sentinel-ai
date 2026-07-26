import { Complaint } from './complaint';
import { RiskAssessment } from './risk';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  timestamp: string;
  intent?: string;
  extracted_complaint?: Record<string, any>;
  risk_assessment?: RiskAssessment;
}

export interface ChatState {
  sessionId: string;
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
}
