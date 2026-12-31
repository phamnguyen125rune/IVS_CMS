'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, Star } from 'lucide-react';
import {
  ClientPageActionBar,
  ClientPageSectionCard,
  ClientPageShell,
  ClientPageSkeleton,
  ClientPageSplitLayout,
  ListTabs,
  LIST_BUTTON_STYLES,
  type ClientPageExtraAction,
  type ListTabItem,
} from '@/components/admin/client-page-management';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import { localizePath } from '@/components/navigation/LocalizedLink';
import { Button } from '@/components/ui';
import { useProjectEditor, type ProjectEditorTabKey } from './hooks/useProjectEditor';
import ProjectPreviewPane from './ProjectPreviewPane';
import ChallengeSolutionTab from './tabs/ChallengeSolutionTab';
import ContentTab from './tabs/ContentTab';
import GalleryTab from './tabs/GalleryTab';
import HeroMetaTab from './tabs/HeroMetaTab';
import LayoutTab from './tabs/LayoutTab';
import ResultsTab from './tabs/ResultsTab';
import SeoTab from './tabs/SeoTab';
import TestimonialSidebarTab from './tabs/TestimonialSidebarTab';

interface ProjectEditorPageProps {
  projectId: number;
}

export default function ProjectEditorPage({ projectId }: ProjectEditorPageProps) {
  const router = useRouter();
  const params = useParams();
  const language = (params?.language as string) || 'vi';
  const editor = useProjectEditor(projectId);
  const [showPreview, setShowPreview] = useState(true);

  const { draft, activeTab, canUpdate, isDirty, dirtyTabs, saving, editorPending } = editor;
  const readOnly = !canUpdate;

  useAdminPageHeader({
    title: draft?.title || 'Chi tiết dự án',
    description: draft
      ? `/vi/du-an/${draft.slug || draft.projectId}`
      : 'Tùy chỉnh nội dung và bố cục trang chi tiết dự án.',
  });

  if (editor.loading) {
    return (
      <ClientPageShell>
        <ClientPageSkeleton
          showPreview={showPreview}
          cards={3}
          label="Đang tải cấu hình dự án..."
        />
      </ClientPageShell>
    );
  }

  if (!draft) {
    return (
      <ClientPageShell>
        <ClientPageSectionCard title="Không tìm thấy dự án">
          <p className="text-sm text-error">Không tìm thấy dữ liệu dự án yêu cầu.</p>
          <div>
            <Button
              size="compact"
              style={LIST_BUTTON_STYLES.secondary}
              onClick={() => router.push(localizePath('/admin/du-an', language))}
            >
              <ArrowLeft size={14} /> Quay lại danh sách dự án
            </Button>
          </div>
        </ClientPageSectionCard>
      </ClientPageShell>
    );
  }

  const tabDefinitions: Array<{ key: ProjectEditorTabKey; label: string; count?: number }> = [
    { key: 'layout', label: 'Bố cục' },
    { key: 'hero', label: 'Hero & Meta' },
    { key: 'results', label: 'Kết quả', count: draft.content.results.length },
    { key: 'content', label: 'Tổng quan & HTML' },
    { key: 'challengeSolution', label: 'Thách thức & Giải pháp' },
    { key: 'gallery', label: 'Gallery', count: draft.content.gallery.length },
    { key: 'testimonial', label: 'Đánh giá & Sidebar' },
    { key: 'seo', label: 'SEO' },
  ];

  const tabs: ListTabItem[] = tabDefinitions.map(({ key, label, count }) => ({
    key,
    label: dirtyTabs[key] ? `${label} *` : label,
    count,
  }));

  const extraActions: ClientPageExtraAction[] = [
    {
      key: 'back',
      label: 'Quay lại',
      icon: ArrowLeft,
      style: LIST_BUTTON_STYLES.secondary,
      onClick: () => router.push(localizePath('/admin/du-an', language)),
    },
    ...(!readOnly
      ? [
          {
            key: 'toggle-active',
            label: draft.isActive ? 'Đang hiển thị' : 'Đang ẩn',
            icon: draft.isActive ? Eye : EyeOff,
            style: draft.isActive ? LIST_BUTTON_STYLES.success : LIST_BUTTON_STYLES.warningLight,
            onClick: () => editor.patchDraft({ isActive: !draft.isActive }),
          },
          {
            key: 'toggle-featured',
            label: 'Nổi bật',
            icon: Star,
            style: draft.isFeatured ? LIST_BUTTON_STYLES.orange : LIST_BUTTON_STYLES.dark,
            onClick: () => editor.patchDraft({ isFeatured: !draft.isFeatured }),
          },
        ]
      : []),
  ];

  const editorContent = (
    <>
      {activeTab === 'layout' && (
        <LayoutTab draft={draft} disabled={readOnly} onPatchSettings={editor.patchSettings} />
      )}
      {activeTab === 'hero' && (
        <HeroMetaTab
          draft={draft}
          categories={editor.categories}
          disabled={readOnly}
          onPatchDraft={editor.patchDraft}
          onPatchSettings={editor.patchSettings}
          onChangeMetaItems={(metaItems) => editor.patchContent({ metaItems })}
        />
      )}
      {activeTab === 'results' && (
        <ResultsTab
          settings={draft.content.settings}
          items={draft.content.results}
          disabled={readOnly}
          onPatchSettings={editor.patchSettings}
          onChange={(results) => editor.patchContent({ results })}
        />
      )}
      {activeTab === 'content' && (
        <ContentTab
          settings={draft.content.settings}
          overviewParagraphs={draft.content.overviewParagraphs}
          richContentHtml={draft.content.richContentHtml}
          disabled={readOnly}
          onPatchSettings={editor.patchSettings}
          onChangeOverview={(overviewParagraphs) => editor.patchContent({ overviewParagraphs })}
          onChangeRichHtml={(richContentHtml) => editor.patchContent({ richContentHtml })}
          onPendingChange={editor.setEditorPending}
        />
      )}
      {activeTab === 'challengeSolution' && (
        <ChallengeSolutionTab
          challengesTitle={draft.content.challengesTitle}
          challenges={draft.content.challenges}
          solutionsTitle={draft.content.solutionsTitle}
          solutions={draft.content.solutions}
          disabled={readOnly}
          onChangeChallengesTitle={(challengesTitle) => editor.patchContent({ challengesTitle })}
          onChangeChallenges={(challenges) => editor.patchContent({ challenges })}
          onChangeSolutionsTitle={(solutionsTitle) => editor.patchContent({ solutionsTitle })}
          onChangeSolutions={(solutions) => editor.patchContent({ solutions })}
        />
      )}
      {activeTab === 'gallery' && (
        <GalleryTab
          settings={draft.content.settings}
          items={draft.content.gallery}
          disabled={readOnly}
          onPatchSettings={editor.patchSettings}
          onChange={(gallery) => editor.patchContent({ gallery })}
        />
      )}
      {activeTab === 'testimonial' && (
        <TestimonialSidebarTab
          settings={draft.content.settings}
          testimonial={draft.content.testimonial}
          technologies={draft.content.technologies}
          disabled={readOnly}
          onPatchSettings={editor.patchSettings}
          onChangeTestimonial={(testimonial) => editor.patchContent({ testimonial })}
          onChangeTechnologies={(technologies) => editor.patchContent({ technologies })}
        />
      )}
      {activeTab === 'seo' && (
        <SeoTab draft={draft} disabled={readOnly} onPatchSettings={editor.patchSettings} />
      )}
    </>
  );

  return (
    <ClientPageShell>
      <ClientPageActionBar
        isDirty={isDirty}
        dirtyLabel={readOnly ? 'Chỉ xem' : 'Chưa lưu thay đổi'}
        onSave={!readOnly ? () => void editor.handleSave() : undefined}
        saving={saving || editorPending}
        saveLabel="Lưu thay đổi"
        savingLabel={editorPending ? 'Đang tải ảnh...' : 'Đang lưu...'}
        saveDisabled={!isDirty || editorPending}
        onDiscard={!readOnly ? editor.resetDraft : undefined}
        discardLabel="Khôi phục"
        showPreview={showPreview}
        onTogglePreview={() => setShowPreview((v) => !v)}
        liveHref={`/du-an/${draft.slug || draft.projectId}`}
        liveLabel={draft.isActive ? 'Xem trang thật' : 'Xem (đang ẩn)'}
        busy={saving || editorPending}
        extraActions={extraActions}
      />

      <div className="rounded-lg border border-border bg-surface p-2">
        <ListTabs
          label="Các khu vực chi tiết dự án"
          tabs={tabs}
          activeTab={activeTab}
          onChange={(key) => editor.setActiveTab(key as ProjectEditorTabKey)}
        />
      </div>

      <ClientPageSplitLayout
        showPreview={showPreview}
        editor={editorContent}
        preview={<ProjectPreviewPane data={draft} />}
      />
    </ClientPageShell>
  );
}
