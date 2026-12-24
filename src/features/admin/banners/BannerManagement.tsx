'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
  ExternalLink,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
} from 'lucide-react';
import { LocalizedLink as Link } from '@/components/navigation/LocalizedLink';
import type { Banner, ReqCreateBannerDTO, ReqUpdateBannerDTO } from '@/types/banner.type';
import type { HomeContentState } from '@/types/home-setting.type';
import type { ResPostListDTO } from '@/types/post.type';
import type { GeneralInfo } from '@/types/setting.type';
import { buildHomeContentState, serializeHomeContentState } from '@/types/home-setting.type';
import { Button, ConfirmDialog, useToast } from '@/components/ui';
import { bannerService } from '@/services/banner.service';
import { homeSettingService } from '@/services/home-setting.service';
import { postService } from '@/services/post.service';
import { settingService } from '@/services/setting.service';
import BannerTable from './BannerTable';
import BannerFormModal from './BannerFormModal';
import BannerLivePreview from './BannerLivePreview';
import HomeContentEditor from './HomeContentEditor';
import HomePreviewPane from './HomePreviewPane';

export default function BannerManagement() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'banners' | 'content'>('banners');
  const [showPreview, setShowPreview] = useState(true);
  const [previewScope, setPreviewScope] = useState<'full' | 'hero'>('hero');
  const [pinnedBanner, setPinnedBanner] = useState<Banner | null>(null);
  const [activeSectionKey, setActiveSectionKey] = useState<string | null>('about');

  // Banners list (filtered table) + active public banners (for live slider preview)
  const [banners, setBanners] = useState<Banner[]>([]);
  const [allActiveBanners, setAllActiveBanners] = useState<Banner[]>([]);
  const [posts, setPosts] = useState<ResPostListDTO[]>([]);
  const [generalInfo, setGeneralInfo] = useState<GeneralInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Home settings draft vs saved (for dirty state + discard/save bar)
  const [savedHomeContent, setSavedHomeContent] = useState<HomeContentState>(() =>
    buildHomeContentState(null)
  );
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
  const [modalPreviewBanner, setModalPreviewBanner] = useState<Banner | null>(null);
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

  const fetchPreviewContext = useCallback(async () => {
    try {
      const [publicBannerRes, postRes, infoRes] = await Promise.all([
        bannerService
          .getPublicBanners('HOME_HERO')
          .then((res) =>
            res?.data && res.data.length > 0 ? res : bannerService.getPublicBanners('')
          )
          .catch(() => null),
        postService.getPublicPosts({}, 1, 3).catch(() => null),
        settingService.getGeneralInfo().catch(() => null),
      ]);

      if (publicBannerRes?.data) {
        setAllActiveBanners(publicBannerRes.data);
      }
      if (postRes?.result) {
        setPosts(postRes.result);
      }
      if (infoRes?.data) {
        setGeneralInfo(infoRes.data);
      }
    } catch {
      // keep existing fallback preview data
    }
  }, []);

  const fetchHomeSettings = useCallback(async () => {
    try {
      setLoadingSettings(true);
      const res = await homeSettingService.getSetting();
      if (res?.data) {
        const next = buildHomeContentState(res.data);
        setSavedHomeContent(next);
        setHomeContent(next);
      }
    } catch (err) {
      console.error('Lỗi tải cấu hình trang chủ:', err);
    } finally {
      setLoadingSettings(false);
    }
  }, []);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  useEffect(() => {
    fetchHomeSettings();
    fetchPreviewContext();
  }, [fetchHomeSettings, fetchPreviewContext]);

  const isDirty = useMemo(
    () => JSON.stringify(homeContent) !== JSON.stringify(savedHomeContent),
    [homeContent, savedHomeContent]
  );

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const handleTabChange = (tab: 'banners' | 'content') => {
    setActiveTab(tab);
    setPreviewScope(tab === 'banners' ? 'hero' : 'full');
    if (tab === 'content') {
      setPinnedBanner(null);
    }
  };

  const handleRefreshAll = () => {
    void fetchBanners();
    void fetchHomeSettings();
    void fetchPreviewContext();
  };

  const handleSaveHomeSettings = async () => {
    try {
      setSavingSettings(true);
      const payload = serializeHomeContentState(homeContent);
      const res = await homeSettingService.updateSetting(payload);
      if (res?.data) {
        const next = buildHomeContentState(res.data);
        setSavedHomeContent(next);
        setHomeContent(next);
      } else {
        setSavedHomeContent(homeContent);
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
        if (pinnedBanner?.bannerId === editingBanner.bannerId) {
          setPinnedBanner({ ...editingBanner, ...data });
        }
      } else {
        await bannerService.createBanner(data as ReqCreateBannerDTO);
        toast.success('Đã tạo banner mới.');
      }
      setIsFormOpen(false);
      setEditingBanner(null);
      await Promise.all([fetchBanners(), fetchPreviewContext()]);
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
      if (pinnedBanner?.bannerId === deleteConfirmId) {
        setPinnedBanner(null);
      }
      setDeleteConfirmId(null);
      toast.success('Đã xóa banner.');
      await Promise.all([fetchBanners(), fetchPreviewContext()]);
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
      if (pinnedBanner?.bannerId === id) {
        setPinnedBanner((prev) => (prev ? { ...prev, isActive: !currentStatus } : null));
      }
      toast.success(!currentStatus ? 'Đã bật hiển thị banner.' : 'Đã ẩn banner.');
      void fetchPreviewContext();
    } catch (err) {
      console.error('Lỗi cập nhật trạng thái:', err);
      toast.error('Không thể cập nhật trạng thái.');
    }
  };

  const handlePreviewBanner = (banner: Banner) => {
    if (showPreview) {
      setPinnedBanner(banner);
      setPreviewScope('hero');
    } else {
      setModalPreviewBanner(banner);
    }
  };

  const activeCount = banners.filter((b) => b.isActive).length;
  const inactiveCount = banners.filter((b) => !b.isActive).length;

  return (
    <div
      spellCheck={false}
      className="min-h-full space-y-5 bg-background p-4 pb-28 text-text sm:p-6"
    >
      {/* Page Header (synced with AboutAdminPage & ThemeProvider) */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="flex flex-wrap items-center gap-2.5 font-display text-xl font-bold tracking-tight text-text">
            <LayoutTemplate className="text-primary" size={24} />
            <span>Quản lý Trang chủ</span>
            {isDirty && (
              <span className="rounded-full bg-warning-light px-2.5 py-0.5 text-xs font-medium text-warning">
                • Chưa lưu
              </span>
            )}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Chỉnh sửa banner và nội dung Trang chủ.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowPreview((v) => !v)}>
            {showPreview ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}
            <span>{showPreview ? 'Ẩn xem trước' : 'Xem trước'}</span>
          </Button>

          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-text transition-colors hover:bg-hover"
          >
            <ExternalLink size={14} />
            <span>Xem trang thật</span>
          </Link>

          <Button variant="outline" size="sm" onClick={handleRefreshAll}>
            <RefreshCw size={14} className={loading || loadingSettings ? 'animate-spin' : ''} />
            <span>Làm mới</span>
          </Button>

          {activeTab === 'banners' && (
            <Button
              size="sm"
              onClick={() => {
                setEditingBanner(null);
                setIsFormOpen(true);
              }}
            >
              <Plus size={15} />
              <span>Thêm Banner mới</span>
            </Button>
          )}
        </div>
      </div>

      {/* Top Tab Switcher */}
      <div className="flex items-center gap-1 border-b border-border overflow-x-auto">
        <button
          type="button"
          onClick={() => handleTabChange('banners')}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-t-xl border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'banners'
              ? 'border-primary bg-primary-light text-primary-text'
              : 'border-transparent text-text-secondary hover:bg-hover hover:text-text'
          }`}
        >
          <Layers size={15} />
          <span>Banner &amp; Slider</span>
          <span
            className={`rounded-full px-1.5 py-0.5 text-[11px] ${
              activeTab === 'banners'
                ? 'bg-surface text-text-secondary'
                : 'bg-surface-tertiary text-text-secondary'
            }`}
          >
            {totalCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('content')}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-t-xl border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'content'
              ? 'border-primary bg-primary-light text-primary-text'
              : 'border-transparent text-text-secondary hover:bg-hover hover:text-text'
          }`}
        >
          <FileText size={15} />
          <span>Nội dung Trang chủ</span>
          {homeContent.customSections.length > 0 && (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                activeTab === 'content'
                  ? 'bg-surface text-text-secondary'
                  : 'bg-surface-tertiary text-text-secondary'
              }`}
            >
              +{homeContent.customSections.length}
            </span>
          )}
        </button>
      </div>

      {/* Main Split View: Editor (left) + Live Responsive Preview (right) */}
      <div
        className={`grid grid-cols-1 items-start gap-5 ${
          showPreview ? 'xl:grid-cols-[minmax(0,1.12fr)_minmax(420px,0.88fr)]' : ''
        }`}
      >
        <div className="min-w-0 space-y-5">
          {activeTab === 'banners' ? (
            <>
              {/* Dynamic Banner Slider Settings */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary-text">
                    <SlidersHorizontal size={17} />
                  </div>
                  <h2 className="text-sm font-bold text-text">Banner động</h2>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <label className="flex items-center gap-2 text-sm font-medium text-text-secondary">
                    <span>Số lượng</span>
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
                      className="w-16 rounded-xl border border-border bg-surface-secondary px-2 py-1.5 text-center text-sm font-semibold text-text outline-none focus:border-primary"
                    />
                  </label>

                  <label className="flex items-center gap-2 text-sm font-medium text-text-secondary">
                    <span>Chuyển (giây)</span>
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
                      className="w-16 rounded-xl border border-border bg-surface-secondary px-2 py-1.5 text-center text-sm font-semibold text-text outline-none focus:border-primary"
                    />
                  </label>

                  <Button
                    size="sm"
                    disabled={loadingSettings || savingSettings}
                    onClick={() => void handleSaveHomeSettings()}
                  >
                    <Save size={14} />
                    <span>{savingSettings ? 'Đang lưu...' : 'Lưu'}</span>
                  </Button>
                </div>
              </div>

              {/* Stats Summary Cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary-text">
                    <Layers size={18} />
                  </div>
                  <div>
                    <div className="font-mono text-xl font-bold text-text">{totalCount}</div>
                    <div className="text-xs text-text-secondary">Tổng</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-light text-success">
                    <CheckCircle2 size={18} />
                  </div>
                  <div>
                    <div className="font-mono text-xl font-bold text-success">{activeCount}</div>
                    <div className="text-xs text-text-secondary">Đang bật</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-secondary text-text-muted">
                    <EyeOff size={18} />
                  </div>
                  <div>
                    <div className="font-mono text-xl font-bold text-text-secondary">
                      {inactiveCount}
                    </div>
                    <div className="text-xs text-text-muted">Đang ẩn</div>
                  </div>
                </div>
              </div>

              {/* Filter and Search Bar */}
              <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center">
                <div className="relative flex-1 max-w-md">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
                  />
                  <input
                    type="text"
                    spellCheck={false}
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Tìm banner..."
                    className="w-full rounded-xl border border-border bg-surface-secondary py-2.5 pl-10 pr-4 text-sm text-text outline-none transition-colors focus:border-primary"
                  />
                </div>

                <div className="flex items-center rounded-xl border border-border bg-surface-secondary p-1 text-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('ALL');
                      setPage(1);
                    }}
                    className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                      statusFilter === 'ALL'
                        ? 'bg-surface text-text shadow-sm'
                        : 'text-text-secondary'
                    }`}
                  >
                    Tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('ACTIVE');
                      setPage(1);
                    }}
                    className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                      statusFilter === 'ACTIVE'
                        ? 'bg-success-light font-semibold text-success'
                        : 'text-text-secondary'
                    }`}
                  >
                    Đang bật
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('INACTIVE');
                      setPage(1);
                    }}
                    className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                      statusFilter === 'INACTIVE'
                        ? 'bg-surface text-text-secondary shadow-sm'
                        : 'text-text-secondary'
                    }`}
                  >
                    Đã ẩn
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
                onPreview={handlePreviewBanner}
              />

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-2 text-xs text-text-secondary">
                  <div>
                    Trang <span className="font-semibold text-text">{page}</span> / {totalPages}{' '}
                    (Tổng {totalCount} banner)
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-lg border border-border bg-surface px-3 py-1.5 text-text transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Trước
                    </button>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="rounded-lg border border-border bg-surface px-3 py-1.5 text-text transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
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
              onExpandedChange={setActiveSectionKey}
            />
          )}
        </div>

        {/* Live Responsive Preview Pane */}
        {showPreview && (
          <div className="min-w-0">
            <HomePreviewPane
              banners={allActiveBanners}
              homeContent={homeContent}
              posts={posts}
              generalInfo={generalInfo}
              scope={previewScope}
              onScopeChange={setPreviewScope}
              pinnedBanner={pinnedBanner}
              onClearPinnedBanner={() => setPinnedBanner(null)}
              activeSectionKey={activeTab === 'content' ? activeSectionKey : null}
            />
          </div>
        )}
      </div>

      {/* Floating Unsaved Changes Bar (mirrors AboutAdminPage) */}
      {isDirty && (
        <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-primary bg-surface px-4 py-3 shadow-xl sm:flex-row sm:items-center">
            <div className="text-sm font-medium text-text">Có thay đổi chưa lưu</div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={savingSettings}
                onClick={() => {
                  setHomeContent(savedHomeContent);
                  toast.info('Đã hủy thay đổi.');
                }}
              >
                <RotateCcw size={14} />
                Hủy
              </Button>
              <Button size="sm" loading={savingSettings} onClick={handleSaveHomeSettings}>
                {!savingSettings && <Save size={14} />}
                {savingSettings ? 'Đang lưu...' : 'Lưu'}
              </Button>
            </div>
          </div>
        </div>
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

      {/* Standalone Preview Modal (used when right split-view is hidden) */}
      {modalPreviewBanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-4xl space-y-4 overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-text">Xem trước Banner Trang chính</h3>
              <button
                type="button"
                onClick={() => setModalPreviewBanner(null)}
                className="rounded-lg bg-surface-secondary p-1.5 text-text-secondary transition-colors hover:opacity-80"
              >
                <X size={18} />
              </button>
            </div>
            <BannerLivePreview banner={modalPreviewBanner} />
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
