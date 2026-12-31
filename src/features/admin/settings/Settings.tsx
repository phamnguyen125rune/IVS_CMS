'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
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
import type { GeneralInfo } from '@/types/setting.type';
import AppearanceSettings from './AppearanceSettings';
import { SETTINGS_TABS, type SettingsTabKey } from './constants/settings.constants';
import GeneralInfoPreviewPane from './GeneralInfoPreviewPane';
import GeneralSettings from './GeneralSettings';
import { useGeneralInfo } from './hooks/useGeneralInfo';
import SecuritySettings from './SecuritySettings';
import SiteChromeSettings from './SiteChromeSettings';
import SystemLogs from './SystemLogs';

const VALID_TABS = new Set<string>(SETTINGS_TABS.map((t) => t.key));

type GeneralTabKey = 'website' | 'contact' | 'social' | 'header' | 'footer';

const GENERAL_TABS: ListTabItem[] = [
  { key: 'website', label: 'Thông tin website' },
  { key: 'contact', label: 'Liên hệ & Bản đồ' },
  { key: 'social', label: 'Mạng xã hội' },
  { key: 'header', label: 'Header' },
  { key: 'footer', label: 'Footer' },
];

export default function Settings() {
  const searchParams = useSearchParams();

  const tabParam = searchParams.get('tab');
  const activeTab: SettingsTabKey =
    tabParam && VALID_TABS.has(tabParam) ? (tabParam as SettingsTabKey) : 'general';

  const {
    info,
    savedInfo,
    loading,
    saving,
    fetchGeneralInfo,
    handleChange,
    discardChanges,
    handleSave,
  } = useGeneralInfo();

  if (activeTab === 'general') {
    return (
      <GeneralInfoView
        info={info}
        savedInfo={savedInfo}
        loading={loading}
        saving={saving}
        onChange={handleChange}
        onDiscard={discardChanges}
        onRefresh={() => void fetchGeneralInfo()}
        onSave={() => handleSave(info)}
      />
    );
  }

  if (activeTab === 'appearance') {
    return <AppearanceSettings />;
  }

  return (
    <div
      className="relative min-h-full p-6"
      style={{
        background: 'var(--background)',
        color: 'var(--text)',
      }}
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold" style={{ color: 'var(--text)' }}>
            Quản lý Cài đặt
          </h1>

          <p className="mt-0.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Cấu hình hệ thống và tùy chỉnh nền tảng
          </p>
        </div>
      </div>

      <main className="min-w-0 max-w-5xl pb-20">
        {activeTab === 'notification' && (
          <EmptyTab
            title="Cài đặt thông báo"
            description="Tính năng cấu hình thông báo đang được phát triển và sẽ sớm được bổ sung."
          />
        )}

        {activeTab === 'security' && <SecuritySettings />}

        {activeTab === 'logs' && <SystemLogs registerHeader={false} />}
      </main>
    </div>
  );
}

function GeneralInfoView({
  info,
  savedInfo,
  loading,
  saving,
  onChange,
  onDiscard,
  onRefresh,
  onSave,
}: {
  info: GeneralInfo;
  savedInfo: GeneralInfo;
  loading: boolean;
  saving: boolean;
  onChange: <K extends keyof GeneralInfo>(key: K, value: GeneralInfo[K]) => void;
  onDiscard: () => void;
  onRefresh: () => void;
  onSave: () => void;
}) {
  const toast = useToast();
  const [sectionTab, setSectionTab] = useState<GeneralTabKey>('website');
  const [showPreview, setShowPreview] = useState(true);

  useAdminPageHeader({
    title: 'Quản lý Thông tin chung',
    description: 'Cấu hình nhận diện, liên hệ, bản đồ và giao diện đầu/chân trang của website.',
  });

  const isDirty = useMemo(
    () => JSON.stringify(info) !== JSON.stringify(savedInfo),
    [info, savedInfo]
  );

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const editorContent = (
    <div className="space-y-3">
      {sectionTab === 'website' && (
        <GeneralSettings info={info} section="website" onChange={onChange} />
      )}
      {sectionTab === 'contact' && (
        <GeneralSettings info={info} section="contact" onChange={onChange} />
      )}
      {sectionTab === 'social' && (
        <GeneralSettings info={info} section="social" onChange={onChange} />
      )}
      {sectionTab === 'header' && (
        <SiteChromeSettings info={info} section="header" onChange={onChange} />
      )}
      {sectionTab === 'footer' && (
        <>
          <SiteChromeSettings info={info} section="footer" onChange={onChange} />
          <GeneralSettings info={info} section="footer-links" onChange={onChange} />
        </>
      )}
    </div>
  );

  return (
    <ClientPageShell>
      <ClientPageActionBar
        isDirty={isDirty}
        onSave={onSave}
        saving={saving}
        saveLabel="Lưu cài đặt"
        saveDisabled={loading}
        onDiscard={() => {
          onDiscard();
          toast.info('Đã hủy thay đổi.');
        }}
        showPreview={showPreview}
        onTogglePreview={() => setShowPreview((value) => !value)}
        liveHref="/"
        onRefresh={onRefresh}
        refreshing={loading}
        busy={saving}
      />

      <div className="rounded-lg border border-border bg-surface p-2">
        <ListTabs
          label="Các mục thông tin chung"
          tabs={GENERAL_TABS}
          activeTab={sectionTab}
          onChange={(key) => setSectionTab(key as GeneralTabKey)}
        />
      </div>

      {loading ? (
        <ClientPageSkeleton
          showPreview={showPreview}
          cards={2}
          label="Đang tải thông tin chung..."
        />
      ) : (
        <ClientPageSplitLayout
          showPreview={showPreview}
          editor={editorContent}
          preview={<GeneralInfoPreviewPane info={info} />}
        />
      )}
    </ClientPageShell>
  );
}

function EmptyTab({ title, description }: { title: string; description: string }) {
  return (
    <div
      className="rounded-lg border p-12 text-center"
      style={{
        background: 'var(--surface)',
        borderColor: 'var(--border)',
      }}
    >
      <h2 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>
        {title}
      </h2>

      <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
        {description}
      </p>
    </div>
  );
}
