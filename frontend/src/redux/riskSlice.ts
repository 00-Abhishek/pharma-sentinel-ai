import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { RiskAssessment } from '../types/risk';

interface RiskState {
  activeRiskAssessment: RiskAssessment | null;
}

const initialState: RiskState = {
  activeRiskAssessment: null,
};

export const riskSlice = createSlice({
  name: 'risk',
  initialState,
  reducers: {
    setActiveRiskAssessment: (state, action: PayloadAction<RiskAssessment | null>) => {
      state.activeRiskAssessment = action.payload;
    },
  },
});

export const { setActiveRiskAssessment } = riskSlice.actions;
export default riskSlice.reducer;
