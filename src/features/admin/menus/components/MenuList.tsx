'use client';

import { Edit, Eye, EyeOff, GripVertical, Menu as MenuIcon, RotateCcw, Trash2 } from 'lucide-react';

import '@/features/admin/menus/styles/MenuList.css';

interface MenuItem {
  menuId: number;
  parentId: number | null;
  title: string;
  url: string;
  displayOrder: number;
  level: number;
  visible: boolean;
}

interface MenuListProps {
  menus: MenuItem[];
  loading: boolean;
  draggedId: number | null;
  dragOverId: number | null;
  hasOrderChanges: boolean;
  savingOrder: boolean;

  onSaveOrder: () => void;
  onCancelOrder: () => void;

  onDragStart: (id: number) => void;
  onDragOver: (e: React.DragEvent, id: number) => void;
  onDrop: (id: number) => void;
  onDragEnd: () => void;
  onToggleVisible: (menu: MenuItem) => void;
  onEdit: (menu: MenuItem) => void;
  onDelete: (id: number) => void;
}

export default function MenuList({
  menus,
  loading,
  draggedId,
  dragOverId,
  hasOrderChanges,
  savingOrder,

  onSaveOrder,
  onCancelOrder,

  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onToggleVisible,
  onEdit,
  onDelete,
}: MenuListProps) {
  return (
    <div className="menu-list">
      <div className="menu-list-header">
        <h3>Danh sách Menu</h3>

        <div className="menu-order-actions">
          <button
            type="button"
            className="menu-cancel-order-btn"
            onClick={onCancelOrder}
            disabled={!hasOrderChanges || savingOrder}
            title="Return menu"
            aria-label="Return menu"
          >
            <RotateCcw size={16} />
          </button>

          <button
            type="button"
            className="menu-save-order-btn"
            onClick={onSaveOrder}
            disabled={!hasOrderChanges || savingOrder}
          >
            Lưu
          </button>
        </div>
      </div>

      <div className="menu-list-content">
        {loading ? (
          <div className="menu-empty">Đang tải menu...</div>
        ) : menus.length === 0 ? (
          <div className="menu-empty">
            <MenuIcon size={28} />
            <p>Chưa có menu nào</p>
          </div>
        ) : (
          menus.map((menu) => (
            <div
              key={menu.menuId}
              draggable
              onDragStart={() => onDragStart(menu.menuId)}
              onDragOver={(e) => onDragOver(e, menu.menuId)}
              onDrop={() => onDrop(menu.menuId)}
              onDragEnd={onDragEnd}
              className={`menu-item ${
                dragOverId === menu.menuId ? 'drag-over' : ''
              } ${draggedId === menu.menuId ? 'dragging' : ''}`}
              style={{
                paddingLeft: `${12 + Math.max(menu.level - 1, 0) * 24}px`,
              }}
            >
              <GripVertical size={16} className="menu-drag-icon" />

              <MenuIcon
                size={15}
                className={menu.level === 1 ? 'menu-level-icon primary' : 'menu-level-icon'}
              />

              <div className="menu-item-info">
                <div className="menu-item-title">{menu.title}</div>
                <div className="menu-item-url">{menu.url}</div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleVisible(menu);
                }}
                title={menu.visible ? 'Ẩn menu' : 'Hiện menu'}
                className="menu-action-btn"
              >
                {menu.visible ? (
                  <Eye size={14} className="visible-icon" />
                ) : (
                  <EyeOff size={14} className="hidden-icon" />
                )}
              </button>

              <div className="menu-actions">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(menu);
                  }}
                  className="menu-action-btn edit"
                  title="Chỉnh sửa"
                >
                  <Edit size={12} />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(menu.menuId);
                  }}
                  className="menu-action-btn delete"
                  title="Xóa"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
