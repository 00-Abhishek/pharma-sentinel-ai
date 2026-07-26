import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { UploadedDocument } from '../types/document';
import { uploadApi } from '../services/chatApi';
import { setDraftFormData } from './complaintSlice';

interface UploadState {
  uploading: boolean;
  progress: number;
  currentDocument: UploadedDocument | null;
  error: string | null;
}

const initialState: UploadState = {
  uploading: false,
  progress: 0,
  currentDocument: null,
  error: null,
};

export const uploadDocumentFile = createAsyncThunk(
  'upload/uploadFile',
  async ({ file, complaintId }: { file: File; complaintId?: string }, { dispatch }) => {
    const doc = await uploadApi.uploadFile(file, complaintId);
    const langgraphExtraction = doc.extracted_metadata?.langgraph_extraction;
    if (langgraphExtraction && typeof langgraphExtraction === 'object') {
      console.log('========== [STAGE 6 - REDUX UPDATE] ==========', langgraphExtraction);
      dispatch(setDraftFormData(langgraphExtraction));
    }
    return doc;
  }
);

export const uploadSlice = createSlice({
  name: 'upload',
  initialState,
  reducers: {
    setProgress: (state, action: PayloadAction<number>) => {
      state.progress = action.payload;
    },
    resetUpload: (state) => {
      state.uploading = false;
      state.progress = 0;
      state.currentDocument = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(uploadDocumentFile.pending, (state) => {
        state.uploading = true;
        state.progress = 25;
        state.error = null;
      })
      .addCase(uploadDocumentFile.fulfilled, (state, action) => {
        state.uploading = false;
        state.progress = 100;
        state.currentDocument = action.payload;
      })
      .addCase(uploadDocumentFile.rejected, (state, action) => {
        state.uploading = false;
        state.progress = 0;
        state.error = action.error.message || 'File upload failed.';
      });
  },
});

export const { setProgress, resetUpload } = uploadSlice.actions;
export default uploadSlice.reducer;
