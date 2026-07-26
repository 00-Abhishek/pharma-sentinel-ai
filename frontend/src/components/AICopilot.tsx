import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Bot, Cpu, RefreshCw, Key } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { sendChatMessage, fetchModels, fetchChatHistory, setSelectedModelId, setCustomApiKey } from '../redux/chatSlice';
import { uploadDocumentFile } from '../redux/uploadSlice';
import { setDraftFormData, setToastMessage } from '../redux/complaintSlice';
import { Card } from './Card';
import { StatusBadge } from './StatusBadge';
import { UploadZone } from './UploadZone';
import { ProgressBar } from './ProgressBar';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';

export const AICopilot: React.FC = () => {
  const dispatch = useAppDispatch();
  const { messages, isLoading, availableModels, selectedModelId, customApiKey, sessionId } = useAppSelector((state: any) => state.chat);
  const { uploading, progress, currentDocument } = useAppSelector((state) => state.upload);
  const activeComplaint = useAppSelector((state) => state.complaint.activeComplaint);
  const [showKeyInput, setShowKeyInput] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dispatch(fetchModels());
    const storedSession = localStorage.getItem('pharma_session_id') || sessionId;
    if (storedSession) {
      dispatch(fetchChatHistory(storedSession));
    }
  }, [dispatch, sessionId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleFileUpload = async (file: File) => {
    const action = await dispatch(uploadDocumentFile({ file, complaintId: activeComplaint?.id }));
    if (uploadDocumentFile.fulfilled.match(action)) {
      const doc = action.payload;
      const extracted = doc.extracted_metadata?.langgraph_extraction;
      if (extracted) {
        dispatch(
          setDraftFormData({
            complaint_source: extracted.complaint_source || '',
            customer_name: extracted.customer_name || '',
            product_name: extracted.product_name || '',
            product_strength: extracted.product_strength || '',
            batch_number: extracted.batch_number || '',
            manufacturing_date: extracted.manufacturing_date || '',
            expiration_date: extracted.expiration_date || '',
            quantity_affected: extracted.quantity_affected || '',
            event_date: extracted.event_date || '',
            defect_category: extracted.defect_category || '',
            description: extracted.description || doc.extracted_text || '',
            recommended_action: extracted.recommended_action || '',
            severity: extracted.severity || 'MAJOR',
            priority: extracted.priority || 'P2_HIGH',
          })
        );
        dispatch(setToastMessage(`Extracted details from ${doc.original_filename}! Form updated.`));
      }
    }
  };

  const handleSendMessage = async (userText: string) => {
    const action = await dispatch(
      sendChatMessage({
        message: userText,
        complaintId: activeComplaint?.id,
        documentId: currentDocument?.id,
      })
    );

    // If the chat response returned extracted complaint fields, populate the form
    if (sendChatMessage.fulfilled.match(action)) {
      const payload = action.payload;
      const extracted = payload.extracted_complaint;
      if (
        extracted &&
        typeof extracted === 'object' &&
        (extracted.product_name || extracted.batch_number || extracted.customer_name)
      ) {
        dispatch(
          setDraftFormData({
            complaint_source: extracted.complaint_source || '',
            customer_name: extracted.customer_name || '',
            product_name: extracted.product_name || '',
            product_strength: extracted.product_strength || '',
            batch_number: extracted.batch_number || '',
            manufacturing_date: extracted.manufacturing_date || '',
            expiration_date: extracted.expiration_date || '',
            quantity_affected: extracted.quantity_affected || '',
            event_date: extracted.event_date || '',
            defect_category: extracted.defect_category || '',
            description: extracted.description || '',
            recommended_action: extracted.recommended_action || '',
            severity: extracted.severity || 'MAJOR',
            priority: extracted.priority || 'P2_HIGH',
          })
        );
        dispatch(setToastMessage('Complaint details extracted and form updated!'));
      }
    }
  };

  return (
    <Card>
      {/* Card Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
            <Sparkles className="w-4 h-4" />
          </div>
          <h2 className="text-base font-bold text-slate-900">AI Complaint Intake Assistant</h2>
        </div>
        <StatusBadge variant="beta">BETA</StatusBadge>
      </div>

      {/* On-Device & Cloud LLM Selector Bar */}
      <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-2.5 mb-4">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-600">
          <span className="flex items-center gap-1.5 font-bold text-slate-700">
            <Cpu className="w-3.5 h-3.5 text-blue-600" /> AI Engine / LLM Provider
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowKeyInput(!showKeyInput)}
              className="hover:text-blue-600 flex items-center gap-1 text-[10px] text-blue-600 font-semibold transition-colors"
            >
              <Key className="w-3 h-3" /> {showKeyInput ? 'Hide Key' : 'Enter API Key'}
            </button>
            <button
              onClick={() => dispatch(fetchModels())}
              className="hover:text-blue-600 flex items-center gap-1 text-[10px] text-slate-500 transition-colors"
              title="Rescan for running local LLMs (Ollama / LM Studio)"
            >
              <RefreshCw className="w-3 h-3" /> Rescan Local
            </button>
          </div>
        </div>

        <select
          value={selectedModelId}
          onChange={(e) => dispatch(setSelectedModelId(e.target.value))}
          className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 font-medium focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 shadow-sm"
        >
          {availableModels.map((m: any) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        {/* API Key Input Field */}
        {(showKeyInput || !customApiKey) && (
          <div className="pt-1 space-y-1">
            <label className="block text-[10px] font-semibold text-slate-500 font-mono uppercase">
              Custom Groq / LLM API Key (Optional)
            </label>
            <div className="relative">
              <input
                type="password"
                value={customApiKey}
                onChange={(e) => dispatch(setCustomApiKey(e.target.value))}
                placeholder="Paste your Groq API Key (gsk_...) here..."
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-600"
              />
            </div>
            <p className="text-[10px] text-slate-400">
              Paste key here if environment limit is reached.
            </p>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {/* Document Upload Zone */}
        <UploadZone onFileSelect={handleFileUpload} isUploading={uploading} />

        {/* Extraction Progress Bar */}
        {(uploading || currentDocument) && (
          <ProgressBar progress={uploading ? progress : 100} />
        )}

        {/* AI Assistant Info Card */}
        <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-100 flex items-start gap-3">
          <div className="w-7 h-7 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
            <Bot className="w-4 h-4" />
          </div>
          <div className="text-xs text-slate-700 leading-relaxed space-y-0.5">
            <p className="font-semibold text-slate-900">Upload a complaint document or paste text above.</p>
            <p className="text-slate-600">The AI will automatically extract key details and populate the complaint form for you.</p>
          </div>
        </div>

        {/* Conversation Area */}
        <div className="space-y-2">
          <span className="text-[10px] font-bold font-mono text-slate-400 uppercase tracking-wider">
            AI ASSISTANT CHAT
          </span>

          <div className="min-h-[160px] max-h-[280px] overflow-y-auto rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-3">
            <AnimatePresence>
              {messages.map((msg: any) => (
                <ChatMessage
                  key={msg.id}
                  id={msg.id}
                  sender={msg.sender}
                  content={msg.content}
                  intent={msg.intent}
                />
              ))}
              {isLoading && <ChatMessage id="loading" sender="assistant" content="" isLoading={true} />}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Bottom Chat Input */}
        <ChatInput onSend={handleSendMessage} isLoading={isLoading} />
      </div>
    </Card>
  );
};
