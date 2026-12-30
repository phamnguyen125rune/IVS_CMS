import type {
  ProjectContentData,
  ProjectDraft,
  ProjectRecord,
  ProjectSectionKey,
} from '@/types/project.type';

export const CURRENT_PROJECT_SCHEMA_VERSION = 1;

export const PROJECT_SECTION_KEYS: ProjectSectionKey[] = [
  'meta',
  'results',
  'overview',
  'richContent',
  'challengeSolution',
  'gallery',
  'testimonial',
];

export const PROJECT_SECTION_META: Record<
  ProjectSectionKey,
  { label: string; description: string }
> = {
  meta: {
    label: 'Thông số dự án (Meta Bar)',
    description: '4 thẻ thông tin nổi bật: Khách hàng, Thời gian, Quy mô đội ngũ, Lĩnh vực...',
  },
  results: {
    label: 'Kết quả nổi bật',
    description: 'Các thẻ chỉ số KPI đạt được kèm màu nền, số cột và icon.',
  },
  overview: {
    label: 'Tổng quan dự án',
    description: 'Các đoạn văn mô tả bối cảnh và mục tiêu triển khai dự án.',
  },
  richContent: {
    label: 'Nội dung HTML nâng cao',
    description: 'Soạn thảo tự do bằng CKEditor (ảnh, bảng, video, trích dẫn, heading...).',
  },
  challengeSolution: {
    label: 'Bài toán & Giải pháp',
    description: 'Hai cột thẻ trình bày thách thức gặp phải và giải pháp công nghệ áp dụng.',
  },
  gallery: {
    label: 'Hình ảnh giao diện thực tế',
    description: 'Lưới hình ảnh sản phẩm/hệ thống kèm chú thích từng ảnh.',
  },
  testimonial: {
    label: 'Đánh giá khách hàng',
    description: 'Khung trích dẫn nhận xét của đại diện khách hàng.',
  },
};

