import { apiClient } from './client'
import type { FeedbackItem, PaginatedFeedback, SimilarItem } from '../types/feedback'

export interface FeedbackListParams {
  app_slug?: string
  app_id?: string
  status?: string[]
  category?: string[]
  sort?: 'votes' | 'newest' | 'updated' | 'comments'
  page?: number
  page_size?: number
  my_submissions?: boolean
  my_votes?: boolean
  my_watches?: boolean
  recent_updates?: boolean
}

export async function listFeedback(params: FeedbackListParams): Promise<PaginatedFeedback> {
  const query: Record<string, string | string[] | number | boolean | undefined> = { ...params }
  const res = await apiClient.get('/feedback', { params: query })
  return res.data
}

export async function getFeedback(id: string): Promise<FeedbackItem> {
  const res = await apiClient.get(`/feedback/${id}`)
  return res.data
}

export async function getSimilarItems(q: string, app_id: string): Promise<SimilarItem[]> {
  const res = await apiClient.get('/feedback/similar', { params: { q, app_id } })
  return res.data
}

export async function createFeedback(data: {
  app_id: string
  title: string
  description?: string
  category: string
}): Promise<FeedbackItem> {
  const res = await apiClient.post('/feedback', data)
  return res.data
}

export async function updateFeedback(
  id: string,
  data: Partial<{
    title: string
    description: string
    category: string
    status: string
    priority: string
    milestone: string
    is_pinned: boolean
  }>
): Promise<FeedbackItem> {
  const res = await apiClient.patch(`/feedback/${id}`, data)
  return res.data
}

export async function mergeItems(sourceId: string, targetId: string) {
  const res = await apiClient.post(`/feedback/${sourceId}/merge`, null, {
    params: { target_id: targetId },
  })
  return res.data
}

export async function archiveItem(id: string) {
  const res = await apiClient.post(`/feedback/${id}/archive`)
  return res.data
}
