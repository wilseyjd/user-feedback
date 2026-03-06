export interface User {
  id: string
  email: string
  display_name: string | null
  is_admin: boolean
  total_votes_allocated: number
  votes_available: number
  notifications_enabled: boolean
  comment_notifications: boolean
  created_at: string
}

export interface VoteBalance {
  total_votes_allocated: number
  votes_used: number
  votes_available: number
}
