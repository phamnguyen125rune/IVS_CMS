'use client';

import LegalPageView from '@/features/client/legal/LegalPageView';
import useLegalDocument from '@/features/legal/useLegalDocument';

export default function SecurityPolicy() {
  const document = useLegalDocument('privacy');
  return <LegalPageView document={document} />;
}
