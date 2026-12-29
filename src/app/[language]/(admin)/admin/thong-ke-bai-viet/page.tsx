'use client';

import { useState } from 'react';

import PostAnalyticsDrawer from '@/components/admin/analytics/PostAnalyticsDrawer';
import PostAnalyticsReportSection from '@/components/admin/analytics/PostAnalyticsReportSection';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';

export default function PostAnalyticsPage() {
  useAdminPageHeader({
    title: 'Thống kê bài viết',
    description: 'Hiệu quả lượt xem, người dùng, phiên truy cập và thời gian đọc từng bài viết',
  });

  const [drawerPost, setDrawerPost] = useState<{ id: number; title: string } | null>(null);

  return (
    <>
      <PostAnalyticsReportSection onSelectPost={(id, title) => setDrawerPost({ id, title })} />

      <PostAnalyticsDrawer
        postId={drawerPost?.id ?? null}
        postTitle={drawerPost?.title}
        onClose={() => setDrawerPost(null)}
      />
    </>
  );
}
