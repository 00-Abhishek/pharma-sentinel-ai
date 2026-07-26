import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, Info } from 'lucide-react';
import { motion } from 'framer-motion';

interface UploadZoneProps {
  onFileSelect: (file: File) => void;
  isUploading?: boolean;
}

export const UploadZone: React.FC<UploadZoneProps> = ({ onFileSelect, isUploading }) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="space-y-4">
      {/* Drag & Drop Area */}
      <motion.div
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-7 text-center cursor-pointer transition-all duration-200 ${
          isDragOver
            ? 'border-blue-500 bg-blue-50/60 shadow-lg shadow-blue-500/10'
            : 'border-slate-200/90 hover:border-slate-300 bg-slate-50/40 hover:bg-white'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => e.target.files?.[0] && onFileSelect(e.target.files[0])}
          accept=".pdf,.docx,.txt,.eml"
          className="hidden"
        />

        <div className="flex flex-col items-center gap-2">
          <div className="p-3 rounded-full bg-blue-50 text-blue-600">
            <UploadCloud className="w-6 h-6 stroke-[1.75]" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-800">
              Drag & Drop Complaint Document
            </p>
            <p className="text-xs text-blue-600 font-medium hover:underline mt-0.5">
              or Click to Browse
            </p>
          </div>
        </div>
      </motion.div>

      {/* OR Divider & Secondary Button */}
      <div className="space-y-3">
        <div className="relative flex items-center justify-center">
          <div className="border-t border-slate-200 w-full" />
          <span className="bg-white px-3 text-[10px] font-bold text-slate-400 uppercase font-mono absolute">
            OR
          </span>
        </div>

        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-sm"
        >
          <FileText className="w-4 h-4 text-slate-400" />
          <span>Paste Complaint Text / Email</span>
        </motion.button>
      </div>

      {/* Green Notice Banner */}
      <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-[11px] text-emerald-800 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-medium">Supported formats: PDF, DOCX, TXT, EML</p>
          <p className="text-emerald-600 font-mono text-[10px]">Max file size: 10MB</p>
        </div>
      </div>
    </div>
  );
};