export const DEFAULT_PROJECT_CONTENT: ProjectContentData = {
  schemaVersion: CURRENT_PROJECT_SCHEMA_VERSION,
  settings: {
    sectionOrder: [...PROJECT_SECTION_KEYS],
    showHero: true,
    showMeta: true,
    showResults: true,
    showOverview: true,
    showRichContent: false,
    showChallengeSolution: true,
    showGallery: true,
    showTestimonial: true,
    showTechStack: true,
    showCta: true,
    showRelated: true,
    heroBgMode: 'theme',
    heroBgColorStart: '#0f172a',
    heroBgColorEnd: '#1e3a5f',
    heroBgOverlayOpacity: 60,
    duration: '',
    teamSize: '',
    websiteUrl: '',
    heroPrimaryBtnText: 'Ghé thăm Website',
    resultsTitle: 'Kết quả nổi bật đạt được',
    resultsColumns: 4,
    resultsTheme: 'dark',
    overviewTitle: 'Tổng quan dự án',
    richContentTitle: 'Phân tích chi tiết',
    galleryTitle: 'Hình ảnh giao diện thực tế',
    galleryColumns: 3,
    techStackTitle: 'Công nghệ sử dụng',
    ctaTitle: 'Bạn có ý tưởng dự án mới?',
    ctaDescription:
      'Đội ngũ tư vấn kiến trúc công nghệ sẵn sàng hỗ trợ khảo sát và lên giải pháp tối ưu nhất cho bạn.',
    ctaBtnText: 'Nhận tư vấn giải pháp',
    ctaBtnUrl: '/lien-he',
    seoTitle: '',
    seoDescription: '',
    seoOgImageUrl: '',
  },
  metaItems: [
    {
      key: 'client',
      label: 'Khách hàng',
      value: 'Công ty Cổ phần ABC',
      iconKey: 'Briefcase',
      colorTheme: 'blue',
      isActive: true,
    },
    {
      key: 'duration',
      label: 'Thời gian',
      value: '3 tháng',
      iconKey: 'Compass',
      colorTheme: 'emerald',
      isActive: true,
    },
    {
      key: 'teamSize',
      label: 'Quy mô đội ngũ',
      value: '6 thành viên',
      iconKey: 'Users',
      colorTheme: 'violet',
      isActive: true,
    },
    {
      key: 'category',
      label: 'Lĩnh vực',
      value: 'Chuyển đổi số',
      iconKey: 'Code2',
      colorTheme: 'amber',
      isActive: true,
    },
  ],
  results: [
    {
      id: 'res-1',
      metric: '+150%',
      label: 'Tăng hiệu suất vận hành',
      iconKey: 'TrendingUp',
      colorTheme: 'blue',
      isActive: true,
    },
    {
      id: 'res-2',
      metric: '-40%',
      label: 'Giảm thời gian xử lý',
      iconKey: 'Zap',
      colorTheme: 'emerald',
      isActive: true,
    },
    {
      id: 'res-3',
      metric: '99.9%',
      label: 'Độ ổn định hệ thống',
      iconKey: 'ShieldCheck',
      colorTheme: 'violet',
      isActive: true,
    },
    {
      id: 'res-4',
      metric: '4.9/5',
      label: 'Mức độ hài lòng',
      iconKey: 'Award',
      colorTheme: 'amber',
      isActive: true,
    },
  ],
  overviewParagraphs: [
    'Dự án tập trung xây dựng nền tảng quản lý hiện đại, giúp doanh nghiệp chuẩn hóa quy trình vận hành và theo dõi dữ liệu theo thời gian thực.',
    'Hệ thống được thiết kế với giao diện trực quan, tối ưu trải nghiệm người dùng trên cả máy tính và thiết bị di động.',
  ],
  richContentHtml:
    '<h3>Điểm nhấn kiến trúc</h3><p>Giải pháp áp dụng kiến trúc module hóa, dễ dàng mở rộng và tích hợp với các hệ thống nội bộ sẵn có của doanh nghiệp.</p>',
  challengesTitle: 'Bài toán & Thách thức',
  challenges: [
    {
      id: 'chal-1',
      text: 'Dữ liệu phân tán nhiều nơi: Thông tin trước đây được lưu trữ rời rạc trên nhiều file và công cụ khác nhau, gây khó khăn khi tổng hợp báo cáo.',
      isActive: true,
    },
    {
      id: 'chal-2',
      text: 'Quy trình phê duyệt thủ công: Các bước kiểm duyệt mất nhiều thời gian chờ đợi và khó theo dõi trạng thái xử lý theo thời gian thực.',
      isActive: true,
    },
  ],
  solutionsTitle: 'Giải pháp áp dụng',
  solutions: [
    {
      id: 'sol-1',
      text: 'Tập trung hóa dữ liệu: Xây dựng cơ sở dữ liệu thống nhất với phân quyền chi tiết theo từng vai trò và phòng ban.',
      isActive: true,
    },
    {
      id: 'sol-2',
      text: 'Tự động hóa quy trình: Thiết lập luồng xử lý thông minh kèm thông báo tức thời, rút ngắn thời gian hoàn thành công việc.',
      isActive: true,
    },
  ],
  gallery: [
    {
      id: 'gal-1',
      imageUrl: 'https://placehold.co/800x500/0f172a/f8fafc?text=Man+hinh+tong+quan',
      caption: 'Màn hình tổng quan (Dashboard) theo dõi chỉ số',
      isActive: true,
    },
    {
      id: 'gal-2',
      imageUrl: 'https://placehold.co/800x500/1e293b/f8fafc?text=Quan+ly+quy+trinh',
      caption: 'Giao diện quản lý quy trình và báo cáo',
      isActive: true,
    },
    {
      id: 'gal-3',
      imageUrl: 'https://placehold.co/800x500/334155/f8fafc?text=Giao+dien+Mobile',
      caption: 'Phiên bản tối ưu trên thiết bị di động',
      isActive: true,
    },
  ],
  testimonial: {
    quote:
      'Hệ thống mới giúp đội ngũ của chúng tôi tiết kiệm đáng kể thời gian vận hành hàng ngày và có cái nhìn rõ ràng hơn về số liệu kinh doanh.',
    author: 'Nguyễn Văn A',
    role: 'Giám đốc Vận hành',
    company: 'Công ty ABC',
  },
  technologies: ['Next.js', 'TypeScript', 'Spring Boot', 'PostgreSQL'],
};

