import { Suspense } from 'react';

import UserLoginView from '@/components/auth/UserLoginView';

export default function UserLoginPage() {
  return (
    <Suspense
      fallback={<div className="py-20 text-center text-sm text-slate-400">Đang tải...</div>}
    >
      <UserLoginView />
    </Suspense>
  );
}
