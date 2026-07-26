import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { setToastMessage, clearError } from '../redux/complaintSlice';

export const Toast: React.FC = () => {
  const dispatch = useAppDispatch();
  const toastMessage = useAppSelector((state) => state.complaint.toastMessage);
  const error = useAppSelector((state) => state.complaint.error);

  useEffect(() => {
    if (toastMessage || error) {
      const timer = setTimeout(() => {
        dispatch(setToastMessage(null));
        dispatch(clearError());
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage, error, dispatch]);

  if (!toastMessage && !error) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl backdrop-blur-md border animate-in slide-in-from-bottom-5 duration-200 bg-slate-900/90 border-slate-700 text-white">
      {error ? (
        <>
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          <span className="text-sm font-medium text-rose-200">{error}</span>
          <button onClick={() => dispatch(clearError())} className="ml-2 text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </>
      ) : (
        <>
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm font-medium text-emerald-200">{toastMessage}</span>
          <button onClick={() => dispatch(setToastMessage(null))} className="ml-2 text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </>
      )}
    </div>
  );
};
