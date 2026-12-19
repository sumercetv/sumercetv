import Link from 'next/link';
import { PageHeading } from '@/components/page-heading';
import { PlanCard, PautaCard, ServiceAccordion } from '@/components/cards';
import { Icon } from '@/components/icons';
import { getContent } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';
import { leadsEnabled, whatsappNumber } from '@/lib/leads';
import { ContactForm } from '@/components/contact-form';
import { ScrollMotion } from '@/components/scroll-motion';
import { FoundersBlock } from '@/components/founders';
import { AdCalculator } from '@/components/ad-calculator';
import type { Plan } from '@/lib/types';
export const revalidate = 300;
export const generateMetadata = () => pageMetadata('servicios','/servicios');
// Los planes se agrupan por su nombre en /admin: "Plan …" (marketing) y "Pauta …" (salidas en pantalla/canal).
const isMarketing = (p: Plan) => /^plan\s/i.test(p.name);
const isPauta = (p: Plan) => /^pauta\b/i.test(p.name);
export default async function Services() {
  const { services,plans,settings } = await getContent();
  const whatsapp = whatsappNumber(settings);
  const options = [...services.map(s=>({id:s.id,name:s.name,type:'service' as const})),...plans.map(p=>({id:p.id,name:p.name,type:'plan' as const}))];
  const marketing = plans.filter(isMarketing);
  const pauta = plans.filter(isPauta);
  const others = plans.filter(p=>!isMarketing(p)&&!isPauta(p));
  // Orden: lo propio del canal primero (pauta en TV), luego planes, producción y catálogo completo.
  const jump = [pauta.length>0&&['#pauta','Pauta en TV'], marketing.length>0&&['#planes','Planes de marketing'], (others.length>0||services.length>0)&&['#servicios','Producción y servicios'], ['#cotizar','Pedir propuesta']].filter(Boolean) as string[][];
  return <><PageHeading compact label="Servicios" title="Servicios y planes de SUMERCÉ TV.">Pauta en televisión y marketing digital para marcas de Chiquinquirá y Boyacá. Elige un plan o cuéntanos tu idea y te enviamos una propuesta.</PageHeading>
    <nav className={`container service-jump${pauta.length>0?' jump-on-blue':''}`} aria-label="Secciones de servicios"><ul>{jump.map(([href,label])=><li key={href}><a href={href}>{label}</a></li>)}</ul></nav>
    {pauta.length>0&&<section className="section section-blue" id="pauta"><div className="container"><div className="section-head"><div><span className="eyebrow">Pauta en SUMERCÉ TV</span><h2>Tu comercial al aire todos los días.</h2></div><p>Anuncios de 30 segundos. Elige el horario y cuántas salidas diarias necesitas.</p></div><div className="pauta-grid" data-reveal="stagger">{pauta.map(plan=><PautaCard key={plan.id} plan={plan}/>)}</div><AdCalculator plans={pauta.map(({id,name,features,price_cop,period})=>({id,name,features,price_cop,period}))} options={options} enabled={leadsEnabled(settings)} whatsapp={whatsapp} facebook={settings.facebook}/></div></section>}
    {marketing.length>0&&<section className="section" id="planes"><div className="container"><div className="section-head"><div><span className="eyebrow">Planes de marketing</span><h2>Elige el plan para tu marca.</h2></div><p>Pago mensual. Toca “Ver todo lo que incluye” para comparar.</p></div><div className="card-grid plan-grid" data-reveal="stagger">{marketing.map(plan=><PlanCard key={plan.id} plan={plan} featured={/medio/i.test(plan.name)}/>)}</div></div></section>}
    <section className="section section-wash" id="servicios"><div className="container"><div className="section-head"><div><span className="eyebrow">Producción y servicios</span><h2>También por separado.</h2></div><p>Contrátalos solos o súmalos a tu plan.</p></div>{others.length>0&&<div className="card-grid plan-grid" id="produccion" data-reveal="stagger">{others.map(plan=><PlanCard key={plan.id} plan={plan} label="Producción especial"/>)}</div>}{services.length ? <ServiceAccordion services={services}/> : <p>Cuéntanos qué necesita tu marca y te enviamos una propuesta a tu medida. <Link href="#cotizar" className="inline-link">Solicitar propuesta</Link></p>}</div></section>
    <FoundersBlock settings={settings} whatsapp={whatsapp} formHref="#cotizar"/>
    <section className="section lead-section section-blue" id="cotizar"><div className="container lead-block"><div data-reveal="left"><span className="eyebrow">Solicita tu propuesta</span><h2>Empecemos por tu objetivo.</h2><p>Déjanos tu WhatsApp y te enviamos la cotización.</p>{whatsapp ? <p><a className="button button-blue" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer"><Icon name="chat" size={18}/>Hablar por WhatsApp</a></p> : <Link className="text-link" href="/contacto">Ir al formulario completo <Icon/></Link>}</div><div data-reveal="right"><ContactForm compact source="servicios" title="Recibe una propuesta." options={options} enabled={leadsEnabled(settings)} whatsapp={whatsapp} facebook={settings.facebook}/></div></div></section><ScrollMotion/></>;
}
