'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ClientPageActionBar,
  ClientPageShell,
  ClientPageSkeleton,
  ClientPageSplitLayout,
  ListTabs,
  type ListTabItem,
} from '@/components/admin/client-page-management';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import { useToast } from '@/components/ui';
import { DEFAULT_ABOUT_DATA } from '@/features/about/about.constants';
import { aboutService } from '@/services/about.service';
import { permissionService } from '@/services/permission.service';
import type { AboutPageData, AboutSettings } from '@/types/about.type';
import AboutPreviewPane from './AboutPreviewPane';
import CtaTab from './tabs/CtaTab';
import HeroTab from './tabs/HeroTab';
import LayoutTab from './tabs/LayoutTab';
import SeoTab from './tabs/SeoTab';
import TeamTab from './tabs/TeamTab';
import TimelineTab from './tabs/TimelineTab';
import ValuesTab from './tabs/ValuesTab';

type AboutTabKey = 'layout' | 'hero' | 'values' | 'timeline' | 'team' | 'cta' | 'seo';

export default function AboutAdminPage() {
  const toast = useToast();

  useAdminPageHeader({
    title: 'Quản lý Trang Giới thiệu',
    description: 'Tùy chỉnh nội dung và bố cục trang Giới thiệu.',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<AboutTabKey>('layout');
  const [showPreview, setShowPreview] = useState(true);

  const [savedData, setSavedData] = useState<AboutPageData>(DEFAULT_ABOUT_DATA);
  const [draft, setDraft] = useState<AboutPageData>(DEFAULT_ABOUT_DATA);
  const [canUpdate, setCanUpdate] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [pageData, allowed] = await Promise.all([
        aboutService.getAdminAbout(),
        permissionService
          .checkPermission({ apiLink: 'about', actionName: 'UPDATE' })
          .catch(() => false),
      ]);
      setCanUpdate(allowed === true);
      setSavedData(pageData);
      setDraft(pageData);
    } catch {
      toast.error('Không thể tải dữ liệu trang Giới thiệu.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedData),
    [draft, savedData]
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

  const patchSettings = (patch: Partial<AboutSettings>) => {
    setDraft((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const handleSave = async () => {
    if (!draft.settings.heroTitle?.trim()) {
      toast.warning('Tiêu đề chính ở mục Hero không được để trống.');
      setActiveTab('hero');
      return;
    }

    try {
      setSaving(true);
      const updated = await aboutService.saveAbout(draft);
      setSavedData(updated);
      setDraft(updated);
      toast.success('Đã lưu.');
    } catch {
      toast.error('Không thể lưu. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const tabs: ListTabItem[] = [
    { key: 'layout', label: 'Bố cục' },
    { key: 'hero', label: 'Hero' },
    { key: 'values', label: 'Giá trị', count: draft.values.length },
    { key: 'timeline', label: 'Lịch sử', count: draft.timeline.length },
    { key: 'team', label: 'Đội ngũ', count: draft.team.length },
    { key: 'cta', label: 'CTA' },
    { key: 'seo', label: 'SEO' },
  ];

  const editorContent = (
    <>
      {activeTab === 'layout' && (
        <LayoutTab
          settings={draft.settings}
          counts={{
            values: draft.values.length,
            timeline: draft.timeline.length,
            team: draft.team.length,
          }}
          disabled={!canUpdate}
          onChange={patchSettings}
        />
      )}
      {activeTab === 'hero' && (
        <HeroTab settings={draft.settings} disabled={!canUpdate} onChange={patchSettings} />
      )}
      {activeTab === 'values' && (
        <ValuesTab
          settings={draft.settings}
          items={draft.values}
          canCreate={canUpdate}
          canUpdate={canUpdate}
          canDelete={canUpdate}
          onChangeSettings={patchSettings}
          onChangeItems={(values) => setDraft((prev) => ({ ...prev, values }))}
        />
      )}
      {activeTab === 'timeline' && (
        <TimelineTab
          settings={draft.settings}
          items={draft.timeline}
          canCreate={canUpdate}
          canUpdate={canUpdate}
          canDelete={canUpdate}
          onChangeSettings={patchSettings}
          onChangeItems={(timeline) => setDraft((prev) => ({ ...prev, timeline }))}
        />
      )}
      {activeTab === 'team' && (
        <TeamTab
          settings={draft.settings}
          items={draft.team}
          canCreate={canUpdate}
          canUpdate={canUpdate}
          canDelete={canUpdate}
          onChangeSettings={patchSettings}
          onChangeItems={(team) => setDraft((prev) => ({ ...prev, team }))}
        />
      )}
      {activeTab === 'cta' && (
        <CtaTab settings={draft.settings} disabled={!canUpdate} onChange={patchSettings} />
      )}
      {activeTab === 'seo' && (
        <SeoTab settings={draft.settings} disabled={!canUpdate} onChange={patchSettings} />
      )}
    </>
  );

  return (
    <ClientPageShell>
      <ClientPageActionBar
        isDirty={isDirty}
        onSave={canUpdate ? handleSave : undefined}
        saving={saving}
        saveDisabled={!isDirty || loading}
        onDiscard={
          canUpdate
            ? () => {
                setDraft(savedData);
                toast.info('Đã hủy thay đổi.');
              }
            : undefined
        }
        showPreview={showPreview}
        onTogglePreview={() => setShowPreview((v) => !v)}
        liveHref="/about"
        onRefresh={loadData}
        refreshing={loading}
        busy={saving}
      />

      <div className="rounded-lg border border-border bg-surface p-2">
        <ListTabs
          label="Các khu vực trang Giới thiệu"
          tabs={tabs}
          activeTab={activeTab}
          onChange={(key) => setActiveTab(key as AboutTabKey)}
        />
      </div>

      {loading ? (
        <ClientPageSkeleton
          showPreview={showPreview}
          cards={3}
          label="Đang tải cấu hình trang Giới thiệu..."
        />
      ) : (
        <ClientPageSplitLayout
          showPreview={showPreview}
          editor={editorContent}
          preview={<AboutPreviewPane data={draft} />}
        />
      )}
    </ClientPageShell>
  );
}
