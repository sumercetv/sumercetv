import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPost, getPosts, postBlocks, postDate } from '@/lib/posts';
import { isPublicMedia } from '@/lib/validation';
import { indexableDeployment, publicUrl } from '@/lib/site-config';
import { NewsCard } from '@/components/news';
import { JsonLd } from '@/components/json-ld';
import { Icon } from '@/components/icons';
import { BrandLogo } from '@/components/brand-logos';
export const revalidate = 300;
type Params = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return { title: 'Noticia no encontrada | SUMERCÉ TV', robots: { index: false, follow: false } };
  const url = publicUrl(`/noticias/${post.slug}`);
  const image = post.image_url && isPublicMedia(post.image_url) ? post.image_url : publicUrl('/brand/social.png');
  const description = post.excerpt || `${post.category} de SUMERCÉ TV.`;
  return { title: `${post.title} | SUMERCÉ TV`, description, alternates: { canonical: url }, robots: { index: indexableDeployment(), follow: indexableDeployment(), googleBot: { index: indexableDeployment(), follow: indexableDeployment(), 'max-image-preview': 'large' } },
    openGraph: { type: 'article', locale: 'es_CO', siteName: 'SUMERCÉ TV', url, title: post.title, description, publishedTime: post.published_at, modifiedTime: post.updated_at, images: [{ url: image, alt: post.image_alt || post.title }] },
    twitter: { card: 'summary_large_image', title: post.title, description, images: [image] } };
}
export default async function Article({ params }: Params) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  const url = publicUrl(`/noticias/${post.slug}`);
  const cover = post.image_url && isPublicMedia(post.image_url) ? post.image_url : null;
  const all = await getPosts();
  const related = [...all.filter(p => p.id !== post.id && p.category === post.category), ...all.filter(p => p.id !== post.id && p.category !== post.category)].slice(0, 3);
  const share = encodeURIComponent(`${post.title} ${url}`);
  const schema = { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: post.title, description: post.excerpt || undefined, datePublished: post.published_at, dateModified: post.updated_at, mainEntityOfPage: url, image: cover ? [cover] : undefined,
    author: post.author ? { '@type': 'Person', name: post.author } : { '@type': 'Organization', name: 'SUMERCÉ TV' },
    publisher: { '@type': 'Organization', name: 'SUMERCÉ TV', logo: { '@type': 'ImageObject', url: publicUrl('/brand/logo.png') } } };
  return <><JsonLd data={schema}/><article className="article">
    <header className="container article-head"><nav className="breadcrumb" aria-label="Migas de pan"><Link href="/">Inicio</Link><span aria-hidden="true">/</span><Link href="/noticias">Noticias</Link><span aria-hidden="true">/</span><span aria-current="page">{post.category}</span></nav><span className="news-meta"><span className="news-tag">{post.category}</span><time dateTime={post.published_at}>{postDate(post.published_at)}</time>{post.author && <span>Por {post.author}</span>}</span><h1>{post.title}</h1>{post.excerpt && <p className="article-lead">{post.excerpt}</p>}</header>
    {cover && <div className="container article-cover"><Image src={cover} alt={post.image_alt || post.title} fill priority sizes="(max-width: 1000px) 100vw, 1100px"/></div>}
    <div className="container article-body">{postBlocks(post.body).map((b, i) => b.type === 'h2' ? <h2 key={i}>{b.text}</h2> : <p key={i}>{b.text.split('\n').flatMap((line, j) => j ? [<br key={j}/>, line] : [line])}</p>)}
      <div className="article-share"><span className="eyebrow">Compartir</span><a className="share-link" href={`https://wa.me/?text=${share}`} target="_blank" rel="noopener noreferrer"><BrandLogo name="whatsapp" size={20}/>WhatsApp</a><a className="share-link" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer"><BrandLogo name="facebook" size={20}/>Facebook</a></div>
      <aside className="article-cta"><div><span className="eyebrow">Para marcas</span><p>¿Quieres que tu marca aparezca en SUMERCÉ TV?</p></div><Link className="button button-yellow" href="/contacto?servicio=Pauta%20publicitaria">Anuncia tu marca <Icon/></Link></aside>
    </div></article>
    {related.length > 0 && <section className="section section-wash"><div className="container"><div className="section-head"><div><span className="eyebrow">Sigue leyendo</span><h2>Más noticias.</h2></div><Link href="/noticias" className="text-link">Ver todas <Icon/></Link></div><div className="card-grid news-grid">{related.map(p => <NewsCard key={p.id} post={p}/>)}</div></div></section>}</>;
}
