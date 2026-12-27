'use client';

import { type FormEvent, useId, useState } from 'react';
import { Save } from 'lucide-react';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { Button, Input, Modal, Textarea } from '@/components/ui';
import { slugifyProject } from '@/features/projects/project.constants';
import type { ProjectCategoryRecord, ReqProjectCategoryDTO } from '@/types/project.type';

interface ProjectCategoryFormModalProps {
  open: boolean;
  editingCategory: ProjectCategoryRecord | null;
  totalCategories: number;
  busy: boolean;
  onClose: () => void;
  onSubmit: (payload: ReqProjectCategoryDTO, editingId: number | null) => Promise<boolean>;
}

export default function ProjectCategoryFormModal({
  open,
  editingCategory,
  totalCategories,
  busy,
  onClose,
  onSubmit,
}: ProjectCategoryFormModalProps) {
  const formId = useId();
  const isEditing = Boolean(editingCategory);
  const maxOrder = isEditing ? Math.max(1, totalCategories) : totalCategories + 1;

  const [name, setName] = useState(editingCategory?.categoryName ?? '');
  const [slug, setSlug] = useState(editingCategory?.slug ?? '');
  const [description, setDescription] = useState(editingCategory?.description ?? '');
  const [displayOrder, setDisplayOrder] = useState(
    editingCategory && editingCategory.displayOrder > 0
      ? editingCategory.displayOrder
      : totalCategories + 1
  );
  const [isActive, setIsActive] = useState(editingCategory?.isActive ?? true);

  const clampedOrder = Math.min(Math.max(1, displayOrder), maxOrder);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return;

    const ok = await onSubmit(
      {
        categoryName: name.trim(),
        slug: (slug.trim() || slugifyProject(name)).trim(),
        description: description.trim() || undefined,
        displayOrder: Number.isFinite(clampedOrder) ? clampedOrder : 1,
        isActive,
      },
      editingCategory?.categoryId ?? null
    );

    if (ok) {
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      size="lg"
      title={isEditing ? 'Chỉnh sửa lĩnh vực' : 'Thêm lĩnh vực'}
      footer={
        <>
          <Button type="button" variant="outline" size="compact" onClick={onClose} disabled={busy}>
            Hủy
          </Button>
          <Button
            type="submit"
            form={formId}
            size="compact"
            loading={busy}
            disabled={!name.trim()}
            style={LIST_BUTTON_STYLES.primary}
            className="hover:brightness-90"
          >
            {!busy && <Save className="h-3.5 w-3.5" />}
            {isEditing ? 'Lưu thay đổi' : 'Thêm mới'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Tên lĩnh vực"
            required
            value={name}
            onChange={(event) => {
              const nextName = event.target.value;
              setName(nextName);
              if (!isEditing) {
                setSlug(slugifyProject(nextName));
              }
            }}
            placeholder="Nhập tên lĩnh vực"
          />
          <Input
            label="Slug"
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            placeholder="duong-dan-url"
            className="font-mono"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="sm:col-span-3">
            <Textarea
              label="Mô tả"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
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
            onChange={(event) => {
              const val = Number(event.target.value);
              if (!Number.isFinite(val)) return;
              setDisplayOrder(Math.min(Math.max(1, Math.trunc(val)), maxOrder));
            }}
          />
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          Hiển thị
        </label>
      </form>
    </Modal>
  );
}
