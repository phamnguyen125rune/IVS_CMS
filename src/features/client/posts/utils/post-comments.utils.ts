import type { ResCommentDTO } from '@/types/comment.type';

export function appendPendingComment(
  list: ResCommentDTO[],
  created: ResCommentDTO,
  parentId?: number
): ResCommentDTO[] {
  if (!parentId) {
    return [created, ...list];
  }
  return list.map((item) => {
    if (item.commentId === parentId) {
      return { ...item, replies: [...(item.replies ?? []), created] };
    }
    if (item.replies?.length) {
      return { ...item, replies: appendPendingComment(item.replies, created, parentId) };
    }
    return item;
  });
}

export function updateCommentInTree(
  list: ResCommentDTO[],
  commentId: number,
  updatedText: string,
  updatedStatus?: ResCommentDTO['status']
): ResCommentDTO[] {
  return list.map((item) => {
    if (item.commentId === commentId) {
      return {
        ...item,
        commentText: updatedText,
        ...(updatedStatus ? { status: updatedStatus } : {}),
      };
    }
    if (item.replies?.length) {
      return {
        ...item,
        replies: updateCommentInTree(item.replies, commentId, updatedText, updatedStatus),
      };
    }
    return item;
  });
}

export function removeCommentInTree(list: ResCommentDTO[], commentId: number): ResCommentDTO[] {
  return list
    .filter((item) => item.commentId !== commentId)
    .map((item) =>
      item.replies?.length
        ? { ...item, replies: removeCommentInTree(item.replies, commentId) }
        : item
    );
}
