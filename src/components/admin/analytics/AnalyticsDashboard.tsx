'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  BarChart3,
  ChevronDown,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Monitor,
  RefreshCw,
  Smartphone,
  Tablet,
  Users,
} from 'lucide-react';

import type { AnalyticsRange, BreakdownsResponse, OverviewResponse } from '@/types/analytics.type';

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function DeltaBadge({ delta }: { delta: number }) {
  if (delta > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-600">
        <ArrowUp size={11} /> +{delta}%
      </span>
    );
  }
  if (delta < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-red-600">
        <ArrowDown size={11} /> {delta}%
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-surface-tertiary px-2 py-0.5 text-[11px] font-semibold tabular-nums text-text-muted">
      0%
    </span>
  );
}

export default function AnalyticsDashboard({
  embedded = false,
  onSystemStats,
}: {
  embedded?: boolean;
  onSystemStats?: (stats: NonNullable<OverviewResponse['systemStats']>) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialRange = (
    ['7d', '30d', '90d'].includes(searchParams.get('range') || '')
      ? searchParams.get('range')
      : '7d'
  ) as AnalyticsRange;

  const [range, setRange] = useState<AnalyticsRange>(initialRange);
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [breakdowns, setBreakdowns] = useState<BreakdownsResponse | null>(null);
  const [realtime, setRealtime] = useState<{
    activeUsers: number;
    pageViews: number;
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<{ overview?: string; breakdowns?: string }>({});
  const [cooldown, setCooldown] = useState(0);
  const [toast, setToast] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [visibleLines, setVisibleLines] = useState({
    activeUsers: true,
    sessions: true,
    pageViews: true,
  });

  const [drawerPost, setDrawerPost] = useState<{ id: number; title: string } | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const fetchAll = useCallback(
    async (targetRange: AnalyticsRange) => {
      setLoading(true);
      const [ovRes, rtRes] = await Promise.allSettled([
        fetch(`/api/v1/admin/analytics/overview?range=${targetRange}`, { cache: 'no-store' }),
        fetch('/api/v1/admin/analytics/realtime', { cache: 'no-store' }),
      ]);

      const nextErrors: { overview?: string; breakdowns?: string } = {};

      if (ovRes.status === 'fulfilled' && ovRes.value.ok) {
        const ovData: OverviewResponse = await ovRes.value.json();
        setOverview(ovData);
        setBreakdowns({
          channels: ovData.channels || [],
          devices: ovData.devices || [],
        });
        if (ovData.systemStats && onSystemStats) {
          onSystemStats(ovData.systemStats);
        }
      } else {
        nextErrors.overview = 'Không thể tải KPI tổng quan';
        nextErrors.breakdowns = 'Không thể tải nguồn truy cập & thiết bị';
      }

      if (rtRes.status === 'fulfilled' && rtRes.value.ok) {
        setRealtime(await rtRes.value.json());
      }

      setErrors(nextErrors);
      setLoading(false);
    },
    [onSystemStats]
  );

  useEffect(() => {
    void fetchAll(range);
  }, [range, fetchAll]);

  useEffect(() => {
    const timer = setInterval(() => {
      fetch('/api/v1/admin/analytics/realtime', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) setRealtime(data);
        })
        .catch(() => {});
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const handleRangeChange = (next: AnalyticsRange) => {
    setRange(next);
    const params = new URLSearchParams(searchParams.toString());
    params.set('range', next);
    router.replace(`${pathname}?${params.toString()}`);
  };

  const handleRefresh = async () => {
    if (cooldown > 0) return;
    try {
      const res = await fetch('/api/v1/admin/analytics/refresh', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      setToast(data?.message || 'Đã làm mới dữ liệu');
      setCooldown(30);
      setTimeout(() => setToast(''), 3000);
      if (res.ok) {
        await fetchAll(range);
      }
    } catch {
      setToast('Không thể làm mới lúc này');
      setTimeout(() => setToast(''), 3000);
    }
  };

  const chartGeometry = useMemo(() => {
    const series = overview?.series || [];
    if (series.length === 0) return null;
    const width = 700;
    const height = 220;
    const pad = 20;
    const maxVal = Math.max(
      1,
      ...series.flatMap((p) => [
        visibleLines.activeUsers ? p.activeUsers : 0,
        visibleLines.sessions ? p.sessions : 0,
        visibleLines.pageViews ? p.pageViews : 0,
      ])
    );

    const buildPath = (key: 'activeUsers' | 'sessions' | 'pageViews') =>
      series
        .map((p, idx) => {
          const x =
            series.length === 1 ? width / 2 : pad + (idx / (series.length - 1)) * (width - pad * 2);
          const y = height - pad - (p[key] / maxVal) * (height - pad * 2);
          return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(' ');

    return {
      width,
      height,
      series,
      activeUsersPath: buildPath('activeUsers'),
      sessionsPath: buildPath('sessions'),
      pageViewsPath: buildPath('pageViews'),
    };
  }, [overview, visibleLines]);

  const totalChannels = Math.max(
    1,
    breakdowns?.channels.reduce((sum, c) => sum + c.sessions, 0) || 1
  );
  const totalDevices = Math.max(
    1,
    breakdowns?.devices.reduce((sum, d) => sum + d.sessions, 0) || 1
  );

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium text-text shadow-lg">
          {toast}
        </div>
      )}

      {/* Sticky Toolbar */}
      <header
        className={
          embedded
            ? 'flex flex-wrap items-center justify-between gap-3'
            : 'sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface/95 px-5 py-3.5 backdrop-blur'
        }
      >
        {!embedded ? (
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
              <BarChart3 size={18} />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-text">Thống kê truy cập GA4</h1>
              <p className="text-xs text-text-muted">Dữ liệu Google Analytics 4 · Cache 10 phút</p>
            </div>
          </div>
        ) : (
          <h2 className="text-base font-bold text-text">Lưu lượng truy cập (GA4)</h2>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          {realtime && (
            <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-600">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              <span className="tabular-nums">
                Online (30p): <strong>{realtime.activeUsers}</strong> · {realtime.pageViews} lượt
                xem
              </span>
            </div>
          )}
          <div className="inline-flex rounded-lg border border-border bg-surface-secondary p-0.5">
            {(['7d', '30d', '90d'] as AnalyticsRange[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleRangeChange(r)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  range === r ? 'bg-surface text-text shadow-xs' : 'text-text-muted hover:text-text'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={cooldown > 0}
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text transition-colors hover:bg-surface-secondary disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            {cooldown > 0 ? `Đợi ${cooldown}s` : 'Làm mới'}
          </button>

          <div className="relative">
            <button
              type="button"
              disabled={!overview}
              onClick={() => setExportOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text transition-colors hover:bg-surface-secondary disabled:opacity-50"
            >
              <Download size={14} />
              Xuất
              <ChevronDown size={13} />
            </button>
            {exportOpen && overview && (
              <div className="absolute right-0 top-full z-30 mt-1 w-36 rounded-lg border border-border bg-surface py-1 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    const rows = (overview.series || [])
                      .map(
                        (s) =>
                          `<tr><td>${s.date}</td><td style="text-align:right;">${s.activeUsers}</td><td style="text-align:right;">${s.sessions}</td><td style="text-align:right;">${s.pageViews}</td></tr>`
                      )
                      .join('');
                    const html = `<html><head><meta charset="utf-8"/></head><body><h3>BÁO CÁO THỐNG KÊ TRUY CẬP (${range})</h3><table border="1" cellspacing="0" cellpadding="5"><thead><tr><th>Ngày</th><th>Người dùng</th><th>Phiên</th><th>Lượt xem</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
                    const blob = new Blob(['\uFEFF' + html], {
                      type: 'application/vnd.ms-excel;charset=utf-8;',
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    const today = new Date().toISOString().slice(0, 10);
                    a.download = `bao-cao-thong-ke-truy-cap-${range}-${today}.xls`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-text hover:bg-surface-secondary"
                >
                  <FileSpreadsheet size={13} />
                  Xuất Excel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    const rows = (overview.series || [])
                      .map(
                        (s) =>
                          `<tr><td>${s.date}</td><td style="text-align:right;">${s.activeUsers}</td><td style="text-align:right;">${s.sessions}</td><td style="text-align:right;">${s.pageViews}</td></tr>`
                      )
                      .join('');
                    const today = new Date().toISOString().slice(0, 10);
                    const fileName = `bao-cao-thong-ke-truy-cap-${range}-${today}`;
                    const html = `<html><head><meta charset="utf-8"/><title>${fileName}</title><style>@page{size:A4;margin:12mm;}body{font-family:Arial,sans-serif;font-size:12px;}table{width:100%;border-collapse:collapse;margin-top:8px;}th,td{border:1px solid #cbd5e1;padding:6px 8px;}th{background:#f1f5f9;}</style></head><body><h3 style="text-align:center;">BÁO CÁO THỐNG KÊ TRUY CẬP (${range})</h3><table><thead><tr><th>Ngày</th><th>Người dùng</th><th>Phiên</th><th>Lượt xem</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
                    const win = window.open('', '_blank', 'width=900,height=700');
                    if (!win) return;
                    win.document.open();
                    win.document.write(html);
                    win.document.close();
                    win.focus();
                    setTimeout(() => win.print(), 250);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-text hover:bg-surface-secondary"
                >
                  <FileText size={13} />
                  Xuất PDF
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 4 KPIs in 1 unified traditional bar */}
      {errors.overview ? (
        <div className="flex items-center justify-between rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600">
          <span>{errors.overview}</span>
          <button type="button" onClick={() => void fetchAll(range)} className="underline">
            Thử lại
          </button>
        </div>
      ) : (
        <section
          className={`grid grid-cols-2 divide-y divide-border rounded-xl border border-border bg-surface lg:grid-cols-4 lg:divide-x lg:divide-y-0 transition-opacity ${
            loading && overview ? 'opacity-60' : 'opacity-100'
          }`}
        >
          {[
            {
              label: 'Người dùng hoạt động',
              metric: overview?.kpis.activeUsers,
              format: (v: number) => v.toLocaleString(),
            },
            {
              label: 'Phiên truy cập',
              metric: overview?.kpis.sessions,
              format: (v: number) => v.toLocaleString(),
            },
            {
              label: 'Tổng lượt xem trang',
              metric: overview?.kpis.pageViews,
              format: (v: number) => v.toLocaleString(),
            },
            {
              label: 'Thời gian truy cập TB',
              metric: overview?.kpis.avgSessionDurationSec,
              format: (v: number) => formatDuration(v),
            },
          ].map((card) => (
            <div key={card.label} className="p-4">
              <span className="text-xs font-medium text-text-muted">{card.label}</span>
              {loading && !overview ? (
                <div className="mt-2 h-7 w-24 animate-pulse rounded bg-surface-secondary" />
              ) : (
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-2xl font-bold tabular-nums text-text">
                    {card.metric ? card.format(card.metric.value) : '—'}
                  </span>
                  {card.metric && <DeltaBadge delta={card.metric.deltaPct} />}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {/* 12-col Charts Grid */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* TrendChart (8 cols) */}
        <div className="rounded-xl border border-border bg-surface p-5 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-text">Xu hướng truy cập theo ngày</h2>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {[
                { key: 'activeUsers' as const, label: 'Người dùng', color: 'bg-blue-500' },
                { key: 'sessions' as const, label: 'Phiên', color: 'bg-indigo-500' },
                { key: 'pageViews' as const, label: 'Lượt xem', color: 'bg-teal-500' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    setVisibleLines((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 transition-opacity ${
                    visibleLines[item.key] ? 'opacity-100' : 'opacity-40'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${item.color}`} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {loading && !overview ? (
            <div className="h-56 animate-pulse rounded-lg bg-surface-secondary" />
          ) : !chartGeometry ? (
            <div className="flex h-56 items-center justify-center text-sm text-text-muted">
              Chưa có dữ liệu biểu đồ trong khoảng thời gian này.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                className="h-56 w-full min-w-[480px]"
              >
                {visibleLines.pageViews && (
                  <path
                    d={chartGeometry.pageViewsPath}
                    fill="none"
                    stroke="#14b8a6"
                    strokeWidth="2.5"
                  />
                )}
                {visibleLines.sessions && (
                  <path
                    d={chartGeometry.sessionsPath}
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth="2.5"
                  />
                )}
                {visibleLines.activeUsers && (
                  <path
                    d={chartGeometry.activeUsersPath}
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="2.5"
                  />
                )}
              </svg>
              <div className="mt-1 flex justify-between text-[11px] tabular-nums text-text-muted">
                <span>{chartGeometry.series[0]?.date}</span>
                <span>{chartGeometry.series[chartGeometry.series.length - 1]?.date}</span>
              </div>
            </div>
          )}
        </div>

        {/* BreakdownsPanel (4 cols) */}
        <div className="space-y-5 rounded-xl border border-border bg-surface p-5 lg:col-span-4">
          {errors.breakdowns ? (
            <div className="text-sm text-red-600">{errors.breakdowns}</div>
          ) : (
            <>
              <div>
                <h2 className="mb-3 text-sm font-bold text-text">Nguồn truy cập</h2>
                {loading && !breakdowns ? (
                  <div className="h-28 animate-pulse rounded-lg bg-surface-secondary" />
                ) : (breakdowns?.channels.length || 0) === 0 ? (
                  <p className="text-xs text-text-muted">Chưa có dữ liệu nguồn.</p>
                ) : (
                  <div className="space-y-2.5">
                    {breakdowns?.channels.map((ch) => {
                      const pct = Math.round((ch.sessions / totalChannels) * 100);
                      return (
                        <div key={ch.channel} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-text">{ch.channel}</span>
                            <span className="tabular-nums text-text-muted">
                              {ch.sessions.toLocaleString()} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-surface-secondary">
                            <div
                              className="h-full rounded-full bg-blue-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border-t border-border pt-4">
                <h2 className="mb-3 text-sm font-bold text-text">Thiết bị</h2>
                {loading && !breakdowns ? (
                  <div className="h-20 animate-pulse rounded-lg bg-surface-secondary" />
                ) : (breakdowns?.devices.length || 0) === 0 ? (
                  <p className="text-xs text-text-muted">Chưa có dữ liệu thiết bị.</p>
                ) : (
                  <div className="space-y-2">
                    {breakdowns?.devices.map((dv) => {
                      const pct = Math.round((dv.sessions / totalDevices) * 100);
                      const Icon =
                        dv.device === 'mobile'
                          ? Smartphone
                          : dv.device === 'tablet'
                            ? Tablet
                            : Monitor;
                      return (
                        <div key={dv.device} className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-2 capitalize text-text">
                            <Icon size={14} className="text-text-muted" />
                            {dv.device}
                          </span>
                          <span className="tabular-nums text-text-muted">
                            {dv.sessions.toLocaleString()} ({pct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
