import Link from 'next/link';
import { NavLink } from './nav-link';
import { Brand } from './brand';
import { Icon } from './icons';
import type { Settings } from '@/lib/types';
import { safeExternal } from '@/lib/validation';
import { whatsappNumber } from '@/lib/leads';
import { BrandLogo } from './brand-logos';

const links = [['/', 'Inicio'], ['/noticias', 'Noticias'], ['/servicios', 'Servicios'], ['/en-vivo', 'En vivo'], ['/contacto', 'Contacto']];

function SocialLinks({ settings, className }: { settings: Settings; className: string }) {
  const wa = whatsappNumber(settings);
  const fb = settings.facebook && safeExternal(settings.facebook) ? settings.facebook : '';
  if (!fb && !wa) return null;
  return <ul className={className} aria-label="Redes sociales">
    {fb && <li><a href={fb} target="_blank" rel="noopener noreferrer" aria-label="Facebook de SUMERCÉ TV" className="social-dot social-facebook"><BrandLogo name="facebook"/></a></li>}
    {wa && <li><a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp de SUMERCÉ TV" className="social-dot social-whatsapp"><BrandLogo name="whatsapp"/></a></li>}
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
  return <footer className="site-footer"><div className="container footer-top"><div><Link href="/" aria-label="SUMERCÉ TV, inicio" className="footer-brand"><Brand /></Link><p>Una señal. Muchas posibilidades.</p><SocialLinks settings={settings} className="header-social footer-social"/></div><nav aria-label="Enlaces del pie"><span className="eyebrow">Explora SUMERCÉ</span>{links.map(([href,label])=><NavLink key={href} href={href}>{label}</NavLink>)}</nav><div><span className="eyebrow">Sigamos en contacto</span>{settings.facebook && safeExternal(settings.facebook) && <a className="footer-link" href={settings.facebook} target="_blank" rel="noopener noreferrer"><Icon name="facebook" size={17}/>Facebook oficial<Icon name="external" size={14}/></a>}{settings.email && <a className="footer-link" href={`mailto:${settings.email}`}><Icon name="mail" size={17}/>{settings.email}</a>}{settings.phone && <p className="footer-link"><Icon name="phone" size={17}/>{settings.phone}</p>}{/^57\d{10}$/.test(settings.whatsapp) && <a className="footer-link" href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" size={17}/>WhatsApp comercial<Icon name="external" size={14}/></a>}</div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} SUMERCÉ TV</span><Link href="/privacidad">Tratamiento de datos personales</Link></div></footer>;
}
