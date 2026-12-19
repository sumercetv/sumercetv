import Link from 'next/link';
import { NavLink } from './nav-link';
import { Brand } from './brand';
import { Icon } from './icons';
import type { Settings } from '@/lib/types';
import { safeExternal } from '@/lib/validation';
import { whatsappNumber } from '@/lib/leads';

const links = [['/', 'Inicio'], ['/servicios', 'Servicios'], ['/en-vivo', 'En vivo'], ['/contacto', 'Contacto']];

// Iconos de redes rellenos (los de ./icons son de trazo).
function Social({ name }: { name: 'facebook' | 'whatsapp' }) {
  const d = name === 'facebook'
    ? 'M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4V10.5H7.8v3h2.6V21h3.1Z'
    : 'M12 3.2a8.7 8.7 0 0 0-7.5 13.2L3.3 20.8l4.5-1.2A8.7 8.7 0 1 0 12 3.2Zm0 15.9a7.2 7.2 0 0 1-3.7-1l-.3-.2-2.7.7.7-2.6-.2-.3a7.2 7.2 0 1 1 6.2 3.4Zm4-5.4c-.2-.1-1.3-.6-1.5-.7s-.3-.1-.5.1l-.7.8c-.1.2-.3.2-.5.1a5.9 5.9 0 0 1-2.9-2.6c-.2-.4.2-.4.6-1.2.1-.1 0-.3 0-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.4a.8.8 0 0 0-.6.3 2.4 2.4 0 0 0-.8 1.8 4.2 4.2 0 0 0 .9 2.2 9.6 9.6 0 0 0 3.7 3.3c1.4.6 1.9.6 2.6.5a2.2 2.2 0 0 0 1.5-1c.2-.5.2-.9.1-1l-.3-.2Z';
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={d}/></svg>;
}

function SocialLinks({ settings, className }: { settings: Settings; className: string }) {
  const wa = whatsappNumber(settings);
  const fb = settings.facebook && safeExternal(settings.facebook) ? settings.facebook : '';
  if (!fb && !wa) return null;
  return <ul className={className} aria-label="Redes sociales">
    {fb && <li><a href={fb} target="_blank" rel="noopener noreferrer" aria-label="Facebook de SUMERCÉ TV" className="social-dot social-facebook"><Social name="facebook"/></a></li>}
    {wa && <li><a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp de SUMERCÉ TV" className="social-dot social-whatsapp"><Social name="whatsapp"/></a></li>}
  </ul>;
}

function LiveButton({ compact = false }: { compact?: boolean }) {
  return <Link href="/en-vivo" className={compact ? 'live-pill live-pill-compact' : 'live-pill'}><span className="live-dot" aria-hidden="true"/>Ver en vivo</Link>;
}

// Menú inspirado en el de canalinstitucional.tv: logo, enlaces centrados con punto amarillo,
// redes en círculos y botón EN VIVO. En celular, botón circular que despliega un panel (sin JS).
export function Header({ settings }: { settings: Settings }) {
  return <header className="site-header">
    <div className="container header-inner">
      <Link href="/" aria-label="SUMERCÉ TV, inicio" className="header-brand"><Brand priority /></Link>
      <nav className="desktop-nav" aria-label="Principal">
        <ul>{links.map(([href, label]) => <li key={href}><NavLink href={href}>{label}<span className="nav-dot" aria-hidden="true"/></NavLink></li>)}</ul>
      </nav>
      <div className="header-tools">
        <SocialLinks settings={settings} className="header-social"/>
        <LiveButton/>
      </div>
      <div className="mobile-tools">
        <LiveButton compact/>
        <details className="mobile-menu">
          <summary aria-label="Abrir menú de navegación"><span className="burger" aria-hidden="true"><span/><span/><span/></span></summary>
          <div className="mobile-panel">
            <nav aria-label="Navegación móvil"><ul>{links.map(([href, label]) => <li key={href}><NavLink href={href}>{label}<span className="nav-dot" aria-hidden="true"/></NavLink></li>)}</ul></nav>
            <div className="mobile-panel-foot">
              <SocialLinks settings={settings} className="header-social"/>
              <Link href="/contacto" className="button button-yellow">Anuncia tu marca <Icon name="arrow" size={18}/></Link>
            </div>
          </div>
        </details>
      </div>
    </div>
  </header>;
}

export function Footer({ settings }: { settings: Settings }) {
  return <footer className="site-footer"><div className="container footer-top"><div><Link href="/" aria-label="SUMERCÉ TV, inicio" className="footer-brand"><Brand /></Link><p>Una señal. Muchas posibilidades.</p><SocialLinks settings={settings} className="header-social footer-social"/></div><nav aria-label="Enlaces del pie"><span className="eyebrow">Explora SUMERCÉ</span>{links.map(([href,label])=><NavLink key={href} href={href}>{label}</NavLink>)}</nav><div><span className="eyebrow">Sigamos en contacto</span>{settings.facebook && safeExternal(settings.facebook) && <a href={settings.facebook} target="_blank" rel="noopener noreferrer">Facebook oficial ↗</a>}{settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}{settings.phone && <p>{settings.phone}</p>}{/^57\d{10}$/.test(settings.whatsapp) && <a href={`https://wa.me/${settings.whatsapp}`}>WhatsApp comercial ↗</a>}</div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} SUMERCÉ TV</span><Link href="/privacidad">Tratamiento de datos personales</Link></div></footer>;
}
