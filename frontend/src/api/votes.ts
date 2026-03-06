import { apiClient } from './client'

export async function castVote(itemId: string): Promise<{ votes_available: number }> {
  const res = await apiClient.post(`/feedback/${itemId}/vote`)
  return res.data
}

export async function retractVote(itemId: string): Promise<{ votes_available: number }> {
  const res = await apiClient.delete(`/feedback/${itemId}/vote`)
  return res.data
}

export async function getMyVotes(): Promise<string[]> {
  const res = await apiClient.get('/users/me/votes')
  return res.data.voted_item_ids
}

export async function getVoteBalance(): Promise<{
  total_votes_allocated: number
  votes_used: number
  votes_available: number
}> {
  const res = await apiClient.get('/users/me/vote-balance')
  return res.data
}