export function normalizeProjectSectionOrder(
  order?: ProjectSectionKey[] | null
): ProjectSectionKey[] {
  const valid = new Set<ProjectSectionKey>(PROJECT_SECTION_KEYS);
  const result: ProjectSectionKey[] = [];

  if (Array.isArray(order)) {
    for (const key of order) {
      if (valid.has(key) && !result.includes(key)) {
        result.push(key);
      }
    }
  }
  for (const key of PROJECT_SECTION_KEYS) {
    if (!result.includes(key)) {
      result.push(key);
    }
  }
  return result;
}

function normalizeColumns(value: unknown, fallback: 2 | 3 | 4): 2 | 3 | 4 {
  return value === 2 || value === 3 || value === 4 ? value : fallback;
}

function normalizeOverlayOpacity(value: unknown, fallback = 60): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.max(0, Math.min(90, Math.round(num)));
}

function normalizeHeroBgMode(value: unknown): ProjectContentData['settings']['heroBgMode'] {
  return value === 'custom_gradient' || value === 'image' ? value : 'theme';
}

function normalizeResultsTheme(value: unknown): ProjectContentData['settings']['resultsTheme'] {
  return value === 'primary' || value === 'surface' ? value : 'dark';
}

export function parseProjectContent(contentJson?: string | null): ProjectContentData {
  if (!contentJson) {
    return structuredClone(DEFAULT_PROJECT_CONTENT);
  }
  try {
    const parsed = JSON.parse(contentJson) as Partial<ProjectContentData> | null;
    if (!parsed || typeof parsed !== 'object') {
      return structuredClone(DEFAULT_PROJECT_CONTENT);
    }

    const rawSettings = (
      parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}
    ) as Partial<ProjectContentData['settings']>;

    const mergedSettings: ProjectContentData['settings'] = {
      ...DEFAULT_PROJECT_CONTENT.settings,
      ...rawSettings,
      sectionOrder: normalizeProjectSectionOrder(rawSettings.sectionOrder),
      heroBgMode: normalizeHeroBgMode(rawSettings.heroBgMode),
      heroBgOverlayOpacity: normalizeOverlayOpacity(rawSettings.heroBgOverlayOpacity, 60),
      resultsColumns: normalizeColumns(rawSettings.resultsColumns, 4),
      resultsTheme: normalizeResultsTheme(rawSettings.resultsTheme),
      galleryColumns: normalizeColumns(rawSettings.galleryColumns, 3),
    };

    const metaItems =
      Array.isArray(parsed.metaItems) && parsed.metaItems.length > 0
        ? parsed.metaItems
            .filter((item): item is NonNullable<typeof item> =>
              Boolean(item && typeof item === 'object')
            )
            .map((item, idx) => ({
              key: item.key || 'custom',
              label: typeof item.label === 'string' ? item.label : `Thông số ${idx + 1}`,
              value: typeof item.value === 'string' ? item.value : '',
              iconKey: item.iconKey || 'Briefcase',
              colorTheme: item.colorTheme || 'blue',
              isActive: item.isActive !== false,
            }))
        : structuredClone(DEFAULT_PROJECT_CONTENT.metaItems);

    const results = Array.isArray(parsed.results)
      ? parsed.results
          .filter((item): item is NonNullable<typeof item> =>
            Boolean(item && typeof item === 'object')
          )
          .map((item, idx) => ({
            id: typeof item.id === 'string' && item.id ? item.id : `res-${idx}`,
            metric: typeof item.metric === 'string' ? item.metric : '',
            label: typeof item.label === 'string' ? item.label : '',
            iconKey: item.iconKey,
            colorTheme: item.colorTheme,
            isActive: item.isActive !== false,
          }))
      : [];

    const overviewParagraphs = Array.isArray(parsed.overviewParagraphs)
      ? parsed.overviewParagraphs.filter((p): p is string => typeof p === 'string')
      : [];

    const normalizeBullets = (list: unknown, prefix: string) =>
      Array.isArray(list)
        ? list
            .filter((item): item is { id?: string; text?: string; isActive?: boolean } =>
              Boolean(item && typeof item === 'object')
            )
            .map((item, idx) => ({
              id: typeof item.id === 'string' && item.id ? item.id : `${prefix}-${idx}`,
              text: typeof item.text === 'string' ? item.text : '',
              isActive: item.isActive !== false,
            }))
        : [];

    const gallery = Array.isArray(parsed.gallery)
      ? parsed.gallery
          .filter((item): item is NonNullable<typeof item> =>
            Boolean(item && typeof item === 'object')
          )
          .map((item, idx) => ({
            id: typeof item.id === 'string' && item.id ? item.id : `img-${idx}`,
            imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : '',
            caption: typeof item.caption === 'string' ? item.caption : '',
            isActive: item.isActive !== false,
          }))
      : [];

    const rawTestimonial = parsed.testimonial;
    const testimonial =
      rawTestimonial && typeof rawTestimonial === 'object'
        ? {
            quote: typeof rawTestimonial.quote === 'string' ? rawTestimonial.quote : '',
            author: typeof rawTestimonial.author === 'string' ? rawTestimonial.author : '',
            role: typeof rawTestimonial.role === 'string' ? rawTestimonial.role : '',
            company: typeof rawTestimonial.company === 'string' ? rawTestimonial.company : '',
            avatarUrl: typeof rawTestimonial.avatarUrl === 'string' ? rawTestimonial.avatarUrl : '',
          }
        : null;

    const technologies = Array.isArray(parsed.technologies)
      ? Array.from(
          new Set(
            parsed.technologies
              .filter((t): t is string => typeof t === 'string')
              .map((t) => t.trim())
              .filter(Boolean)
          )
        )
      : [];

    return {
      schemaVersion:
        typeof parsed.schemaVersion === 'number' && Number.isInteger(parsed.schemaVersion)
          ? parsed.schemaVersion
          : CURRENT_PROJECT_SCHEMA_VERSION,
      settings: mergedSettings,
      metaItems:
        metaItems.length > 0 ? metaItems : structuredClone(DEFAULT_PROJECT_CONTENT.metaItems),
      results,
      overviewParagraphs,
      richContentHtml: typeof parsed.richContentHtml === 'string' ? parsed.richContentHtml : '',
      challengesTitle:
        typeof parsed.challengesTitle === 'string' && parsed.challengesTitle.trim()
          ? parsed.challengesTitle
          : DEFAULT_PROJECT_CONTENT.challengesTitle,
      challenges: normalizeBullets(parsed.challenges, 'chl'),
      solutionsTitle:
        typeof parsed.solutionsTitle === 'string' && parsed.solutionsTitle.trim()
          ? parsed.solutionsTitle
          : DEFAULT_PROJECT_CONTENT.solutionsTitle,
      solutions: normalizeBullets(parsed.solutions, 'sol'),
      gallery,
      testimonial,
      technologies,
    };
  } catch {
    return structuredClone(DEFAULT_PROJECT_CONTENT);
  }
}

export function serializeProjectContent(content: ProjectContentData): string {
  const normalized = parseProjectContent(
    JSON.stringify({
      ...content,
      schemaVersion: CURRENT_PROJECT_SCHEMA_VERSION,
    })
  );
  return JSON.stringify(normalized);
}

export function recordToProjectDraft(record: ProjectRecord): ProjectDraft {
  return {
    projectId: record.projectId,
    title: record.title || '',
    slug: record.slug || '',
    clientName: record.clientName || '',
    category: record.category || 'Enterprise',
    year: record.year || '',
    heroImageUrl: record.heroImageUrl || '',
    summary: record.summary || '',
    isFeatured: Boolean(record.isFeatured),
    displayOrder: record.displayOrder ?? 0,
    isActive: record.isActive !== false,
    content: parseProjectContent(record.contentJson),
  };
}

export function slugifyProject(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function createItemId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getProjectGridClass(columns?: number): string {
  if (columns === 2) return 'grid-cols-1 sm:grid-cols-2';
  if (columns === 4) return 'grid-cols-2 sm:grid-cols-4';
  return 'grid-cols-1 sm:grid-cols-3';
}
