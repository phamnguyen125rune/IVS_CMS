import { Suspense } from 'react';

import Settings from '@/components/mock-cms/admin/settings/Settings';

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-text-secondary">Đang tải cài đặt...</div>}>
      <Settings />
    </Suspense>
  );
}
