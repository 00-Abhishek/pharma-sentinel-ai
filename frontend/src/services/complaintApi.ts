import api from './api';
import { Complaint, ComplaintFormData, ComplaintPaginatedResponse } from '../types/complaint';

export const complaintApi = {
  getComplaints: async (params?: {
    page?: number;
    page_size?: number;
    status?: string;
    severity?: string;
    priority?: string;
    defect_category?: string;
    search_query?: string;
  }): Promise<ComplaintPaginatedResponse> => {
    const res = await api.get('/complaints', { params });
    return res.data;
  },

  getComplaintById: async (id: string): Promise<Complaint> => {
    const res = await api.get(`/complaints/${id}`);
    return res.data;
  },

  createComplaint: async (data: ComplaintFormData): Promise<Complaint> => {
    const res = await api.post('/complaints', data);
    return res.data;
  },

  updateComplaint: async (id: string, data: Partial<ComplaintFormData>): Promise<Complaint> => {
    const res = await api.put(`/complaints/${id}`, data);
    return res.data;
  },

  deleteComplaint: async (id: string): Promise<void> => {
    await api.delete(`/complaints/${id}`);
  },

  getAnalyticsSummary: async (): Promise<any> => {
    const res = await api.get('/analytics/summary');
    return res.data;
  }
};
