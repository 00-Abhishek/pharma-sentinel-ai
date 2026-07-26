import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert, Package, Building2, Calendar, FileText, AlertOctagon } from 'lucide-react';
import { Complaint } from '../types/complaint';
import { complaintApi } from '../services/complaintApi';
import { RiskScoreCard } from '../components/RiskScoreCard';
import { CAPARecommendationCard } from '../components/CAPARecommendationCard';
import { Timeline } from '../components/Timeline';

export const ComplaintDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      complaintApi
        .getComplaintById(id)
        .then(setComplaint)
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [id]);

  if (loading) {
    return (
      <div className="text-center py-12 text-slate-400 font-mono text-xs">
        Loading complaint audit record...
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="text-center py-12 space-y-4">
        <p className="text-sm font-semibold text-rose-400">Complaint record not found.</p>
        <Link to="/complaints" className="text-xs text-indigo-400 underline">
          Return to Registry
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex items-center justify-between p-4 rounded-xl bg-slate-900/80 border border-slate-800">
        <div className="flex items-center gap-3">
          <Link
            to="/complaints"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold font-mono text-indigo-400">{complaint.tracking_number}</h1>
              <span className="px-2.5 py-0.5 text-[10px] font-extrabold rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                {complaint.severity} SEVERITY
              </span>
            </div>
            <p className="text-xs text-slate-400">Recorded on {new Date(complaint.created_at).toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Complaint Specification & Details */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
            <h2 className="text-xs font-bold text-indigo-400 uppercase tracking-wider font-mono flex items-center gap-2">
              <Package className="w-4 h-4" /> Product & Event Overview
            </h2>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 font-mono text-[10px] uppercase">Product Name</span>
                <p className="font-semibold text-white mt-0.5">{complaint.product_name}</p>
              </div>

              <div>
                <span className="text-slate-400 font-mono text-[10px] uppercase">Batch / Lot Number</span>
                <p className="font-semibold text-indigo-300 font-mono mt-0.5">{complaint.batch_number}</p>
              </div>

              <div>
                <span className="text-slate-400 font-mono text-[10px] uppercase">Defect Category</span>
                <p className="font-semibold text-slate-200 mt-0.5">{complaint.defect_category}</p>
              </div>

              <div>
                <span className="text-slate-400 font-mono text-[10px] uppercase">Customer / Reporter</span>
                <p className="font-semibold text-slate-200 mt-0.5">{complaint.customer_name || 'N/A'}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-1.5">
              <span className="text-slate-400 font-mono text-[10px] uppercase">Full Description</span>
              <p className="text-xs text-slate-300 bg-slate-950 p-3 rounded-lg border border-slate-800 leading-relaxed">
                {complaint.description}
              </p>
            </div>
          </div>

          <Timeline trackingNumber={complaint.tracking_number} createdAt={complaint.created_at} severity={complaint.severity} />
        </div>

        {/* Right Column: AI Risk & CAPA Assessments */}
        <div className="lg:col-span-5 space-y-4">
          <RiskScoreCard risk={complaint.risk_assessment} severity={complaint.severity} />
          <CAPARecommendationCard
            capa={complaint.capa_recommendation}
            rootCause={complaint.root_cause_analysis}
            confidence={complaint.confidence_score}
          />
        </div>
      </div>
    </div>
  );
};
