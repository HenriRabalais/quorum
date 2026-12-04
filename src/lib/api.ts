// Every database call the app makes. Add new ones here so the three of us share one list.
import { supabase, MEDIA_BUCKET } from './supabase'
import type { Category, Proposal, Report, ReportKind, Spot } from './types'

export async function listSpots(): Promise<Spot[]> {
  const { data, error } = await supabase.from('spots_with_counts').select('*').order('last_report_at', { ascending: false })
  if (error) throw error
  return data as Spot[]
}

export async function getSpot(id: string): Promise<Spot> {
  const { data, error } = await supabase.from('spots_with_counts').select('*').eq('id', id).single()
  if (error) throw error
  return data as Spot
}

export async function listReports(spotId: string): Promise<Report[]> {
  const { data, error } = await supabase.from('reports').select('*').eq('spot_id', spotId).order('created_at', { ascending: false })
  if (error) throw error
  return data as Report[]
}

// Spots within ~30 m of a point, nearest first: offer "join this spot" before capture.
export async function nearbySpots(lat: number, lng: number, withinM = 30): Promise<Spot[]> {
  const { data, error } = await supabase.rpc('nearby_spots', { p_lat: lat, p_lng: lng, p_within_m: withinM })
  if (error) throw error
  return data as Spot[]
}

// Joins the nearest matching spot, or starts a new one. Pass spotId to join a specific spot.
export async function addReport(input: {
  kind: ReportKind
  lat: number
  lng: number
  category: Category
  text?: string
  mediaUrl?: string
  transcript?: string
  authorId?: string
  spotId?: string
  title?: string
}): Promise<Report> {
  const { data, error } = await supabase.rpc('add_report', {
    p_kind: input.kind,
    p_lat: input.lat,
    p_lng: input.lng,
    p_category: input.category,
    p_text: input.text ?? null,
    p_media_url: input.mediaUrl ?? null,
    p_transcript: input.transcript ?? null,
    p_author_id: input.authorId ?? null,
    p_spot_id: input.spotId ?? null,
    p_title: input.title ?? null,
  })
  if (error) throw error
  return data as Report
}

// Uploads a photo or voice note and returns its public URL for addReport's mediaUrl.
export async function uploadMedia(file: Blob, ext: string): Promise<string> {
  const path = `${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, { contentType: file.type })
  if (error) throw error
  return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl
}

export async function getProposal(spotId: string): Promise<Proposal | null> {
  const { data, error } = await supabase.from('proposals').select('*').eq('spot_id', spotId).maybeSingle()
  if (error) throw error
  return data as Proposal | null
}

// Calls back whenever any report or spot changes, so progress rings update live on every screen.
export function onChanges(callback: () => void): () => void {
  const channel = supabase
    .channel(`groundswell-${crypto.randomUUID()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, callback)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'spots' }, callback)
    .subscribe()
  return () => {
    supabase.removeChannel(channel)
  }
}

// Puts the demo spot back to 24 of 25 for another rehearsal.
export async function resetDemo(): Promise<void> {
  const { error } = await supabase.rpc('reset_demo')
  if (error) throw error
}
