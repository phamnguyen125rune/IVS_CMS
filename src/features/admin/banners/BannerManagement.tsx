'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  EyeOff,
  Layers,
  Plus,
  Save,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  ClientPageActionBar,
  ClientPageSectionCard,
  ClientPageShell,
  ClientPageSplitLayout,
  ListTabs,
  LIST_BUTTON_STYLES,
  type ClientPageExtraAction,
  type ListTabItem,
} from '@/components/admin/client-page-management';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import { Button, ConfirmDialog, useToast } from '@/components/ui';
import { bannerService } from '@/services/banner.service';
import { homeSettingService } from '@/services/home-setting.service';
import { postService } from '@/services/post.service';
import { settingService } from '@/services/setting.service';
import type { Banner, ReqCreateBannerDTO, ReqUpdateBannerDTO } from '@/types/banner.type';
import type { HomeContentState } from '@/types/home-setting.type';
import { buildHomeContentState, serializeHomeContentState } from '@/types/home-setting.type';
import type { ResPostListDTO } from '@/types/post.type';
import type { GeneralInfo } from '@/types/setting.type';
import BannerFormModal from './BannerFormModal';
import BannerLivePreview from './BannerLivePreview';
import BannerTable from './BannerTable';
import HomeContentEditor from './HomeContentEditor';
import HomePreviewPane from './HomePreviewPane';

export default function BannerManagement() {
  const toast = useToast();

  useAdminPageHeader({
    title: 'Quản lý Trang chủ',
    description: 'Chỉnh sửa banner và nội dung Trang chủ.',
  });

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

  const handleTabChange = (tab: string) => {
    const nextTab = tab as 'banners' | 'content';
    setActiveTab(nextTab);
    setPreviewScope(nextTab === 'banners' ? 'hero' : 'full');
    if (nextTab === 'content') {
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

  const tabs: ListTabItem[] = [
    { key: 'banners', label: 'Banner & Slider', count: totalCount },
    {
      key: 'content',
      label: 'Nội dung Trang chủ',
      count: homeContent.customSections.length > 0 ? homeContent.customSections.length : undefined,
    },
  ];

  const extraActions: ClientPageExtraAction[] =
    activeTab === 'banners'
      ? [
          {
            key: 'create-banner',
            label: 'Thêm Banner mới',
            icon: Plus,
            style: LIST_BUTTON_STYLES.success,
            onClick: () => {
              setEditingBanner(null);
              setIsFormOpen(true);
            },
          },
        ]
      : [];

  const editorContent = (
    <div className="space-y-3">
      {activeTab === 'banners' ? (
        <>
          <ClientPageSectionCard>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary-light text-primary-text">
                  <SlidersHorizontal size={16} />
                </div>
                <h2 className="text-sm font-semibold text-text">Banner động</h2>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3">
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
                    className="w-16 rounded-md border border-border bg-surface-secondary px-2 py-1.5 text-center text-sm font-semibold tabular-nums text-text outline-none focus:border-primary"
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
                    className="w-16 rounded-md border border-border bg-surface-secondary px-2 py-1.5 text-center text-sm font-semibold tabular-nums text-text outline-none focus:border-primary"
                  />
                </label>

                <Button
                  size="compact"
                  disabled={loadingSettings || savingSettings}
                  loading={savingSettings}
                  style={LIST_BUTTON_STYLES.success}
                  onClick={() => void handleSaveHomeSettings()}
                >
                  {!savingSettings && <Save size={14} />}
                  <span>{savingSettings ? 'Đang lưu...' : 'Lưu'}</span>
                </Button>
              </div>
            </div>
          </ClientPageSectionCard>

          <div className="grid grid-cols-3 gap-2">
            <div className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3.5 py-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary-light text-primary-text">
                <Layers size={16} />
              </div>
              <div>
                <div className="text-lg font-bold tabular-nums text-text">{totalCount}</div>
                <div className="text-xs text-text-secondary">Tổng</div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3.5 py-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-success-light text-success">
                <CheckCircle2 size={16} />
              </div>
              <div>
                <div className="text-lg font-bold tabular-nums text-success">{activeCount}</div>
                <div className="text-xs text-text-secondary">Đang bật</div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3.5 py-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-surface-secondary text-text-muted">
                <EyeOff size={16} />
              </div>
              <div>
                <div className="text-lg font-bold tabular-nums text-text-secondary">
                  {inactiveCount}
                </div>
                <div className="text-xs text-text-muted">Đang ẩn</div>
              </div>
            </div>
          </div>

          <ClientPageSectionCard>
            <div className="flex flex-col items-stretch justify-between gap-2 sm:flex-row sm:items-center">
              <div className="relative max-w-md flex-1">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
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
                  className="w-full rounded-lg border border-border bg-surface-secondary py-2 pl-9 pr-3 text-sm text-text outline-none transition-colors focus:border-primary"
                />
              </div>

              <div className="flex shrink-0 items-center gap-1 rounded-lg border border-border bg-surface-secondary p-1 text-xs">
                {(
                  [
                    { key: 'ALL', label: 'Tất cả' },
                    { key: 'ACTIVE', label: 'Đang bật' },
                    { key: 'INACTIVE', label: 'Đã ẩn' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setStatusFilter(opt.key);
                      setPage(1);
                    }}
                    className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                      statusFilter === opt.key
                        ? opt.key === 'ACTIVE'
                          ? 'bg-success-light font-semibold text-success'
                          : 'bg-surface font-semibold text-text'
                        : 'text-text-secondary hover:text-text'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </ClientPageSectionCard>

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

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-1 text-xs text-text-secondary">
              <div>
                Trang <span className="font-semibold tabular-nums text-text">{page}</span> /{' '}
                {totalPages} (Tổng {totalCount} banner)
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="compact-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Trước
                </Button>
                <Button
                  variant="outline"
                  size="compact-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Sau
                </Button>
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
  );

  return (
    <ClientPageShell spellCheck={false}>
      <ClientPageActionBar
        isDirty={isDirty}
        onSave={handleSaveHomeSettings}
        saving={savingSettings}
        saveDisabled={loadingSettings || !isDirty}
        onDiscard={() => {
          setHomeContent(savedHomeContent);
          toast.info('Đã hủy thay đổi.');
        }}
        showPreview={showPreview}
        onTogglePreview={() => setShowPreview((v) => !v)}
        liveHref="/"
        onRefresh={handleRefreshAll}
        refreshing={loading || loadingSettings}
        busy={savingSettings || actionLoading}
        extraActions={extraActions}
      />

      <div className="rounded-lg border border-border bg-surface p-2">
        <ListTabs
          label="Các khu vực Trang chủ"
          tabs={tabs}
          activeTab={activeTab}
          onChange={handleTabChange}
        />
      </div>

      <ClientPageSplitLayout
        showPreview={showPreview}
        editor={editorContent}
        preview={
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
        }
      />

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

      {modalPreviewBanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-4xl space-y-4 overflow-y-auto rounded-lg border border-border bg-surface p-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-semibold text-text">Xem trước Banner Trang chính</h3>
              <button
                type="button"
                onClick={() => setModalPreviewBanner(null)}
                className="rounded-md bg-surface-secondary p-1.5 text-text-secondary transition-colors hover:bg-hover"
              >
                <X size={18} />
              </button>
            </div>
            <BannerLivePreview banner={modalPreviewBanner} />
          </div>
        </div>
      )}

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
        buttonSize="compact"
        cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
        confirmButtonStyle={LIST_BUTTON_STYLES.danger}
      />
    </ClientPageShell>
  );
}
