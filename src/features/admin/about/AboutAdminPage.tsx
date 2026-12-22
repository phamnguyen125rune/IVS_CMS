'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  History,
  Info,
  Layers,
  Loader2,
  Megaphone,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { LocalizedLink as Link } from '@/components/navigation/LocalizedLink';
import { Button, useToast } from '@/components/ui';
import { permissionService } from '@/services/permission.service';
import { aboutService } from '@/services/about.service';
import type { AboutPageData, AboutSettings } from '@/types/about.type';
import { DEFAULT_ABOUT_DATA } from '@/features/about/about.constants';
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

  const tabs: { key: AboutTabKey; label: string; icon: typeof Layers; badge?: number }[] = [
    { key: 'layout', label: 'Bố cục', icon: Layers },
    { key: 'hero', label: 'Hero', icon: Sparkles },
    { key: 'values', label: 'Giá trị', icon: Target, badge: draft.values.length },
    { key: 'timeline', label: 'Lịch sử', icon: History, badge: draft.timeline.length },
    { key: 'team', label: 'Đội ngũ', icon: Users, badge: draft.team.length },
    { key: 'cta', label: 'CTA', icon: Megaphone },
    { key: 'seo', label: 'SEO', icon: Search },
  ];

  return (
    <div className="min-h-full space-y-5 bg-background p-4 pb-24 text-text sm:p-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="flex flex-wrap items-center gap-2.5 font-display text-xl font-bold tracking-tight text-text">
            <Info size={24} className="text-primary" />
            <span>Quản lý Trang Giới thiệu</span>
            {isDirty && (
              <span className="rounded-full bg-warning-light px-2.5 py-0.5 text-xs font-medium text-warning">
                • Chưa lưu
              </span>
            )}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Tùy chỉnh nội dung và bố cục trang Giới thiệu.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowPreview((v) => !v)}>
            {showPreview ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}
            {showPreview ? 'Ẩn xem trước' : 'Hiện xem trước'}
          </Button>

          <Link
            to="/about"
            target="_blank"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-transparent px-3 text-xs font-medium text-text transition-colors hover:bg-hover"
          >
            <ExternalLink size={14} />
            Xem trang thật
          </Link>

          <Button variant="outline" size="sm" disabled={loading} onClick={loadData}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Làm mới
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border pb-1">
        {tabs.map(({ key, label, icon: Icon, badge }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-t-xl border-b-2 px-3.5 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'border-primary bg-primary-light text-primary-text'
                  : 'border-transparent text-text-secondary hover:bg-hover hover:text-text'
              }`}
            >
              <Icon size={15} />
              <span>{label}</span>
              {typeof badge === 'number' && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                    active
                      ? 'bg-surface text-text-secondary'
                      : 'bg-surface-tertiary text-text-secondary'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface py-20 text-sm text-text-muted">
          <Loader2 size={24} className="animate-spin text-primary" />
          Đang tải cấu hình trang Giới thiệu...
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 items-start gap-5 ${
            showPreview ? 'xl:grid-cols-[minmax(0,1fr)_minmax(420px,48%)]' : ''
          }`}
        >
          <div className="min-w-0">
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
          </div>

          {showPreview && (
            <div className="min-w-0">
              <AboutPreviewPane data={draft} />
            </div>
          )}
        </div>
      )}

      {isDirty && canUpdate && (
        <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-primary bg-surface px-4 py-3 shadow-xl sm:flex-row sm:items-center">
            <div className="text-sm font-medium text-text">Có thay đổi chưa lưu</div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={saving}
                onClick={() => {
                  setDraft(savedData);
                  toast.info('Đã hủy thay đổi.');
                }}
              >
                <RotateCcw size={14} />
                Hủy
              </Button>
              <Button size="sm" loading={saving} onClick={handleSave}>
                {!saving && <Save size={14} />}
                {saving ? 'Đang lưu...' : 'Lưu'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
