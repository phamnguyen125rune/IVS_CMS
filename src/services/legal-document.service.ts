import { DEFAULT_LEGAL_DOCUMENTS } from '@/features/legal/legal.constants';
import type {
  LegalDocumentData,
  LegalDocumentHighlight,
  LegalDocumentKind,
} from '@/types/legal-document.type';
import { apiFetch } from '@/utils/api-client';

interface ApiEnvelope<T> {
  statusCode: number;
  error?: string | null;
  message?: string | string[] | null;
  data: T;
}

interface LegalPageRecord {
  pageKey: LegalDocumentKind;
  pageId: number | null;
  contentJson: string | null;
  createdAt: string | null;
  createdBy: number | null;
  updatedAt: string | null;
  updatedBy: number | null;
}

interface StoredLegalDocument {
  kind?: unknown;
  hero?: unknown;
  content?: unknown;
  valuesSettings?: unknown;
  values?: unknown;
  highlights?: unknown;
  sections?: unknown;
  footer?: unknown;
  seo?: unknown;
}

const LEGAL_API = '/api/v1/legal-pages';
const LEGAL_DOCUMENT_UPDATED_EVENT = 'ivs-cms-legal-document-updated';
const LEGAL_DOCUMENT_CHANNEL = 'ivs-cms-legal-document-updates';
const LEGAL_ICONS: LegalDocumentHighlight['icon'][] = [
  'Database',
  'LockKeyhole',
  'UserCheck',
  'Scale',
  'Copyright',
  'AlertCircle',
  'FileText',
  'CheckCircle',
  'ShieldCheck',
  'Eye',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLegalIcon(value: unknown): value is LegalDocumentHighlight['icon'] {
  return typeof value === 'string' && LEGAL_ICONS.includes(value as LegalDocumentHighlight['icon']);
}

function readString(source: Record<string, unknown> | undefined, key: string, fallback: string) {
  const value = source?.[key];
  return typeof value === 'string' ? value : fallback;
}

function readNumber(source: Record<string, unknown> | undefined, key: string, fallback: number) {
  const value = source?.[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function readBoolean(source: Record<string, unknown> | undefined, key: string, fallback: boolean) {
  const value = source?.[key];
  return typeof value === 'boolean' ? value : fallback;
}

function createUniqueId(
  item: Record<string, unknown>,
  keys: string[],
  prefix: string,
  index: number,
  usedIds: Set<string>
): string {
  const sourceId = keys
    .map((key) => item[key])
    .find((value): value is string => typeof value === 'string' && value.trim().length > 0);
  const baseId = sourceId ?? `${prefix}-${index + 1}`;
  let id = baseId;
  let duplicateIndex = 1;
  while (usedIds.has(id)) {
    id = `${baseId}-${duplicateIndex}`;
    duplicateIndex += 1;
  }
  usedIds.add(id);
  return id;
}

function normalizeHighlights(
  input: unknown,
  fallback: LegalDocumentHighlight[]
): LegalDocumentHighlight[] {
  if (!Array.isArray(input)) return fallback;
  const usedIds = new Set<string>();
  return input.map((item, index) => {
    const record = isRecord(item) ? item : {};
    const defaultItem = fallback[index];
    return {
      id: createUniqueId(record, ['id', 'valueKey'], 'value', index, usedIds),
      title: readString(record, 'title', defaultItem?.title ?? ''),
      description: readString(record, 'description', defaultItem?.description ?? ''),
      icon: isLegalIcon(record.icon) ? record.icon : 'FileText',
      iconColor: readString(record, 'iconColor', defaultItem?.iconColor ?? '#2563EB'),
      displayOrder: readNumber(record, 'displayOrder', index),
      isActive: readBoolean(record, 'isActive', true),
    };
  });
}

function normalizeSections(
  input: unknown,
  fallback: LegalDocumentData['sections']
): LegalDocumentData['sections'] {
  if (!Array.isArray(input)) return fallback;
  const usedIds = new Set<string>();
  return input.map((item, index) => {
    const record = isRecord(item) ? item : {};
    const defaultItem = fallback[index];
    const content = record.content;
    return {
      id: createUniqueId(record, ['id', 'sectionKey'], 'section', index, usedIds),
      title: readString(record, 'title', defaultItem?.title ?? ''),
      summary: readString(record, 'summary', defaultItem?.summary ?? ''),
      content: Array.isArray(content)
        ? content.filter((paragraph): paragraph is string => typeof paragraph === 'string')
        : defaultItem?.content ?? [],
      displayOrder: readNumber(record, 'displayOrder', index),
      isActive: readBoolean(record, 'isActive', true),
    };
  });
}

function mapPageRecord(kind: LegalDocumentKind, record: LegalPageRecord): LegalDocumentData {
  if (!record.contentJson) {
    throw new Error(`Backend returned no content for legal page "${kind}".`);
  }

  const parsedValue: unknown = JSON.parse(record.contentJson);
  if (!isRecord(parsedValue)) {
    throw new Error(`Backend returned invalid content for legal page "${kind}".`);
  }
  const parsed = parsedValue as StoredLegalDocument;
  if (parsed.kind !== undefined && parsed.kind !== kind) {
    throw new Error(`Backend returned invalid content for legal page "${kind}".`);
  }

  const fallback = DEFAULT_LEGAL_DOCUMENTS[kind];
  const hero = isRecord(parsed.hero) ? parsed.hero : undefined;
  const content = isRecord(parsed.content) ? parsed.content : undefined;
  const valuesSettings = isRecord(parsed.valuesSettings)
    ? parsed.valuesSettings
    : isRecord(parsed.values)
      ? parsed.values
      : undefined;
  const footer = isRecord(parsed.footer) ? parsed.footer : undefined;
  const seo = isRecord(parsed.seo) ? parsed.seo : undefined;
  return {
    kind,
    hero: {
      eyebrow: readString(hero, 'eyebrow', fallback.hero.eyebrow),
      title: readString(hero, 'title', fallback.hero.title),
      description: readString(hero, 'description', fallback.hero.description),
      lastUpdated: readString(hero, 'lastUpdated', fallback.hero.lastUpdated),
    },
    content: {
      eyebrow: readString(content, 'eyebrow', fallback.content.eyebrow),
      title: readString(content, 'title', fallback.content.title),
    },
    values: {
      badge: readString(valuesSettings, 'badge', fallback.values.badge),
      title: readString(valuesSettings, 'title', fallback.values.title),
      description: readString(valuesSettings, 'description', fallback.values.description),
      bgStyle:
        valuesSettings?.bgStyle === 'surface' ? 'surface' : fallback.values.bgStyle,
      columns:
        valuesSettings?.columns === 2 || valuesSettings?.columns === 3 || valuesSettings?.columns === 4
          ? valuesSettings.columns
          : fallback.values.columns,
      displayOrder: readNumber(valuesSettings, 'displayOrder', fallback.values.displayOrder),
      isActive: readBoolean(valuesSettings, 'isActive', fallback.values.isActive),
    },
    highlights: normalizeHighlights(
      Array.isArray(parsed.values) ? parsed.values : parsed.highlights,
      fallback.highlights
    ),
    sections: normalizeSections(parsed.sections, fallback.sections),
    footer: {
      title: readString(footer, 'title', fallback.footer.title),
      description: readString(footer, 'description', fallback.footer.description),
      email: readString(footer, 'email', fallback.footer.email),
    },
    seo: {
      title: readString(seo, 'title', fallback.seo.title),
      description: readString(seo, 'description', fallback.seo.description),
      keywords: readString(seo, 'keywords', fallback.seo.keywords),
      ogImageUrl: readString(seo, 'ogImageUrl', fallback.seo.ogImageUrl),
    },
  };
}

async function fetchLegalDocument(kind: LegalDocumentKind): Promise<LegalDocumentData> {
  const response = await apiFetch<ApiEnvelope<LegalPageRecord>>(`${LEGAL_API}/${kind}`, {
    method: 'GET',
    cache: 'no-store',
  });
  return mapPageRecord(kind, response.data);
}

export async function getLegalDocument(kind: LegalDocumentKind): Promise<LegalDocumentData> {
  try {
    return await fetchLegalDocument(kind);
  } catch (error) {
    console.error(`Unable to load legal page "${kind}" from API; using bundled defaults.`, error);
    return DEFAULT_LEGAL_DOCUMENTS[kind];
  }
}

function toStoredDocument(document: LegalDocumentData): StoredLegalDocument {
  return {
    kind: document.kind,
    hero: document.hero,
    content: document.content,
    valuesSettings: document.values,
    values: document.highlights,
    sections: document.sections,
    footer: document.footer,
    seo: document.seo,
  };
}

function notifyLegalDocumentUpdated(kind: LegalDocumentKind): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<LegalDocumentKind>(LEGAL_DOCUMENT_UPDATED_EVENT, { detail: kind })
  );

  if ('BroadcastChannel' in window) {
    const channel = new BroadcastChannel(LEGAL_DOCUMENT_CHANNEL);
    channel.postMessage(kind);
    channel.close();
  }
}

export async function saveLegalDocument(
  document: LegalDocumentData
): Promise<LegalDocumentData> {
  await apiFetch<ApiEnvelope<LegalPageRecord>>(`${LEGAL_API}/${document.kind}`, {
    method: 'PUT',
    body: JSON.stringify({ contentJson: JSON.stringify(toStoredDocument(document)) }),
  });

  const saved = await fetchLegalDocument(document.kind);
  notifyLegalDocumentUpdated(document.kind);
  return saved;
}

export function subscribeToLegalDocument(
  kind: LegalDocumentKind,
  onChange: () => void
): () => void {
  const onUpdated = (event: Event) => {
    if ((event as CustomEvent<LegalDocumentKind>).detail === kind) onChange();
  };
  const channel =
    'BroadcastChannel' in window
      ? new BroadcastChannel(LEGAL_DOCUMENT_CHANNEL)
      : undefined;
  const onMessage = (event: MessageEvent<LegalDocumentKind>) => {
    if (event.data === kind) onChange();
  };

  window.addEventListener(LEGAL_DOCUMENT_UPDATED_EVENT, onUpdated);
  window.addEventListener('focus', onChange);
  channel?.addEventListener('message', onMessage);
  return () => {
    window.removeEventListener(LEGAL_DOCUMENT_UPDATED_EVENT, onUpdated);
    window.removeEventListener('focus', onChange);
    channel?.removeEventListener('message', onMessage);
    channel?.close();
  };
}
