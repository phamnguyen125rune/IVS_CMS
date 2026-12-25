'use client';

import { useEffect, useState } from 'react';
import { getLegalDocument, subscribeToLegalDocument } from '@/services/legal-document.service';
import type { LegalDocumentData, LegalDocumentKind } from '@/types/legal-document.type';
import { DEFAULT_LEGAL_DOCUMENTS } from './legal.constants';

export default function useLegalDocument(kind: LegalDocumentKind): LegalDocumentData {
  const [document, setDocument] = useState(DEFAULT_LEGAL_DOCUMENTS[kind]);

  useEffect(() => {
    let active = true;
    const reload = () => {
      void getLegalDocument(kind).then((value) => {
        if (active) setDocument(value);
      });
    };
    reload();
    const unsubscribe = subscribeToLegalDocument(kind, reload);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [kind]);

  return document;
}
