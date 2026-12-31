'use client';

import { ClientPagePreviewPane } from '@/components/admin/client-page-management';
import AboutView from '@/features/client/about/AboutView';
import type { AboutPageData } from '@/types/about.type';

interface AboutPreviewPaneProps {
  data: AboutPageData;
}

export default function AboutPreviewPane({ data }: AboutPreviewPaneProps) {
  return (
    <ClientPagePreviewPane title="Xem trước">
      <AboutView data={data} isPreview />
    </ClientPagePreviewPane>
  );
}
