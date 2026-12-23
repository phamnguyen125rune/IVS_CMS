'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Search,
  RefreshCw,
  LayoutTemplate,
  Layers,
  CheckCircle2,
  EyeOff,
  X,
  SlidersHorizontal,
  Save,
  FileText,
} from 'lucide-react';
import type { Banner, ReqCreateBannerDTO, ReqUpdateBannerDTO } from '@/types/banner.type';
import type { HomeContentState } from '@/types/home-setting.type';
import { buildHomeContentState, serializeHomeContentState } from '@/types/home-setting.type';
import { ConfirmDialog, useToast } from '@/components/ui';
import { bannerService } from '@/services/banner.service';
import { homeSettingService } from '@/services/home-setting.service';
import BannerTable from './BannerTable';
import BannerFormModal from './BannerFormModal';
import BannerLivePreview from './BannerLivePreview';
import HomeContentEditor from './HomeContentEditor';

export default function BannerManagement() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'banners' | 'content'>('banners');
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Home settings (dynamic banner slider + all homepage sections)
  const [homeContent, setHomeContent] = useState<HomeContentState>(() =>
    buildHomeContentState(null)
  );
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [previewingBanner, setPreviewingBanner] = useState<Banner | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  const fetchBanners = useCallback(async () => {
    try {
      setLoading(true);
      const isActiveParam =
        statusFilter === 'ACTIVE' ? true : statusFilter === 'INACTIVE' ? false : undefined;

      const res = await bannerService.getAllBanners({
        search: search.trim() || undefined,
        isActive: isActiveParam,
        page,
        size: 10,
      });

      if (res?.data) {
        setBanners(res.data.result || []);
        setTotalPages(res.data.meta?.pages || 1);
        setTotalCount(res.data.meta?.total || 0);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách banner:', err);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const fetchHomeSettings = useCallback(async () => {
    try {
      setLoadingSettings(true);
      const res = await homeSettingService.getSetting();
      if (res?.data) {
        setHomeContent(buildHomeContentState(res.data));
      }
    } catch (err) {
      console.error('Lỗi tải cấu hình trang chủ:', err);
    } finally {
      setLoadingSettings(false);
    }
  }, []);

  useEffect(() => {
    fetchHomeSettings();
  }, [fetchHomeSettings]);

  const handleSaveHomeSettings = async () => {
    try {
      setSavingSettings(true);
      const payload = serializeHomeContentState(homeContent);
      const res = await homeSettingService.updateSetting(payload);
      if (res?.data) {
        setHomeContent(buildHomeContentState(res.data));
      }
      toast.success('Đã lưu cấu hình Trang chủ.');
    } catch (err) {
      console.error('Lỗi lưu cấu hình trang chủ:', err);
      toast.error('Không thể lưu cấu hình Trang chủ. Vui lòng kiểm tra lại quyền hạn.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateOrUpdate = async (data: ReqCreateBannerDTO | ReqUpdateBannerDTO) => {
    try {
      setActionLoading(true);
      if (editingBanner) {
        await bannerService.updateBanner(editingBanner.bannerId, {
          ...data,
          bannerId: editingBanner.bannerId,
        });
        toast.success('Đã cập nhật banner.');
      } else {
        await bannerService.createBanner(data as ReqCreateBannerDTO);
        toast.success('Đã tạo banner mới.');
      }
      setIsFormOpen(false);
      setEditingBanner(null);
      await fetchBanners();
    } catch (err) {
      console.error('Lỗi lưu banner:', err);
      toast.error('Không thể lưu banner. Vui lòng kiểm tra lại quyền hạn hoặc dữ liệu.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmId) return;
    try {
      setActionLoading(true);
      await bannerService.deleteBanner(deleteConfirmId);
      setDeleteConfirmId(null);
      toast.success('Đã xóa banner.');
      await fetchBanners();
    } catch (err) {
      console.error('Lỗi xóa banner:', err);
      toast.error('Không thể xóa banner.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async (id: number, currentStatus: boolean) => {
    try {
      await bannerService.toggleStatus(id, !currentStatus);
      setBanners((prev) =>
        prev.map((b) => (b.bannerId === id ? { ...b, isActive: !currentStatus } : b))
      );
      toast.success(!currentStatus ? 'Đã bật hiển thị banner.' : 'Đã ẩn banner.');
    } catch (err) {
      console.error('Lỗi cập nhật trạng thái:', err);
      toast.error('Không thể cập nhật trạng thái.');
    }
  };

  const activeCount = banners.filter((b) => b.isActive).length;
  const inactiveCount = banners.filter((b) => !b.isActive).length;

  return (
    <div
      spellCheck={false}
      className="p-6 space-y-6 min-h-full"
      style={{
        background: 'var(--background)',
        color: 'var(--text)',
      }}
    >
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-xl font-bold font-display tracking-tight flex items-center gap-2.5"
            style={{ color: 'var(--text)' }}
          >
            <LayoutTemplate style={{ color: 'var(--primary)' }} size={24} />
            Quản lý Trang chủ
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Quản lý banner slider, cấu hình chuyển slide tự động, chỉnh sửa 6 khối nội dung và thêm
            khối tùy chỉnh cho Trang chủ.
          </p>
        </div>

        {activeTab === 'banners' && (
          <button
            type="button"
            onClick={() => {
              setEditingBanner(null);
              setIsFormOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-opacity hover:opacity-90 shadow-sm shrink-0"
            style={{
              background: 'var(--primary)',
              color: 'var(--primary-foreground)',
            }}
          >
            <Plus size={18} />
            Thêm Banner mới
          </button>
        )}
      </div>

      {/* Top Tab Switcher */}
      <div
        className="inline-flex items-center gap-1 p-1 rounded-2xl border"
        style={{
          background: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('banners')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors"
          style={
            activeTab === 'banners'
              ? {
                  background: 'var(--primary)',
                  color: 'var(--primary-foreground)',
                }
              : {
                  color: 'var(--text-secondary)',
                }
          }
        >
          <Layers size={15} />
          Banner & Slider
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('content')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors"
          style={
            activeTab === 'content'
              ? {
                  background: 'var(--primary)',
                  color: 'var(--primary-foreground)',
                }
              : {
                  color: 'var(--text-secondary)',
                }
          }
        >
          <FileText size={15} />
          Nội dung Trang chủ
          {homeContent.customSections.length > 0 && (
            <span
              className="px-1.5 py-0.5 rounded-full text-[10px] font-bold"
              style={
                activeTab === 'content'
                  ? { background: 'rgba(255,255,255,0.2)', color: '#fff' }
                  : { background: 'var(--primary-light)', color: 'var(--primary-text)' }
              }
            >
              +{homeContent.customSections.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'banners' ? (
        <>
          {/* Dynamic Banner Slider Settings */}
          <div
            className="rounded-2xl border p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
            }}
          >
            <div className="flex items-start gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--primary-light)',
                  color: 'var(--primary-text)',
                }}
              >
                <SlidersHorizontal size={18} />
              </div>
              <div>
                <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                  Cấu hình Banner động (Slider)
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  Giới hạn số lượng banner hiển thị trên Trang chủ và thời gian tự động chuyển slide
                  (nhập 0 giây để tắt tự động chuyển).
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label
                className="flex items-center gap-2 text-xs font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span>Số lượng tối đa:</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  disabled={loadingSettings || savingSettings}
                  value={homeContent.maxBanners}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setHomeContent((prev) => ({
                      ...prev,
                      maxBanners: Number.isNaN(v) ? 1 : Math.min(20, Math.max(1, v)),
                    }));
                  }}
                  className="w-20 rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none text-center"
                  style={{
                    background: 'var(--surface-secondary)',
                    borderColor: 'var(--border)',
                    color: 'var(--text)',
                  }}
                />
              </label>

              <label
                className="flex items-center gap-2 text-xs font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span>Tự động chuyển (giây):</span>
                <input
                  type="number"
                  min={0}
                  max={60}
                  disabled={loadingSettings || savingSettings}
                  value={Math.round(homeContent.autoSlideInterval / 1000)}
                  onChange={(e) => {
                    const secs = Number(e.target.value);
                    const clamped = Number.isNaN(secs)
                      ? 0
                      : Math.min(60, Math.max(0, Math.round(secs)));
                    setHomeContent((prev) => ({
                      ...prev,
                      autoSlideInterval: clamped * 1000,
                    }));
                  }}
                  className="w-20 rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none text-center"
                  style={{
                    background: 'var(--surface-secondary)',
                    borderColor: 'var(--border)',
                    color: 'var(--text)',
                  }}
                />
              </label>

              <button
                type="button"
                disabled={loadingSettings || savingSettings}
                onClick={() => void handleSaveHomeSettings()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{
                  background: 'var(--primary)',
                  color: 'var(--primary-foreground)',
                }}
              >
                <Save size={14} />
                {savingSettings ? 'Đang lưu...' : 'Lưu cấu hình'}
              </button>
            </div>
          </div>

          {/* Stats Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div
              className="rounded-2xl border p-4 flex items-center gap-4 transition-colors"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
              }}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--primary-light)',
                  color: 'var(--primary-text)',
                }}
              >
                <Layers size={22} />
              </div>
              <div>
                <div className="text-2xl font-bold font-mono" style={{ color: 'var(--text)' }}>
                  {totalCount}
                </div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Tổng số Banner
                </div>
              </div>
            </div>

            <div
              className="rounded-2xl border p-4 flex items-center gap-4 transition-colors"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
              }}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--success-light)',
                  color: 'var(--success)',
                }}
              >
                <CheckCircle2 size={22} />
              </div>
              <div>
                <div className="text-2xl font-bold font-mono" style={{ color: 'var(--success)' }}>
                  {activeCount}
                </div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Đang hoạt động trên web
                </div>
              </div>
            </div>

            <div
              className="rounded-2xl border p-4 flex items-center gap-4 transition-colors"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
              }}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--surface-secondary)',
                  color: 'var(--text-muted)',
                }}
              >
                <EyeOff size={22} />
              </div>
              <div>
                <div
                  className="text-2xl font-bold font-mono"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {inactiveCount}
                </div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Đang tạm ẩn
                </div>
              </div>
            </div>
          </div>

          {/* Filter and Search Bar */}
          <div
            className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl border"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
            }}
          >
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm kiếm theo tiêu đề, phụ đề..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border text-xs outline-none transition-colors"
                style={{
                  background: 'var(--surface-secondary)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                }}
              />
            </div>

            {/* Status Filter & Refresh */}
            <div className="flex items-center gap-2">
              <div
                className="flex items-center rounded-xl p-1 text-xs border"
                style={{
                  background: 'var(--surface-secondary)',
                  borderColor: 'var(--border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('ALL');
                    setPage(1);
                  }}
                  className="px-3 py-1.5 rounded-lg font-medium transition-colors"
                  style={
                    statusFilter === 'ALL'
                      ? {
                          background: 'var(--surface)',
                          color: 'var(--text)',
                          boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                        }
                      : {
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('ACTIVE');
                    setPage(1);
                  }}
                  className="px-3 py-1.5 rounded-lg font-medium transition-colors"
                  style={
                    statusFilter === 'ACTIVE'
                      ? {
                          background: 'var(--success-light)',
                          color: 'var(--success)',
                          fontWeight: 600,
                        }
                      : {
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  Đang bật
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('INACTIVE');
                    setPage(1);
                  }}
                  className="px-3 py-1.5 rounded-lg font-medium transition-colors"
                  style={
                    statusFilter === 'INACTIVE'
                      ? {
                          background: 'var(--surface)',
                          color: 'var(--text-secondary)',
                          boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                        }
                      : {
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  Đã ẩn
                </button>
              </div>

              <button
                type="button"
                onClick={fetchBanners}
                className="p-2.5 rounded-xl border transition-colors hover:opacity-80"
                style={{
                  background: 'var(--surface-secondary)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-secondary)',
                }}
                title="Làm mới"
              >
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          {/* Table */}
          <BannerTable
            banners={banners}
            loading={loading}
            onEdit={(banner) => {
              setEditingBanner(banner);
              setIsFormOpen(true);
            }}
            onDelete={(id) => setDeleteConfirmId(id)}
            onToggleStatus={handleToggleStatus}
            onPreview={(banner) => setPreviewingBanner(banner)}
          />

          {/* Pagination */}
          {totalPages > 1 && (
            <div
              className="flex items-center justify-between px-2 text-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              <div>
                Trang{' '}
                <span className="font-semibold" style={{ color: 'var(--text)' }}>
                  {page}
                </span>{' '}
                / {totalPages} (Tổng {totalCount} banner)
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    background: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--text)',
                  }}
                >
                  Trước
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg border transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    background: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--text)',
                  }}
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <HomeContentEditor
          value={homeContent}
          saving={savingSettings}
          onChange={setHomeContent}
          onSave={handleSaveHomeSettings}
        />
      )}

      {/* Add / Edit Form Modal */}
      <BannerFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingBanner(null);
        }}
        onSubmit={handleCreateOrUpdate}
        initialData={editingBanner}
        loading={actionLoading}
      />

      {/* Standalone Preview Modal */}
      {previewingBanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            className="relative w-full max-w-4xl border rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold" style={{ color: 'var(--text)' }}>
                Xem trước Banner Trang chính
              </h3>
              <button
                type="button"
                onClick={() => setPreviewingBanner(null)}
                className="p-1.5 rounded-lg transition-colors hover:opacity-80"
                style={{
                  background: 'var(--surface-secondary)',
                  color: 'var(--text-secondary)',
                }}
              >
                <X size={18} />
              </button>
            </div>
            <BannerLivePreview banner={previewingBanner} />
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDelete}
        title="Xác nhận xóa Banner?"
        message="Banner này sẽ bị xóa hoàn toàn khỏi hệ thống và không còn xuất hiện trên trang chính. Bạn có chắc chắn muốn xóa không?"
        confirmText={actionLoading ? 'Đang xóa...' : 'Đồng ý xóa'}
        cancelText="Hủy bỏ"
        danger
        loading={actionLoading}
      />
    </div>
  );
}
