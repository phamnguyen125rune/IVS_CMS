'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import { Button, ConfirmDialog, Input, Modal, Textarea, useToast } from '@/components/ui';
import { projectCategoryService } from '@/services/project.service';
import { slugifyProject } from '@/features/projects/project.constants';
import type { ProjectCategoryRecord } from '@/types/project.type';

interface CategoryManagerModalProps {
  open: boolean;
  onClose: () => void;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onChanged: () => void;
}

export default function CategoryManagerModal({
  open,
  onClose,
  canCreate,
  canUpdate,
  canDelete,
  onChanged,
}: CategoryManagerModalProps) {
  const toast = useToast();

  const [items, setItems] = useState<ProjectCategoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<ProjectCategoryRecord | null>(null);

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      const data = await projectCategoryService.getAllCategories();
      const list = Array.isArray(data) ? data : [];
      setItems(list);
      if (editingId === null) {
        setDisplayOrder(list.length + 1);
      }
    } catch {
      toast.error('Không thể tải danh sách lĩnh vực.');
    } finally {
      setLoading(false);
    }
  }, [toast, editingId]);

  useEffect(() => {
    if (open) {
      void loadCategories();
    }
  }, [open, loadCategories]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setDescription('');
    setDisplayOrder(items.length + 1);
    setIsActive(true);
  };

  const startEdit = (cat: ProjectCategoryRecord) => {
    setEditingId(cat.categoryId);
    setName(cat.categoryName);
    setSlug(cat.slug);
    setDescription(cat.description || '');
    setDisplayOrder(cat.displayOrder > 0 ? cat.displayOrder : 1);
    setIsActive(cat.isActive);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      categoryName: name.trim(),
      slug: (slug.trim() || slugifyProject(name)).trim(),
      description: description.trim() || undefined,
      displayOrder: Number.isFinite(displayOrder) ? displayOrder : 1,
      isActive,
    };

    try {
      setBusy(true);
      if (editingId) {
        await projectCategoryService.updateCategory(editingId, payload);
        toast.success('Đã cập nhật lĩnh vực.');
      } else {
        await projectCategoryService.createCategory(payload);
        toast.success('Đã tạo lĩnh vực.');
      }
      await loadCategories();
      resetForm();
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể lưu lĩnh vực.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setBusy(true);
      await projectCategoryService.deleteCategory(deleteTarget.categoryId);
      setDeleteTarget(null);
      toast.success('Đã xóa lĩnh vực.');
      await loadCategories();
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa lĩnh vực.');
    } finally {
      setBusy(false);
    }
  };

  const maxOrder = editingId ? Math.max(1, items.length) : items.length + 1;
  const clampedOrder = Math.min(Math.max(1, displayOrder), maxOrder);

  // Live preview of the edited item's position inside the list before clicking Save
  const previewItems = useMemo(() => {
    if (!editingId) return items;
    const target = items.find((c) => c.categoryId === editingId);
    if (!target) return items;
    const rest = items.filter((c) => c.categoryId !== editingId);
    const insertIdx = Math.min(Math.max(0, clampedOrder - 1), rest.length);
    rest.splice(insertIdx, 0, target);
    return rest.map((c, idx) => ({ ...c, displayOrder: idx + 1 }));
  }, [items, editingId, clampedOrder]);

  const showForm = editingId ? canUpdate : canCreate;

  return (
    <>
      <Modal
        open={open}
        onClose={() => !busy && onClose()}
        title="Quản lý lĩnh vực"
        size="lg"
      >
        <div className="flex max-h-[68vh] flex-col gap-4">
          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="shrink-0 space-y-3 rounded-2xl border border-border bg-surface-secondary p-4"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-text">
                  {editingId ? 'Chỉnh sửa lĩnh vực' : 'Thêm lĩnh vực'}
                </p>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex items-center gap-1 text-xs font-medium text-text-muted hover:text-text"
                  >
                    <X size={13} /> Hủy
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Tên lĩnh vực"
                  required
                  value={name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setName(nextName);
                    if (!editingId) {
                      setSlug(slugifyProject(nextName));
                    }
                  }}
                  placeholder="Nhập tên lĩnh vực"
                />
                <Input
                  label="Slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="duong-dan-url"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div className="sm:col-span-3">
                  <Textarea
                    label="Mô tả"
                    rows={1}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Không bắt buộc"
                  />
                </div>
                <Input
                  label="Thứ tự"
                  type="number"
                  min={1}
                  max={maxOrder}
                  step={1}
                  value={String(clampedOrder)}
                  disabled={busy}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val)) return;
                    setDisplayOrder(Math.min(Math.max(1, Math.trunc(val)), maxOrder));
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-text">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 rounded accent-primary"
                  />
                  Hiển thị
                </label>
                <Button type="submit" size="sm" disabled={busy || !name.trim()}>
                  {editingId ? <Save size={14} /> : <Plus size={14} />}
                  {busy ? 'Đang lưu...' : editingId ? 'Lưu' : 'Thêm'}
                </Button>
              </div>
            </form>
          )}

          {/* Only the list scrolls */}
          <div className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-border bg-surface">
            {loading ? (
              <p className="p-8 text-center text-sm text-text-muted">Đang tải...</p>
            ) : previewItems.length === 0 ? (
              <p className="p-8 text-center text-sm text-text-muted">Chưa có lĩnh vực nào.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 border-b border-border bg-surface-secondary text-xs uppercase text-text-muted">
                  <tr>
                    <th className="px-4 py-3 text-left">Tên lĩnh vực</th>
                    <th className="px-4 py-3 text-left">Slug</th>
                    <th className="px-4 py-3 text-right">Dự án</th>
                    <th className="px-4 py-3 text-right">Thứ tự</th>
                    <th className="px-4 py-3 text-center">Hiển thị</th>
                    <th className="px-4 py-3 text-center">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {previewItems.map((cat) => {
                    const isEditingRow = editingId === cat.categoryId;
                    return (
                      <tr
                        key={cat.categoryId}
                        className={isEditingRow ? 'bg-primary-light/40' : 'hover:bg-hover'}
                      >
                        <td className="px-4 py-3 font-medium text-text">{cat.categoryName}</td>
                        <td className="px-4 py-3 text-xs text-text-muted">{cat.slug}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-xs text-text-secondary">
                          {cat.projectCount ?? 0}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-xs text-text-secondary">
                          {cat.displayOrder}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              cat.isActive
                                ? 'bg-success-light text-success'
                                : 'bg-surface-tertiary text-text-muted'
                            }`}
                          >
                            {cat.isActive ? 'Hiển thị' : 'Đang ẩn'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="inline-flex items-center justify-center gap-1">
                            {canUpdate && (
                              <button
                                type="button"
                                onClick={() => startEdit(cat)}
                                title="Chỉnh sửa"
                                className="rounded-lg p-1.5 text-primary hover:bg-primary-light"
                              >
                                <Edit3 size={15} />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(cat)}
                                title="Xóa"
                                className="rounded-lg p-1.5 text-text-muted hover:bg-error-light hover:text-error"
                              >
                                <Trash2 size={15} />
                              </button>
                            )}
                          </div>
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={busy}
        danger
        title="Xóa lĩnh vực?"
        confirmText="Xóa"
      >
        <p>
          Bạn có chắc muốn xóa lĩnh vực <strong>{deleteTarget?.categoryName}</strong>?
          {(deleteTarget?.projectCount ?? 0) > 0 && (
            <span className="mt-1 block text-error">
              Đang có {deleteTarget?.projectCount} dự án sử dụng lĩnh vực này.
            </span>
          )}
        </p>
      </ConfirmDialog>
    </>
  );
}
