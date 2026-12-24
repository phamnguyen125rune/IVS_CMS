'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '@/components/ui';
import { projectCategoryService, projectService } from '@/services/project.service';
import {
  recordToProjectDraft,
  serializeProjectContent,
} from '@/features/projects/project.constants';
import type {
  ProjectCategoryRecord,
  ProjectContentData,
  ProjectDraft,
  ProjectSettings,
} from '@/types/project.type';
import { useProjectPermissions } from './useProjectPermissions';

export type ProjectEditorTabKey =
  | 'layout'
  | 'hero'
  | 'results'
  | 'content'
  | 'challengeSolution'
  | 'gallery'
  | 'testimonial'
  | 'seo';

const EMPTY_DIRTY_TABS: Record<ProjectEditorTabKey, boolean> = {
  layout: false,
  hero: false,
  results: false,
  content: false,
  challengeSolution: false,
  gallery: false,
  testimonial: false,
  seo: false,
};

export function useProjectEditor(projectId: number) {
  const toast = useToast();
  const { perms, permsLoaded } = useProjectPermissions();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editorPending, setEditorPending] = useState(false);
  const [activeTab, setActiveTab] = useState<ProjectEditorTabKey>('hero');
  const [categoryRecords, setCategoryRecords] = useState<ProjectCategoryRecord[]>([]);
  const [savedDraft, setSavedDraft] = useState<ProjectDraft | null>(null);
  const [draft, setDraft] = useState<ProjectDraft | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [res, catRes] = await Promise.all([
        projectService.getProjectById(projectId),
        projectCategoryService.getAllCategories().catch(() => [] as ProjectCategoryRecord[]),
      ]);
      if (Array.isArray(catRes)) {
        setCategoryRecords(catRes);
      }
      if (res?.projectId) {
        const mapped = recordToProjectDraft(res);
        setSavedDraft(mapped);
        setDraft(mapped);
      } else {
        toast.error('Không tìm thấy dự án.');
      }
    } catch {
      toast.error('Không thể tải dữ liệu dự án.');
    } finally {
      setLoading(false);
    }
  }, [projectId, toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const dirtyTabs = useMemo<Record<ProjectEditorTabKey, boolean>>(() => {
    if (!draft || !savedDraft) return EMPTY_DIRTY_TABS;
    const ds = draft.content.settings;
    const ss = savedDraft.content.settings;
    return {
      layout:
        JSON.stringify(ds.sectionOrder) !== JSON.stringify(ss.sectionOrder) ||
        ds.showHero !== ss.showHero ||
        ds.showMeta !== ss.showMeta ||
        ds.showResults !== ss.showResults ||
        ds.showOverview !== ss.showOverview ||
        ds.showRichContent !== ss.showRichContent ||
        ds.showChallengeSolution !== ss.showChallengeSolution ||
        ds.showGallery !== ss.showGallery ||
        ds.showTestimonial !== ss.showTestimonial ||
        ds.showTechStack !== ss.showTechStack ||
        ds.showCta !== ss.showCta ||
        ds.showRelated !== ss.showRelated,
      hero:
        draft.title !== savedDraft.title ||
        draft.slug !== savedDraft.slug ||
        draft.clientName !== savedDraft.clientName ||
        draft.category !== savedDraft.category ||
        draft.year !== savedDraft.year ||
        draft.heroImageUrl !== savedDraft.heroImageUrl ||
        draft.summary !== savedDraft.summary ||
        draft.isActive !== savedDraft.isActive ||
        draft.isFeatured !== savedDraft.isFeatured ||
        draft.displayOrder !== savedDraft.displayOrder ||
        ds.duration !== ss.duration ||
        ds.teamSize !== ss.teamSize ||
        ds.websiteUrl !== ss.websiteUrl ||
        ds.heroPrimaryBtnText !== ss.heroPrimaryBtnText ||
        ds.heroBgMode !== ss.heroBgMode ||
        ds.heroBgColorStart !== ss.heroBgColorStart ||
        ds.heroBgColorEnd !== ss.heroBgColorEnd ||
        ds.heroBgOverlayOpacity !== ss.heroBgOverlayOpacity ||
        JSON.stringify(draft.content.metaItems) !== JSON.stringify(savedDraft.content.metaItems),
      results:
        ds.resultsTitle !== ss.resultsTitle ||
        ds.resultsColumns !== ss.resultsColumns ||
        ds.resultsTheme !== ss.resultsTheme ||
        JSON.stringify(draft.content.results) !== JSON.stringify(savedDraft.content.results),
      content:
        ds.overviewTitle !== ss.overviewTitle ||
        ds.richContentTitle !== ss.richContentTitle ||
        JSON.stringify(draft.content.overviewParagraphs) !==
          JSON.stringify(savedDraft.content.overviewParagraphs) ||
        draft.content.richContentHtml !== savedDraft.content.richContentHtml,
      challengeSolution:
        draft.content.challengesTitle !== savedDraft.content.challengesTitle ||
        draft.content.solutionsTitle !== savedDraft.content.solutionsTitle ||
        JSON.stringify(draft.content.challenges) !== JSON.stringify(savedDraft.content.challenges) ||
        JSON.stringify(draft.content.solutions) !== JSON.stringify(savedDraft.content.solutions),
      gallery:
        ds.galleryTitle !== ss.galleryTitle ||
        ds.galleryColumns !== ss.galleryColumns ||
        JSON.stringify(draft.content.gallery) !== JSON.stringify(savedDraft.content.gallery),
      testimonial:
        ds.techStackTitle !== ss.techStackTitle ||
        ds.ctaTitle !== ss.ctaTitle ||
        ds.ctaDescription !== ss.ctaDescription ||
        ds.ctaBtnText !== ss.ctaBtnText ||
        ds.ctaBtnUrl !== ss.ctaBtnUrl ||
        JSON.stringify(draft.content.testimonial) !== JSON.stringify(savedDraft.content.testimonial) ||
        JSON.stringify(draft.content.technologies) !== JSON.stringify(savedDraft.content.technologies),
      seo:
        ds.seoTitle !== ss.seoTitle ||
        ds.seoDescription !== ss.seoDescription ||
        ds.seoOgImageUrl !== ss.seoOgImageUrl,
    };
  }, [draft, savedDraft]);

  const isDirty = useMemo(() => Object.values(dirtyTabs).some(Boolean), [dirtyTabs]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const patchDraft = useCallback((patch: Partial<ProjectDraft>) => {
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const patchContent = useCallback((patch: Partial<ProjectContentData>) => {
    setDraft((prev) => (prev ? { ...prev, content: { ...prev.content, ...patch } } : prev));
  }, []);

  const patchSettings = useCallback((patch: Partial<ProjectSettings>) => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            content: { ...prev.content, settings: { ...prev.content.settings, ...patch } },
          }
        : prev
    );
  }, []);

  const resetDraft = useCallback(() => {
    if (savedDraft) setDraft(structuredClone(savedDraft));
  }, [savedDraft]);

  const handleSave = useCallback(async () => {
    if (!draft) return;
    if (editorPending) {
      toast.warning('Vui lòng chờ tải ảnh hoàn tất trước khi lưu.');
      return;
    }
    if (!draft.title.trim()) {
      toast.warning('Tiêu đề dự án không được để trống.');
      setActiveTab('hero');
      return;
    }
    if (!draft.category.trim()) {
      toast.warning('Lĩnh vực không được để trống.');
      setActiveTab('hero');
      return;
    }

    try {
      setSaving(true);
      const matchedCat = categoryRecords.find(
        (c) => c.categoryName.toLowerCase() === draft.category.trim().toLowerCase()
      );
      const res = await projectService.updateProject(projectId, {
        title: draft.title.trim(),
        slug: draft.slug.trim() || undefined,
        clientName: draft.clientName.trim() || undefined,
        categoryId: matchedCat?.categoryId,
        category: matchedCat?.categoryName || draft.category.trim(),
        year: draft.year.trim() || undefined,
        heroImageUrl: draft.heroImageUrl.trim() || undefined,
        summary: draft.summary.trim() || undefined,
        contentJson: serializeProjectContent(draft.content),
        isFeatured: draft.isFeatured,
        displayOrder: draft.displayOrder,
        isActive: draft.isActive,
      });
      if (res?.projectId) {
        const updated = recordToProjectDraft(res);
        setSavedDraft(updated);
        setDraft(updated);
      }
      toast.success('Đã lưu dự án.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể lưu dự án.');
    } finally {
      setSaving(false);
    }
  }, [categoryRecords, draft, editorPending, projectId, toast]);

  const canUpdate = permsLoaded && perms.update;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (canUpdate && isDirty && !saving && !editorPending) {
          void handleSave();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canUpdate, isDirty, saving, editorPending, handleSave]);

  const categories = useMemo(
    () => categoryRecords.map((c) => c.categoryName),
    [categoryRecords]
  );

  return {
    loading,
    saving,
    editorPending,
    setEditorPending,
    activeTab,
    setActiveTab,
    canUpdate,
    categories,
    draft,
    isDirty,
    dirtyTabs,
    patchDraft,
    patchContent,
    patchSettings,
    resetDraft,
    handleSave,
  };
}
