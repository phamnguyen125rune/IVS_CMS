'use client';

import { MoreVertical } from 'lucide-react';
import { useCallback, useState, type HTMLAttributes } from 'react';

import { useToast } from '@/components/ui';

import type { ListDataGridColumn } from './ListDataGrid';

export interface UseListReorderOptions<T, K extends string | number = number> {
  items: T[];
  getKey: (item: T) => K;
  getPosition: (item: T) => number;
  withPosition: (item: T, position: number) => T;
  onSave: (changedItems: T[], orderedItems: T[]) => Promise<void>;
  canDrop?: (movingItems: T[], targetItem: T) => boolean;
  minItems?: number;
  itemLabel?: string;
}

export interface UseListReorderResult<T, K extends string | number = number> {
  isReordering: boolean;
  savingOrder: boolean;
  draftOrder: T[];
  selectedKeys: K[];
  startReorder: (options?: { blocked?: boolean; blockedMessage?: string }) => boolean;
  cancelReorder: () => void;
  saveOrder: () => Promise<boolean>;
  toggleKey: (key: K) => void;
  setAllKeys: (checked: boolean) => void;
  clearSelectedKeys: () => void;
  getRowProps: (item: T) => HTMLAttributes<HTMLTableRowElement>;
  isInMovingBlock: (key: K) => boolean;
}

export function createDragHandleColumn<T, K extends string | number = number>(options: {
  getKey: (item: T) => K;
  selectedKeys: K[];
  className?: string;
}): ListDataGridColumn<T> {
  const { getKey, selectedKeys, className = 'w-10' } = options;

  return {
    key: 'drag',
    header: '',
    align: 'center',
    className,
    render: (item: T) => {
      const key = getKey(item);
      const isSelected = selectedKeys.includes(key);

      return (
        <span
          className="inline-flex cursor-grab items-center justify-center text-text-muted active:cursor-grabbing"
          title={
            isSelected && selectedKeys.length > 1
              ? `Kéo cụm ${selectedKeys.length} dòng đã chọn`
              : 'Kéo để sắp xếp vị trí'
          }
        >
          <MoreVertical className="h-4 w-4" aria-hidden="true" />
        </span>
      );
    },
  };
}

