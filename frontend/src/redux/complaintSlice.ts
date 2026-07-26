import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Complaint, ComplaintFormData } from '../types/complaint';
import { complaintApi } from '../services/complaintApi';

interface ComplaintState {
  complaints: Complaint[];
  activeComplaint: Complaint | null;
  draftFormData: Partial<ComplaintFormData>;
  total: number;
  page: number;
  pageSize: number;
  pages: number;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  toastMessage: string | null;
}

const initialState: ComplaintState = {
  complaints: [],
  activeComplaint: null,
  draftFormData: {
    product_name: '',
    batch_number: '',
    defect_category: 'Contamination / Particulate Matter',
    description: '',
    customer_type: 'Pharmacy',
  },
  total: 0,
  page: 1,
  pageSize: 10,
  pages: 1,
  isLoading: false,
  isSaving: false,
  error: null,
  toastMessage: null,
};

export const fetchComplaints = createAsyncThunk(
  'complaints/fetchComplaints',
  async (params: any | undefined) => {
    return await complaintApi.getComplaints(params);
  }
);

export const createComplaint = createAsyncThunk(
  'complaints/createComplaint',
  async (data: ComplaintFormData) => {
    return await complaintApi.createComplaint(data);
  }
);

export const updateComplaint = createAsyncThunk(
  'complaints/updateComplaint',
  async ({ id, data }: { id: string; data: Partial<ComplaintFormData> }) => {
    return await complaintApi.updateComplaint(id, data);
  }
);

export const complaintSlice = createSlice({
  name: 'complaint',
  initialState,
  reducers: {
    setDraftFormData: (state, action: PayloadAction<Partial<ComplaintFormData>>) => {
      state.draftFormData = { ...state.draftFormData, ...action.payload };
    },
    resetDraftForm: (state) => {
      state.draftFormData = initialState.draftFormData;
    },
    setActiveComplaint: (state, action: PayloadAction<Complaint | null>) => {
      state.activeComplaint = action.payload;
    },
    setToastMessage: (state, action: PayloadAction<string | null>) => {
      state.toastMessage = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchComplaints.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchComplaints.fulfilled, (state, action) => {
        state.isLoading = false;
        state.complaints = action.payload.items;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pageSize = action.payload.page_size;
        state.pages = action.payload.pages;
      })
      .addCase(fetchComplaints.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Failed to fetch complaints';
      })
      .addCase(createComplaint.pending, (state) => {
        state.isSaving = true;
      })
      .addCase(createComplaint.fulfilled, (state, action) => {
        state.isSaving = false;
        state.complaints.unshift(action.payload);
        state.activeComplaint = action.payload;
        state.toastMessage = `Complaint ${action.payload.tracking_number} created successfully!`;
      })
      .addCase(createComplaint.rejected, (state, action) => {
        state.isSaving = false;
        state.error = action.error.message || 'Failed to create complaint';
      })
      .addCase(updateComplaint.fulfilled, (state, action) => {
        state.activeComplaint = action.payload;
        const idx = state.complaints.findIndex((c) => c.id === action.payload.id);
        if (idx !== -1) {
          state.complaints[idx] = action.payload;
        }
        state.toastMessage = `Complaint ${action.payload.tracking_number} updated!`;
      });
  },
});

export const { setDraftFormData, resetDraftForm, setActiveComplaint, setToastMessage, clearError } = complaintSlice.actions;
export default complaintSlice.reducer;
