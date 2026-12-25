'use client';

import { useEffect, useState } from 'react';
import {
  Users,
  FileText,
  Clock,
  MessageSquare,
  MoreHorizontal,
} from 'lucide-react';
import AnalyticsDashboard from '@/components/admin/analytics/AnalyticsDashboard';

export default function Dashboard() {
  const [stats, setStats] = useState<{
    totalEmployees: number;
    totalPosts: number;
    pendingPosts: number;
    pendingComments: number;
  } | null>(null);

  const metrics = [
    {
      label: 'Tổng số nhân viên',
      value: stats ? stats.totalEmployees.toLocaleString() : '—',
      icon: Users,
    },
    {
      label: 'Tổng số bài viết',
      value: stats ? stats.totalPosts.toLocaleString() : '—',
      icon: FileText,
    },
    {
      label: 'Bài viết chờ duyệt',
      value: stats ? stats.pendingPosts.toLocaleString() : '—',
      icon: Clock,
    },
    {
      label: 'Bình luận chờ duyệt',
      value: stats ? stats.pendingComments.toLocaleString() : '—',
      icon: MessageSquare,
    },
  ];

  const activities = [
    {
      user: 'Trần Minh Quân',
      action: 'Đã thêm nhân sự mới',
      target: 'Lê Hoàng Anh',
      time: '5 phút trước',
      status: 'Hoàn tất',
    },
    {
      user: 'Nguyễn Thị Hoa',
      action: 'Đã duyệt bài viết',
      target: '"Hướng dẫn sử dụng CMS 2024"',
      time: '32 phút trước',
      status: 'Hoàn tất',
    },
    {
      user: 'Phạm Đức Chung',
      action: 'Đã cập nhật cấu hình',
      target: 'Cài đặt SEO chung',
      time: '1 giờ trước',
      status: 'Cảnh báo',
    },
    {
      user: 'Hệ thống',
      action: 'Tự động sao lưu dữ liệu',
      target: 'Database Backup_2407',
      time: '3 giờ trước',
      status: 'Hoàn tất',
    },
    {
      user: 'Lê Mai Linh',
      action: 'Đã tải lên tệp tin media',
      target: 'banner-khuyen-mai-thang-7.jpg',
      time: '5 giờ trước',
      status: 'Hoàn tất',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-20 font-['Plus_Jakarta_Sans']">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>
          Tổng quan hệ thống
        </h1>

        <p className="mt-1" style={{ color: 'var(--text-muted)' }}>
          Theo dõi các chỉ số quan trọng và hoạt động gần đây của nền tảng.
        </p>
      </div>

      {/* Internal System KPIs */}
      <div className="grid grid-cols-2 divide-y divide-border rounded-xl border border-border bg-surface lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        {metrics.map((m) => (
          <div key={m.label} className="p-4">
            <p className="text-xs font-medium text-text-muted">{m.label}</p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-text">{m.value}</p>
          </div>
        ))}
      </div>

      {/* GA4 Traffic Analytics */}
      <AnalyticsDashboard embedded onSystemStats={setStats} />

      <div
        className="overflow-hidden rounded-2xl border shadow-sm"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div
          className="flex items-center justify-between border-b p-6"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
            Hoạt động gần đây
          </h2>

          <button type="button" className="text-sm font-medium text-blue-600 hover:text-blue-700">
            Xem tất cả
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr style={{ background: 'var(--surface-secondary)' }}>
                <th
                  className="px-6 py-4 text-xs font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Người thực hiện
                </th>

                <th
                  className="px-6 py-4 text-xs font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Hành động
                </th>

                <th
                  className="px-6 py-4 text-xs font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Đối tượng
                </th>

                <th
                  className="px-6 py-4 text-xs font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Thời gian
                </th>

                <th
                  className="px-6 py-4 text-xs font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Trạng thái
                </th>

                <th className="px-6 py-4" />
              </tr>
            </thead>

            <tbody>
              {activities.map((act, i) => (
                <tr
                  key={i}
                  className="border-b transition-colors hover:bg-slate-50/50"
                  style={{ borderColor: 'var(--border-light)' }}
                >
                  <td className="whitespace-nowrap px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600">
                        {act.user.charAt(0)}
                      </div>

                      <span className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
                        {act.user}
                      </span>
                    </div>
                  </td>

                  <td
                    className="whitespace-nowrap px-6 py-4 text-sm"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {act.action}
                  </td>

                  <td
                    className="whitespace-nowrap px-6 py-4 text-sm font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {act.target}
                  </td>

                  <td
                    className="whitespace-nowrap px-6 py-4 text-sm"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {act.time}
                  </td>

                  <td className="whitespace-nowrap px-6 py-4">
                    <span
                      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
                      style={{
                        background:
                          act.status === 'Hoàn tất'
                            ? 'var(--success-light)'
                            : 'var(--warning-light)',
                        color: act.status === 'Hoàn tất' ? 'var(--success)' : 'var(--warning)',
                      }}
                    >
                      {act.status}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-right">
                    <button type="button" className="text-slate-400 hover:text-slate-600">
                      <MoreHorizontal size={20} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
