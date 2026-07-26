import React from 'react';
import { ComplaintTable } from '../components/ComplaintTable';
import { FileSpreadsheet, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

export const ComplaintsListPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between p-4 rounded-xl bg-slate-900/80 border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white">Pharmaceutical Quality Complaints Registry</h1>
            <p className="text-xs text-slate-400">FDA 21 CFR Part 211 Master Complaint Database & Risk Audits</p>
          </div>
        </div>

        <Link
          to="/dashboard"
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-500/20 transition-colors flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>New Intake</span>
        </Link>
      </div>

      <ComplaintTable />
    </div>
  );
};
