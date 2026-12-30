'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

import {
  Search,
  ChevronDown,
  Globe,
  Share2,
  ExternalLink,
  Menu,
  X,
  Phone,
  Mail,
  LogOut,
  UserRound,
} from 'lucide-react';
import { settingService } from '@/services/setting.service';
import type { GeneralInfo } from '@/types/setting.type';
import { resolveAssetUrl } from '@/utils/asset-url';
import ThemeToggle from '@/components/theme/ThemeToggle';

interface MenuItem {
  menuId: number;
  parentId: number | null;
  title: string;
  url: string;
  displayOrder: number;
  level: number;
  visible: boolean;
  createdAt?: string;
  createdBy?: number;
  updatedAt?: string;
  updatedBy?: number;
}

const DEFAULT_CLIENT_MENUS: MenuItem[] = [
  {
    menuId: -1,
    parentId: null,
    title: 'Trang chủ',
    url: '/',
    displayOrder: 1,
    level: 1,
    visible: true,
  },
  {
    menuId: -2,
    parentId: null,
    title: 'Giới thiệu',
    url: '/about',
    displayOrder: 2,
    level: 1,
    visible: true,
  },
  {
    menuId: -3,
    parentId: null,
    title: 'Bài viết',
    url: '/bai-viet',
    displayOrder: 3,
    level: 1,
    visible: true,
  },
  {
    menuId: -4,
    parentId: null,
    title: 'Dự án',
    url: '/du-an',
    displayOrder: 4,
    level: 1,
    visible: true,
  },
  {
    menuId: -5,
    parentId: null,
    title: 'Đối tác',
    url: '/doi-tac',
    displayOrder: 5,
    level: 1,
    visible: true,
  },
  {
    menuId: -6,
    parentId: null,
    title: 'Tuyển dụng',
    url: '/tuyen-dung',
    displayOrder: 6,
    level: 1,
    visible: true,
  },
  {
    menuId: -7,
    parentId: null,
    title: 'Liên hệ',
    url: '/lien-he',
    displayOrder: 7,
    level: 1,
    visible: true,
  },
];

const languages = [
  {
    code: 'vi',
    label: 'Tiếng Việt',
    flag: '🇻🇳',
  },
  {
    code: 'en',
    label: 'English',
    flag: '🇺🇸',
  },
  {
    code: 'ja',
    label: '日本語',
    flag: '🇯🇵',
  },
];

interface ClientNavbarProps {
  language: string;
  initialGeneralInfo?: GeneralInfo | null;
}

const defaultGeneralInfo: GeneralInfo = {
  logo: 'default-logo.png',
  companyName: 'CMS Technology',
  websiteName: 'CMS Portal',
  websiteDescription: '',
  email: '',
  facebookLink: '',
  twitterLink: '',
  instagramLink: '',
  linkedinLink: '',
  youtubeLink: '',
  zaloLink: '',
  companyPhoneNumber: '',
  address: '',
  workingHours: '',
  mapEmbedUrl: '',
  footerLinks: '',
};

