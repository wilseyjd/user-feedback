import { apiClient } from './client'

export async function watchItem(itemId: string) {
  const res = await apiClient.post(`/feedback/${itemId}/watch`)
  return res.data
}

export async function unwatchItem(itemId: string) {
  const res = await apiClient.delete(`/feedback/${itemId}/watch`)
  return res.data
}

export async function getMyWatches(): Promise<string[]> {
  const res = await apiClient.get('/users/me/watches')
  return res.data.watched_item_ids
}
