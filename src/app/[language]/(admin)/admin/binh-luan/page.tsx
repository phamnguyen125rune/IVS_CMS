import { Suspense } from 'react';

import CommentApproval from '@/features/admin/comments/CommentApproval';

export default function CommentApprovalPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Đang tải...</div>}>
      <CommentApproval />
    </Suspense>
  );
}
