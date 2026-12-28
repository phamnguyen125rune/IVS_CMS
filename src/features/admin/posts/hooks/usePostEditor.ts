'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';

import { useLocalizedNavigate as useNavigate } from '@/components/navigation/LocalizedLink';
import { useToast } from '@/components/ui';
import { RECRUITMENT_CATEGORY_ID } from '@/config/post-sections';
import { categoryService } from '@/services/category.service';
import { postService } from '@/services/post.service';
import { tagService } from '@/services/tag.service';
import type { PostCategory } from '@/types/category.type';
import type { Media } from '@/types/media.type';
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

  const [categories, setCategories] = useState<PostCategory[]>([]);
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);
  const [formData, setFormData] = useState<ReqPostCreateDTO>(EMPTY_FORM);
  const [tagSearch, setTagSearch] = useState('');
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [mediaItems, setMediaItems] = useState<Media[]>([]);
  const [mediaTarget, setMediaTarget] = useState<PostMediaTarget>('featured');
  const [mediaKeyword, setMediaKeyword] = useState('');
  const [mediaPage, setMediaPage] = useState(1);
  const [mediaPageSize, setMediaPageSize] = useState(5);
  const [mediaTotal, setMediaTotal] = useState(0);
  const [mediaTotalPages, setMediaTotalPages] = useState(1);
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

  useEffect(() => {
    if (!isMediaModalOpen) return;

    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoadingMedia(true);

      try {
        const query = new URLSearchParams({
          fileType: 'image',
          keyword: mediaKeyword.trim(),
          page: String(mediaPage),
          size: String(mediaPageSize),
        });

        const response = await apiFetch<{
          result?: Media[];
          data?: Media[];
          meta?: {
            total?: number;
            pages?: number;
          };
        }>(`/api/v1/media?${query.toString()}`);

        if (cancelled) return;

        const items = Array.isArray(response.result)
          ? response.result
          : Array.isArray(response.data)
            ? response.data
            : [];

        const total = response.meta?.total ?? items.length;
        const totalPages = response.meta?.pages ?? Math.max(1, Math.ceil(total / mediaPageSize));

        setMediaItems(items);
        setMediaTotal(total);
        setMediaTotalPages(totalPages);
      } catch (error) {
        if (cancelled) return;

        setMediaItems([]);
        setMediaTotal(0);
        setMediaTotalPages(1);

        setFormError(error instanceof Error ? error.message : 'Không thể tải thư viện ảnh.');
      } finally {
        if (!cancelled) setLoadingMedia(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isMediaModalOpen, mediaKeyword, mediaPage, mediaPageSize]);

  const openMediaLibrary = (target: PostMediaTarget) => {
    setMediaTarget(target);
    setMediaKeyword('');
    setMediaPage(1);
    setMediaPageSize(5);
    setIsMediaModalOpen(true);
  };

  const closeMediaLibrary = () => {
    setIsMediaModalOpen(false);
    setMediaTarget('featured');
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
      const payloadToSubmit = preparePostPayload({
        ...formData,
        summary: formData.categoryId === RECRUITMENT_CATEGORY_ID ? undefined : formData.summary,
      });
      let currentPostId = savedPostId;

      if (currentPostId) {
        const payload: ReqPostUpdateDTO = { ...payloadToSubmit };
        await postService.updatePost(currentPostId, payload);
      } else {
        const createdPost = await postService.createPost(payloadToSubmit);
        currentPostId = createdPost.id;
        setSavedPostId(currentPostId);
        createdThisAttempt = true;
      }

      if (targetStatus === 'PENDING') {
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
    mediaKeyword,
    mediaPage,
    mediaPageSize,
    mediaTotal,
    mediaTotalPages,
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
    navigate,
    setTagSearch,
    setShowTagDropdown,
    setMediaKeyword,
    setMediaPage,
    setMediaPageSize,
    setUploadingContentImage,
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
