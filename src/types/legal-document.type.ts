export type LegalDocumentKind = 'privacy' | 'terms';

export interface LegalDocumentSection {
  id: string;
  title: string;
  summary: string;
  content: string[];
  displayOrder: number;
  isActive: boolean;
}

export interface LegalDocumentHighlight {
  id: string;
  title: string;
  description: string;
  icon:
    | 'Database'
    | 'LockKeyhole'
    | 'UserCheck'
    | 'Scale'
    | 'Copyright'
    | 'AlertCircle'
    | 'FileText'
    | 'CheckCircle'
    | 'ShieldCheck'
    | 'Eye';
  iconColor: string;
  displayOrder: number;
  isActive: boolean;
}

export interface LegalValuesSettings {
  badge: string;
  title: string;
  description: string;
  bgStyle: 'background' | 'surface';
  columns: 2 | 3 | 4;
  displayOrder: number;
  isActive: boolean;
}

export interface LegalDocumentData {
  kind: LegalDocumentKind;
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    lastUpdated: string;
  };
  content: {
    eyebrow: string;
    title: string;
  };
  values: LegalValuesSettings;
  highlights: LegalDocumentHighlight[];
  footer: {
    title: string;
    description: string;
    email: string;
  };
  seo: {
    title: string;
    description: string;
    keywords: string;
    ogImageUrl: string;
  };
  sections: LegalDocumentSection[];
}
