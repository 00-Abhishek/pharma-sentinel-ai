import React from 'react';
import { ComplaintForm } from './ComplaintForm';
import { AICopilot } from './AICopilot';

export const DualPanel: React.FC = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT PANEL (~70% desktop width) */}
      <div className="lg:col-span-7">
        <ComplaintForm />
      </div>

      {/* RIGHT PANEL (~30% desktop width) */}
      <div className="lg:col-span-5">
        <AICopilot />
      </div>
    </div>
  );
};
