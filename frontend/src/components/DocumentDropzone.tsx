import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, CheckCircle2, AlertCircle, Info, Loader2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { uploadDocumentFile } from '../redux/uploadSlice';
import { setDraftFormData } from '../redux/complaintSlice';

export const DocumentDropzone: React.FC = () => {
  const dispatch = useAppDispatch();
  const { uploading, progress, currentDocument, error } = useAppSelector((state) => state.upload);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    const action = await dispatch(uploadDocumentFile({ file }));
    if (uploadDocumentFile.fulfilled.match(action)) {
      const doc = action.payload;
      const extracted = doc.extracted_metadata?.langgraph_extraction;
      if (extracted) {
        dispatch(
          setDraftFormData({
            product_name: extracted.product_name || '',
            batch_number: extracted.batch_number || '',
            defect_category: extracted.defect_category || 'Contamination / Particulate Matter',
            description: extracted.description || doc.extracted_text || '',
            customer_name: extracted.customer_name || '',
          })
        );
      }
    }
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="space-y-4">
      {/* Drag and Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 ${
          isDragOver
            ? 'border-blue-500 bg-blue-50/50'
            : 'border-slate-300 hover:border-slate-400 bg-white'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          accept=".pdf,.docx,.txt,.eml"
          className="hidden"
        />

        <div className="flex flex-col items-center gap-2">
          <UploadCloud className="w-8 h-8 text-blue-500 stroke-[1.5]" />
          <p className="text-xs font-semibold text-slate-700">
            Drag & drop complaint document here
          </p>
          <p className="text-xs text-blue-600 font-medium hover:underline">
            or click to browse
          </p>
        </div>
      </div>

      {/* OR Divider & Paste Button */}
      <div className="space-y-3">
        <div className="relative flex items-center justify-center">
          <div className="border-t border-slate-200 w-full" />
          <span className="bg-white px-3 text-[10px] font-bold text-slate-400 uppercase font-mono absolute">
            OR
          </span>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center justify-center gap-2 transition-colors shadow-sm"
        >
          <FileText className="w-4 h-4 text-slate-400" />
          <span>Paste Complaint Text / Email</span>
        </button>
      </div>

      {/* Green Supported Formats Notice Banner */}
      <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-[11px] text-emerald-800 flex items-start gap-2">
        <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-medium">Supported formats: PDF, DOCX, TXT, EML</p>
          <p className="text-emerald-600 font-mono text-[10px]">Max file size: 10MB</p>
        </div>
      </div>

      {/* Extraction Progress Bar */}
      {(uploading || currentDocument) && (
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[10px] font-bold font-mono text-slate-500 uppercase">
            <span>EXTRACTION PROGRESS</span>
            <span>{uploading ? `${progress}%` : '100%'}</span>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: uploading ? `${progress}%` : '100%' }}
            />
          </div>

          <p className="text-[11px] text-slate-500">
            {uploading
              ? 'Analyzing document content and extracting key details... Please wait, this may take a few moments.'
              : `✅ Successfully extracted key fields from ${currentDocument?.original_filename}`}
          </p>
        </div>
      )}

      {error && (
        <div className="text-xs text-rose-600 flex items-center gap-1.5 p-2 rounded-lg bg-rose-50 border border-rose-200">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
