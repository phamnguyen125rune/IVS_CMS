'use client';

import { useCallback, useEffect, useState } from 'react';
import { BarChart3, RefreshCw, X } from 'lucide-react';

import type { AnalyticsRange, PostAnalyticsResponse } from '@/types/analytics.type';

interface PostAnalyticsDrawerProps {
  postId: number | null;
  postTitle?: string;
  initialRange?: AnalyticsRange;
  onClose: () => void;
}

export default function PostAnalyticsDrawer({
  postId,
  postTitle,
  initialRange = '30d',
  onClose,
}: PostAnalyticsDrawerProps) {
  const [range, setRange] = useState<AnalyticsRange>(initialRange);
  const [data, setData] = useState<PostAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setRange(initialRange);
  }, [initialRange, postId]);

  const fetchDetail = useCallback(async () => {
    if (!postId) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/v1/admin/analytics/posts/${postId}?range=${range}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.message || 'Không thể tải thống kê bài viết');
      }
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể tải thống kê bài viết');
    } finally {
      setLoading(false);
    }
  }, [postId, range]);

  useEffect(() => {
    if (postId) {
      void fetchDetail();
    }
  }, [postId, fetchDetail]);

  if (!postId) return null;

  const maxViews = Math.max(1, ...(data?.series.map((s) => s.pageViews) || [1]));
  const totalChannelSessions = Math.max(
    1,
    ...(data?.channels.reduce((sum, c) => sum + c.sessions, 0)
      ? [data.channels.reduce((sum, c) => sum + c.sessions, 0)]
      : [1])
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-xl flex-col border-l border-border bg-surface shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-border p-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-text-muted">
              <BarChart3 size={14} className="text-blue-600" />
              <span>Thống kê bài viết #{postId}</span>
            </div>
            <h2 className="mt-1 truncate text-base font-bold text-text">
              {postTitle || data?.slug || 'Chi tiết bài viết'}
            </h2>
            {data?.slug && <p className="mt-0.5 truncate text-xs text-text-muted">/{data.slug}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-text-muted hover:bg-surface-secondary hover:text-text"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <div className="inline-flex rounded-lg border border-border bg-surface-secondary p-0.5">
            {(['7d', '30d', '90d'] as AnalyticsRange[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  range === r ? 'bg-surface text-text shadow-xs' : 'text-text-muted hover:text-text'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void fetchDetail()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-text-secondary hover:bg-surface-secondary"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Tải lại
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {loading && !data ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="h-20 animate-pulse rounded-xl bg-surface-secondary" />
                <div className="h-20 animate-pulse rounded-xl bg-surface-secondary" />
              </div>
              <div className="h-44 animate-pulse rounded-xl bg-surface-secondary" />
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600">
              {error}
            </div>
          ) : data ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-surface-secondary p-4">
                  <p className="text-xs text-text-muted">Lượt xem (GA4)</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-teal-600">
                    {data.gaTotals.pageViews.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface-secondary p-4">
                  <p className="text-xs text-text-muted">Người dùng (GA4)</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-blue-600">
                    {data.gaTotals.activeUsers.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-border p-4">
                <h3 className="mb-3 text-sm font-semibold text-text">Lượt xem theo ngày</h3>
                {data.series.length === 0 ? (
                  <p className="py-6 text-center text-xs text-text-muted">
                    Chưa có dữ liệu theo ngày.
                  </p>
                ) : (
                  <div className="flex h-36 items-end gap-1.5">
                    {data.series.map((point) => (
                      <div
                        key={point.date}
                        className="group flex flex-1 flex-col items-center gap-1"
                      >
                        <div className="relative flex w-full flex-1 items-end">
                          <div
                            className="w-full rounded-t bg-teal-500/80 transition-all group-hover:bg-teal-500"
                            style={{
                              height: `${Math.max(6, (point.pageViews / maxViews) * 100)}%`,
                            }}
                            title={`${point.date}: ${point.pageViews} lượt xem`}
                          />
                        </div>
                        <span className="text-[10px] tabular-nums text-text-muted">
                          {point.date.slice(5)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-border p-4">
                <h3 className="mb-3 text-sm font-semibold text-text">Nguồn truy cập</h3>
                {data.channels.length === 0 ? (
                  <p className="py-4 text-center text-xs text-text-muted">Chưa có dữ liệu nguồn.</p>
                ) : (
                  <div className="space-y-2.5">
                    {data.channels.map((ch) => {
                      const pct = Math.round((ch.sessions / totalChannelSessions) * 100);
                      return (
                        <div key={ch.channel} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-text">{ch.channel}</span>
                            <span className="tabular-nums text-text-muted">
                              {ch.sessions.toLocaleString()} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-surface-secondary">
                            <div
                              className="h-full rounded-full bg-indigo-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
