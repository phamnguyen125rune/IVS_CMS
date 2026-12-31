'use client';

import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';

import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { Button } from '@/components/ui';
import Modal from '@/components/ui/Modal';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';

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
    <Modal
      open={Boolean(postId)}
      onClose={onClose}
      title={postTitle || data?.slug || `Chi tiết thống kê bài viết #${postId}`}
      size="md"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {data?.slug && (
              <Button
                type="button"
                size="compact"
                onClick={() =>
                  window.open(`/vi/bai-viet/${data.slug}`, '_blank', 'noopener,noreferrer')
                }
                style={LIST_BUTTON_STYLES.info}
                className="hover:brightness-90"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Mở bài viết
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="compact"
              disabled={loading}
              onClick={() => void fetchDetail()}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Làm mới
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="compact"
            onClick={onClose}
            className="ml-auto"
          >
            Đóng
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex items-center border-b border-border pb-3">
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
        </div>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
          {loading && !data ? (
            <SkeletonGroup label="Đang tải thống kê chi tiết bài viết..." className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Skeleton variant="block" className="h-20 w-full" />
                <Skeleton variant="block" className="h-20 w-full" />
              </div>
              <Skeleton variant="block" className="h-44 w-full" />
            </SkeletonGroup>
          ) : error ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600">
              {error}
            </div>
          ) : data ? (
            <>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-lg border border-border bg-surface-secondary p-3">
                  <p className="text-[11px] text-text-muted">Lượt xem</p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-text">
                    {data.gaTotals.pageViews.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-surface-secondary p-3">
                  <p className="text-[11px] text-text-muted">Người dùng</p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-text">
                    {data.gaTotals.activeUsers.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-surface-secondary p-3">
                  <p className="text-[11px] text-text-muted">Phiên</p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-text">
                    {(data.gaTotals.sessions ?? 0).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-surface-secondary p-3">
                  <p className="text-[11px] text-text-muted">TG đọc TB</p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-text">
                    {(() => {
                      const sec = data.gaTotals.averageEngagementTime ?? 0;
                      const m = Math.floor(sec / 60);
                      const s = Math.floor(sec % 60);
                      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
                    })()}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-border p-3">
                <h3 className="mb-2 text-xs font-semibold text-text">Lượt xem theo ngày</h3>
                {data.series.length === 0 ? (
                  <p className="py-4 text-center text-xs text-text-muted">
                    Chưa có dữ liệu theo ngày.
                  </p>
                ) : (
                  <div className="flex h-28 items-end gap-1.5">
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
    </Modal>
  );
}
