import React from 'react';

interface StatusBadgeProps {
  variant?: 'golden' | 'beta' | 'success' | 'warning' | 'info';
  children: React.ReactNode;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ variant = 'golden', children }) => {
  const getStyles = () => {
    switch (variant) {
      case 'golden':
        return 'bg-amber-50 text-amber-700 border-amber-200/80 shadow-[0_0_8px_rgba(245,158,11,0.15)]';
      case 'beta':
        return 'bg-blue-50 text-blue-600 border-blue-200/80 font-mono text-[10px] tracking-wider uppercase';
      case 'success':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200/80';
      case 'warning':
        return 'bg-rose-50 text-rose-700 border-rose-200/80';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <span
      className={`px-3 py-1 text-xs font-semibold rounded-full border transition-all inline-flex items-center gap-1.5 ${getStyles()}`}
    >
      {children}
    </span>
  );
};
