export interface App {
  id: string
  name: string
  slug: string
  description: string | null
  icon_url: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}
