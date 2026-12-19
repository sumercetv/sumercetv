import 'server-only';
import { unstable_cache } from 'next/cache';
import { configured, publicClient } from './supabase/server';
import type { Post } from './types';
export const POSTS_PER_PAGE = 9;
// Si la migración de noticias aún no se aplicó, el sitio sigue funcionando sin la sección.
const readPosts = unstable_cache(async (): Promise<Post[]> => {
  if (!configured()) return [];
  const { data, error } = await publicClient().from('posts').select('*').eq('published', true).lte('published_at', new Date().toISOString()).order('published_at', { ascending: false }).limit(200);
  return error ? [] : (data ?? []);
}, ['public-posts-v1'], { tags: ['content'], revalidate: 300 });
export const getPosts = readPosts;
export async function getPost(slug: string): Promise<Post | null> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 90) return null;
  return (await readPosts()).find(p => p.slug === slug) ?? null;
}
// Portada: la destacada más reciente (o la más reciente) en grande y tres más.
export function homeSelection(posts: Post[]) {
  const lead = posts.find(p => p.featured) ?? posts[0];
  return lead ? { lead, rest: posts.filter(p => p.id !== lead.id).slice(0, 3) } : null;
}
export const postDate = (iso: string) => new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'America/Bogota' }).format(new Date(iso));
// Texto del artículo: párrafos separados por una línea en blanco; "## " marca un subtítulo.
export function postBlocks(body: string): { type: 'h2' | 'p'; text: string }[] {
  return body.replace(/\r\n/g, '\n').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).map(b => b.startsWith('## ') ? { type: 'h2' as const, text: b.slice(3).trim() } : { type: 'p' as const, text: b });
}
