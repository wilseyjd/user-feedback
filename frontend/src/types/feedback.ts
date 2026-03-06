export type Category = 'bug' | 'feature_request' | 'enhancement'
export type Status = 'backlog' | 'under_review' | 'planned' | 'in_progress' | 'completed' | 'wont_fix'
export type Priority = 'none' | 'low' | 'medium' | 'high' | 'critical'

export interface AuthorInfo {
  id: string
  display_name: string | null
  is_admin: boolean
}

export interface FeedbackItem {
  id: string
  app_id: string
  author: AuthorInfo
  title: string
  description: string | null
  category: Category
  status: Status
  priority: Priority
  milestone: string | null
  is_pinned: boolean
  is_archived: boolean
  merged_into_id: string | null
  vote_count: number
  watcher_count: number
  comment_count: number
  created_at: string
  updated_at: string
  user_has_voted: boolean
  user_is_watching: boolean
}

export interface SimilarItem {
  id: string
  title: string
  vote_count: number
  status: Status
}

export interface PaginatedFeedback {
  items: FeedbackItem[]
  total: number
  page: number
  page_size: number
  pages: number
}
