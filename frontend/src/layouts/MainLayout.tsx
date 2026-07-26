import React from 'react';
import { Header } from '../components/Header';
import { Toast } from '../components/Toast';

interface Props {
  children: React.ReactNode;
}

export const MainLayout: React.FC<Props> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>
      <footer className="border-t border-slate-200/80 bg-white py-4 text-center text-xs text-slate-500 font-medium">
        Pharma Quality Sentinel • FDA 21 CFR Part 211 / GMP AI Compliance System
      </footer>
      <Toast />
    </div>
  );
};
