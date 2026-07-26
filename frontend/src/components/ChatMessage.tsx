import React from 'react';
import { Bot, User, ShieldCheck, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

interface ChatMessageProps {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  intent?: string;
  isLoading?: boolean;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ sender, content, intent, isLoading }) => {
  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-2.5 text-xs text-blue-600 font-mono py-2"
      >
        <div className="w-7 h-7 rounded-lg bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
          <Bot className="w-4 h-4" />
        </div>
        <div className="flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          <span>Thinking & Analyzing complaint...</span>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`flex gap-3 text-xs ${sender === 'user' ? 'justify-end' : 'justify-start'}`}
    >
      {sender === 'assistant' && (
        <div className="w-7 h-7 rounded-lg bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0 mt-0.5 shadow-sm">
          <Bot className="w-4 h-4" />
        </div>
      )}

      <div
        className={`max-w-[85%] rounded-2xl p-3.5 leading-relaxed shadow-sm ${
          sender === 'user'
            ? 'bg-blue-600 text-white font-medium rounded-tr-none'
            : 'bg-blue-50/80 border border-blue-100 text-slate-800 rounded-tl-none space-y-2'
        }`}
      >
        <div className="whitespace-pre-line">{content}</div>

        {intent && (
          <div className="flex items-center gap-1.5 pt-2 border-t border-blue-200/60 text-[10px] font-mono text-blue-700 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
            <span>Intent Node: {intent}</span>
          </div>
        )}
      </div>

      {sender === 'user' && (
        <div className="w-7 h-7 rounded-lg bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-700 shrink-0 mt-0.5 shadow-sm">
          <User className="w-4 h-4" />
        </div>
      )}
    </motion.div>
  );
};
