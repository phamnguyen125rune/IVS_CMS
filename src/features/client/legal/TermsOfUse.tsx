'use client';

import LegalPageView from '@/features/client/legal/LegalPageView';
import useLegalDocument from '@/features/legal/useLegalDocument';

export default function TermsOfUse() {
  const document = useLegalDocument('terms');
  return <LegalPageView document={document} />;
}
