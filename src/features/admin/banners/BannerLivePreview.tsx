'use client';

/* eslint-disable @next/next/no-img-element */

import React, { useState } from 'react';
import { ArrowRight, Eye, Laptop, Play, Smartphone } from 'lucide-react';
import type { ReqCreateBannerDTO, StatsItem } from '@/types/banner.type';

interface BannerLivePreviewProps {
  banner: ReqCreateBannerDTO;
}

export default function BannerLivePreview({ banner }: BannerLivePreviewProps) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');

  let stats: StatsItem[] = [];
  try {
    if (banner.statsJson) {
      stats = JSON.parse(banner.statsJson);
    }
  } catch {
    stats = [];
  }

  const isMobile = viewport === 'mobile';
  const previewImage = isMobile && banner.mobileImageUrl ? banner.mobileImageUrl : banner.imageUrl;

  return (
    <div className="rounded-2xl border border-slate-700/60 overflow-hidden bg-slate-950 text-white shadow-2xl">
      {/* Preview Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Eye size={14} className="text-blue-400" />
          <span className="font-semibold text-slate-200">Xem trước Banner (Live Preview)</span>
          {isMobile && banner.mobileImageUrl && (
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
              Ảnh Mobile
            </span>
          )}
          {isMobile && !banner.mobileImageUrl && banner.imageUrl && (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">
              Dùng chung ảnh Desktop
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              title="Xem bản Desktop"
              aria-pressed={!isMobile}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors"
              style={
                !isMobile
                  ? { backgroundColor: '#2563eb', color: '#ffffff' }
                  : { backgroundColor: 'transparent', color: '#94a3b8' }
              }
            >
              <Laptop size={12} />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              title="Xem bản Mobile"
              aria-pressed={isMobile}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors"
              style={
                isMobile
                  ? { backgroundColor: '#2563eb', color: '#ffffff' }
                  : { backgroundColor: 'transparent', color: '#94a3b8' }
              }
            >
              <Smartphone size={12} />
              Mobile
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
          </div>
        </div>
      </div>

      {/* Hero Banner Section Simulation */}
      <div className={isMobile ? 'bg-slate-900/60 py-5 flex justify-center' : ''}>
        <div
          className={`relative overflow-hidden ${
            isMobile
              ? 'w-[375px] max-w-full rounded-2xl border border-slate-700/80 p-5 shadow-2xl'
              : 'p-6 sm:p-8 md:p-10'
          }`}
          style={{
            background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)',
            minHeight: isMobile ? 420 : 360,
          }}
        >
          <div
            className="absolute inset-0 opacity-15 pointer-events-none"
            style={{
              backgroundImage:
                'radial-gradient(circle at center, rgba(255,255,255,0.2) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />

          <div
            className={`relative z-10 grid gap-6 items-center ${
              isMobile ? 'grid-cols-1 text-center' : 'grid-cols-1 lg:grid-cols-12 lg:gap-8'
            }`}
          >
            {/* Left Text Column */}
            <div className={isMobile ? 'space-y-4' : 'lg:col-span-7 space-y-4 text-left'}>
              {banner.subtitle && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-white/90 text-xs backdrop-blur-sm">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{banner.subtitle}</span>
                </div>
              )}

              <h1
                className={`font-bold text-white leading-tight ${
                  isMobile ? 'text-2xl' : 'text-2xl sm:text-3xl md:text-4xl'
                }`}
              >
                {banner.title || 'Tiêu đề banner mẫu'}
                {banner.highlightText && (
                  <>
                    <br />
                    <span className="text-blue-400 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-300">
                      {banner.highlightText}
                    </span>
                  </>
                )}
              </h1>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0">
                {banner.description ||
                  'Mô tả banner sẽ hiển thị tại đây khi bạn nhập nội dung vào biểu mẫu...'}
              </p>

              <div
                className={`flex flex-wrap items-center gap-2.5 pt-2 ${
                  isMobile ? 'justify-center' : 'justify-start'
                }`}
              >
                {banner.primaryBtnText && (
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 shadow-lg shadow-blue-500/25">
                    {banner.primaryBtnText}
                    <ArrowRight size={13} />
                  </span>
                )}

                {banner.secondaryBtnText && (
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white border border-white/20 bg-white/5">
                    <Play size={12} />
                    {banner.secondaryBtnText}
                  </span>
                )}
              </div>

              {stats.length > 0 && (
                <div
                  className={`flex flex-wrap items-center gap-5 pt-4 border-t border-white/10 ${
                    isMobile ? 'justify-center' : 'justify-start'
                  }`}
                >
                  {stats.map((s, idx) => (
                    <div key={idx} className="space-y-0.5">
                      <div className="text-lg font-bold text-white font-mono">{s.num}</div>
                      <div className="text-[11px] text-slate-400">{s.label}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Image Column */}
            <div className={isMobile ? 'flex justify-center' : 'lg:col-span-5 flex justify-center'}>
              <div className="relative w-full max-w-xs sm:max-w-sm">
                <div className="overflow-hidden rounded-2xl border border-white/15 shadow-2xl aspect-[4/3] bg-slate-800">
                  {previewImage ? (
                    <img
                      src={previewImage}
                      alt={banner.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 text-xs">
                      <span>Chưa có hình ảnh</span>
                      <span className="text-[10px] text-slate-600 mt-1">
                        (Nhập URL hoặc chọn từ Media)
                      </span>
                    </div>
                  )}
                </div>

                {banner.floatingBadgeText && (
                  <div className="absolute -bottom-3 -left-2 bg-slate-900/90 backdrop-blur-md border border-white/15 rounded-xl px-3 py-2 shadow-xl flex items-center gap-2 max-w-[88%]">
                    <span className="text-[11px] font-medium text-slate-200 truncate">
                      {banner.floatingBadgeText}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
