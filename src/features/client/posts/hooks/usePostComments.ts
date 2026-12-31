'use client';

import { useCallback, useEffect, useState } from 'react';

import { authService } from '@/services/auth.service';
import { commentService } from '@/services/comment.service';
import type { ResCommentDTO } from '@/types/comment.type';

import {
  appendPendingComment,
  removeCommentInTree,
  updateCommentInTree,
} from '../utils/post-comments.utils';

export const COMMENTS_PAGE_SIZE = 5;

export function usePostComments(postId: number) {
  const [comments, setComments] = useState<ResCommentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [expandedReplies, setExpandedReplies] = useState<Record<number, boolean>>({});
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<ResCommentDTO | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadComments = useCallback(
    async (targetPage = 0, append = false) => {
      if (append) {
        setLoadingMore(true);
      }
      try {
        const data = await commentService.getPostComments(
          postId,
          'approved',
          targetPage,
          COMMENTS_PAGE_SIZE
        );
        const list = Array.isArray(data) ? data : [];
        setComments((prev) => (append ? [...prev, ...list] : list));
        setPage(targetPage);
        setHasMore(list.length === COMMENTS_PAGE_SIZE);
      } catch {
        if (!append) setComments([]);
        setHasMore(false);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [postId]
  );

  useEffect(() => {
    let cancelled = false;
    void loadComments(0, false);

    authService
      .getSessionProfile()
      .then((profile) => {
        if (cancelled) return;
        if (!profile) {
          setIsAuthenticated(false);
          setCurrentUserId(null);
          return;
        }
        setIsAuthenticated(true);
        setCurrentUserId(profile.userId ?? profile.id ?? null);
      })
      .catch(() => {
        if (cancelled) return;
        setIsAuthenticated(false);
        setCurrentUserId(null);
      });

    return () => {
      cancelled = true;
    };
  }, [loadComments]);

  const handleSaveEdit = async (commentId: number) => {
    const text = editingText.trim();
    if (!text || actionBusyId === commentId) return;
    setActionBusyId(commentId);
    setError('');
    setNotice('');
    try {
      const updated = await commentService.updateComment(commentId, { commentText: text });
      setComments((prev) =>
        updateCommentInTree(prev, commentId, updated.commentText ?? text, updated.status)
      );
      setEditingId(null);
      setEditingText('');
      if (updated.status && updated.status !== 'approved') {
        setNotice('Bình luận đã được cập nhật và đang chờ duyệt lại.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể cập nhật bình luận.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (actionBusyId === commentId) return;
    setActionBusyId(commentId);
    setError('');
    try {
      await commentService.deleteComment(commentId);
      setComments((prev) => removeCommentInTree(prev, commentId));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể xóa bình luận.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = commentText.trim();
    if (!text || submitting) return;

    const parentId = replyTo?.commentId;
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const created = await commentService.createComment({
        postId,
        parentId,
        commentText: text,
      });
      setCommentText('');
      setReplyTo(null);
      if (created.status === 'approved') {
        await loadComments(0, false);
      } else {
        setComments((prev) => appendPendingComment(prev, created, parentId));
        if (parentId) {
          setExpandedReplies((prev) => ({ ...prev, [parentId]: true }));
        }
        setNotice('Bình luận của bạn đã được gửi và đang chờ duyệt.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể gửi bình luận.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleReplies = (commentId: number) => {
    setExpandedReplies((prev) => ({ ...prev, [commentId]: !prev[commentId] }));
  };

  const startEdit = (item: ResCommentDTO) => {
    setEditingId(item.commentId);
    setEditingText(item.commentText);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingText('');
  };

  return {
    comments,
    loading,
    loadingMore,
    page,
    hasMore,
    expandedReplies,
    isAuthenticated,
    currentUserId,
    commentText,
    replyTo,
    editingId,
    editingText,
    actionBusyId,
    submitting,
    notice,
    error,
    setCommentText,
    setReplyTo,
    setEditingText,
    loadComments,
    handleSaveEdit,
    handleDeleteComment,
    handleSubmit,
    toggleReplies,
    startEdit,
    cancelEdit,
  };
}
