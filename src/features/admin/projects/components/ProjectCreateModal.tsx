'use client';

import { useState } from 'react';
import { Button, Input, Modal, Textarea, useToast } from '@/components/ui';
import { projectService } from '@/services/project.service';
import {
  DEFAULT_PROJECT_CONTENT,
  serializeProjectContent,
  slugifyProject,
} from '@/features/projects/project.constants';
import CategorySelectField from './CategorySelectField';
import type { ProjectCategoryRecord } from '@/types/project.type';

interface ProjectCreateModalProps {
  open: boolean;
  onClose: () => void;
  categoryRecords: ProjectCategoryRecord[];
  onCreated: (projectId?: number) => void;
}

export default function ProjectCreateModal({
  open,
  onClose,
  categoryRecords,
  onCreated,
}: ProjectCreateModalProps) {
  const toast = useToast();

  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [client, setClient] = useState('');
  const [category, setCategory] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [summary, setSummary] = useState('');
  const [isActive, setIsActive] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);

  const resetForm = () => {
    setTitle('');
    setClient('');
    setCategory('');
    setYear(String(new Date().getFullYear()));
    setSummary('');
    setIsActive(false);
    setIsFeatured(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !category.trim()) return;
    try {
      setBusy(true);
      const matchedCat = categoryRecords.find(
        (c) => c.categoryName.toLowerCase() === category.trim().toLowerCase()
      );
      const res = await projectService.createProject({
        title: title.trim(),
        slug: slugifyProject(title),
        clientName: client.trim() || undefined,
        categoryId: matchedCat?.categoryId,
        category: matchedCat?.categoryName || category.trim(),
        year: year.trim() || undefined,
        summary: summary.trim() || undefined,
        contentJson: serializeProjectContent(DEFAULT_PROJECT_CONTENT),
        isFeatured,
        isActive,
        displayOrder: 0,
      });
      resetForm();
      toast.success('Đã tạo dự án.');
      onCreated(res?.projectId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể tạo dự án.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={() => !busy && onClose()} title="Thêm dự án">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Tiêu đề dự án"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nhập tiêu đề dự án"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <CategorySelectField
            value={category}
            options={categoryRecords.map((c) => c.categoryName)}
            onChange={setCategory}
          />
          <Input
            label="Năm thực hiện"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />
        </div>
        <Input
          label="Khách hàng"
          value={client}
          onChange={(e) => setClient(e.target.value)}
          placeholder="Nhập tên khách hàng"
        />
        <Textarea
          label="Tóm tắt"
          rows={3}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
        <div className="flex flex-wrap gap-4 pt-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded accent-primary"
            />
            Hiển thị ngay (bỏ chọn để lưu Bản nháp)
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 rounded accent-primary"
            />
            Nổi bật
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" type="button" onClick={onClose} disabled={busy}>
            Hủy
          </Button>
          <Button type="submit" disabled={busy || !title.trim() || !category.trim()}>
            {busy ? 'Đang tạo...' : 'Tạo dự án'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
