'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, ShieldAlert, Trash2 } from 'lucide-react';

import { LIST_BUTTON_STYLES } from '@/components/admin/list-management';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';

export interface BannedKeywordItem {
  id: number;
  keyword: string;
  matchType: 'EXACT' | 'CONTAINS';
  action: 'AUTO_SPAM' | 'BLOCK' | 'MASK';
  isActive: boolean;
  createdAt?: string;
}

interface SpamKeywordsModalProps {
  open: boolean;
  onClose: () => void;
  onNotify?: (type: 'success' | 'error', message: string) => void;
}

const ACTION_META: Record<BannedKeywordItem['action'], { label: string; className: string }> = {
  AUTO_SPAM: { label: 'Tự động Spam', className: 'text-warning font-medium' },
  BLOCK: { label: 'Chặn gửi', className: 'text-error font-medium' },
  MASK: { label: 'Che ***', className: 'text-info font-medium' },
};

export default function SpamKeywordsModal({ open, onClose, onNotify }: SpamKeywordsModalProps) {
  const [items, setItems] = useState<BannedKeywordItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');

  const [keyword, setKeyword] = useState('');
  const [matchType, setMatchType] = useState<BannedKeywordItem['matchType']>('CONTAINS');
  const [action, setAction] = useState<BannedKeywordItem['action']>('AUTO_SPAM');

  const fetchKeywords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/banned-keywords', { cache: 'no-store' });
      if (!res.ok) throw new Error('Không thể tải danh sách từ khóa');
      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      onNotify?.('error', err instanceof Error ? err.message : 'Lỗi tải từ khóa');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    if (open) {
      void fetchKeywords();
    }
  }, [open, fetchKeywords]);

  const handleAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    const clean = keyword.trim();
    if (!clean) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/admin/banned-keywords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyword: clean, matchType, action }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message || 'Không thể thêm từ khóa');
      }
      setKeyword('');
      onNotify?.('success', 'Đã thêm từ khóa lọc spam');
      await fetchKeywords();
    } catch (err) {
      onNotify?.('error', err instanceof Error ? err.message : 'Không thể thêm từ khóa');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (id: number) => {
    try {
      const res = await fetch(`/api/v1/admin/banned-keywords/${id}/toggle`, { method: 'PATCH' });
      if (!res.ok) throw new Error('Không thể cập nhật trạng thái');
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isActive: !item.isActive } : item))
      );
    } catch (err) {
      onNotify?.('error', err instanceof Error ? err.message : 'Lỗi cập nhật trạng thái');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/v1/admin/banned-keywords/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Không thể xóa từ khóa');
      setItems((prev) => prev.filter((item) => item.id !== id));
      onNotify?.('success', 'Đã xóa từ khóa');
    } catch (err) {
      onNotify?.('error', err instanceof Error ? err.message : 'Lỗi xóa từ khóa');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.keyword.toLowerCase().includes(q));
  }, [items, search]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cài đặt lọc spam"
      size="xl"
      footer={
        <Button
          type="button"
          size="compact"
          onClick={onClose}
          style={LIST_BUTTON_STYLES.secondary}
          className="hover:brightness-90"
        >
          Đóng
        </Button>
      }
    >
      <div className="space-y-3">
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-surface-secondary p-3 sm:grid-cols-12"
        >
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Nhập từ khóa cấm..."
            className="h-9 rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none transition placeholder:text-text-placeholder focus:border-primary focus:ring-2 focus:ring-primary/20 sm:col-span-5"
            required
          />
          <select
            value={matchType}
            onChange={(e) => setMatchType(e.target.value as BannedKeywordItem['matchType'])}
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-sm text-text outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 sm:col-span-3"
          >
            <option value="CONTAINS">Chứa từ (CONTAINS)</option>
            <option value="EXACT">Khớp chính xác (EXACT)</option>
          </select>
          <select
            value={action}
            onChange={(e) => setAction(e.target.value as BannedKeywordItem['action'])}
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-sm text-text outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 sm:col-span-2"
          >
            <option value="AUTO_SPAM">Spam</option>
            <option value="BLOCK">Chặn</option>
            <option value="MASK">Che ***</option>
          </select>
          <Button
            type="submit"
            size="compact"
            disabled={submitting}
            style={LIST_BUTTON_STYLES.primary}
            className="hover:brightness-90 sm:col-span-2"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Thêm
          </Button>
        </form>

        <div className="relative">
          <Search
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm nhanh từ khóa..."
            className="h-9 w-full rounded-lg border border-border bg-surface pl-8 pr-3 text-sm text-text outline-none transition placeholder:text-text-placeholder focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="max-h-80 overflow-y-auto rounded-md border border-border bg-surface">
          {loading ? (
            <div className="divide-y divide-border" aria-hidden="true">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={`kw-skeleton-${index}`} className="flex items-center gap-4 px-3 py-2.5">
                  <Skeleton inline className="h-4 w-36" />
                  <Skeleton inline className="h-4 w-20" />
                  <Skeleton inline className="h-4 w-24" />
                  <Skeleton inline className="ml-auto h-5 w-9" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-text-muted">
              <ShieldAlert size={20} />
              <span>Chưa có từ khóa lọc spam nào.</span>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-surface-secondary shadow-[inset_0_-1px_0_var(--border)]">
                <tr>
                  <th className="px-3 py-2 text-center text-xs font-semibold uppercase tracking-wide text-text-muted">
                    Từ khóa
                  </th>
                  <th className="px-3 py-2 text-center text-xs font-semibold uppercase tracking-wide text-text-muted">
                    Kiểu khớp
                  </th>
                  <th className="px-3 py-2 text-center text-xs font-semibold uppercase tracking-wide text-text-muted">
                    Hành động
                  </th>
                  <th className="px-3 py-2 text-center text-xs font-semibold uppercase tracking-wide text-text-muted">
                    Bật
                  </th>
                  <th className="px-3 py-2 text-center text-xs font-semibold uppercase tracking-wide text-text-muted">
                    Xóa
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((item) => {
                  const meta = ACTION_META[item.action] || ACTION_META.AUTO_SPAM;
                  return (
                    <tr key={item.id} className="transition-colors hover:bg-hover">
                      <td className="px-3 py-2 text-left text-text">{item.keyword}</td>
                      <td className="px-3 py-2 text-center text-xs text-text-muted">
                        {item.matchType}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`text-sm ${meta.className}`}>{meta.label}</span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggle(item.id)}
                          aria-label="Bật/tắt từ khóa"
                          className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                            item.isActive
                              ? 'bg-primary'
                              : 'bg-surface-tertiary border border-border'
                          }`}
                        >
                          <span
                            className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                              item.isActive ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-error-light/40 hover:text-error"
                          title="Xóa từ khóa"
                          aria-label={`Xóa từ khóa ${item.keyword}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Modal>
  );
}
