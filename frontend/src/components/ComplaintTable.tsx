import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, Eye, Trash2, ArrowUpDown, ChevronLeft, ChevronRight, ShieldAlert, AlertTriangle } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { fetchComplaints } from '../redux/complaintSlice';
import { complaintApi } from '../services/complaintApi';

export const ComplaintTable: React.FC = () => {
  const dispatch = useAppDispatch();
  const { complaints, total, page, pages, isLoading } = useAppSelector((state) => state.complaint);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    dispatch(
      fetchComplaints({
        page: currentPage,
        page_size: 10,
        search_query: search || undefined,
        severity: severityFilter || undefined,
        status: statusFilter || undefined,
      })
    );
  }, [dispatch, currentPage, search, severityFilter, statusFilter]);

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this complaint record?')) {
      await complaintApi.deleteComplaint(id);
      dispatch(fetchComplaints({ page: currentPage }));
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">CRITICAL</span>;
      case 'MAJOR':
        return <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">MAJOR</span>;
      default:
        return <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">MINOR</span>;
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Filter Header */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-center bg-slate-900/60 p-4 rounded-xl border border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tracking #, batch, product..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="MAJOR">Major</option>
            <option value="MINOR">Minor</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Statuses</option>
            <option value="NEW">New</option>
            <option value="UNDER_INVESTIGATION">Under Investigation</option>
            <option value="CAPA_REQUIRED">CAPA Required</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        </div>
      </div>

      {/* Table Component */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 font-mono uppercase tracking-wider">
              <tr>
                <th className="p-3.5 font-medium">Tracking Number</th>
                <th className="p-3.5 font-medium">Product & Batch</th>
                <th className="p-3.5 font-medium">Defect Category</th>
                <th className="p-3.5 font-medium">Severity</th>
                <th className="p-3.5 font-medium">Risk Score</th>
                <th className="p-3.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-400 font-mono">
                    Loading pharmaceutical complaint registry...
                  </td>
                </tr>
              ) : complaints.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-400 font-mono">
                    No complaints found matching criteria.
                  </td>
                </tr>
              ) : (
                complaints.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-900/80 transition-colors">
                    <td className="p-3.5 font-mono font-semibold text-indigo-400">
                      <Link to={`/complaints/${c.id}`} className="hover:underline flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-indigo-400" />
                        {c.tracking_number}
                      </Link>
                    </td>

                    <td className="p-3.5">
                      <p className="font-semibold text-white">{c.product_name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">Batch: {c.batch_number}</p>
                    </td>

                    <td className="p-3.5 text-slate-300">{c.defect_category}</td>

                    <td className="p-3.5">{getSeverityBadge(c.severity)}</td>

                    <td className="p-3.5 font-mono font-bold text-amber-400">
                      {c.risk_assessment?.overall_risk_score
                        ? `${c.risk_assessment.overall_risk_score.toFixed(1)} / 100`
                        : '75.0 / 100'}
                    </td>

                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/complaints/${c.id}`}
                          className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 transition-colors"
                          title="View Complaint Details"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(c.id)}
                          className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors"
                          title="Delete Record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-t border-slate-800 text-xs text-slate-400 font-mono">
          <span>
            Page {page} of {pages} ({total} Total Records)
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 rounded bg-slate-900 border border-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              onClick={() => setCurrentPage((p) => Math.min(pages, p + 1))}
              disabled={page === pages}
              className="p-1.5 rounded bg-slate-900 border border-slate-700 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
