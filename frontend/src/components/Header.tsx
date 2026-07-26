import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldAlert, LayoutDashboard, FileSpreadsheet, Sparkles } from 'lucide-react';

export const Header: React.FC = () => {
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-600 shadow-md shadow-blue-500/20">
            <ShieldAlert className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-base text-slate-900 tracking-tight">Pharma Sentinel</span>
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-50 text-blue-600 border border-blue-200/80 flex items-center gap-1 font-mono">
                <Sparkles className="w-3 h-3 text-blue-600" /> AI v1.0
              </span>
              <a
                href="https://github.com/00-Abhishek"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors border border-slate-200 font-sans"
              >
                <span>by <strong className="font-semibold">Abhishek Pal</strong></span>
              </a>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">FDA 21 CFR Part 211 Quality Complaint Engine</p>
          </div>
        </div>

        <nav className="flex items-center gap-2">
          <Link
            to="/dashboard"
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 ${
              isActive('/dashboard') || isActive('/')
                ? 'bg-blue-50 text-blue-600 border border-blue-200/80'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Copilot Dashboard</span>
          </Link>

          <Link
            to="/complaints"
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 ${
              isActive('/complaints')
                ? 'bg-blue-50 text-blue-600 border border-blue-200/80'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Complaint Records</span>
          </Link>
        </nav>
      </div>
    </header>
  );
};
