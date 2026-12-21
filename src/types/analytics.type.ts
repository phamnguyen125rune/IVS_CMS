export type AnalyticsRange = '7d' | '30d' | '90d';

export interface KpiMetric {
  value: number;
  deltaPct: number;
}

export interface OverviewSeriesPoint {
  date: string;
  activeUsers: number;
  sessions: number;
  pageViews: number;
}

export interface OverviewResponse {
  range: string;
  kpis: {
    activeUsers: KpiMetric;
    sessions: KpiMetric;
    pageViews: KpiMetric;
    avgSessionDurationSec: KpiMetric;
  };
  series: OverviewSeriesPoint[];
}

export interface TopPostItem {
  postId: number;
  title: string;
  slug: string;
  pagePath: string;
  gaPageViews: number;
  gaActiveUsers: number;
}

export interface PostAnalyticsResponse {
  postId: number;
  slug: string;
  gaTotals: {
    pageViews: number;
    activeUsers: number;
  };
  series: Array<{
    date: string;
    pageViews: number;
    activeUsers: number;
  }>;
  channels: Array<{
    channel: string;
    sessions: number;
  }>;
}

export interface BreakdownsResponse {
  channels: Array<{
    channel: string;
    sessions: number;
    activeUsers: number;
  }>;
  devices: Array<{
    device: string;
    sessions: number;
    activeUsers: number;
  }>;
}
