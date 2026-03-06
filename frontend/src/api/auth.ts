import { apiClient } from './client'
import type { User } from '../types/user'

export async function requestMagicLink(email: string) {
  await apiClient.post('/auth/magic-link/request', { email })
}

export async function verifyMagicLink(token: string): Promise<{ access_token: string; is_new_user: boolean }> {
  const res = await apiClient.post('/auth/magic-link/verify', { token })
  return res.data
}

export async function getMe(): Promise<User> {
  const res = await apiClient.get('/auth/me')
  return res.data
}

export async function logout() {
  await apiClient.post('/auth/logout')
  localStorage.removeItem('access_token')
}

export async function deleteAccount() {
  await apiClient.delete('/auth/me')
  localStorage.removeItem('access_token')
}

export async function updateNotifications(prefs: {
  notifications_enabled?: boolean
  comment_notifications?: boolean
}): Promise<User> {
  const res = await apiClient.patch('/auth/me/notifications', prefs)
  return res.data
}

export async function exportMyData() {
  const res = await apiClient.get('/auth/me/export')
  return res.data
}
