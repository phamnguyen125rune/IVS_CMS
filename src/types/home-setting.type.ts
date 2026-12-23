export type HomeIconName =
  | 'Code2'
  | 'Palette'
  | 'Sparkles'
  | 'ShieldCheck'
  | 'Cloud'
  | 'BarChart3'
  | 'Users'
  | 'Award'
  | 'Building2'
  | 'Activity'
  | 'Layers'
  | 'Star';

export type CustomSectionBg = 'light' | 'surface' | 'dark' | 'gradient';
export type SectionBgVariant = 'default' | CustomSectionBg;
export type CustomSectionLayout = 'split-right' | 'split-left' | 'center' | 'cards';

export interface HomeCustomCard {
  title: string;
  desc: string;
  icon: HomeIconName;
  url: string;
}

export interface HomeAboutStat {
  num: string;
  label: string;
  icon: HomeIconName;
  accentColor: string;
  bgColor: string;
}

export interface HomeAboutSection {
  isVisible: boolean;
  adminLabel?: string;
  bgVariant?: SectionBgVariant;
  eyebrow: string;
  title: string;
  description: string;
  subDescription: string;
  linkText: string;
  linkUrl: string;
  stats: HomeAboutStat[];
}

export interface HomeServiceItem {
  title: string;
  desc: string;
  icon: HomeIconName;
  gradient: string;
  linkUrl: string;
}

export interface HomeServicesSection {
  isVisible: boolean;
  adminLabel?: string;
  bgVariant?: SectionBgVariant;
  eyebrow: string;
  title: string;
  description: string;
  items: HomeServiceItem[];
}

export interface HomeProjectItem {
  title: string;
  client: string;
  image: string;
  tag: string;
  url: string;
}

export interface HomeProjectsSection {
  isVisible: boolean;
  adminLabel?: string;
  bgVariant?: SectionBgVariant;
  eyebrow: string;
  title: string;
  viewAllText: string;
  viewAllUrl: string;
  items: HomeProjectItem[];
}

export interface HomeTestimonialItem {
  name: string;
  role: string;
  content: string;
  avatar: string;
  rating: number;
}

export interface HomeTestimonialsSection {
  isVisible: boolean;
  adminLabel?: string;
  bgVariant?: SectionBgVariant;
  eyebrow: string;
  title: string;
  items: HomeTestimonialItem[];
}

export interface HomeNewsSection {
  isVisible: boolean;
  adminLabel?: string;
  bgVariant?: SectionBgVariant;
  eyebrow: string;
  title: string;
  viewAllText: string;
  viewAllUrl: string;
}

export interface HomeCtaSection {
  isVisible: boolean;
  adminLabel?: string;
  bgVariant?: SectionBgVariant;
  title: string;
  description: string;
  btnText: string;
  btnUrl: string;
}

export interface HomeCustomSection {
  id: string;
  isVisible: boolean;
  adminLabel?: string;
  layout?: CustomSectionLayout;
  eyebrow: string;
  title: string;
  description: string;
  imageUrl: string;
  buttonText: string;
  buttonUrl: string;
  secondaryButtonText?: string;
  secondaryButtonUrl?: string;
  cards?: HomeCustomCard[];
  bgVariant: CustomSectionBg;
}

export interface ResHomeSettingDTO {
  settingId: number;
  maxBanners: number;
  autoSlideInterval: number;
  aboutJson?: string | null;
  servicesJson?: string | null;
  projectsJson?: string | null;
  testimonialsJson?: string | null;
  newsSectionJson?: string | null;
  ctaJson?: string | null;
  customSectionsJson?: string | null;
  sectionOrderJson?: string | null;
  updatedAt?: string | null;
  updatedBy?: number | null;
}

export interface ReqHomeSettingDTO {
  maxBanners: number;
  autoSlideInterval: number;
  aboutJson: string;
  servicesJson: string;
  projectsJson: string;
  testimonialsJson: string;
  newsSectionJson: string;
  ctaJson: string;
  customSectionsJson: string;
  sectionOrderJson: string;
}

export interface HomeContentState {
  maxBanners: number;
  autoSlideInterval: number;
  about: HomeAboutSection;
  services: HomeServicesSection;
  projects: HomeProjectsSection;
  testimonials: HomeTestimonialsSection;
  news: HomeNewsSection;
  cta: HomeCtaSection;
  customSections: HomeCustomSection[];
  sectionOrder: string[];
}

export const DEFAULT_SECTION_ORDER: string[] = [
  'about',
  'services',
  'projects',
  'testimonials',
  'news',
  'cta',
];

