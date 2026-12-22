import {
  Award,
  Briefcase,
  CheckCircle2,
  Code2,
  Compass,
  Eye,
  Globe,
  Heart,
  Lightbulb,
  Rocket,
  Shield,
  Sparkles,
  Star,
  Target,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type {
  AboutColorTheme,
  AboutIconKey,
  AboutPageData,
  AboutSectionKey,
  AboutSettings,
} from '@/types/about.type';

export const ABOUT_SECTION_KEYS: AboutSectionKey[] = ['hero', 'values', 'timeline', 'team', 'cta'];

export const ABOUT_SECTION_META: Record<AboutSectionKey, { label: string; description: string }> = {
  hero: {
    label: 'Hero (Phần mở đầu)',
    description: 'Tiêu đề lớn, nhãn nhỏ, đoạn giới thiệu, màu/ảnh nền và nút kêu gọi hành động.',
  },
  values: {
    label: 'Sứ mệnh / Tầm nhìn / Giá trị',
    description: 'Các thẻ giá trị cốt lõi kèm icon, màu chủ đề và số cột hiển thị.',
  },
  timeline: {
    label: 'Lịch sử hình thành',
    description: 'Dòng thời gian các cột mốc phát triển qua từng năm.',
  },
  team: {
    label: 'Đội ngũ lãnh đạo',
    description: 'Danh sách thành viên, ảnh đại diện, chức vụ và thông tin liên hệ.',
  },
  cta: {
    label: 'Kêu gọi hành động (CTA)',
    description: 'Banner ảnh cuối trang với tiêu đề, lớp phủ mờ và các nút điều hướng.',
  },
};

export const ABOUT_ICON_MAP: Record<AboutIconKey, LucideIcon> = {
  Target,
  Eye,
  Heart,
  Shield,
  Sparkles,
  Award,
  Users,
  Lightbulb,
  Rocket,
  Globe,
  CheckCircle2,
  Zap,
  Compass,
  Star,
  Briefcase,
  Code2,
};

export const ABOUT_ICON_OPTIONS: { key: AboutIconKey; label: string }[] = [
  { key: 'Target', label: 'Mục tiêu' },
  { key: 'Eye', label: 'Tầm nhìn' },
  { key: 'Heart', label: 'Tận tâm' },
  { key: 'Shield', label: 'Tin cậy' },
  { key: 'Sparkles', label: 'Sáng tạo' },
  { key: 'Award', label: 'Thành tựu' },
  { key: 'Users', label: 'Con người' },
  { key: 'Lightbulb', label: 'Ý tưởng' },
  { key: 'Rocket', label: 'Tăng trưởng' },
  { key: 'Globe', label: 'Toàn cầu' },
  { key: 'CheckCircle2', label: 'Chất lượng' },
  { key: 'Zap', label: 'Tốc độ' },
  { key: 'Compass', label: 'Định hướng' },
  { key: 'Star', label: 'Xuất sắc' },
  { key: 'Briefcase', label: 'Chuyên nghiệp' },
  { key: 'Code2', label: 'Công nghệ' },
];

export const ABOUT_COLOR_THEME_MAP: Record<
  AboutColorTheme,
  { label: string; iconWrapClass: string; swatchClass: string }
> = {
  blue: {
    label: 'Xanh dương',
    iconWrapClass: 'text-blue-600 bg-blue-50 dark:text-blue-300 dark:bg-blue-950/60',
    swatchClass: 'bg-blue-500',
  },
  violet: {
    label: 'Tím',
    iconWrapClass: 'text-violet-600 bg-violet-50 dark:text-violet-300 dark:bg-violet-950/60',
    swatchClass: 'bg-violet-500',
  },
  rose: {
    label: 'Hồng đỏ',
    iconWrapClass: 'text-rose-600 bg-rose-50 dark:text-rose-300 dark:bg-rose-950/60',
    swatchClass: 'bg-rose-500',
  },
  emerald: {
    label: 'Xanh lá',
    iconWrapClass: 'text-emerald-600 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/60',
    swatchClass: 'bg-emerald-500',
  },
  amber: {
    label: 'Vàng cam',
    iconWrapClass: 'text-amber-600 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/60',
    swatchClass: 'bg-amber-500',
  },
  cyan: {
    label: 'Xanh ngọc',
    iconWrapClass: 'text-cyan-600 bg-cyan-50 dark:text-cyan-300 dark:bg-cyan-950/60',
    swatchClass: 'bg-cyan-500',
  },
  indigo: {
    label: 'Chàm',
    iconWrapClass: 'text-indigo-600 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-950/60',
    swatchClass: 'bg-indigo-500',
  },
  slate: {
    label: 'Xám đá',
    iconWrapClass: 'text-slate-600 bg-slate-100 dark:text-slate-300 dark:bg-slate-800',
    swatchClass: 'bg-slate-500',
  },
};

export const ABOUT_COLOR_THEME_OPTIONS: AboutColorTheme[] = [
  'blue',
  'violet',
  'rose',
  'emerald',
  'amber',
  'cyan',
  'indigo',
  'slate',
];

export const VALUES_GRID_CLASS_MAP: Record<number, string> = {
  2: 'grid-cols-1 @3xl:grid-cols-2',
  3: 'grid-cols-1 @3xl:grid-cols-3',
  4: 'grid-cols-1 @xl:grid-cols-2 @5xl:grid-cols-4',
};

export const TEAM_GRID_CLASS_MAP: Record<number, string> = {
  3: 'grid-cols-2 @3xl:grid-cols-3',
  4: 'grid-cols-2 @3xl:grid-cols-4',
  5: 'grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-5',
  6: 'grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-6',
};

export function isSafeUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim().toLowerCase();
  if (!trimmed) return false;
  return (
    (trimmed.startsWith('/') && !trimmed.startsWith('//')) ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

export function isExternalUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim().toLowerCase();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

export function getAboutIconComponent(iconKey?: string | null): LucideIcon {
  return iconKey && iconKey in ABOUT_ICON_MAP ? ABOUT_ICON_MAP[iconKey as AboutIconKey] : Target;
}

export function getAboutColorThemeClass(colorTheme?: string | null): string {
  return colorTheme && colorTheme in ABOUT_COLOR_THEME_MAP
    ? ABOUT_COLOR_THEME_MAP[colorTheme as AboutColorTheme].iconWrapClass
    : ABOUT_COLOR_THEME_MAP.blue.iconWrapClass;
}

export function normalizeSectionOrder(order?: string[] | null): AboutSectionKey[] {
  const result: AboutSectionKey[] = [];
  if (Array.isArray(order)) {
    for (const k of order) {
      if (
        ABOUT_SECTION_KEYS.includes(k as AboutSectionKey) &&
        !result.includes(k as AboutSectionKey)
      ) {
        result.push(k as AboutSectionKey);
      }
    }
  }
  for (const k of ABOUT_SECTION_KEYS) {
    if (!result.includes(k)) result.push(k);
  }
  return result;
}

export const DEFAULT_ABOUT_SETTINGS: AboutSettings = {
  sectionOrder: ['hero', 'values', 'timeline', 'team', 'cta'],
  showHero: true,
  showValues: true,
  showTimeline: true,
  showTeam: true,
  showCta: true,
  heroEyebrow: 'Về chúng tôi',
  heroTitle: 'Chúng tôi là CMS',
  heroDescription:
    'Hơn 10 năm kiến tạo giải pháp công nghệ, chúng tôi tin rằng mỗi doanh nghiệp đều xứng đáng được trang bị công cụ tốt nhất để thành công trong thời đại số.',
  heroBgMode: 'theme',
  heroBgColorStart: '#0f172a',
  heroBgColorEnd: '#1e3a5f',
  heroBgImageUrl: '',
  heroBgOverlayOpacity: 60,
  heroPrimaryBtnText: '',
  heroPrimaryBtnUrl: '',
  heroSecondaryBtnText: '',
  heroSecondaryBtnUrl: '',
  valuesEyebrow: '',
  valuesTitle: '',
  valuesDescription: '',
  valuesColumns: 3,
  valuesBgVariant: 'background',
  timelineEyebrow: 'Lịch sử hình thành',
  timelineTitle: 'Hành trình 10 năm phát triển',
  timelineDescription: '',
  timelineBgVariant: 'background',
  teamEyebrow: 'Đội ngũ lãnh đạo',
  teamTitle: 'Những con người tài năng',
  teamDescription:
    'Đội ngũ lãnh đạo với kinh nghiệm dày dặn, đam mê công nghệ và cam kết với sự thành công của khách hàng',
  teamColumns: 6,
  teamBgVariant: 'surface',
  ctaTitle: 'Muốn gia nhập đội ngũ CMS?',
  ctaDescription: '',
  ctaImageUrl:
    'https://images.unsplash.com/photo-1497366412874-3415097a27e7?w=1400&h=400&fit=crop&auto=format',
  ctaImageAlt: 'CMS office',
  ctaOverlayOpacity: 60,
  ctaPrimaryBtnText: 'Xem cơ hội nghề nghiệp',
  ctaPrimaryBtnUrl: '/tuyen-dung',
  ctaSecondaryBtnText: '',
  ctaSecondaryBtnUrl: '',
  seoTitle: 'Giới thiệu | CMS',
  seoDescription: 'Hơn 10 năm kiến tạo giải pháp công nghệ cho doanh nghiệp.',
  seoOgImageUrl: '',
};

/** Minimal safe fallback if API is temporarily unreachable; real seed lives in DatabaseInitializer.java. */
export const DEFAULT_ABOUT_DATA: AboutPageData = {
  settings: DEFAULT_ABOUT_SETTINGS,
  values: [],
  timeline: [],
  team: [],
};
