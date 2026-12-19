import type { MetadataRoute } from 'next';
import { indexableDeployment, publicPages, publicUrl } from '@/lib/site-config';
import { privacyComplete } from '@/config/site';
import type { Post } from '@/lib/types';
// Las noticias publicadas se cargan solo si Supabase está configurado (import diferido: módulo de servidor).
async function publishedPosts(): Promise<Post[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return [];
  const { getPosts } = await import('@/lib/posts');
  return getPosts();
}
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexableDeployment()) return [];
  const posts = await publishedPosts();
  return [...publicPages.map(page => ({ url: publicUrl(page.path) })), { url: publicUrl('/noticias') }, ...posts.map(p => ({ url: publicUrl(`/noticias/${p.slug}`), lastModified: p.updated_at })), ...(privacyComplete() ? [{ url: publicUrl('/privacidad') }] : [])];
}
