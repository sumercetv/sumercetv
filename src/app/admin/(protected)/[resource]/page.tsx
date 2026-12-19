import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import {
  resources,
  sectionLabels,
  leadStatusLabels,
  pageLabels,
  planPlacement,
  newLabel,
} from "@/lib/admin-config";
import { isPublicMedia } from "@/lib/links";
import { Icon } from "@/components/icons";
import type { Rows } from "@/lib/types";

const leadStatuses = ["nuevo", "contactado", "en-proceso", "cerrado"];
const withImage = ["sponsors", "posts", "campaigns", "services"];
const dateFormat = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "America/Bogota" });
const money = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

function status(resource: string, row: Record<string, unknown>, nowMs: number) {
  if (resource === "leads") {
    const s = String(row.status ?? "nuevo");
    return { text: leadStatusLabels[s] ?? s, tone: s === "nuevo" ? "on" : "" };
  }
  if (resource === "pages") return { text: "Página pública", tone: "" };
  if (!row.published) return { text: "Borrador", tone: "" };
  if ((resource === "sponsors" || resource === "campaigns") && !row.authorized)
    return { text: "Falta autorización", tone: "warn" };
  if (resource === "posts" && typeof row.published_at === "string" && Date.parse(row.published_at) > nowMs)
    return { text: "Programada", tone: "warn" };
  if (resource === "campaigns" && typeof row.ends_at === "string" && Date.parse(row.ends_at) <= nowMs)
    return { text: "Vencida", tone: "warn" };
  if (resource === "campaigns" && typeof row.starts_at === "string" && Date.parse(row.starts_at) > nowMs)
    return { text: "Programada", tone: "warn" };
  return { text: "Publicado", tone: "on" };
}

function subtitle(resource: string, row: Record<string, unknown>) {
  if (resource === "sections") return sectionLabels[String(row.key)] ?? String(row.key ?? "");
  if (resource === "plans") {
    const p = planPlacement(String(row.name ?? ""));
    return `${p.area}${p.recommended ? " · Recomendado" : ""}`;
  }
  if (resource === "posts") return String(row.category ?? "");
  if (resource === "services") return String(row.category ?? "");
  if (resource === "leads")
    return [row.interest || "Consulta general", row.phone || row.email].filter(Boolean).map(String).join(" · ");
  if (resource === "pages") return pageLabels[String(row.id)]?.path ?? "";
  if (resource === "campaigns")
    return { principal: "Principal", grid: "Grilla", banner: "Banner" }[String(row.position)] ?? "";
  return "";
}

function detail(resource: string, row: Record<string, unknown>) {
  if (resource === "posts" && typeof row.published_at === "string") return dateFormat.format(new Date(row.published_at));
  if (resource === "leads" && typeof row.created_at === "string") return dateFormat.format(new Date(row.created_at));
  if (resource === "campaigns" && typeof row.ends_at === "string") return `Hasta ${dateFormat.format(new Date(row.ends_at))}`;
  if (resource === "plans" && typeof row.price_cop === "number") return money.format(row.price_cop);
  if (resource === "pages") return String(row.title ?? "");
  if (typeof row.sort_order === "number") return `Orden ${row.sort_order}`;
  return "";
}