export const DEFAULT_HOME_ABOUT: HomeAboutSection = {
  isVisible: true,
  eyebrow: 'Về chúng tôi',
  title: 'Đối tác công nghệ đáng tin cậy của doanh nghiệp Việt',
  description:
    'Thành lập từ năm 2014, CMS đã trở thành một trong những công ty công nghệ hàng đầu Việt Nam, chuyên cung cấp giải pháp phần mềm tùy chỉnh và dịch vụ chuyển đổi số.',
  subDescription:
    'Với đội ngũ hơn 150 kỹ sư và chuyên gia, chúng tôi đã đồng hành cùng hàng trăm doanh nghiệp trong và ngoài nước, từ startup đến tập đoàn lớn.',
  linkText: 'Tìm hiểu thêm về CMS',
  linkUrl: '/gioi-thieu',
  stats: [
    {
      num: '150+',
      label: 'Chuyên gia & kỹ sư',
      icon: 'Users',
      accentColor: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      num: '10+',
      label: 'Năm kinh nghiệm',
      icon: 'Award',
      accentColor: 'text-violet-500',
      bgColor: 'bg-violet-500/10',
    },
    {
      num: '500+',
      label: 'Doanh nghiệp tin dùng',
      icon: 'Building2',
      accentColor: 'text-cyan-500',
      bgColor: 'bg-cyan-500/10',
    },
    {
      num: '99.9%',
      label: 'Uptime đảm bảo',
      icon: 'Activity',
      accentColor: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10',
    },
  ],
};

export const DEFAULT_HOME_SERVICES: HomeServicesSection = {
  isVisible: true,
  eyebrow: 'Dịch vụ giải pháp',
  title: 'Giải pháp công nghệ toàn diện',
  description:
    'Chúng tôi cung cấp đầy đủ các dịch vụ công nghệ giúp doanh nghiệp phát triển vượt trội trong kỷ nguyên số',
  items: [
    {
      title: 'Phát triển phần mềm',
      desc: 'Xây dựng ứng dụng web và mobile hiệu suất cao, đáp ứng nhu cầu kinh doanh phức tạp nhất.',
      icon: 'Code2',
      gradient: 'from-blue-600 to-indigo-600',
      linkUrl: '/dich-vu',
    },
    {
      title: 'Thiết kế UI/UX',
      desc: 'Tạo ra trải nghiệm người dùng trực quan, đẹp mắt, và dễ sử dụng trên mọi thiết bị.',
      icon: 'Palette',
      gradient: 'from-violet-600 to-purple-600',
      linkUrl: '/dich-vu',
    },
    {
      title: 'Tư vấn chuyển đổi số',
      desc: 'Hỗ trợ doanh nghiệp xây dựng lộ trình chuyển đổi số bài bản, hiệu quả và tiết kiệm chi phí.',
      icon: 'Sparkles',
      gradient: 'from-cyan-600 to-teal-600',
      linkUrl: '/dich-vu',
    },
    {
      title: 'Bảo mật hệ thống',
      desc: 'Kiểm tra, đánh giá và triển khai giải pháp bảo mật toàn diện bảo vệ dữ liệu doanh nghiệp.',
      icon: 'ShieldCheck',
      gradient: 'from-emerald-600 to-green-600',
      linkUrl: '/dich-vu',
    },
    {
      title: 'Cloud & DevOps',
      desc: 'Tối ưu hóa hạ tầng trên đám mây, CI/CD pipeline và tự động hóa quy trình vận hành.',
      icon: 'Cloud',
      gradient: 'from-amber-600 to-orange-600',
      linkUrl: '/dich-vu',
    },
    {
      title: 'Phân tích dữ liệu',
      desc: 'Khai thác và phân tích dữ liệu lớn, cung cấp insights có giá trị cho ra quyết định kinh doanh.',
      icon: 'BarChart3',
      gradient: 'from-rose-600 to-pink-600',
      linkUrl: '/dich-vu',
    },
  ],
};

export const DEFAULT_HOME_PROJECTS: HomeProjectsSection = {
  isVisible: true,
  eyebrow: 'Dự án nổi bật',
  title: 'Công trình tiêu biểu của chúng tôi',
  viewAllText: 'Xem tất cả dự án',
  viewAllUrl: '/du-an',
  items: [
    {
      title: 'Nền tảng Thương mại điện tử TechMart',
      client: 'TechMart Vietnam',
      image:
        'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=600&h=338&fit=crop&auto=format',
      tag: 'E-Commerce',
      url: '/du-an',
    },
    {
      title: 'Ứng dụng quản lý chuỗi cung ứng',
      client: 'VN Logistics Group',
      image:
        'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=600&h=338&fit=crop&auto=format',
      tag: 'Enterprise',
      url: '/du-an',
    },
    {
      title: 'Hệ thống LMS cho EduTech',
      client: 'EduTech Vietnam',
      image:
        'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&h=338&fit=crop&auto=format',
      tag: 'Education',
      url: '/du-an',
    },
    {
      title: 'Dashboard phân tích dữ liệu thời gian thực',
      client: 'FinTech Solutions',
      image:
        'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&h=338&fit=crop&auto=format',
      tag: 'FinTech',
      url: '/du-an',
    },
  ],
};

