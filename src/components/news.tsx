import Image from 'next/image';
import Link from 'next/link';
import { Icon } from './icons';
import type { Post } from '@/lib/types';
import { isPublicMedia } from '@/lib/validation';
import { postDate } from '@/lib/posts';
function Cover({ post, sizes, priority = false }: { post: Post; sizes: string; priority?: boolean }) {
  return <div className="news-cover">{post.image_url && isPublicMedia(post.image_url) ? <Image src={post.image_url} alt={post.image_alt || post.title} fill sizes={sizes} priority={priority}/> : <span className="news-cover-empty"><Icon name="news" size={40}/></span>}</div>;
}
export function NewsCard({ post, large = false }: { post: Post; large?: boolean }) {
  return <article className={large ? 'news-card news-card-large' : 'news-card'}><Link href={`/noticias/${post.slug}`} className="news-link"><Cover post={post} sizes={large ? '(max-width: 700px) 100vw, 60vw' : '(max-width: 700px) 100vw, 33vw'}/><div className="news-copy"><span className="news-meta"><span className="news-tag">{post.category}</span><time dateTime={post.published_at}>{postDate(post.published_at)}</time></span><h3>{post.title}</h3>{post.excerpt && <p>{post.excerpt}</p>}<span className="text-link">Leer más <Icon/></span></div></Link></article>;
}
export function LatestNews({ lead, rest }: { lead: Post; rest: Post[] }) {
  return <section className="section news-home" aria-labelledby="noticias-inicio"><div className="container"><div className="section-head" data-reveal><div><span className="eyebrow">Lo que pasa en SUMERCÉ</span><h2 id="noticias-inicio">Noticias.</h2></div><Link href="/noticias" className="text-link">Ver todas las noticias <Icon/></Link></div><div className={rest.length ? 'news-home-grid' : 'news-home-grid news-home-single'} data-reveal="stagger"><NewsCard post={lead} large/>{rest.length > 0 && <div className="news-home-side">{rest.map(p => <NewsCard key={p.id} post={p}/>)}</div>}</div></div></section>;
}
