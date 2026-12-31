'use client';

import { useCallback, useEffect, useState } from 'react';

import { mediaService } from '@/services/media.service';
import type { Media } from '@/types/media.type';

export function useEditorMediaLibrary() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<Media[]>([]);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const loadMediaLibrary = useCallback(async () => {
    setLoading(true);
    try {
      const { items: result, meta } = await mediaService.getMediaList({
        fileType: 'image',
        keyword: appliedSearch,
        page,
        size: pageSize,
      });
      setItems(result);
      setTotalItems(meta?.total ?? result.length);
      setTotalPages(Math.max(1, meta?.pages ?? 1));
    } catch {
      setItems([]);
      setTotalItems(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, appliedSearch]);

  useEffect(() => {
    if (!open) return;
    void loadMediaLibrary();
  }, [open, loadMediaLibrary]);

  const openLibrary = useCallback(() => {
    setSearch('');
    setAppliedSearch('');
    setPage(1);
    setOpen(true);
  }, []);

  const closeLibrary = useCallback(() => setOpen(false), []);

  const submitSearch = useCallback((keyword: string) => {
    setAppliedSearch(keyword);
    setPage(1);
  }, []);

  const changePageSize = useCallback((size: number) => {
    setPageSize(size);
    setPage(1);
  }, []);

  return {
    open,
    loading,
    items,
    search,
    page,
    pageSize,
    totalItems,
    totalPages,
    setSearch,
    setPage,
    openLibrary,
    closeLibrary,
    submitSearch,
    changePageSize,
  };
}
