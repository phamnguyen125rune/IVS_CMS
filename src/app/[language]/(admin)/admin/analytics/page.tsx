import { Suspense } from 'react';

import AnalyticsDashboard from '@/components/admin/analytics/AnalyticsDashboard';

export default function AdminAnalyticsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-text-muted">Đang tải thống kê...</div>}>
      <AnalyticsDashboard />
    </Suspense>
  );
}
