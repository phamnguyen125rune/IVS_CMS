'use client';

import { useMenu } from './hooks/useMenu';
import { ConfirmDialog } from '@/components/ui';
import MenuList from './components/MenuList';
import MenuForm from './components/MenuForm';
import MenuStats from './components/MenuStats';
import NotificationDialog from '@/components/ui/NotificationDialog';

import '@/features/admin/menus/styles/Menu.css';

export default function Categories() {
  const {
    sortedMenus,
    form,
    editingId,
    loading,
    saving,
    deleting,
    error,
    notification,
    deleteTarget,
    draggedId,
    dragOverId,
    hasOrderChanges,
    savingOrder,
    handleSaveOrder,
    handleCancelOrder,
    availableParents,
    totalMenus,
    visibleMenus,
    hiddenMenus,
    handleSubmit,
    handleEdit,
    handleCancelEdit,
    setNotification,
    handleDelete,
    confirmDelete,
    setDeleteTarget,
    handleToggleVisible,
    handleDragStart,
    handleDragOver,
    handleDrop,
    handleDragEnd,
    setForm,
    handleTitleChange,
  } = useMenu();

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1
            className="font-display text-xl font-bold"
            style={{
              color: 'var(--text)',
            }}
          >
            Quản lý Menu
          </h1>

          <p
            className="text-sm mt-0.5"
            style={{
              color: 'var(--text-muted)',
            }}
          >
            Quản lý menu điều hướng của website
          </p>
        </div>
      </div>

      {error && <div className="menu-error">{error}</div>}

      <div className="menu-layout">
        <MenuList
          menus={sortedMenus}
          loading={loading}
          draggedId={draggedId}
          dragOverId={dragOverId}
          hasOrderChanges={hasOrderChanges}
          savingOrder={savingOrder}
          onSaveOrder={handleSaveOrder}
          onCancelOrder={handleCancelOrder}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onToggleVisible={handleToggleVisible}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />

        <div className="menu-right">
          <MenuForm
            form={form}
            editingId={editingId}
            availableParents={availableParents}
            saving={saving}
            onChange={setForm}
            onTitleChange={handleTitleChange}
            onSubmit={handleSubmit}
            onCancel={handleCancelEdit}
          />

          <MenuStats
            totalMenus={totalMenus}
            visibleMenus={visibleMenus}
            hiddenMenus={hiddenMenus}
          />
        </div>
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Xóa menu?"
        message={deleteTarget ? `Bạn có chắc muốn xóa menu “${deleteTarget.title}”?` : ''}
        confirmText={deleting ? 'Đang xóa...' : 'Đồng ý'}
        cancelText="Hủy bỏ"
        danger
        loading={deleting}
      />

      <NotificationDialog
        open={notification.open}
        onClose={() =>
          setNotification((prev) => ({
            ...prev,
            open: false,
          }))
        }
        type={notification.type}
        message={notification.message}
        duration={0}
      />
    </div>
  );
}
