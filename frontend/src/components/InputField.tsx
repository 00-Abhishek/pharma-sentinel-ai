import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface InputFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'> {
  label: string;
  error?: string;
  unit?: string;
  isHighlighted?: boolean;
}

export const InputField = React.forwardRef<HTMLInputElement, InputFieldProps>(
  ({ label, error, unit, isHighlighted, className = '', ...props }, ref) => {
    return (
      <div className="space-y-1">
        <label className="block text-xs font-semibold text-slate-700">{label}</label>
        <div className="relative">
          <motion.input
            ref={ref}
            animate={
              isHighlighted
                ? { backgroundColor: ['#eff6ff', '#ffffff'], borderColor: ['#3b82f6', '#e2e8f0'] }
                : {}
            }
            transition={{ duration: 1.2 }}
            className={`w-full px-3.5 py-2 text-xs rounded-xl border bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition-all ${
              error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10' : 'border-slate-200'
            } ${unit ? 'pr-12' : ''} ${className}`}
            {...props}
          />
          {unit && (
            <span className="absolute right-3 top-2 text-xs font-mono font-medium text-slate-400 select-none">
              {unit}
            </span>
          )}
        </div>
        <AnimatePresence>
          {error && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="text-[10px] font-medium text-rose-500 mt-0.5"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

InputField.displayName = 'InputField';
