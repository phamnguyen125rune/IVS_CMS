'use client';

/* eslint-disable @next/next/no-img-element */

import { Bell, Clock3, Globe, Mail, MapPin, Moon, Phone, Search } from 'lucide-react';
import { ClientPagePreviewPane } from '@/components/admin/client-page-management';
import ClientFooter from '@/components/layout/client/ClientFooter';
import type { GeneralInfo } from '@/types/setting.type';
import { resolveMapEmbedUrl } from '@/utils/map-embed-url';

interface GeneralInfoPreviewPaneProps {
  info: GeneralInfo;
}

export default function GeneralInfoPreviewPane({ info }: GeneralInfoPreviewPaneProps) {
  const logoUrl = info.logo
    ? info.logo.startsWith('http') || info.logo.startsWith('/')
      ? info.logo
      : `/images/${info.logo}`
    : '';

  let mapSrc = '';
  if (info.mapEmbedUrl?.trim()) {
    try {
      mapSrc = resolveMapEmbedUrl(info.mapEmbedUrl.trim());
    } catch {
      mapSrc = '';
    }
  }

  return (
    <ClientPagePreviewPane title="Xem trước">
      <div className="pointer-events-none select-none bg-background text-text">
        {/* Topbar Preview */}
        {(info.showTopbar ?? true) && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-primary px-6 py-1.5 text-xs text-primary-foreground">
            <div className="flex items-center gap-1.5 font-medium">
              <Bell size={12} />
              <span>
                {info.topbarAnnouncementText?.trim() || 'Chào mừng đến với website của chúng tôi'}
              </span>
            </div>
            <div className="flex items-center gap-3 opacity-90">
              {info.companyPhoneNumber && <span>{info.companyPhoneNumber}</span>}
              {info.email && <span>{info.email}</span>}
            </div>
          </div>
        )}

        {/* Navbar Preview */}
        <header className="flex items-center justify-between gap-4 border-b border-border bg-surface px-6 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={info.companyName || 'Logo'}
                className="h-9 w-9 shrink-0 rounded-md border border-border bg-white object-contain p-0.5"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
                {(info.companyName || 'C').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-text">
                {info.websiteName || info.companyName || 'CMS Portal'}
              </div>
              {info.companyName && (
                <div className="truncate text-[11px] text-text-muted">{info.companyName}</div>
              )}
            </div>
          </div>

          <nav className="hidden items-center gap-5 text-xs font-medium text-text-secondary md:flex">
            <span>Trang chủ</span>
            <span>Giới thiệu</span>
            <span>Dự án</span>
            <span>Bài viết</span>
            <span>Liên hệ</span>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {(info.showHeaderSearch ?? true) && (
              <span className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-surface-secondary text-text-secondary">
                <Search size={14} />
              </span>
            )}
            {(info.showThemeToggle ?? true) && (
              <span className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-surface-secondary text-text-secondary">
                <Moon size={14} />
              </span>
            )}
            {(info.showLanguageSwitch ?? true) && (
              <span className="flex h-8 items-center gap-1 rounded-md border border-border bg-surface-secondary px-2 text-xs font-medium text-text-secondary">
                <Globe size={13} />
                VI
              </span>
            )}
            {info.headerCtaText?.trim() && (
              <span className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground">
                {info.headerCtaText}
              </span>
            )}
          </div>
        </header>

        {/* Contact & Map Summary Preview */}
        <section className="space-y-4 px-6 py-8">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wide text-primary">
              Thông tin doanh nghiệp
            </div>
            <h2 className="text-lg font-bold text-text">
              {info.companyName || info.websiteName || 'Tên công ty'}
            </h2>
            {info.websiteDescription && (
              <p className="max-w-2xl text-sm text-text-secondary">{info.websiteDescription}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-2.5 rounded-lg border border-border bg-surface p-4 text-xs">
              <div className="flex items-start gap-2 text-text">
                <Mail size={14} className="mt-0.5 shrink-0 text-primary" />
                <span>{info.email || 'Chưa cập nhật email'}</span>
              </div>
              <div className="flex items-start gap-2 text-text">
                <Phone size={14} className="mt-0.5 shrink-0 text-primary" />
                <span>{info.companyPhoneNumber || 'Chưa cập nhật số điện thoại'}</span>
              </div>
              <div className="flex items-start gap-2 text-text">
                <MapPin size={14} className="mt-0.5 shrink-0 text-primary" />
                <span>{info.address || 'Chưa cập nhật địa chỉ'}</span>
              </div>
              {info.workingHours && (
                <div className="flex items-start gap-2 text-text-secondary">
                  <Clock3 size={14} className="mt-0.5 shrink-0 text-primary" />
                  <span className="whitespace-pre-line">{info.workingHours}</span>
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-lg border border-border bg-surface-tertiary">
              {mapSrc ? (
                <iframe
                  key={mapSrc}
                  src={mapSrc}
                  title="Xem trước bản đồ"
                  className="h-44 w-full border-0"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-44 items-center justify-center text-xs text-text-muted">
                  Chưa có bản đồ Google Maps
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Live Client Footer Preview */}
        <ClientFooter language="vi" initialGeneralInfo={info} />
      </div>
    </ClientPagePreviewPane>
  );
}
