'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Phone, Mail, MapPin } from 'lucide-react';

import {
  FaFacebook,
  FaInstagram,
  FaLinkedin,
  FaTwitter,
  FaYoutube,
} from 'react-icons/fa';
import { SiZalo } from 'react-icons/si';

import { localizePath } from '@/components/navigation/LocalizedLink';
import { settingService } from '@/services/setting.service';
import type { GeneralInfo } from '@/types/setting.type';

interface ClientFooterProps {
  language: string;
  initialGeneralInfo?: GeneralInfo | null;
}

const defaultGeneralInfo: GeneralInfo = {
  logo: 'default-logo.png',
  companyName: 'CMS Technology',
  websiteName: 'CMS Portal',
  websiteDescription: 'Công ty giải pháp công nghệ hàng đầu Việt Nam.',
  email: 'info@cms.vn',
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
  footerName: '',
  footerLinks: '',
};

export default function ClientFooter({ language, initialGeneralInfo }: ClientFooterProps) {
  const [generalInfo, setGeneralInfo] = useState<GeneralInfo>(() => ({
    ...defaultGeneralInfo,
    ...(initialGeneralInfo ?? {}),
  }));

  /*
   * =========================================================
   * LOAD GENERAL INFO
   * =========================================================
   */
  useEffect(() => {
    if (initialGeneralInfo !== undefined) {
      setGeneralInfo({
        ...defaultGeneralInfo,
        ...(initialGeneralInfo ?? {}),
      });
      return;
    }

    const fetchGeneralInfo = async () => {
      try {
        const response = await settingService.getGeneralInfo({ cache: 'no-store' });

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

  /*
   * =========================================================
   * NAVIGATION
   * =========================================================
   */

  const navigationLinks = [
    ['Trang chủ', '/'],
    ['Giới thiệu', '/gioi-thieu'],
    ['Tuyển dụng', '/tuyen-dung'],
    ['Dự án', '/du-an'],
    ['Bài viết', '/bai-viet'],
    ['Liên hệ', '/lien-he'],
  ];

  /*
   * =========================================================
   * SERVICES
   * =========================================================
   *
   * Phần này vẫn giữ nguyên vì hiện tại DB general_info
   * chưa quản lý danh sách dịch vụ.
   */

  const services = [
    'Phát triển phần mềm',
    'Thiết kế UI/UX',
    'Tư vấn công nghệ',
    'Chuyển đổi số',
    'Bảo trì hệ thống',
  ];

  /*
   * =========================================================
   * SOCIAL LINKS
   * =========================================================
   */

  const socialLinks = [
    {
      href: generalInfo.facebookLink,
      label: 'Facebook',
      icon: FaFacebook,
    },
    {
      href: generalInfo.youtubeLink,
      label: 'YouTube',
      icon: FaYoutube,
    },
    {
      href: generalInfo.instagramLink,
      label: 'Instagram',
      icon: FaInstagram,
    },
    {
      href: generalInfo.linkedinLink,
      label: 'LinkedIn',
      icon: FaLinkedin,
    },
    {
      href: generalInfo.twitterLink,
      label: 'X / Twitter',
      icon: FaTwitter,
    },
    {
      href: generalInfo.zaloLink,
      label: 'Zalo',
      icon: SiZalo,
    },
  ]
    .map((item) => ({ ...item, href: item.href?.trim() ?? '' }))
    .filter((item) => item.href.length > 0);

  /*
   * =========================================================
   * FOOTER LINKS
   * =========================================================
   *
   * Footer names and URLs are stored as comma-separated strings.
   */

  const footerNames = (generalInfo.footerName ?? '').split(',').map((item) => item.trim());
  const footerUrls = (generalInfo.footerLinks ?? '').split(',').map((item) => item.trim());
  const legalLinks = generalInfo.footerName?.trim()
    ? footerNames
        .map((label, index) => ({ label, href: footerUrls[index] || '#' }))
        .filter((item) => item.label)
    : footerUrls.filter(Boolean).map((label) => ({ label, href: null }));

  /*
   * =========================================================
   * LOGO
   * =========================================================
   */

  const getLogoUrl = (logo?: string) => {
    if (!logo) {
      return '/images/default-logo.png';
    }

    if (logo.startsWith('http://') || logo.startsWith('https://') || logo.startsWith('/')) {
      return logo;
    }

    return `/images/${logo}`;
  };

  return (
    <footer
      style={{
        background: 'var(--dark-background)',
        color: 'var(--dark-text-secondary)',
      }}
    >
      {/* =================================================
          MAIN FOOTER
      ================================================== */}

      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* =================================================
              BRAND
          ================================================== */}

          <div>
            <div className="mb-4 flex items-center gap-2.5">
              <div
                className="
                  flex
                  h-9
                  w-9
                  items-center
                  justify-center
                  overflow-hidden
                  rounded-xl
                  font-bold
                "
                style={{
                  background: 'var(--primary)',
                  color: 'var(--primary-foreground)',
                }}
              >
                {generalInfo.logo ? (
                  <img
                    src={getLogoUrl(generalInfo.logo)}
                    alt={generalInfo.companyName}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  'C'
                )}
              </div>

              <span
                className="font-display text-lg font-bold"
                style={{
                  color: 'var(--dark-text)',
                }}
              >
                {generalInfo.websiteName || generalInfo.companyName || 'CMS'}
              </span>
            </div>

            <p
              className="mb-5 text-sm leading-relaxed"
              style={{
                color: 'var(--dark-text-secondary)',
              }}
            >
              {generalInfo.websiteDescription || 'Công ty giải pháp công nghệ hàng đầu Việt Nam.'}
            </p>

            {/* Social links */}

            {socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                {socialLinks.map(({ href, label, icon: Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="
                      inline-flex
                      h-9 w-9 shrink-0
                      items-center justify-center
                      rounded-full
                      transition-colors
                      hover:text-white
                      focus-visible:outline
                      focus-visible:outline-2
                      focus-visible:outline-offset-2
                    "
                    style={{
                      background: 'var(--dark-surface)',
                      color: 'var(--dark-text-muted)',
                    }}
                  >
                    <Icon size={15} />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* =================================================
              DYNAMIC FOOTER COLUMNS
          ================================================== */}
          {(() => {
            let dynamicCols: { title: string; links: { label: string; url: string }[] }[] = [];
            try {
              if (generalInfo.footerColumnsJson) {
                const parsed = JSON.parse(generalInfo.footerColumnsJson);
                if (Array.isArray(parsed) && parsed.length > 0) {
                  dynamicCols = parsed;
                }
              }
            } catch {
              dynamicCols = [];
            }

            if (dynamicCols.length > 0) {
              return dynamicCols.map((col, idx) => (
                <div key={idx}>
                  <h4
                    className="
                      mb-4
                      font-display
                      text-sm
                      font-semibold
                    "
                    style={{
                      color: 'var(--dark-text)',
                    }}
                  >
                    {col.title}
                  </h4>

                  <ul className="space-y-2.5">
                    {col.links.map((link, lIdx) => (
                      <li key={lIdx}>
                        <Link
                          href={localizePath(link.url || '/', language)}
                          className="
                            text-sm
                            transition-colors
                            hover:text-[var(--primary)]
                          "
                          style={{
                            color: 'var(--dark-text-muted)',
                          }}
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ));
            }

            return (
              <>
                {/* Fallback Navigation */}
                <div>
                  <h4
                    className="
                      mb-4
                      font-display
                      text-sm
                      font-semibold
                    "
                    style={{
                      color: 'var(--dark-text)',
                    }}
                  >
                    Điều hướng
                  </h4>

                  <ul className="space-y-2.5">
                    {navigationLinks.map(([label, path]) => (
                      <li key={path}>
                        <Link
                          href={localizePath(path, language)}
                          className="
                            text-sm
                            transition-colors
                            hover:text-[var(--primary)]
                          "
                          style={{
                            color: 'var(--dark-text-muted)',
                          }}
                        >
                          {label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Fallback Services */}
                <div>
                  <h4
                    className="
                      mb-4
                      font-display
                      text-sm
                      font-semibold
                    "
                    style={{
                      color: 'var(--dark-text)',
                    }}
                  >
                    Dịch vụ
                  </h4>

                  <ul className="space-y-2.5">
                    {services.map((service) => (
                      <li key={service}>
                        <Link
                          href={localizePath('/du-an', language)}
                          className="
                            text-sm
                            transition-colors
                            hover:text-[var(--primary)]
                          "
                          style={{
                            color: 'var(--dark-text-muted)',
                          }}
                        >
                          {service}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            );
          })()}

          {/* =================================================
              CONTACT
          ================================================== */}

          <div>
            <h4
              className="
                mb-4
                font-display
                text-sm
                font-semibold
              "
              style={{
                color: 'var(--dark-text)',
              }}
            >
              Liên hệ
            </h4>

            <ul className="space-y-3">
              {/* Address */}

              {generalInfo.address && (
                <li
                  className="
                    flex
                    items-start
                    gap-2.5
                    text-sm
                  "
                  style={{
                    color: 'var(--dark-text-muted)',
                  }}
                >
                  <MapPin
                    size={14}
                    className="
                      mt-0.5
                      shrink-0
                      text-blue-400
                    "
                  />

                  <span>{generalInfo.address}</span>
                </li>
              )}

              {/* Phone */}

              {generalInfo.companyPhoneNumber && (
                <li
                  className="
                    flex
                    items-center
                    gap-2.5
                    text-sm
                  "
                  style={{
                    color: 'var(--dark-text-muted)',
                  }}
                >
                  <Phone size={14} className="shrink-0 text-blue-400" />

                  <a
                    href={`tel:${generalInfo.companyPhoneNumber}`}
                    className="hover:text-[var(--primary)]"
                  >
                    {generalInfo.companyPhoneNumber}
                  </a>
                </li>
              )}

              {/* Email */}

              {generalInfo.email && (
                <li
                  className="
                    flex
                    items-center
                    gap-2.5
                    text-sm
                  "
                  style={{
                    color: 'var(--dark-text-muted)',
                  }}
                >
                  <Mail size={14} className="shrink-0 text-blue-400" />

                  <a href={`mailto:${generalInfo.email}`} className="hover:text-[var(--primary)]">
                    {generalInfo.email}
                  </a>
                </li>
              )}

              {/* Working Hours */}

              {generalInfo.workingHours && (
                <li
                  className="
                    flex
                    items-start
                    gap-2.5
                    text-sm
                  "
                  style={{
                    color: 'var(--dark-text-muted)',
                  }}
                >
                  <span className="shrink-0 text-blue-400">⏰</span>

                  <span>{generalInfo.workingHours}</span>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* =====================================================
          NEWSLETTER
      ====================================================== */}
      {(generalInfo.showNewsletter ?? true) && (
        <div
          className="border-t border-b px-6 py-10"
          style={{
            borderColor: 'var(--dark-border)',
            background: 'rgba(255, 255, 255, 0.02)',
          }}
        >
          <div className="mx-auto max-w-7xl flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center md:text-left">
              <h3 className="text-base font-bold text-white">
                {generalInfo.newsletterTitle || 'Đăng ký nhận bản tin'}
              </h3>
              <p className="text-xs" style={{ color: 'var(--dark-text-secondary)' }}>
                {generalInfo.newsletterDesc ||
                  'Nhận thông tin cập nhật công nghệ và thông báo quan trọng.'}
              </p>
            </div>
            <div className="flex items-center gap-2 w-full max-w-md">
              <input
                type="email"
                placeholder="Nhập địa chỉ email của bạn..."
                className="flex-1 px-4 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-blue-500"
                style={{
                  background: 'var(--dark-surface)',
                  borderColor: 'var(--dark-border)',
                  color: 'var(--dark-text)',
                }}
              />
              <button
                type="button"
                className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white transition-opacity hover:opacity-90 shrink-0"
                style={{
                  background: 'var(--primary)',
                }}
              >
                Đăng ký
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================
          SUB FOOTER
      ====================================================== */}

      <div
        style={{
          borderTop: '1px solid var(--dark-border)',
        }}
      >
        <div
          className="
            mx-auto
            flex
            max-w-7xl
            flex-col
            items-center
            justify-between
            gap-3
            px-6
            py-5
            md:flex-row
          "
        >
          <p
            className="text-xs"
            style={{
              color: 'var(--dark-text-muted)',
            }}
          >
            {generalInfo.footerCopyright ||
              `© ${new Date().getFullYear()} ${generalInfo.companyName || 'CMS'}. Bảo lưu mọi quyền.`}
          </p>

          {legalLinks.length > 0 && (
            <div className="flex items-center gap-5">
              {legalLinks.map(({ label, href }, index) => {
                const className = `
                  text-xs
                  transition-colors
                  hover:text-[var(--dark-text)]
                `;
                const style = { color: 'var(--dark-text-muted)' };

                if (href === null) {
                  return (
                    <span key={`${label}-${index}`} className={className} style={style}>
                      {label}
                    </span>
                  );
                }

                if (href.startsWith('/')) {
                  return (
                    <Link key={`${label}-${index}`} href={href} className={className} style={style}>
                      {label}
                    </Link>
                  );
                }

                if (/^https?:\/\//i.test(href)) {
                  return (
                    <a
                      key={`${label}-${index}`}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={className}
                      style={style}
                    >
                      {label}
                    </a>
                  );
                }

                return (
                  <a key={`${label}-${index}`} href={href} className={className} style={style}>
                    {label}
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
