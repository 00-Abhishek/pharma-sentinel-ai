import React from 'react';
import { motion } from 'framer-motion';

interface ProgressBarProps {
  progress: number;
  statusText?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ progress, statusText }) => {
  const getStepText = () => {
    if (statusText) return statusText;
    if (progress < 40) return 'Analyzing document...';
    if (progress < 80) return 'Extracting complaint...';
    return 'Reasoning & populating form...';
  };

  return (
    <div className="space-y-1.5 pt-1">
      <div className="flex items-center justify-between text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider">
        <span>EXTRACTION PROGRESS</span>
        <span>{progress}%</span>
      </div>

      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/80">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
          className="bg-blue-600 h-2 rounded-full shadow-sm"
        />
      </div>

      <motion.p
        key={getStepText()}
        initial={{ opacity: 0, y: 2 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-[11px] text-slate-500 font-medium"
      >
        {getStepText()}
      </motion.p>
    </div>
  );
};
