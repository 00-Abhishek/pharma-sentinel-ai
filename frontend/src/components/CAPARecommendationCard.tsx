import React from 'react';
import { Wrench, GitBranch, Sparkles, CheckSquare } from 'lucide-react';

interface Props {
  capa?: string | null;
  rootCause?: string | null;
  confidence?: number;
}

export const CAPARecommendationCard: React.FC<Props> = ({ capa, rootCause, confidence = 0.95 }) => {
  if (!capa && !rootCause) return null;

  return (
    <div className="rounded-xl border border-indigo-900/50 bg-gradient-to-br from-slate-900 via-indigo-950/20 to-slate-900 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wrench className="w-4 h-4 text-indigo-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">AI CAPA & Root Cause Intelligence</h3>
        </div>
        <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-indigo-400" /> {(confidence * 100).toFixed(0)}% Confidence
        </span>
      </div>

      {capa && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-indigo-300 flex items-center gap-1.5 uppercase font-mono">
            <CheckSquare className="w-3.5 h-3.5 text-indigo-400" /> Recommended Containment & CAPA
          </p>
          <div className="text-xs text-slate-300 bg-slate-950/80 p-3 rounded-lg border border-slate-800 font-mono whitespace-pre-line leading-relaxed">
            {capa}
          </div>
        </div>
      )}

      {rootCause && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-violet-300 flex items-center gap-1.5 uppercase font-mono">
            <GitBranch className="w-3.5 h-3.5 text-violet-400" /> Root Cause Hypothesis (5 Whys / Fishbone)
          </p>
          <div className="text-xs text-slate-300 bg-slate-950/80 p-3 rounded-lg border border-slate-800 leading-relaxed">
            {rootCause}
          </div>
        </div>
      )}
    </div>
  );
};