export function useListReorder<T, K extends string | number = number>({
  items,
  getKey,
  getPosition,
  withPosition,
  onSave,
  canDrop,
  minItems = 2,
  itemLabel = 'dòng',
}: UseListReorderOptions<T, K>): UseListReorderResult<T, K> {
  const toast = useToast();
  const [isReordering, setIsReordering] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [draftOrder, setDraftOrder] = useState<T[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<K[]>([]);
  const [draggingKey, setDraggingKey] = useState<K | null>(null);
  const [dropTarget, setDropTarget] = useState<{ key: K; position: 'before' | 'after' } | null>(
    null
  );

  const clearSelectedKeys = useCallback(() => {
    setSelectedKeys([]);
  }, []);

  const resetDragState = useCallback(() => {
    setDraggingKey(null);
    setDropTarget(null);
  }, []);

  const startReorder = useCallback(
    (options?: { blocked?: boolean; blockedMessage?: string }) => {
      if (options?.blocked) {
        if (options.blockedMessage) {
          toast.warning(options.blockedMessage);
        }
        return false;
      }
      if (savingOrder) {
        toast.warning('Đang xử lý thao tác khác. Vui lòng đợi.');
        return false;
      }
      if (items.length < minItems) {
        toast.warning(`Cần ít nhất ${minItems} ${itemLabel} để sắp xếp thứ tự.`);
        return false;
      }

      setDraftOrder(items.map((item, idx) => withPosition(item, idx + 1)));
      setSelectedKeys([]);
      resetDragState();
      setIsReordering(true);
      return true;
    },
    [itemLabel, items, minItems, resetDragState, savingOrder, toast, withPosition]
  );

  const cancelReorder = useCallback(() => {
    setIsReordering(false);
    setDraftOrder([]);
    setSelectedKeys([]);
    resetDragState();
  }, [resetDragState]);

  const saveOrder = useCallback(async () => {
    if (savingOrder) return false;

    const originalPositions = new Map(items.map((item) => [getKey(item), getPosition(item)]));
    const changedItems = draftOrder.filter(
      (item) => originalPositions.get(getKey(item)) !== getPosition(item)
    );

    if (changedItems.length === 0) {
      cancelReorder();
      toast.success('Thứ tự không có thay đổi.');
      return true;
    }

    try {
      setSavingOrder(true);
      await onSave(changedItems, draftOrder);
      setIsReordering(false);
      setDraftOrder([]);
      setSelectedKeys([]);
      resetDragState();
      return true;
    } catch (error) {
      console.error(error);
      toast.error(`Không thể lưu thứ tự ${itemLabel}.`);
      return false;
    } finally {
      setSavingOrder(false);
    }
  }, [
    cancelReorder,
    draftOrder,
    getKey,
    getPosition,
    itemLabel,
    items,
    onSave,
    resetDragState,
    savingOrder,
    toast,
  ]);

  const toggleKey = useCallback(
    (key: K) => {
      const clickedIndex = draftOrder.findIndex((item) => getKey(item) === key);
      if (clickedIndex === -1) return;

      const currentIndices = draftOrder
        .map((item, idx) => (selectedKeys.includes(getKey(item)) ? idx : -1))
        .filter((idx) => idx !== -1);

      if (selectedKeys.includes(key)) {
        if (currentIndices.length <= 1) {
          setSelectedKeys([]);
          return;
        }
        const minIdx = currentIndices[0];
        const maxIdx = currentIndices[currentIndices.length - 1];
        if (clickedIndex !== minIdx && clickedIndex !== maxIdx) {
          toast.warning('Chỉ có thể bỏ chọn ở đầu hoặc cuối cụm để giữ các dòng liên tiếp.');
          return;
        }
        setSelectedKeys((current) => current.filter((item) => item !== key));
        return;
      }

      if (currentIndices.length === 0) {
        setSelectedKeys([key]);
        return;
      }

      const minIdx = currentIndices[0];
      const maxIdx = currentIndices[currentIndices.length - 1];
      if (clickedIndex !== minIdx - 1 && clickedIndex !== maxIdx + 1) {
        toast.warning('Chỉ cho phép chọn các dòng liên tiếp nhau để di chuyển cùng cụm.');
        return;
      }
      setSelectedKeys((current) => [...current, key]);
    },
    [draftOrder, getKey, selectedKeys, toast]
  );

  const setAllKeys = useCallback(
    (checked: boolean) => {
      setSelectedKeys(checked ? draftOrder.map(getKey) : []);
    },
    [draftOrder, getKey]
  );

  const handleDropOnKey = useCallback(
    (targetKey: K, position: 'before' | 'after') => {
      if (draggingKey === null) return;

      const movingKeys = selectedKeys.includes(draggingKey)
        ? draftOrder.filter((item) => selectedKeys.includes(getKey(item))).map(getKey)
        : [draggingKey];

      if (movingKeys.includes(targetKey)) {
        resetDragState();
        return;
      }

      const movingSet = new Set<K>(movingKeys);
      const movingItems = draftOrder.filter((item) => movingSet.has(getKey(item)));
      const targetItem = draftOrder.find((item) => getKey(item) === targetKey);
      if (!targetItem) {
        resetDragState();
        return;
      }

      if (canDrop && !canDrop(movingItems, targetItem)) {
        toast.warning('Không thể di chuyển vào vị trí này.');
        resetDragState();
        return;
      }

      const remaining = draftOrder.filter((item) => !movingSet.has(getKey(item)));
      const targetIdx = remaining.findIndex((item) => getKey(item) === targetKey);
      if (targetIdx === -1) {
        resetDragState();
        return;
      }

      const insertIdx = position === 'before' ? targetIdx : targetIdx + 1;
      const reordered = [
        ...remaining.slice(0, insertIdx),
        ...movingItems,
        ...remaining.slice(insertIdx),
      ].map((item, idx) => withPosition(item, idx + 1));

      setDraftOrder(reordered);
      resetDragState();
    },
    [canDrop, draftOrder, draggingKey, getKey, resetDragState, selectedKeys, toast, withPosition]
  );

  const isInMovingBlock = useCallback(
    (key: K) => {
      if (draggingKey === null) return false;
      return selectedKeys.includes(draggingKey) ? selectedKeys.includes(key) : draggingKey === key;
    },
    [draggingKey, selectedKeys]
  );

  const getRowProps = useCallback(
    (item: T): HTMLAttributes<HTMLTableRowElement> => {
      const key = getKey(item);
      const isDragged = isInMovingBlock(key);
      const isDropBefore = dropTarget?.key === key && dropTarget.position === 'before';
      const isDropAfter = dropTarget?.key === key && dropTarget.position === 'after';

      return {
        draggable: true,
        className: [
          'cursor-grab active:cursor-grabbing',
          isDragged ? 'opacity-50' : '',
          isDropBefore ? 'border-t-2 border-t-primary' : '',
          isDropAfter ? 'border-b-2 border-b-primary' : '',
        ]
          .filter(Boolean)
          .join(' '),
        onDragStart: (event) => {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', String(key));
          setDraggingKey(key);
        },
        onDragOver: (event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'move';
          const rect = event.currentTarget.getBoundingClientRect();
          const position = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
          setDropTarget({ key, position });
        },
        onDrop: (event) => {
          event.preventDefault();
          const rect = event.currentTarget.getBoundingClientRect();
          const position = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
          handleDropOnKey(key, position);
        },
        onDragEnd: () => {
          resetDragState();
        },
      };
    },
    [dropTarget, getKey, handleDropOnKey, isInMovingBlock, resetDragState]
  );

  return {
    isReordering,
    savingOrder,
    draftOrder,
    selectedKeys,
    startReorder,
    cancelReorder,
    saveOrder,
    toggleKey,
    setAllKeys,
    clearSelectedKeys,
    getRowProps,
    isInMovingBlock,
  };
}
