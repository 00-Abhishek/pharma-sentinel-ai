import React from 'react';
import { DualPanel } from '../components/DualPanel';
import { AnalyticsDashboard } from '../components/AnalyticsDashboard';

export const DashboardPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <AnalyticsDashboard />
      <DualPanel />
    </div>
  );
};
