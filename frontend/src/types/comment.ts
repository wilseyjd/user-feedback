export interface CommentAuthor {
  id: string
  display_name: string | null
  is_admin: boolean
}

export interface Comment {
  id: string
  feedback_item_id: string
  author: CommentAuthor
  body: string
  is_admin_comment: boolean
  is_admin_question: boolean
  edited_at: string | null
  created_at: string
  can_edit: boolean
}
