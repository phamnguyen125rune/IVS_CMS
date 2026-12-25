import { Suspense } from 'react';
import type { Metadata } from 'next';
import Projects from '@/features/client/projects/Projects';

export const metadata: Metadata = {
  title: 'Dự án tiêu biểu',
  description:
    'Khám phá các giải pháp công nghệ và dự án thực tế đã triển khai cho doanh nghiệp thuộc nhiều lĩnh vực.',
  openGraph: {
    title: 'Dự án tiêu biểu',
    description:
      'Khám phá các giải pháp công nghệ và dự án thực tế đã triển khai cho doanh nghiệp thuộc nhiều lĩnh vực.',
    type: 'website',
  },
};

export default function ProjectsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-text-muted">Đang tải...</div>}>
      <Projects />
    </Suspense>
  );
}
