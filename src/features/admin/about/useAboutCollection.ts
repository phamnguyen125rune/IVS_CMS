'use client';

import { useState } from 'react';
import { useToast } from '@/components/ui';

interface UseLocalCollectionOptions<
  TItem extends { isActive: boolean; displayOrder: number },
  TReq,
> {
  items: TItem[];
  onChangeItems: (items: TItem[]) => void;
  getId: (item: TItem) => number;
  emptyForm: TReq;
  toForm: (item: TItem) => TReq;
  createItem: (form: TReq, newId: number, displayOrder: number) => TItem;
  updateItem: (existing: TItem, form: TReq) => TItem;
  validate: (form: TReq) => string | null;
}

/** Pure local CRUD/toggle/reorder state (zero API calls until user clicks "Lưu cấu hình"). */
export function useAboutCollection<
  TItem extends { isActive: boolean; displayOrder: number },
  TReq,
>({
  items,
  onChangeItems,
  getId,
  emptyForm,
  toForm,
  createItem,
  updateItem,
  validate,
}: UseLocalCollectionOptions<TItem, TReq>) {
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TItem | null>(null);
  const [form, setForm] = useState<TReq>(emptyForm);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (item: TItem) => {
    setEditing(item);
    setForm(toForm(item));
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const error = validate(form);
    if (error) {
      toast.warning(error);
      return;
    }
    if (editing) {
      const targetId = getId(editing);
      onChangeItems(items.map((x) => (getId(x) === targetId ? updateItem(x, form) : x)));
    } else {
      const nextId = items.reduce((max, x) => Math.max(max, getId(x)), 0) + 1;
      onChangeItems([...items, createItem(form, nextId, items.length)]);
    }
    setModalOpen(false);
  };

  const handleToggle = (item: TItem) => {
    const id = getId(item);
    onChangeItems(items.map((x) => (getId(x) === id ? { ...x, isActive: !item.isActive } : x)));
  };

  const handleMove = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChangeItems(next.map((item, idx) => ({ ...item, displayOrder: idx })));
  };

  const handleDelete = () => {
    if (deleteId == null) return;
    onChangeItems(
      items
        .filter((x) => getId(x) !== deleteId)
        .map((item, idx) => ({ ...item, displayOrder: idx }))
    );
    setDeleteId(null);
  };

  return {
    modalOpen,
    setModalOpen,
    editing,
    form,
    setForm,
    saving: false,
    deleteId,
    setDeleteId,
    openCreate,
    openEdit,
    handleSave,
    handleToggle,
    handleMove,
    handleDelete,
  };
}
