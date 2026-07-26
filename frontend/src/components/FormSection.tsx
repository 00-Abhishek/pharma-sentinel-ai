import React from 'react';

interface FormSectionProps {
  number: string;
  title: string;
  children: React.ReactNode;
}

export const FormSection: React.FC<FormSectionProps> = ({ number, title, children }) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-bold text-slate-400 font-mono tracking-wider uppercase">
          {number}. {title}
        </span>
      </div>
      {children}
    </div>
  );
};
