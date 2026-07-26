import React, { useState, useEffect } from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle, Clock, FileWarning, BarChart2 } from 'lucide-react';
import { complaintApi } from '../services/complaintApi';

export const AnalyticsDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    complaintApi.getAnalyticsSummary().then(setData).catch(console.error);
  }, []);

  if (!data) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs text-slate-400 font-mono uppercase">Total Complaints</p>
          <p className="text-xl font-extrabold text-white">{data.total_complaints}</p>
        </div>
      </div>

      <div className="rounded-xl border border-rose-900/40 bg-rose-950/20 p-4 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-rose-500/20 text-rose-400">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs text-rose-300 font-mono uppercase">Critical FDA Risk</p>
          <p className="text-xl font-extrabold text-rose-400">{data.critical_severity_count}</p>
        </div>
      </div>

      <div className="rounded-xl border border-amber-900/40 bg-amber-950/20 p-4 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-amber-500/20 text-amber-400">
          <FileWarning className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs text-amber-300 font-mono uppercase">FDA Reportable (FAR)</p>
          <p className="text-xl font-extrabold text-amber-400">{data.fda_reportable_count}</p>
        </div>
      </div>

      <div className="rounded-xl border border-emerald-900/40 bg-emerald-950/20 p-4 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-400">
          <Clock className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs text-emerald-300 font-mono uppercase">Avg Resolution Time</p>
          <p className="text-xl font-extrabold text-emerald-400">{data.average_resolution_days} Days</p>
        </div>
      </div>
    </div>
  );
};