export default function ClientNavbar({ language, initialGeneralInfo }: ClientNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [langOpen, setLangOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userSummary, setUserSummary] = useState<{
    fullName?: string;
    email?: string;
    avatarUrl?: string | null;
  } | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const [generalInfo, setGeneralInfo] = useState<GeneralInfo>(() => ({
    ...defaultGeneralInfo,
    ...(initialGeneralInfo ?? {}),
  }));

  const dropdownTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const activeLang = languages.find((lang) => lang.code === language) || languages[0];

  useEffect(() => {
    let cancelled = false;
    const loadProfile = () => {
      fetch('/api/auth/profile', { cache: 'no-store' })
        .then(async (res) => {
          if (!res.ok) return null;
          const profile = await res.json();
          if (profile?.authenticated === false) return null;
          return profile;
        })
        .then((profile) => {
          if (cancelled) return;
          setIsAuthenticated(Boolean(profile));
          setUserSummary(
            profile
              ? {
                  fullName: profile.fullName,
                  email: profile.email,
                  avatarUrl: profile.avatarUrl,
                }
              : null
          );
        })
        .catch(() => {
          if (!cancelled) {
            setIsAuthenticated(false);
            setUserSummary(null);
          }
        });
    };

    loadProfile();
    window.addEventListener('profile-updated', loadProfile);
    return () => {
      cancelled = true;
      window.removeEventListener('profile-updated', loadProfile);
    };
  }, [pathname]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [userMenuOpen]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setIsAuthenticated(false);
      setUserSummary(null);
      setUserMenuOpen(false);
      router.push(`/${language}`);
      router.refresh();
    }
  };

  useEffect(() => {
    if (initialGeneralInfo !== undefined) {
      return;
    }

    const fetchGeneralInfo = async () => {
      try {
        const response = await settingService.getGeneralInfo();

        if (response?.data) {
          setGeneralInfo({
            ...defaultGeneralInfo,
            ...response.data,
          });
        }
      } catch (error) {
        console.error('Fetch general info error:', error);
      }
    };

    fetchGeneralInfo();
  }, [initialGeneralInfo]);

  useEffect(() => {
    const fetchMenus = async () => {
      try {
        setLoading(true);

        const response = await fetch('/api/v1/menus', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
          cache: 'no-store',
        });

        if (!response.ok) {
          throw new Error(`Không thể lấy menu: ${response.status}`);
        }

        const data: MenuItem[] = await response.json();
        const visibleMenus = data
          .filter((menu) => menu.visible)
          .sort((a, b) => a.displayOrder - b.displayOrder);

        setMenus(visibleMenus.length > 0 ? visibleMenus : DEFAULT_CLIENT_MENUS);
      } catch (error) {
        console.error('Fetch menu error:', error);
        setMenus(DEFAULT_CLIENT_MENUS);
      } finally {
        setLoading(false);
      }
    };

    fetchMenus();

    const channel = new BroadcastChannel('menu-updated');

    channel.onmessage = (event) => {
      if (event.data?.type === 'updated') {
        fetchMenus();
      }
    };

    return () => {
      channel.close();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (dropdownTimer.current) {
        clearTimeout(dropdownTimer.current);
      }
    };
  }, []);

  const getLocalizedPath = (path: string) => {
    if (!path) {
      return `/${language}`;
    }

    const cleanPath = path.startsWith('/') ? path : `/${path}`;

    return `/${language}${cleanPath}`;
  };

  const rootMenus = menus
    .filter((menu) => menu.parentId === null)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const getChildren = (parentId: number) => {
    return menus
      .filter((menu) => menu.parentId === parentId)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  };

  const isMenuActive = (menu: MenuItem) => {
    const fullPath = getLocalizedPath(menu.url);

    if (menu.url === '/' || menu.url === '') {
      return pathname === `/${language}` || pathname === `/${language}/`;
    }

    return pathname === fullPath || pathname.startsWith(`${fullPath}/`);
  };

  const handleLanguageChange = (newLangCode: string) => {
    const segments = pathname.split('/');

    segments[1] = newLangCode;

    const newPath = segments.join('/');

    router.push(newPath);

    setLangOpen(false);
    setMobileOpen(false);
  };

  const closeDropdown = () => {
    if (dropdownTimer.current) {
      clearTimeout(dropdownTimer.current);
    }

    setOpenDropdown(null);
  };

  return (
    <header
      className="
        sticky
        top-0
        z-50
        border-b border-border
      "
    >
      {(generalInfo.showTopbar ?? true) && (
        <div
          className="
            hidden
            items-center
            justify-between
            border-b
            px-6
            py-1.5
            text-xs
            md:flex
          "
          style={{
            background: 'var(--dark-background)',
            borderColor: 'var(--dark-border)',
          }}
        >
          {/* Left: Announcement or Contacts */}
          <div
            className="flex items-center gap-4 text-xs"
            style={{ color: 'var(--dark-text-secondary)' }}
          >
            {generalInfo.topbarAnnouncementText ? (
              generalInfo.topbarAnnouncementUrl ? (
                <Link
                  href={getLocalizedPath(generalInfo.topbarAnnouncementUrl)}
                  className="hover:text-primary transition-colors font-medium flex items-center gap-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                  {generalInfo.topbarAnnouncementText}
                </Link>
              ) : (
                <span className="font-medium flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                  {generalInfo.topbarAnnouncementText}
                </span>
              )
            ) : null}

            {generalInfo.companyPhoneNumber && (
              <a
                href={`tel:${generalInfo.companyPhoneNumber}`}
                className="inline-flex items-center gap-1 hover:text-[var(--primary)] transition-colors"
              >
                <Phone size={11} />
                <span>{generalInfo.companyPhoneNumber}</span>
              </a>
            )}

            {generalInfo.email && (
              <a
                href={`mailto:${generalInfo.email}`}
                className="inline-flex items-center gap-1 hover:text-[var(--primary)] transition-colors"
              >
                <Mail size={11} />
                <span>{generalInfo.email}</span>
              </a>
            )}
          </div>

          {/* Right: Quick Links / Socials */}
          <div
            className="
              flex
              items-center
              gap-3
            "
            style={{
              color: 'var(--dark-text-secondary)',
            }}
          >
            {generalInfo.facebookLink && (
              <a
                href={generalInfo.facebookLink}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-[var(--primary)]"
                aria-label="Facebook"
              >
                <ExternalLink size={12} />
              </a>
            )}
            <a
              href="#"
              className="
                transition-colors
                hover:text-[var(--primary)]
              "
              aria-label="Chia sẻ"
            >
              <Share2 size={12} />
            </a>
          </div>
        </div>
      )}

      <div
        className="flex items-center justify-between px-6 py-3"
        style={{
          background: 'var(--background)',
          color: 'var(--text)',
        }}
      >
        <Link href={getLocalizedPath('/')} className="flex items-center gap-2.5">
          <div
            className="
      flex
      h-9
      w-9
      items-center
      justify-center
      overflow-hidden
      rounded-xl
      text-base
      font-bold
    "
            style={{
              background: 'var(--primary)',
              color: 'var(--primary-foreground)',
            }}
          >
            {generalInfo.logo ? (
              <img
                src={
                  generalInfo.logo.startsWith('http://') ||
                  generalInfo.logo.startsWith('https://') ||
                  generalInfo.logo.startsWith('/')
                    ? generalInfo.logo
                    : `/images/${generalInfo.logo}`
                }
                alt={generalInfo.companyName || 'Logo'}
                className="h-full w-full object-contain"
              />
            ) : (
              'C'
            )}
          </div>

          <span
            className="
      font-display
      text-lg
      font-bold
    "
            style={{
              color: 'var(--text)',
            }}
          >
            {generalInfo.websiteName || generalInfo.companyName || 'CMS'}
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {!loading &&
            rootMenus.map((menu) => {
              const children = getChildren(menu.menuId);
              const fullPath = getLocalizedPath(menu.url);
              const isActive = isMenuActive(menu);

              return (
                <div
                  key={menu.menuId}
                  className="relative"
                  onMouseEnter={() => {
                    if (dropdownTimer.current) {
                      clearTimeout(dropdownTimer.current);
                    }

                    if (children.length > 0) {
                      setOpenDropdown(menu.menuId);
                    }
                  }}
                  onMouseLeave={() => {
                    dropdownTimer.current = setTimeout(() => {
                      setOpenDropdown(null);
                    }, 150);
                  }}
                >
                  <Link
                    href={fullPath}
                    className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-primary-text font-semibold'
                        : 'text-text-secondary hover:text-text hover:bg-hover'
                    }`}
                  >
                    {menu.title}

                    {children.length > 0 && <ChevronDown size={13} className="text-text-muted" />}
                  </Link>

                  {children.length > 0 && openDropdown === menu.menuId && (
                    <div className="absolute top-full left-0 z-50 mt-1 w-52 rounded-xl border border-border bg-surface py-1.5 shadow-xl">
                      {children.map((child) => (
                        <Link
                          key={child.menuId}
                          href={getLocalizedPath(child.url)}
                          onClick={closeDropdown}
                          className="block px-4 py-2 text-sm text-text-secondary transition-colors hover:bg-primary-light hover:text-primary"
                        >
                          {child.title}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
        </nav>

        <div className="flex shrink-0 items-center gap-2 overflow-visible">
          {(generalInfo.showThemeToggle ?? true) && <ThemeToggle />}

          {(generalInfo.showLanguageSwitch ?? true) && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangOpen(!langOpen)}
                className={`flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-text transition-colors hover:bg-hover hover:text-primary ${
                  langOpen ? 'bg-active' : 'bg-transparent'
                }`}
                aria-label="Chọn ngôn ngữ"
                aria-expanded={langOpen}
              >
                <Globe size={14} />

                <span>{activeLang.flag}</span>

                <ChevronDown
                  size={12}
                  className={langOpen ? 'text-primary' : 'text-text-secondary'}
                />
              </button>

              {/* Language dropdown */}

              {langOpen && (
                <div className="absolute right-0 top-full z-50 mt-1 w-44 rounded-xl border border-border bg-surface py-1.5 shadow-xl">
                  {languages.map((lang) => {
                    const isActive = activeLang.code === lang.code;

                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => handleLanguageChange(lang.code)}
                        className={`flex w-full items-center gap-3 px-4 py-2 text-sm transition-colors ${
                          isActive
                            ? 'bg-active font-medium text-primary-text'
                            : 'text-text-secondary hover:bg-hover hover:text-primary'
                        }`}
                      >
                        <span>{lang.flag}</span>

                        <span>{lang.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {(generalInfo.showHeaderSearch ?? true) && (
            <button
              type="button"
              onClick={() => setSearchOpen(!searchOpen)}
              className="rounded-lg p-2 text-text transition-colors hover:bg-hover hover:text-primary"
              aria-label="Tìm kiếm"
            >
              <Search size={18} />
            </button>
          )}

          {generalInfo.headerCtaText && (
            <Link
              href={getLocalizedPath(generalInfo.headerCtaUrl || '/lien-he')}
              className="hidden items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover md:flex"
            >
              {generalInfo.headerCtaText}
            </Link>
          )}

          {isAuthenticated && (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((open) => !open)}
                className={`flex items-center gap-1.5 rounded-full border border-border p-1 pr-2 text-sm font-medium text-text transition-colors hover:bg-hover ${
                  userMenuOpen ? 'bg-active border-primary' : 'bg-surface'
                }`}
                aria-label="Menu tài khoản cá nhân"
                aria-expanded={userMenuOpen}
                title="Hồ sơ cá nhân"
              >
                {userSummary?.avatarUrl ? (
                  <img
                    src={resolveAssetUrl(userSummary.avatarUrl)}
                    alt={userSummary.fullName || 'Avatar'}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-light text-primary-text">
                    <UserRound size={15} />
                  </span>
                )}
                <ChevronDown
                  size={13}
                  className={`transition-transform ${userMenuOpen ? 'rotate-180 text-primary' : 'text-text-secondary'}`}
                />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-surface py-1.5 shadow-xl">
                  {(userSummary?.fullName || userSummary?.email) && (
                    <div className="border-b border-border px-4 py-2.5">
                      <div className="truncate text-sm font-semibold text-text">
                        {userSummary.fullName || 'Tài khoản'}
                      </div>
                      {userSummary.email && (
                        <div className="truncate text-xs text-text-muted">{userSummary.email}</div>
                      )}
                    </div>
                  )}
                  <Link
                    href={`/${language}/profile`}
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-text transition-colors hover:bg-hover hover:text-primary"
                  >
                    <UserRound size={16} />
                    <span>Hồ sơ cá nhân</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-error transition-colors hover:bg-error-light"
                  >
                    <LogOut size={16} />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            className="rounded-lg p-2 text-text transition-colors hover:bg-hover hover:text-primary lg:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-border bg-surface-secondary px-6 py-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = searchQuery.trim();
              if (!q) return;
              setSearchOpen(false);
              setSearchQuery('');
              router.push(`/${language}/bai-viet?q=${encodeURIComponent(q)}`);
            }}
            className="
              mx-auto
              flex
              max-w-xl
              items-center
              gap-3
            "
          >
            <Search size={18} className="text-text-muted" />

            <input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm bài viết, dự án..."
              className="flex-1 bg-transparent text-sm text-text outline-none placeholder:text-text-placeholder"
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setSearchOpen(false);
                }
              }}
            />

            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="rounded-lg p-1 text-text-muted transition-colors hover:bg-hover hover:text-primary"
              aria-label="Đóng tìm kiếm"
            >
              <X size={16} />
            </button>
          </form>
        </div>
      )}

      {mobileOpen && (
        <div className="space-y-1 border-t border-border bg-surface px-4 py-3 lg:hidden">
          {!loading &&
            rootMenus.map((menu) => {
              const children = getChildren(menu.menuId);
              const fullPath = getLocalizedPath(menu.url);
              const isActive = isMenuActive(menu);

              return (
                <div key={menu.menuId}>
                  <Link
                    href={fullPath}
                    className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive
                        ? 'bg-primary-light font-semibold text-primary-text'
                        : 'text-text-secondary hover:bg-hover'
                    }`}
                    onClick={() => setMobileOpen(false)}
                  >
                    {menu.title}
                  </Link>

                  {children.length > 0 && (
                    <div className="my-1 ml-3 space-y-1 border-l-2 border-border-light pl-4">
                      {children.map((child) => (
                        <Link
                          key={child.menuId}
                          href={getLocalizedPath(child.url)}
                          onClick={() => setMobileOpen(false)}
                          className="block rounded-md px-3 py-1.5 text-xs text-text-muted hover:bg-hover hover:text-primary"
                        >
                          {child.title}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}
    </header>
  );
}