export default async function ResourceList({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string }>;
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { resource } = await params;
  const config = Object.hasOwn(resources, resource) ? resources[resource] : undefined;
  if (!config) notFound();
  if (config.fixedId) redirect(`/admin/${resource}/${config.fixedId}`);
  const db = await requireAdmin();
  const filters = await searchParams;
  const field = resource === "sections" || resource === "pages" || resource === "posts" ? "title" : "name";
  const sort =
    resource === "leads" ? "created_at" : resource === "posts" ? "published_at" : (config.orderBy ?? field);
  const descending = resource === "leads" || resource === "posts" || sort === "priority";
  let query = db
    .from(resource as keyof Rows)
    .select("*")
    .order(sort, { ascending: !descending })
    .limit(200);
  if (filters.q) query = query.ilike(field, `%${filters.q.replace(/[%_\\]/g, "").slice(0, 100)}%`);
  // El recurso está validado y las columnas se seleccionan según su esquema.
  if (filters.status === "published") query = query.filter("published", "eq", true);
  if (filters.status === "draft") query = query.filter("published", "eq", false);
  if (resource === "leads" && leadStatuses.includes(filters.status ?? ""))
    query = query.filter("status", "eq", filters.status!);
  const { data, error } = await query;
  let rows = (data ?? []) as unknown as Record<string, unknown>[];
  if (resource === "pages") {
    const ids = Object.keys(pageLabels);
    rows = [...rows].sort((a, b) => ids.indexOf(String(a.id)) - ids.indexOf(String(b.id)));
  }
  const tableMissing = error?.code === "PGRST205" || error?.code === "42P01";
  const nowMs = new Date().getTime();
  const showImage = withImage.includes(resource);
  const filtered = Boolean(filters.q || filters.status);

  return (
    <>
      <div className="admin-title">
        <div>
          <span className="eyebrow">
            {config.group} / {config.label}
          </span>
          <h1>{config.label}</h1>
          <p>{config.description}</p>
        </div>
        {config.create && !tableMissing && (
          <Link href={`/admin/${resource}/new`} className="button button-yellow">
            <Icon name="plus" size={18} />
            {newLabel(config.singular)}
          </Link>
        )}
      </div>

      {tableMissing ? (
        <div className="notice notice-setup" role="alert">
          <strong>Este módulo aún no está activo en la base de datos.</strong>
          <p>
            {resource === "posts"
              ? "Para crear noticias, corre una vez el archivo noticias.sql en el SQL Editor de Supabase (Supabase › tu proyecto › SQL Editor › pegar › Run). Después recarga esta página."
              : "Falta aplicar la migración de este módulo en Supabase."}
          </p>
        </div>
      ) : (
        <>
          {resource !== "pages" && (
            <form className="filter-row">
              <div className="field">
                <label htmlFor="q">Buscar</label>
                <input
                  id="q"
                  name="q"
                  type="search"
                  placeholder={field === "title" ? "Buscar por título" : "Buscar por nombre"}
                  defaultValue={filters.q?.slice(0, 100)}
                  maxLength={100}
                />
              </div>
              <div className="field">
                <label htmlFor="status">Estado</label>
                <select name="status" id="status" defaultValue={filters.status ?? ""}>
                  <option value="">Todos</option>
                  {resource === "leads" ? (
                    leadStatuses.map((s) => (
                      <option key={s} value={s}>
                        {leadStatusLabels[s]}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="published">Publicado</option>
                      <option value="draft">Borrador</option>
                    </>
                  )}
                </select>
              </div>
              <button className="button button-outline">
                <Icon name="search" size={18} />
                Filtrar
              </button>
              {filtered && (
                <Link className="text-link" href={`/admin/${resource}`}>
                  Limpiar
                </Link>
              )}
            </form>
          )}
          {error && (
            <p className="notice" role="alert">
              No se pudieron cargar los registros. Revisa la conexión y los permisos.
            </p>
          )}
          {rows.length > 0 ? (
            <ul className="record-list">
              {rows.map((row) => {
                const st = status(resource, row, nowMs);
                const img = typeof row.image_url === "string" && isPublicMedia(row.image_url) ? row.image_url : "";
                const sub = subtitle(resource, row);
                const info = detail(resource, row);
                return (
                  <li key={String(row.id)}>
                    <Link href={`/admin/${resource}/${row.id}`} className="record">
                      {showImage && (
                        <span className={`record-thumb${resource === "sponsors" ? " record-thumb-logo" : ""}`}>
                          {img ? (
                            <Image src={img} alt="" width={96} height={64} sizes="96px" />
                          ) : (
                            <Icon name="photo" size={22} />
                          )}
                        </span>
                      )}
                      <span className="record-main">
                        <strong>
                          {resource === "pages"
                            ? (pageLabels[String(row.id)]?.label ?? String(row.id))
                            : String(row.name ?? row.title ?? row.id)}
                        </strong>
                        {sub && <span>{sub}</span>}
                      </span>
                      {info && <span className="record-info">{info}</span>}
                      <span className={`badge${st.tone ? ` badge-${st.tone}` : ""}`}>{st.text}</span>
                      <span className="record-edit">
                        <Icon name="pencil" size={18} />
                        <span className="sr-only">Editar</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            !error && (
              <div className="empty-state">
                <h3>{filtered ? "Nada coincide con la búsqueda" : "Todavía no hay registros"}</h3>
                <p>
                  {filtered
                    ? "Prueba con otra palabra o limpia el filtro."
                    : config.create
                      ? `Usa el botón "${newLabel(config.singular)}" para empezar.`
                      : "Aparecerán aquí cuando lleguen."}
                </p>
              </div>
            )
          )}
          {rows.length === 200 && (
            <p className="form-hint">Se muestran los primeros 200. Usa la búsqueda para encontrar otros.</p>
          )}
        </>
      )}
    </>
  );
}
