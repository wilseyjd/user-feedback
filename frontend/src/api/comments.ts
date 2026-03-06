import { apiClient } from './client'
import type { Comment } from '../types/comment'

export async function listComments(itemId: string): Promise<Comment[]> {
  const res = await apiClient.get(`/feedback/${itemId}/comments`)
  return res.data
}

export async function createComment(
  itemId: string,
  body: string,
  is_admin_question = false
): Promise<Comment> {
  const res = await apiClient.post(`/feedback/${itemId}/comments`, { body, is_admin_question })
  return res.data
}

export async function updateComment(commentId: string, body: string): Promise<Comment> {
  const res = await apiClient.patch(`/comments/${commentId}`, { body })
  return res.data
}

export async function deleteComment(commentId: string) {
  await apiClient.delete(`/comments/${commentId}`)
}
