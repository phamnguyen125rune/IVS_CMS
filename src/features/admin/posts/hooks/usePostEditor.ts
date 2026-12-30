'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';

import { useLocalizedNavigate as useNavigate } from '@/components/navigation/LocalizedLink';
import { useToast } from '@/components/ui';
import { RECRUITMENT_CATEGORY_ID } from '@/config/post-sections';
import { categoryService } from '@/services/category.service';
import { postService } from '@/services/post.service';
import { tagService } from '@/services/tag.service';
import type { PostCategory } from '@/types/category.type';
import type { Media, MediaResponse } from '@/types/media.type';
import type {
  PostStatus,
  ReqPostCreateDTO,
  ReqPostUpdateDTO,
  ResPostReviewDTO,
} from '@/types/post.type';
import type { Tag } from '@/types/tag.type';
import { apiFetch, ApiError } from '@/utils/api-client';
import { preparePostPayload } from '@/features/posts/shared/utils/post-payload';

const EMPTY_FORM: ReqPostCreateDTO = {
  title: '',
  slug: '',
  summary: '',
  content: '',
  categoryId: 0,
  metaTitle: '',
  metaDescription: '',
  canonicalUrl: '',
  isIndexable: true,
  isFollowable: true,
  ogTitle: '',
  ogDescription: '',
  tagIds: [],
  mediaIds: [],
  featuredMediaId: null,
  ogImageId: null,
  allowComments: true,
};

export type PostMediaTarget = 'featured' | 'og';

