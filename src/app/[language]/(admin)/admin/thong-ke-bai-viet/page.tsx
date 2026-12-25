'use client';

import { useState } from 'react';

import PostAnalyticsDrawer from '@/components/admin/analytics/PostAnalyticsDrawer';
import PostAnalyticsReportSection from '@/components/admin/analytics/PostAnalyticsReportSection';

export default function PostAnalyticsPage() {
  const [drawerPost, setDrawerPost] = useState<{ id: number; title: string } | null>(null);

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <header>
        <h1 className="font-display text-xl font-bold text-text">Thống kê bài viết</h1>
        <p className="mt-1 text-xs text-text-muted">
          Hiệu quả lượt xem, người dùng, phiên truy cập và thời gian đọc từng bài viết
        </p>
      </header>

      <PostAnalyticsReportSection
        onSelectPost={(id, title) => setDrawerPost({ id, title })}
      />

      <PostAnalyticsDrawer
        postId={drawerPost?.id ?? null}
        postTitle={drawerPost?.title}
        onClose={() => setDrawerPost(null)}
      />
    </div>
  );
}
