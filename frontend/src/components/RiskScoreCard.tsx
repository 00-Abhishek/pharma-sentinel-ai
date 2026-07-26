import React from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { RiskAssessment } from '../types/risk';

interface Props {
  risk?: RiskAssessment | null;
  severity?: string;
}

export const RiskScoreCard: React.FC<Props> = ({ risk, severity = 'MAJOR' }) => {
  const score = risk?.overall_risk_score ?? (severity === 'CRITICAL' ? 92.0 : severity === 'MAJOR' ? 75.0 : 30.0);
  const patientRisk = risk?.patient_safety_risk ?? (severity === 'CRITICAL' ? 'CRITICAL' : severity === 'MAJOR' ? 'HIGH' : 'LOW');

  const getScoreColor = () => {
    if (score >= 85) return 'text-rose-700 border-rose-200 bg-rose-50';
    if (score >= 60) return 'text-amber-700 border-amber-200 bg-amber-50';
    return 'text-emerald-700 border-emerald-200 bg-emerald-50';
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-blue-600" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 font-mono">FDA Patient Safety Risk Index</h3>
        </div>
        <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${getScoreColor()}`}>
          Score: {score.toFixed(1)} / 100
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-1">
        <div className="p-3 rounded-lg bg-white border border-slate-200 shadow-sm">
          <span className="text-[10px] text-slate-400 uppercase font-mono">Safety Risk Tier</span>
          <p className={`text-sm font-extrabold ${patientRisk === 'CRITICAL' ? 'text-rose-600' : patientRisk === 'HIGH' ? 'text-amber-600' : 'text-emerald-600'}`}>
            {patientRisk}
          </p>
        </div>

        <div className="p-3 rounded-lg bg-white border border-slate-200 shadow-sm">
          <span className="text-[10px] text-slate-400 uppercase font-mono">FDA Reportability</span>
          <div className="flex items-center gap-2 mt-0.5">
            {risk?.fda_reportable ? (
              <span className="text-xs font-bold text-rose-600 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Required (FAR)
              </span>
            ) : (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Non-Reportable
              </span>
            )}
          </div>
        </div>
      </div>

      {risk?.severity_reasoning && (
        <div className="p-3 rounded-lg bg-blue-50/80 border border-blue-200/80 text-xs text-blue-900 leading-relaxed">
          <div className="flex items-center gap-1.5 font-semibold text-blue-800 mb-1">
            <Info className="w-3.5 h-3.5 text-blue-600" /> Regulatory Assessment Reasoning
          </div>
          {risk.severity_reasoning}
        </div>
      )}
    </div>
  );
};
