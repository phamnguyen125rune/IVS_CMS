'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, ShieldAlert, Trash2 } from 'lucide-react';

import Modal from '@/components/ui/Modal';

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

const ACTION_BADGE: Record<BannedKeywordItem['action'], { label: string; className: string }> = {
  AUTO_SPAM: { label: 'Tự động Spam', className: 'bg-amber-500/15 text-amber-600' },
  BLOCK: { label: 'Chặn gửi', className: 'bg-red-500/15 text-red-600' },
  MASK: { label: 'Che ***', className: 'bg-blue-500/15 text-blue-600' },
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
    <Modal open={open} onClose={onClose} title="Cài đặt lọc spam" size="xl">
      <div className="space-y-4">
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-2 rounded-xl border border-border bg-surface-secondary p-3 sm:grid-cols-12"
        >
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Nhập từ khóa cấm..."
            className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-blue-500 sm:col-span-5"
            required
          />
          <select
            value={matchType}
            onChange={(e) => setMatchType(e.target.value as BannedKeywordItem['matchType'])}
            className="rounded-lg border border-border bg-surface px-2.5 py-2 text-sm text-text outline-none sm:col-span-3"
          >
            <option value="CONTAINS">Chứa từ (CONTAINS)</option>
            <option value="EXACT">Khớp chính xác (EXACT)</option>
          </select>
          <select
            value={action}
            onChange={(e) => setAction(e.target.value as BannedKeywordItem['action'])}
            className="rounded-lg border border-border bg-surface px-2.5 py-2 text-sm text-text outline-none sm:col-span-2"
          >
            <option value="AUTO_SPAM">Spam</option>
            <option value="BLOCK">Chặn</option>
            <option value="MASK">Che ***</option>
          </select>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 sm:col-span-2"
          >
            <Plus size={15} />
            Thêm
          </button>
        </form>

        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm nhanh từ khóa..."
            className="w-full rounded-lg border border-border bg-surface py-2 pl-9 pr-3 text-sm text-text outline-none focus:border-blue-500"
          />
        </div>

        <div className="max-h-80 overflow-y-auto rounded-xl border border-border">
          {loading ? (
            <div className="p-6 text-center text-sm text-text-muted">Đang tải...</div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-text-muted">
              <ShieldAlert size={22} />
              <span>Chưa có từ khóa lọc spam nào.</span>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-secondary text-xs text-text-muted">
                <tr>
                  <th className="px-3 py-2.5">Từ khóa</th>
                  <th className="px-3 py-2.5">Kiểu khớp</th>
                  <th className="px-3 py-2.5">Hành động</th>
                  <th className="px-3 py-2.5 text-center">Bật</th>
                  <th className="px-3 py-2.5 text-right">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((item) => {
                  const badge = ACTION_BADGE[item.action] || ACTION_BADGE.AUTO_SPAM;
                  return (
                    <tr key={item.id} className="hover:bg-surface-secondary/60">
                      <td className="px-3 py-2.5 font-medium text-text">{item.keyword}</td>
                      <td className="px-3 py-2.5 text-xs text-text-muted">{item.matchType}</td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggle(item.id)}
                          aria-label="Bật/tắt từ khóa"
                          className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                            item.isActive ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'
                          }`}
                        >
                          <span
                            className={`h-4 w-4 rounded-full bg-white transition-transform ${
                              item.isActive ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-red-500/10 hover:text-red-600"
                          title="Xóa từ khóa"
                        >
                          <Trash2 size={15} />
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
