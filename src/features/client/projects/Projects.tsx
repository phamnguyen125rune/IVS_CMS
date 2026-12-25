'use client';

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { LocalizedLink as Link } from '@/components/navigation/LocalizedLink';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Search,
  Star,
  X,
} from 'lucide-react';
import { projectService } from '@/services/project.service';
import { isSafeUrl } from '@/features/about/about.constants';
import type { ProjectRecord } from '@/types/project.type';

const ITEMS_PER_PAGE = 8;

export default function Projects() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Read filters directly from URL so Menu/Banner links work seamlessly
  const urlCategory = searchParams.get('category')?.trim() || '';
  const urlSearch = searchParams.get('search')?.trim() || '';
  const urlLoai = searchParams.get('loai')?.trim().toLowerCase() || '';
  const urlFeatured = searchParams.get('featured')?.trim().toLowerCase() === 'true';
  const rawPage = Number(searchParams.get('page'));
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const activeFilter = urlCategory || 'Tất cả';
  const isFeaturedOnly = urlFeatured || urlLoai === 'noi-bat';

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [categories, setCategories] = useState<string[]>(['Tất cả']);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [initialLoading, setInitialLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  const updateUrl = useCallback(
    (next: { category?: string; search?: string; featuredOnly?: boolean; page?: number }) => {
      const params = new URLSearchParams();
      const targetCategory = next.category !== undefined ? next.category : activeFilter;
      const targetSearch = next.search !== undefined ? next.search : urlSearch;
      const targetFeatured = next.featuredOnly !== undefined ? next.featuredOnly : isFeaturedOnly;
      const targetPage = next.page !== undefined ? next.page : 1;

      if (targetCategory && targetCategory !== 'Tất cả') {
        params.set('category', targetCategory);
      }
      if (targetSearch.trim()) {
        params.set('search', targetSearch.trim());
      }
      if (targetFeatured) {
        params.set('loai', 'noi-bat');
      } else if (next.featuredOnly === undefined && urlLoai === 'hoan-thanh') {
        params.set('loai', 'hoan-thanh');
      }
      if (targetPage > 1) {
        params.set('page', String(targetPage));
      }

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [activeFilter, isFeaturedOnly, pathname, router, urlLoai, urlSearch]
  );

  // Debounce search input updates to URL
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlSearch) return;
    const timer = window.setTimeout(() => {
      updateUrl({ search: trimmed, page: 1 });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput, updateUrl, urlSearch]);

  useEffect(() => {
    projectService
      .getPublicCategories()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          setCategories(['Tất cả', ...res]);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setFetching(true);
    setError('');

    projectService
      .getPublicProjects({
        search: urlSearch || undefined,
        category: activeFilter !== 'Tất cả' ? activeFilter : undefined,
        featured: isFeaturedOnly ? true : undefined,
        page,
        size: ITEMS_PER_PAGE,
      })
      .then((res) => {
        if (cancelled) return;
        setProjects(res?.result || []);
        setTotalPages(Math.max(1, res?.meta?.pages || 1));
        setTotal(res?.meta?.total || 0);
      })
      .catch(() => {
        if (cancelled) return;
        setProjects([]);
        setTotal(0);
        setTotalPages(1);
        setError('Không thể tải danh sách dự án. Vui lòng thử lại sau.');
      })
      .finally(() => {
        if (!cancelled) {
          setInitialLoading(false);
          setFetching(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeFilter, isFeaturedOnly, page, urlSearch]);

  // Ensure a category passed via URL still appears highlighted in tabs
  const visibleCategories =
    activeFilter !== 'Tất cả' && !categories.includes(activeFilter)
      ? [...categories, activeFilter]
      : categories;

  return (
    <div style={{ background: 'var(--background)' }}>
      {/* Hero */}
      <section
        className="py-16 lg:py-20"
        style={{
          background: 'linear-gradient(135deg, var(--hero-start) 0%, var(--hero-middle) 100%)',
        }}
      >
        <div className="mx-auto max-w-7xl px-6">
          <div
            className="mb-3 text-sm font-semibold uppercase tracking-widest"
            style={{ color: 'var(--primary)' }}
          >
            Dự án
          </div>

          <h1 className="font-display mb-4 text-4xl font-bold text-white lg:text-5xl">
            {isFeaturedOnly ? 'Dự án nổi bật' : 'Những công trình tiêu biểu'}
          </h1>

          <p className="max-w-2xl text-lg" style={{ color: 'var(--dark-text-secondary)' }}>
            Các giải pháp công nghệ đã triển khai thực tế cho doanh nghiệp thuộc nhiều lĩnh vực tại
            Việt Nam và khu vực.
          </p>
        </div>
      </section>

      {/* Main content */}
      <div className="mx-auto max-w-7xl px-6 py-12">
        {/* Search + Filter bar */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-md">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
              />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm theo tên dự án, khách hàng..."
                className="w-full rounded-xl border border-border bg-surface py-2.5 pl-10 pr-9 text-sm text-text outline-none transition-colors placeholder:text-text-placeholder focus:border-primary"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    updateUrl({ search: '', page: 1 });
                  }}
                  title="Xóa tìm kiếm"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {isFeaturedOnly && (
              <button
                type="button"
                onClick={() => updateUrl({ featuredOnly: false, page: 1 })}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-600 transition-colors hover:bg-amber-500/20"
              >
                <Star size={13} fill="currentColor" />
                Đang lọc: Dự án nổi bật
                <X size={13} />
              </button>
            )}
          </div>

          {/* Horizontal scrollable category tabs on mobile, wrapped on desktop */}
          <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {visibleCategories.map((cat) => {
              const isActive = activeFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => updateUrl({ category: cat, page: 1 })}
                  className={`shrink-0 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-all ${
                    isActive ? 'text-white shadow-md' : 'border hover:bg-[var(--hover)]'
                  }`}
                  style={
                    isActive
                      ? { background: 'var(--primary)' }
                      : {
                          background: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border p-4 text-sm"
            style={{
              background: 'var(--error-light)',
              borderColor: 'var(--error)',
              color: 'var(--error)',
            }}
          >
            {error}
          </div>
        )}

        {/* Project Grid — keeps old cards dimmed during filter transitions to avoid flicker */}
        {initialLoading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-72 animate-pulse rounded-2xl border border-border bg-surface"
              />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface py-16 text-center text-sm text-text-muted">
            Chưa có dự án nào phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 gap-5 transition-opacity duration-200 md:grid-cols-2 lg:grid-cols-4 ${
              fetching ? 'pointer-events-none opacity-60' : 'opacity-100'
            }`}
          >
            {projects.map((project) => (
              <Link
                key={project.projectId}
                to={`/du-an/${project.slug || project.projectId}`}
                className="group block cursor-pointer overflow-hidden rounded-2xl border transition-all duration-300 hover:shadow-xl"
                style={{
                  background: 'var(--surface)',
                  borderColor: 'var(--border)',
                }}
              >
                <div
                  className="relative aspect-video overflow-hidden"
                  style={{ background: 'var(--surface-tertiary)' }}
                >
                  {isSafeUrl(project.heroImageUrl) ? (
                    <img
                      src={project.heroImageUrl!}
                      alt={project.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-text-muted">
                      <FolderKanban size={28} />
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                  <span className="absolute left-3 top-3 rounded-full bg-blue-600/90 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                    {project.category}
                  </span>

                  {project.year && (
                    <span className="absolute right-3 top-3 font-mono text-xs text-white/80">
                      {project.year}
                    </span>
                  )}
                </div>

                <div className="p-4">
                  <h3
                    className="font-display mb-1 text-sm font-semibold leading-snug transition-colors group-hover:text-[var(--primary)]"
                    style={{ color: 'var(--text)' }}
                  >
                    {project.title}
                  </h3>

                  {project.clientName && (
                    <p className="mb-2 text-xs" style={{ color: 'var(--text-placeholder)' }}>
                      {project.clientName}
                    </p>
                  )}

                  {project.summary && (
                    <p
                      className="line-clamp-2 text-xs leading-relaxed"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {project.summary}
                    </p>
                  )}

                  <div
                    className="mt-3 flex items-center gap-1 text-xs font-medium transition-all group-hover:gap-2"
                    style={{ color: 'var(--primary)' }}
                  >
                    Xem chi tiết <ArrowRight size={12} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Pagination */}
        {!initialLoading && totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => updateUrl({ page: Math.max(1, page - 1) })}
              disabled={page === 1}
              className="flex h-9 w-9 items-center justify-center rounded-xl border transition-colors hover:bg-[var(--hover)] disabled:opacity-30"
              style={{
                borderColor: 'var(--border)',
                color: 'var(--text-secondary)',
                background: 'var(--surface)',
              }}
            >
              <ChevronLeft size={16} />
            </button>

            {Array.from({ length: totalPages }).map((_, i) => {
              const pageNumber = i + 1;
              const isActive = page === pageNumber;
              return (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => updateUrl({ page: pageNumber })}
                  className={`h-9 w-9 rounded-xl text-sm font-medium transition-all ${
                    isActive ? 'text-white' : 'border hover:bg-[var(--hover)]'
                  }`}
                  style={
                    isActive
                      ? { background: 'var(--primary)' }
                      : {
                          background: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {pageNumber}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => updateUrl({ page: Math.min(totalPages, page + 1) })}
              disabled={page === totalPages}
              className="flex h-9 w-9 items-center justify-center rounded-xl border transition-colors hover:bg-[var(--hover)] disabled:opacity-30"
              style={{
                borderColor: 'var(--border)',
                color: 'var(--text-secondary)',
                background: 'var(--surface)',
              }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}

        {!initialLoading && (
          <p className="mt-3 text-center text-xs" style={{ color: 'var(--text-placeholder)' }}>
            Hiển thị{' '}
            {total > 0
              ? `${(page - 1) * ITEMS_PER_PAGE + 1}–${Math.min(page * ITEMS_PER_PAGE, total)}`
              : '0'}{' '}
            trong {total} dự án
          </p>
        )}
      </div>
    </div>
  );
}
