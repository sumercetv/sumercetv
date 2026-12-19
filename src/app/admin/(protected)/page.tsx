import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { defaultSettings } from "@/lib/defaults";
import { leadStatusLabels } from "@/lib/admin-config";
import { missingResponsibleData } from "@/config/site";
import { Icon, type IconName } from "@/components/icons";
import type { Settings } from "@/lib/types";

const missingTable = (code?: string) => code === "PGRST205" || code === "42P01";

type Pending = { text: string; href: string; action: string };

export default async function Dashboard() {
  const db = await requireAdmin();
  const nowMs = new Date().getTime();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 30);
  const [leads, services, campaigns, events, posts, settingsRow, sections, sponsors, stream, recentLeads] =
    await Promise.all([
      db.from("leads").select("*", { count: "exact", head: true }).eq("status", "nuevo"),
      db.from("services").select("*", { count: "exact", head: true }).eq("published", true),
      db.from("campaigns").select("id,name,published,authorized,starts_at,ends_at").limit(1000),
      db
        .from("ad_events")
        .select("kind,campaign_id,day")
        .gte("day", cutoff.toISOString().slice(0, 10))
        .order("created_at", { ascending: false })
        .limit(10000),
      db.from("posts").select("id,published,published_at"),
      db.from("site_settings").select("data").eq("id", "general").maybeSingle(),
      db.from("sections").select("id,key,title,body,published"),
      db.from("sponsors").select("id,name,image_url,authorized,published"),
      db.from("stream_config").select("enabled,published,source_url").eq("id", "main").maybeSingle(),
      db
        .from("leads")
        .select("id,name,interest,status,created_at")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);
  const newsMissing = missingTable(posts.error?.code);
  const failed = [leads, services, campaigns, events, settingsRow, sections, sponsors, stream].some((r) => r.error) ||
    (!!posts.error && !newsMissing);
  const metrics = events.data ?? [];
  const settings: Settings = {
    ...defaultSettings,
    ...((settingsRow.data?.data as Partial<Settings> | undefined) ?? {}),
  };
  const publishedPosts = (posts.data ?? []).filter((p) => p.published && Date.parse(p.published_at) <= nowMs).length;
  const campaignNames = new Map((campaigns.data ?? []).map((c) => [c.id, c.name]));
  const activeCampaigns = (campaigns.data ?? []).filter(
    (c) => c.published && c.authorized && Date.parse(c.starts_at) <= nowMs && Date.parse(c.ends_at) > nowMs,
  ).length;

  const pending: Pending[] = [];
  if (newsMissing)
    pending.push({
      text: "Las noticias aún no están activas: falta correr noticias.sql en el SQL Editor de Supabase.",
      href: "/admin/posts",
      action: "Ver Noticias",
    });
  if (!settings.whatsapp)
    pending.push({
      text: "Falta el número de WhatsApp: sin él no sale el botón de WhatsApp en el sitio.",
      href: "/admin/site_settings",
      action: "Agregar WhatsApp",
    });
  const filler = /pendiente|provisional|se puede editar/i;
  const missing = missingResponsibleData().filter((f) => f !== "phone");
  if (missing.length)
    pending.push({
      text: `A la política de datos (/privacidad) le falta: ${missing
        .map((f) => ({ legalName: "razón social", nit: "NIT", address: "dirección", email: "correo" })[f] ?? f)
        .join(", ")}. Mientras tanto Google no la indexa.`,
      href: "/privacidad",
      action: "Ver política",
    });
  if (!settings.privacy_ready)
    pending.push({
      text: "El aviso de tratamiento de datos no está aprobado, así que el formulario no recibe solicitudes.",
      href: "/admin/site_settings",
      action: "Revisar aviso",
    });
  if (filler.test(settings.institutional) || !settings.institutional_ready)
    pending.push({
      text: "Falta la presentación institucional real (aparece junto a Conoce el canal en la portada).",
      href: "/admin/site_settings",
      action: "Escribir texto",
    });
  for (const s of sections.data ?? [])
    if (s.published && /provisional|pendiente de aprobaci|editable\./i.test(`${s.title} ${s.body}`))
      pending.push({
        text: `La sección "${s.title}" todavía tiene texto provisional.`,
        href: `/admin/sections/${s.id}`,
        action: "Editar texto",
      });
  for (const s of sponsors.data ?? [])
    if (s.published && !s.authorized)
      pending.push({
        text: `El patrocinador ${s.name} está publicado pero sin autorización confirmada, por eso no se muestra.`,
        href: `/admin/sponsors/${s.id}`,
        action: "Revisar",
      });
  if (stream.data && (!stream.data.enabled || !stream.data.published || !stream.data.source_url))
    pending.push({
      text: "La señal en vivo no está habilitada o le falta la dirección de la fuente.",
      href: "/admin/stream_config",
      action: "Configurar señal",
    });

  const stats: { value: number | string; label: string; href: string; icon: IconName }[] = [
    { value: leads.count ?? "—", label: "Solicitudes nuevas", href: "/admin/leads?status=nuevo", icon: "inbox" },
    { value: newsMissing ? "—" : publishedPosts, label: "Noticias publicadas", href: "/admin/posts", icon: "news" },
    { value: services.count ?? "—", label: "Servicios publicados", href: "/admin/services", icon: "package" },
    { value: campaigns.error ? "—" : activeCampaigns, label: "Campañas vigentes", href: "/admin/campaigns", icon: "ad" },
  ];
  const quick: { label: string; href: string; icon: IconName }[] = [
    { label: "Escribir noticia", href: "/admin/posts/new", icon: "pencil" },
    { label: "Agregar patrocinador", href: "/admin/sponsors/new", icon: "award" },
    { label: "Subir imágenes", href: "/admin/media", icon: "photo" },
    { label: "Cambiar la señal", href: "/admin/stream_config", icon: "broadcast" },
  ];
  const campaignIds = [...new Set(metrics.map((e) => e.campaign_id))];

  return (
    <>
      <div className="admin-title">
        <div>
          <span className="eyebrow">SUMERCÉ TV / Administración</span>
          <h1>Resumen del canal</h1>
          <p>Lo que necesita tu atención y los accesos que más usas.</p>
        </div>
      </div>
      {failed && (
        <p className="notice" role="alert">
          No se pudieron consultar todos los datos. Comprueba las migraciones y los permisos.
        </p>
      )}
      <div className="admin-stats">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="stat">
            <span className="stat-icon">
              <Icon name={s.icon} size={22} />
            </span>
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </Link>
        ))}
      </div>

      <div className="admin-columns">
        <section className="admin-card" aria-labelledby="pendientes">
          <h2 id="pendientes">
            {pending.length ? `Pendientes (${pending.length})` : "Todo en orden"}
          </h2>
          {pending.length ? (
            <ul className="todo-list">
              {pending.map((p) => (
                <li key={p.text}>
                  <Icon name="alert" size={20} />
                  <span>{p.text}</span>
                  <Link className="text-link" href={p.href}>
                    {p.action}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="todo-done">
              <Icon name="circleCheck" size={20} /> No hay datos pendientes en el sitio.
            </p>
          )}
        </section>
        <section className="admin-card" aria-labelledby="accesos">
          <h2 id="accesos">Accesos rápidos</h2>
          <div className="quick-grid">
            {quick.map((q) => (
              <Link key={q.href} href={q.href} className="quick-link">
                <Icon name={q.icon} size={22} />
                <span>{q.label}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section className="admin-card" aria-labelledby="ultimas">
        <div className="admin-card-head">
          <h2 id="ultimas">Últimas solicitudes</h2>
          <Link className="text-link" href="/admin/leads">
            Ver todas
          </Link>
        </div>
        {recentLeads.data?.length ? (
          <ul className="lead-list">
            {recentLeads.data.map((l) => (
              <li key={l.id}>
                <Link href={`/admin/leads/${l.id}`}>
                  <strong>{l.name}</strong>
                  <span>{l.interest || "Consulta general"}</span>
                </Link>
                <span className={`badge badge-${l.status}`}>{leadStatusLabels[l.status] ?? l.status}</span>
                <time dateTime={l.created_at}>
                  {new Intl.DateTimeFormat("es-CO", {
                    dateStyle: "medium",
                    timeZone: "America/Bogota",
                  }).format(new Date(l.created_at))}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="form-hint">Aún no llegan solicitudes desde el formulario.</p>
        )}
      </section>

      <section className="admin-card" aria-labelledby="actividad">
        <h2 id="actividad">Actividad publicitaria</h2>
        <p className="form-hint">
          Últimos 30 días. Una impresión cuenta cuando al menos la mitad del anuncio se ve durante 1 segundo, una vez por
          campaña, visita y día. No equivale a televidentes únicos ni a una medición certificada.
        </p>
        <div className="admin-stats admin-stats-2">
          <div className="stat">
            <strong>{metrics.filter((e) => e.kind === "impression").length}</strong>
            <span>Impresiones visibles</span>
          </div>
          <div className="stat">
            <strong>{metrics.filter((e) => e.kind === "click").length}</strong>
            <span>Clics en anuncios</span>
          </div>
        </div>
        {campaignIds.length > 0 && (
          <div className="admin-table-wrap" style={{ marginTop: 20 }}>
            <table>
              <thead>
                <tr>
                  <th>Campaña</th>
                  <th>Impresiones</th>
                  <th>Clics</th>
                </tr>
              </thead>
              <tbody>
                {campaignIds.map((id) => (
                  <tr key={id}>
                    <td>
                      <Link href={`/admin/campaigns/${id}`}>{campaignNames.get(id) ?? `${id.slice(0, 8)}…`}</Link>
                    </td>
                    <td>{metrics.filter((e) => e.campaign_id === id && e.kind === "impression").length}</td>
                    <td>{metrics.filter((e) => e.campaign_id === id && e.kind === "click").length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
