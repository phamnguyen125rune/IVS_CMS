'use client';

import { Edit3, ExternalLink, Star, Trash2 } from 'lucide-react';
import { LocalizedLink as Link } from '@/components/navigation/LocalizedLink';
import { Button } from '@/components/ui';
import type { ProjectRecord } from '@/types/project.type';

interface ProjectTableProps {
  projects: ProjectRecord[];
  loading: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  page: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (nextPage: number) => void;
  onDelete: (project: ProjectRecord) => void;
}

export default function ProjectTable({
  projects,
  loading,
  canUpdate,
  canDelete,
  page,
  totalPages,
  totalCount,
  onPageChange,
  onDelete,
}: ProjectTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-border bg-surface-secondary text-xs uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3 text-left">Dự án</th>
              <th className="px-4 py-3 text-left">Lĩnh vực</th>
              <th className="px-4 py-3 text-center">Năm</th>
              <th className="px-4 py-3 text-center">Nổi bật</th>
              <th className="px-4 py-3 text-center">Hiển thị</th>
              <th className="px-4 py-3 text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-text-muted">
                  Đang tải...
                </td>
              </tr>
            ) : projects.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-text-muted">
                  Không có dự án nào.
                </td>
              </tr>
            ) : (
              projects.map((p) => (
                <tr key={p.projectId} className="hover:bg-hover">
                  <td className="px-4 py-3">
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-text">{p.title}</div>
                      <div className="truncate text-xs text-text-muted">
                        {p.clientName || '—'} · /{p.slug}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{p.category}</td>
                  <td className="px-4 py-3 text-center text-xs text-text-secondary">
                    {p.year || '—'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      title={p.isFeatured ? 'Nổi bật' : 'Thường'}
                      className={`inline-flex rounded-lg p-1.5 ${
                        p.isFeatured ? 'text-amber-500' : 'text-text-muted/50'
                      }`}
                    >
                      <Star size={16} fill={p.isFeatured ? 'currentColor' : 'none'} />
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                        p.isActive
                          ? 'bg-success-light text-success'
                          : 'bg-surface-tertiary text-text-muted'
                      }`}
                    >
                      {p.isActive ? 'Hiển thị' : 'Đang ẩn'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1">
                      <Link
                        to={`/du-an/${p.slug || p.projectId}`}
                        target="_blank"
                        title="Xem"
                        className="rounded-lg p-1.5 text-text-muted hover:bg-hover hover:text-primary"
                      >
                        <ExternalLink size={15} />
                      </Link>
                      <Link
                        to={`/admin/du-an/${p.projectId}`}
                        title={canUpdate ? 'Chỉnh sửa' : 'Xem chi tiết'}
                        className="rounded-lg p-1.5 text-primary hover:bg-primary-light"
                      >
                        <Edit3 size={15} />
                      </Link>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(p)}
                          title="Xóa dự án"
                          className="rounded-lg p-1.5 text-text-muted hover:bg-error-light hover:text-error"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!loading && totalCount > 0 && (
        <div className="flex items-center justify-between border-t border-border bg-surface-secondary px-4 py-3 text-xs text-text-muted">
          <span>
            Trang {page} / {totalPages} · Tổng {totalCount} dự án
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              Trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Sau
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
