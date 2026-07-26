import api from './api';
import { UploadedDocument } from '../types/document';

export interface ModelOption {
  id: string;
  name: string;
  provider: string;
  model_name: string;
  is_local: boolean;
}

export const chatApi = {
  getModels: async (): Promise<ModelOption[]> => {
    const res = await api.get('/chat/models');
    return res.data;
  },

  getHistory: async (sessionId: string) => {
    const res = await api.get(`/chat/history/${sessionId}`);
    return res.data;
  },

  clearHistory: async (sessionId: string) => {
    const res = await api.delete(`/chat/history/${sessionId}`);
    return res.data;
  },

  sendMessage: async (payload: {
    session_id: string;
    message: string;
    complaint_id?: string;
    document_id?: string;
    provider?: string;
    model_name?: string;
    api_key?: string;
  }) => {
    const res = await api.post('/chat', payload);
    return res.data;
  }
};

export const uploadApi = {
  uploadFile: async (file: File, complaintId?: string): Promise<UploadedDocument> => {
    const formData = new FormData();
    formData.append('file', file);
    if (complaintId) {
      formData.append('complaint_id', complaintId);
    }
    const res = await api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  }
};
