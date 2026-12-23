'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, FolderTree, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog, useToast } from '@/components/ui';
import { FormDetailService } from '@/services/contact.service';
import type { JobApplicationCategory } from '@/types/contact.type';

export default function JobApplicationCategories() {
  const toast = useToast();
  const [items, setItems] = useState<JobApplicationCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<{
    mode: 'create' | 'edit';
    item?: JobApplicationCategory;
  } | null>(null);
  const [deleteItem, setDeleteItem] = useState<JobApplicationCategory | null>(null);
  const [name, setName] = useState('');

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await FormDetailService.getJobApplicationCategories();
      setItems(res.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể tải danh mục');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    fetchItems();
  }, [fetchItems]);
  const openCreate = () => {
    setName('');
    setModal({ mode: 'create' });
  };
  const openEdit = (item: JobApplicationCategory) => {
    setName(item.categoryName);
    setModal({ mode: 'edit', item });
  };
  const save = async () => {
    if (!name.trim()) return;
    try {
      if (modal?.mode === 'edit' && modal.item)
        await FormDetailService.updateJobApplicationCategory(modal.item.categoryId, name.trim());
      else await FormDetailService.createJobApplicationCategory(name.trim());
      setModal(null);
      toast.success('Đã lưu danh mục đơn ứng tuyển.');
      await fetchItems();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thể lưu danh mục');
    }
  };
  const remove = async () => {
    if (!deleteItem) return;
    try {
      await FormDetailService.deleteJobApplicationCategory(deleteItem.categoryId);
      setDeleteItem(null);
      toast.success('Đã xóa danh mục.');
      await fetchItems();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thể xóa danh mục');
    }
  };
  const format = (v?: string | null) =>
    v
      ? new Date(v).toLocaleString('vi-VN', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '—';
  return (
    <div
      className="min-h-full p-6"
      style={{ background: 'var(--background)', color: 'var(--text)' }}
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h1
            className="flex items-center gap-2.5 font-display text-xl font-bold"
            style={{ color: 'var(--text)' }}
          >
            <FolderTree size={24} style={{ color: 'var(--primary)' }} />
            Danh mục đơn ứng tuyển
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Quản lý vị trí ứng tuyển trong form liên hệ.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
          style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
        >
          <Plus size={16} />
          Thêm danh mục
        </button>
      </div>
      {error && (
        <div
          className="mb-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm"
          style={{
            background: 'var(--error-light)',
            borderColor: 'var(--error)',
            color: 'var(--error)',
          }}
        >
          <AlertCircle size={16} />
          <span>{error}</span>
          <button type="button" onClick={fetchItems} className="ml-auto">
            Thử lại
          </button>
        </div>
      )}
      <div
        className="overflow-hidden rounded-xl border"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr
                className="border-b"
                style={{ background: 'var(--surface-secondary)', borderColor: 'var(--border)' }}
              >
                {['STT', 'Tên danh mục', 'Ngày tạo', 'Ngày cập nhật', 'Hành động'].map((h) => (
                  <th
                    key={h}
                    className={`px-5 py-3 text-xs font-semibold uppercase ${h === 'Hành động' ? 'text-right' : 'text-left'}`}
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Loader2 className="mx-auto mb-2 animate-spin" size={22} />
                    Đang tải danh mục...
                  </td>
                </tr>
              ) : items.length ? (
                items.map((item, index) => (
                  <tr
                    key={item.categoryId}
                    className="border-t"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <td className="px-5 py-3.5" style={{ color: 'var(--text-muted)' }}>
                      {index + 1}
                    </td>
                    <td className="px-5 py-3.5 font-medium" style={{ color: 'var(--text)' }}>
                      {item.categoryName}
                    </td>
                    <td className="px-5 py-3.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {format(item.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {format(item.updatedAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                          style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                        >
                          <Pencil size={13} />
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteItem(item)}
                          className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                          style={{ borderColor: 'var(--error)', color: 'var(--error)' }}
                        >
                          <Trash2 size={13} />
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Chưa có danh mục đơn ứng tuyển.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onMouseDown={() => setModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border p-6"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <h3 className="mb-4 font-bold" style={{ color: 'var(--text)' }}>
              {modal.mode === 'edit' ? 'Sửa danh mục' : 'Thêm danh mục'}
            </h3>
            <label className="mb-1 block text-xs" style={{ color: 'var(--text-muted)' }}>
              Tên danh mục
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border px-3 py-2.5 text-sm"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-xl border px-4 py-2 text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={save}
                className="rounded-xl px-4 py-2 text-sm font-semibold"
                style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
              >
                {modal.mode === 'edit' ? 'Lưu thay đổi' : 'Thêm danh mục'}
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={deleteItem !== null}
        title="Xóa danh mục"
        message={deleteItem ? `Xóa danh mục “${deleteItem.categoryName}”?` : ''}
        confirmText="Xóa"
        cancelText="Hủy"
        danger
        onClose={() => setDeleteItem(null)}
        onConfirm={remove}
      />
    </div>
  );
}
