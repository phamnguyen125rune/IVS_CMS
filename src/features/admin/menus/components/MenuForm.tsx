'use client';

import { Plus, X } from 'lucide-react';
import { useState } from 'react';

import '@/features/admin/menus/styles/MenuForm.css';

interface MenuItem {
  menuId: number;
  parentId: number | null;
  title: string;
  url: string;
  displayOrder: number;
  level: number;
  visible: boolean;
}

interface MenuFormData {
  title: string;
  url: string;
  parentId: number | null;
  level: number;
  visible: boolean;
}

interface MenuFormProps {
  form: MenuFormData;
  editingId: number | null;
  availableParents: MenuItem[];
  saving: boolean;
  onChange: (form: MenuFormData) => void;
  onTitleChange: (value: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export default function MenuForm({
  form,
  editingId,
  availableParents,
  saving,
  onChange,
  onTitleChange,
  onSubmit,
  onCancel,
}: MenuFormProps) {
  const [selectedLevel1Id, setSelectedLevel1Id] = useState<number | null>(null);

  const level1Menus = availableParents.filter((menu) => menu.level === 1);

  const level2Menus = availableParents.filter((menu) => menu.level === 2);

  const effectiveLevel1Id =
    selectedLevel1Id ??
    (form.level === 2
      ? form.parentId
      : form.level === 3
        ? (level2Menus.find((menu) => menu.menuId === form.parentId)?.parentId ?? null)
        : null);

  const filteredLevel2Menus = level2Menus.filter((menu) => menu.parentId === effectiveLevel1Id);

  const handleLevelChange = (value: string) => {
    const newLevel = Number(value);

    setSelectedLevel1Id(null);

    onChange({
      ...form,
      level: newLevel,
      parentId: null,
    });
  };

  const handleLevel1Change = (value: string) => {
    const level1Id = value ? Number(value) : null;

    setSelectedLevel1Id(level1Id);

    if (form.level === 2) {
      onChange({
        ...form,
        level: 2,
        parentId: level1Id,
      });

      return;
    }

    if (form.level === 3) {
      onChange({
        ...form,
        level: 3,
        parentId: null,
      });
    }
  };

  const handleLevel2Change = (value: string) => {
    const level2Id = value ? Number(value) : null;

    onChange({
      ...form,
      level: 3,
      parentId: level2Id,
    });
  };

  const handleUrlChange = (value: string) => {
    const normalizedUrl = value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9/-]/g, '')
      .replace(/\/+/g, '/');

    onChange({
      ...form,
      url: normalizedUrl.startsWith('/')
        ? normalizedUrl
        : `/${normalizedUrl}`,
    });
  };

  const handleVisibleChange = (value: boolean) => {
    onChange({
      ...form,
      visible: value,
    });
  };

  return (
    <div className="menu-form-wrapper">
      <div className="menu-card">
        <div className="menu-card-header">
          <h3>{editingId ? 'Chỉnh sửa Menu' : 'Tạo Menu mới'}</h3>

          {editingId && (
            <button
              type="button"
              onClick={onCancel}
              className="menu-cancel-btn"
              title="Hủy chỉnh sửa"
              aria-label="Hủy chỉnh sửa"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="menu-form-fields">
          <div className="menu-field">
            <label htmlFor="menu-title">Tên Menu</label>

            <input
              id="menu-title"
              type="text"
              value={form.title}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Nhập tên menu..."
            />
          </div>

          <div className="menu-field">
            <label htmlFor="menu-url">Đường dẫn</label>

            <input
              id="menu-url"
              type="text"
              value={form.url}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="/products"
              className="menu-url-input"
            />
          </div>

          <div className="menu-field">
            <label htmlFor="menu-level">Cấp</label>

            <select
              id="menu-level"
              value={form.level}
              onChange={(e) => handleLevelChange(e.target.value)}
            >
              <option value={1}>Cấp 1</option>
              <option value={2}>Cấp 2</option>
              <option value={3}>Cấp 3</option>
            </select>
          </div>

          <div className="menu-field">
            <label htmlFor="menu-parent-level-1">Menu cấp 1</label>

            <select
              id="menu-parent-level-1"
              value={effectiveLevel1Id ?? ''}
              onChange={(e) => handleLevel1Change(e.target.value)}
              disabled={form.level === 1}
            >
              <option value="">-- Chọn menu cấp 1 --</option>

              {level1Menus.map((menu) => (
                <option key={menu.menuId} value={menu.menuId}>
                  {menu.title}
                </option>
              ))}
            </select>
          </div>

          <div className="menu-field">
            <label htmlFor="menu-parent-level-2">Menu cấp 2</label>

            <select
              id="menu-parent-level-2"
              value={form.level === 3 ? (form.parentId ?? '') : ''}
              onChange={(e) => handleLevel2Change(e.target.value)}
              disabled={form.level !== 3 || effectiveLevel1Id === null}
            >
              <option value="">-- Chọn menu cấp 2 --</option>

              {filteredLevel2Menus.map((menu) => (
                <option key={menu.menuId} value={menu.menuId}>
                  {menu.title}
                </option>
              ))}
            </select>
          </div>

          <label className="menu-checkbox">
            <input
              type="checkbox"
              checked={form.visible}
              onChange={(e) => handleVisibleChange(e.target.checked)}
            />

            <span>Hiển thị Menu</span>
          </label>
        </div>

        <button type="button" onClick={onSubmit} disabled={saving} className="menu-submit-btn">
          <Plus size={16} />

          {saving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Tạo Menu'}
        </button>
      </div>
    </div>
  );
}
