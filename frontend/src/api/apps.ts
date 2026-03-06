import { apiClient } from './client'
import type { App } from '../types/app'

export async function listApps(): Promise<App[]> {
  const res = await apiClient.get('/apps')
  return res.data
}

export async function getApp(slug: string): Promise<App> {
  const res = await apiClient.get(`/apps/${slug}`)
  return res.data
}

export async function createApp(data: {
  name: string
  slug: string
  description?: string
  icon_url?: string
}): Promise<App> {
  const res = await apiClient.post('/apps', data)
  return res.data
}

export async function updateApp(id: string, data: {
  name?: string
  description?: string
  icon_url?: string
}): Promise<App> {
  const res = await apiClient.patch(`/apps/${id}`, data)
  return res.data
}

export async function deactivateApp(id: string): Promise<App> {
  const res = await apiClient.patch(`/apps/${id}/deactivate`)
  return res.data
}
