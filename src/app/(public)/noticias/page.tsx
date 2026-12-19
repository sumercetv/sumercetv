import type { Metadata } from 'next';
import Link from 'next/link';
import { getPosts, POSTS_PER_PAGE } from '@/lib/posts';
import { POST_CATEGORIES } from '@/lib/validation';
import { NewsCard } from '@/components/news';
import { Empty } from '@/components/cards';
import { ScrollMotion } from '@/components/scroll-motion';
import { indexableDeployment, publicUrl } from '@/lib/site-config';
export const revalidate = 300;
const title = 'Noticias de Chiquinquirá y Boyacá | SUMERCÉ TV';
const description = 'Noticias, eventos y novedades de SUMERCÉ TV, el canal de Chiquinquirá, Boyacá.';
export const metadata: Metadata = { title, description, alternates: { canonical: publicUrl('/noticias') }, robots: { index: indexableDeployment(), follow: indexableDeployment() },
  openGraph: { type: 'website', locale: 'es_CO', siteName: 'SUMERCÉ TV', url: publicUrl('/noticias'), title, description, images: [{ url: publicUrl('/brand/social.png'), width: 1200, height: 630, alt: 'SUMERCÉ TV' }] } };
export default async function News({ searchParams }: { searchParams: Promise<{ categoria?: string; pagina?: string }> }) {
  const params = await searchParams;
  const all = await getPosts();
  const category = POST_CATEGORIES.find(c => c === params.categoria) ?? '';
  const filtered = category ? all.filter(p => p.category === category) : all;
  const pages = Math.max(1, Math.ceil(filtered.length / POSTS_PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number.parseInt(params.pagina ?? '1', 10) || 1));
  const visible = filtered.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE);
  const used = POST_CATEGORIES.filter(c => all.some(p => p.category === c));
  const href = (c: string, n = 1) => { const q = new URLSearchParams(); if (c) q.set('categoria', c); if (n > 1) q.set('pagina', String(n)); const s = q.toString(); return s ? `/noticias?${s}` : '/noticias'; };
  return <><div className="container page-heading page-heading-compact"><nav className="breadcrumb" aria-label="Migas de pan"><Link href="/">Inicio</Link><span aria-hidden="true">/</span><span aria-current="page">Noticias</span></nav><span className="eyebrow">SUMERCÉ TV / Noticias</span><h1>Noticias de SUMERCÉ TV.</h1><p>Lo que pasa en Chiquinquirá y Boyacá, contado por el canal.</p></div>
    <section className="section news-list"><div className="container">
      {used.length > 1 && <nav className="service-jump news-filter" aria-label="Categorías"><ul><li><Link href={href('')} aria-current={!category ? 'page' : undefined}>Todas</Link></li>{used.map(c => <li key={c}><Link href={href(c)} aria-current={category === c ? 'page' : undefined}>{c}</Link></li>)}</ul></nav>}
      {visible.length ? <div className="card-grid news-grid" data-reveal="stagger">{visible.map(p => <NewsCard key={p.id} post={p}/>)}</div> : <Empty title="Pronto habrá noticias.">Estamos preparando las primeras historias del canal. Mientras tanto, mira la señal en vivo.</Empty>}
      {pages > 1 && <nav className="pager" aria-label="Paginación">{page > 1 && <Link className="button button-outline" href={href(category, page - 1)}>← Anteriores</Link>}<span>Página {page} de {pages}</span>{page < pages && <Link className="button button-outline" href={href(category, page + 1)}>Siguientes →</Link>}</nav>}
    </div></section><ScrollMotion/></>;
}