export const DEFAULT_HOME_TESTIMONIALS: HomeTestimonialsSection = {
  isVisible: true,
  eyebrow: 'Đánh giá từ khách hàng',
  title: 'Khách hàng nói gì về chúng tôi',
  items: [
    {
      name: 'Nguyễn Hoàng Nam',
      role: 'CEO, TechStart Vietnam',
      content:
        'CMS đã giúp chúng tôi xây dựng nền tảng số vững chắc. Đội ngũ chuyên nghiệp, quy trình làm việc rõ ràng và sản phẩm vượt kỳ vọng.',
      avatar:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=64&h=64&fit=crop&auto=format',
      rating: 5,
    },
    {
      name: 'Trần Thị Bảo Châu',
      role: 'CTO, RetailVN Corporation',
      content:
        'Trong 3 tháng hợp tác, CMS đã deliver đúng cam kết và còn vượt xa kỳ vọng về chất lượng. Tôi đánh giá cao sự chuyên nghiệp và tận tâm của toàn đội.',
      avatar:
        'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=64&h=64&fit=crop&auto=format',
      rating: 5,
    },
    {
      name: 'Lê Minh Đức',
      role: 'Founder, FinTech Solutions',
      content:
        'Giải pháp bảo mật mà CMS triển khai đã giúp chúng tôi đạt được chứng chỉ PCI DSS. Đây là bước ngoặt quan trọng cho sự phát triển của công ty.',
      avatar:
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=64&h=64&fit=crop&auto=format',
      rating: 5,
    },
  ],
};

export const DEFAULT_HOME_NEWS: HomeNewsSection = {
  isVisible: true,
  eyebrow: 'Tin tức & Bài viết',
  title: 'Cập nhật mới nhất',
  viewAllText: 'Tất cả bài viết',
  viewAllUrl: '/bai-viet',
};

export const DEFAULT_HOME_CTA: HomeCtaSection = {
  isVisible: true,
  title: 'Sẵn sàng chuyển đổi cùng doanh nghiệp chúng tôi?',
  description:
    'Liên hệ ngay hôm nay để nhận tư vấn miễn phí giải pháp công nghệ toàn diện từ đội ngũ chuyên gia.',
  btnText: 'Liên hệ với chúng tôi',
  btnUrl: '/lien-he',
};

export function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw || !raw.trim()) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    return (parsed as T) ?? fallback;
  } catch {
    return fallback;
  }
}

export function buildHomeContentState(dto?: ResHomeSettingDTO | null): HomeContentState {
  const customSections = safeParseJson<HomeCustomSection[]>(dto?.customSectionsJson, []);
  const rawOrder = safeParseJson<string[]>(dto?.sectionOrderJson, DEFAULT_SECTION_ORDER);

  // Ensure every built-in and custom section appears once in sectionOrder
  const validKeys = new Set([
    ...DEFAULT_SECTION_ORDER,
    ...customSections.map((s) => `custom:${s.id}`),
  ]);
  const dedupedOrder: string[] = [];
  for (const key of rawOrder) {
    if (validKeys.has(key) && !dedupedOrder.includes(key)) {
      dedupedOrder.push(key);
    }
  }
  for (const key of validKeys) {
    if (!dedupedOrder.includes(key)) {
      dedupedOrder.push(key);
    }
  }

  return {
    maxBanners: dto?.maxBanners && dto.maxBanners >= 1 ? dto.maxBanners : 5,
    autoSlideInterval:
      dto?.autoSlideInterval !== undefined && dto?.autoSlideInterval !== null
        ? dto.autoSlideInterval
        : 6000,
    about: {
      ...DEFAULT_HOME_ABOUT,
      ...safeParseJson<Partial<HomeAboutSection>>(dto?.aboutJson, {}),
    },
    services: {
      ...DEFAULT_HOME_SERVICES,
      ...safeParseJson<Partial<HomeServicesSection>>(dto?.servicesJson, {}),
    },
    projects: {
      ...DEFAULT_HOME_PROJECTS,
      ...safeParseJson<Partial<HomeProjectsSection>>(dto?.projectsJson, {}),
    },
    testimonials: {
      ...DEFAULT_HOME_TESTIMONIALS,
      ...safeParseJson<Partial<HomeTestimonialsSection>>(dto?.testimonialsJson, {}),
    },
    news: {
      ...DEFAULT_HOME_NEWS,
      ...safeParseJson<Partial<HomeNewsSection>>(dto?.newsSectionJson, {}),
    },
    cta: {
      ...DEFAULT_HOME_CTA,
      ...safeParseJson<Partial<HomeCtaSection>>(dto?.ctaJson, {}),
    },
    customSections,
    sectionOrder: dedupedOrder,
  };
}

export function serializeHomeContentState(state: HomeContentState): ReqHomeSettingDTO {
  return {
    maxBanners: Math.min(20, Math.max(1, Math.round(state.maxBanners || 5))),
    autoSlideInterval:
      state.autoSlideInterval <= 0
        ? 0
        : Math.min(60000, Math.max(1000, Math.round(state.autoSlideInterval))),
    aboutJson: JSON.stringify(state.about),
    servicesJson: JSON.stringify(state.services),
    projectsJson: JSON.stringify(state.projects),
    testimonialsJson: JSON.stringify(state.testimonials),
    newsSectionJson: JSON.stringify(state.news),
    ctaJson: JSON.stringify(state.cta),
    customSectionsJson: JSON.stringify(state.customSections),
    sectionOrderJson: JSON.stringify(state.sectionOrder),
  };
}
