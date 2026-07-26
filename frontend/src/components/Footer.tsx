import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200/80 bg-white py-4 text-center text-xs text-slate-500 font-medium">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div>
          Pharma Quality Sentinel • FDA 21 CFR Part 211 / GMP AI Compliance System
        </div>
        <div className="flex items-center gap-1.5 text-slate-600">
          <span>Crafted by</span>
          <a
            href="https://github.com/00-Abhishek"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-blue-600 hover:text-blue-800 hover:underline inline-flex items-center gap-1 bg-blue-50 px-2 py-0.5 rounded border border-blue-200/80"
          >
            <span>Abhishek Pal</span>
            <span className="text-[10px]">↗</span>
          </a>
        </div>
      </div>
    </footer>
  );
};
