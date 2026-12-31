import { Suspense } from 'react';
import CustomerSignUpView from '@/components/auth/CustomerSignUpView';

export default function CustomerSignUpPage() {
  return (
    <Suspense
      fallback={<div className="py-20 text-center text-sm text-text-muted">Đang tải...</div>}
    >
      <CustomerSignUpView />
    </Suspense>
  );
}
