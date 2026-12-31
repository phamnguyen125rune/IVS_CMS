'use client';

import { ClientPagePreviewPane } from '@/components/admin/client-page-management';
import LegalPageView from '@/features/client/legal/LegalPageView';
import type { LegalDocumentData } from '@/types/legal-document.type';

interface LegalDocumentPreviewPaneProps {
  document: LegalDocumentData;
}

export default function LegalDocumentPreviewPane({ document }: LegalDocumentPreviewPaneProps) {
  return (
    <ClientPagePreviewPane title="Xem trước">
      <LegalPageView document={document} isPreview />
    </ClientPagePreviewPane>
  );
}
