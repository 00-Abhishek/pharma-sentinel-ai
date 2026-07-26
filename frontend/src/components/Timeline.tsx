import React from 'react';
import { CheckCircle2, AlertOctagon, Wrench, FileSearch, ShieldCheck } from 'lucide-react';

interface EventItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  icon: React.ReactNode;
  status: 'completed' | 'current' | 'upcoming';
}

interface Props {
  trackingNumber: string;
  createdAt: string;
  severity: string;
}

export const Timeline: React.FC<Props> = ({ trackingNumber, createdAt, severity }) => {
  const events: EventItem[] = [
    {
      id: '1',
      title: 'Complaint Registered',
      description: `Intake recorded under tracking #${trackingNumber}`,
      timestamp: new Date(createdAt).toLocaleString(),
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
      status: 'completed',
    },
    {
      id: '2',
      title: 'LangGraph FDA Risk Assessment',
      description: `Classified as ${severity} severity. FDA 21 CFR Part 211 evaluation attached.`,
      timestamp: new Date(createdAt).toLocaleString(),
      icon: <AlertOctagon className="w-4 h-4 text-indigo-400" />,
      status: 'completed',
    },
    {
      id: '3',
      title: 'CAPA & Root Cause Investigation',
      description: 'Containment actions assigned to manufacturing site QA lead.',
      timestamp: 'In Progress',
      icon: <Wrench className="w-4 h-4 text-amber-400" />,
      status: 'current',
    },
    {
      id: '4',
      title: 'Final Quality Closure & Report',
      description: 'Regulatory audit sign-off & customer notification.',
      timestamp: 'Pending CAPA Completion',
      icon: <ShieldCheck className="w-4 h-4 text-slate-500" />,
      status: 'upcoming',
    },
  ];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-4">
      <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
        Audit & Lifecycle Action Timeline
      </h3>

      <div className="relative pl-6 border-l-2 border-slate-800 space-y-6">
        {events.map((evt) => (
          <div key={evt.id} className="relative">
            <div className="absolute -left-[31px] top-0 p-1 rounded-full bg-slate-950 border border-slate-700">
              {evt.icon}
            </div>
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-white">{evt.title}</p>
                <span className="text-[10px] font-mono text-slate-400">{evt.timestamp}</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{evt.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