export function usePostEditor() {
  const params = useParams();
  const id = params?.id ? Number(params.id) : null;
  const navigate = useNavigate();
  const toast = useToast();
  const isEditMode = Boolean(id);
  const submitting = useRef(false);
  const pendingMediaFilesRef = useRef<Map<string, File>>(new Map());

  const registerPendingMediaFile = useCallback((blobUrl: string, file: File) => {
    pendingMediaFilesRef.current.set(blobUrl, file);
  }, []);

  const [categories, setCategories] = useState<PostCategory[]>([]);
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);
  const [formData, setFormData] = useState<ReqPostCreateDTO>(EMPTY_FORM);
  const [tagSearch, setTagSearch] = useState('');
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [mediaItems, setMediaItems] = useState<Media[]>([]);
  const [mediaSearch, setMediaSearch] = useState('');
  const [mediaPage, setMediaPage] = useState(1);
  const [mediaPageSize, setMediaPageSize] = useState(10);
  const [mediaTotal, setMediaTotal] = useState(0);
  const [mediaTotalPages, setMediaTotalPages] = useState(1);
  const [mediaTarget, setMediaTarget] = useState<PostMediaTarget>('featured');
  const [featuredImageUrl, setFeaturedImageUrl] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [loadingPost, setLoadingPost] = useState(Boolean(id));
  const [savedPostId, setSavedPostId] = useState<number | null>(id);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingContentImage, setUploadingContentImage] = useState(false);
  const [showSeo, setShowSeo] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [postStatus, setPostStatus] = useState<PostStatus | null>(null);
  const [latestReview, setLatestReview] = useState<ResPostReviewDTO | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([categoryService.getAllCategories(), tagService.getAllTags()])
      .then(([fetchedCategories, fetchedTags]) => {
        if (cancelled) return;
        setCategories(fetchedCategories || []);
        setAvailableTags(fetchedTags || []);
        if (!isEditMode && fetchedCategories.length > 0) {
          setFormData((previous) =>
            previous.categoryId === 0
              ? { ...previous, categoryId: fetchedCategories[0].categoryId }
              : previous
          );
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setFormError(error instanceof Error ? error.message : 'Không thể tải danh mục và thẻ.');
        }
      });

    if (isEditMode && id) {
      postService
        .getPostById(id)
        .then((post) => {
          if (cancelled) return;
          setPostStatus(post.status);
          setLatestReview(post.latestReview || null);
          const ogImageId = post.ogImageId ?? null;
          const featuredId = post.featuredMediaId ?? null;

          setFormData({
            title: post.title || '',
            slug: post.slug || '',
            summary: post.summary || '',
            content: post.content || '',
            categoryId: post.category?.id || 0,
            metaTitle: post.metadata?.title || '',
            metaDescription: post.metadata?.description || '',
            canonicalUrl: post.metadata?.canonicalUrl || '',
            isIndexable: !post.metadata?.robots?.includes('noindex'),
            isFollowable: !post.metadata?.robots?.includes('nofollow'),
            ogTitle: post.metadata?.openGraph?.title || '',
            ogDescription: post.metadata?.openGraph?.description || '',
            featuredMediaId: featuredId,
            ogImageId,
            tagIds: post.tags?.map((tag) => tag.id) || [],
            mediaIds: post.mediaList?.map((media) => media.id) || [],
            publishedAt: post.publishedAt ? post.publishedAt.slice(0, 16) : '',
            allowComments: post.allowComments ?? true,
          });
          setFeaturedImageUrl(featuredId ? `/api/v1/media/${featuredId}/view` : null);
        })
        .catch((error) => {
          if (!cancelled) {
            setFormError(
              error instanceof Error
                ? error.message
                : 'Không thể tải bài viết. Vui lòng tải lại trang.'
            );
          }
        })
        .finally(() => {
          if (!cancelled) setLoadingPost(false);
        });
    } else {
      setLoadingPost(false);
    }

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode]);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target;
    const nextValue = name === 'categoryId' ? Number(value) : value;
    setFormData((previous) => ({
      ...previous,
      [name]: nextValue,
      ...(name === 'categoryId' && nextValue === RECRUITMENT_CATEGORY_ID ? { summary: '' } : {}),
    }));
  };

  const handleCheckbox = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = event.target;
    setFormData((previous) => ({ ...previous, [name]: checked }));
  };

  const handleTitleChange = (value: string) => {
    setFormData((previous) => ({
      ...previous,
      title: value,
      slug: isEditMode ? previous.slug : slugify(value),
    }));
  };

  const setContent = (content: string) => {
    setFormData((previous) => ({ ...previous, content }));
  };

  const toggleTag = (tagId: number) => {
    setFormData((previous) => {
      const selected = previous.tagIds?.includes(tagId);
      return {
        ...previous,
        tagIds: selected
          ? previous.tagIds?.filter((selectedId) => selectedId !== tagId)
          : [...(previous.tagIds || []), tagId],
      };
    });
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (
      !['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type) ||
      file.size > 10 * 1024 * 1024
    ) {
      setFormError('Chọn ảnh JPEG, PNG, GIF hoặc WebP không quá 10 MB.');
      return;
    }

    const uploadData = new FormData();
    uploadData.append('file', file);
    setUploadingImage(true);
    setFormError('');

    try {
      const response = await apiFetch<Media | { data: Media }>('/api/v1/media/upload', {
        method: 'POST',
        body: uploadData,
      });
      const result =
        response && typeof response === 'object' && 'data' in response ? response.data : response;
      if (!result?.mediaId) throw new Error('Máy chủ không trả về ID ảnh hợp lệ.');

      setFormData((previous) => ({
        ...previous,
        featuredMediaId: result.mediaId,
        mediaIds: [...new Set([...(previous.mediaIds || []), result.mediaId])],
      }));
      setFeaturedImageUrl(`/api/v1/media/${result.mediaId}/view`);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Lỗi khi upload ảnh.');
    } finally {
      setUploadingImage(false);
    }
  };

  const fetchMediaLibrary = async (keyword: string, page: number, size: number) => {
    setLoadingMedia(true);
    setFormError('');

    try {
      const query = new URLSearchParams({
        fileType: 'image',
        keyword: keyword.trim(),
        page: String(page),
        size: String(size),
      });
      const response = await apiFetch<MediaResponse>(`/api/v1/media?${query.toString()}`);
      const items = Array.isArray(response) ? response : response.result || response.data || [];
      const meta = Array.isArray(response) ? undefined : response.meta;

      setMediaItems(items);
      setMediaTotal(meta?.total ?? items.length);
      setMediaTotalPages(meta?.pages ?? 1);
      setMediaPage(meta?.page ?? page);
      setMediaPageSize(meta?.size ?? size);
    } catch (error) {
      setMediaItems([]);
      setMediaTotal(0);
      setMediaTotalPages(1);

      setFormError(error instanceof Error ? error.message : 'Không thể tải thư viện ảnh.');
    } finally {
      setLoadingMedia(false);
    }
  };

  const openMediaLibrary = (target: PostMediaTarget) => {
    setMediaTarget(target);
    setIsMediaModalOpen(true);
    setMediaPage(1);

    void fetchMediaLibrary(mediaSearch, 1, mediaPageSize);
  };

  const closeMediaLibrary = () => {
    setIsMediaModalOpen(false);
    setMediaTarget('featured');
  };

  const searchMediaLibrary = (keyword: string) => {
    setMediaSearch(keyword);
    setMediaPage(1);

    void fetchMediaLibrary(keyword, 1, mediaPageSize);
  };

  const changeMediaPage = (page: number) => {
    if (page < 1 || page > mediaTotalPages || page === mediaPage) return;

    void fetchMediaLibrary(mediaSearch, page, mediaPageSize);
  };

  const changeMediaPageSize = (size: number) => {
    setMediaPageSize(size);
    setMediaPage(1);

    void fetchMediaLibrary(mediaSearch, 1, size);
  };

  const handleSelectFromLibrary = (media: Media) => {
    setFormData((previous) => ({
      ...previous,
      ...(mediaTarget === 'og' ? { ogImageId: media.mediaId } : { featuredMediaId: media.mediaId }),
      mediaIds: [...new Set([...(previous.mediaIds || []), media.mediaId])],
    }));

    if (mediaTarget === 'featured') {
      setFeaturedImageUrl(`/api/v1/media/${media.mediaId}/view`);
    }

    closeMediaLibrary();
  };

  const removeFeaturedImage = () => {
    setFeaturedImageUrl(null);
    setFormData((previous) => ({
      ...previous,
      featuredMediaId: null,
      mediaIds: (previous.mediaIds || []).filter(
        (mediaId) => mediaId !== previous.featuredMediaId || mediaId === previous.ogImageId
      ),
    }));
  };

  const removeOgImage = () => {
    setFormData((previous) => ({
      ...previous,
      ogImageId: null,
      mediaIds: (previous.mediaIds || []).filter(
        (mediaId) => mediaId !== previous.ogImageId || mediaId === previous.featuredMediaId
      ),
    }));
  };

  const submit = async (targetStatus: PostStatus) => {
    if (submitting.current || loadingPost) return;
    if (
      targetStatus === 'PENDING' &&
      postStatus !== null &&
      postStatus !== 'DRAFT' &&
      postStatus !== 'REJECTED' &&
      postStatus !== 'UNPUBLISHED'
    ) {
      setFormError('Chỉ bài viết Nháp, Bị từ chối hoặc Ngừng xuất bản mới có thể gửi duyệt.');
      return;
    }
    if (uploadingContentImage || uploadingImage) {
      setFormError('Vui lòng chờ tải ảnh hoàn tất trước khi lưu bài viết.');
      return;
    }

    submitting.current = true;
    let createdThisAttempt = false;
    setLoading(true);
    setFormError('');

    try {
      let resolvedContent = formData.content;
      for (const [blobUrl, file] of Array.from(pendingMediaFilesRef.current.entries())) {
        if (!resolvedContent.includes(blobUrl)) {
          URL.revokeObjectURL(blobUrl);
          pendingMediaFilesRef.current.delete(blobUrl);
          continue;
        }
        const uploadBody = new FormData();
        uploadBody.append('file', file);
        const media = await apiFetch<Media | { data: Media }>('/api/v1/media/upload', {
          method: 'POST',
          body: uploadBody,
        });
        const uploaded = 'data' in media ? media.data : media;
        if (!uploaded?.mediaId) {
          throw new Error('Máy chủ không trả về thông tin media hợp lệ.');
        }
        const realUrl = `/api/v1/media/${uploaded.mediaId}/view`;
        resolvedContent = resolvedContent.split(blobUrl).join(realUrl);
        URL.revokeObjectURL(blobUrl);
        pendingMediaFilesRef.current.delete(blobUrl);
      }

      const payloadToSubmit = preparePostPayload({
        ...formData,
        content: resolvedContent,
        summary: formData.categoryId === RECRUITMENT_CATEGORY_ID ? undefined : formData.summary,
      });
      let currentPostId = savedPostId;

      let isNewlyCreated = false;
      if (currentPostId) {
        const payload: ReqPostUpdateDTO = { ...payloadToSubmit };
        await postService.updatePost(currentPostId, payload);
      } else {
        const createdPost = await postService.createPost({
          ...payloadToSubmit,
          status: targetStatus === 'PENDING' ? 'PENDING' : 'DRAFT',
        });
        currentPostId = createdPost.id;
        setSavedPostId(currentPostId);
        createdThisAttempt = true;
        isNewlyCreated = true;
      }

      if (targetStatus === 'PENDING' && !isNewlyCreated) {
        await postService.changeStatus(currentPostId, 'PENDING');
      }

      const savedMessage = isEditMode ? 'Đã cập nhật bài viết.' : 'Đã tạo bài viết.';
      toast.success(
        targetStatus === 'PENDING'
          ? `${savedMessage} Bài viết đã được gửi kiểm duyệt.`
          : savedMessage
      );
      navigate('/admin/bai-viet');
    } catch (error) {
      const message =
        error instanceof ApiError
          ? `HTTP ${error.status}: ${error.message}`
          : error instanceof Error
            ? error.message
            : 'Có lỗi xảy ra khi lưu bài viết.';
      setFormError(
        createdThisAttempt
          ? `Bài viết đã được tạo ở dạng nháp nhưng gửi duyệt thất bại: ${message}. Bấm Gửi duyệt để thử lại trên bài vừa tạo.`
          : message
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  const filteredTags = useMemo(
    () =>
      availableTags.filter(
        (tag) =>
          !formData.tagIds?.includes(tag.tagId) &&
          tag.tagName.toLowerCase().includes(tagSearch.trim().toLowerCase())
      ),
    [availableTags, formData.tagIds, tagSearch]
  );

  const selectedTags = useMemo(
    () => availableTags.filter((tag) => formData.tagIds?.includes(tag.tagId)),
    [availableTags, formData.tagIds]
  );

  return {
    id,
    isEditMode,
    postStatus,
    latestReview,
    readOnly:
      isEditMode &&
      (postStatus === null ||
        (postStatus !== 'DRAFT' && postStatus !== 'REJECTED' && postStatus !== 'UNPUBLISHED')),
    categories,
    availableTags,
    formData,
    tagSearch,
    showTagDropdown,
    isMediaModalOpen,
    mediaItems,
    featuredImageUrl,
    formError,
    loadingPost,
    loadingMedia,
    loading,
    uploadingImage,
    uploadingContentImage,
    showSeo,
    isFullscreen,
    filteredTags,
    selectedTags,
    mediaSearch,
    mediaPage,
    mediaPageSize,
    mediaTotal,
    mediaTotalPages,
    navigate,
    setTagSearch,
    setShowTagDropdown,
    setUploadingContentImage,
    registerPendingMediaFile,
    setShowSeo,
    setIsFullscreen,
    handleChange,
    handleCheckbox,
    handleTitleChange,
    setContent,
    toggleTag,
    handleImageUpload,
    openMediaLibrary,
    closeMediaLibrary,
    handleSelectFromLibrary,
    removeFeaturedImage,
    removeOgImage,
    submit,
    setMediaSearch,
    searchMediaLibrary,
    changeMediaPage,
    changeMediaPageSize,
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
