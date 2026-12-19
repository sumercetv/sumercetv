import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { resources, pageLabels, publicPath, sectionLabels, newLabel } from "@/lib/admin-config";
import type { Rows } from "@/lib/types";
import { defaultSettings } from "@/lib/defaults";
import { AdminEditor } from "@/components/admin-editor";
import { Icon } from "@/components/icons";
export default async function Editor({
  params,
}: {
  params: Promise<{ resource: string; id: string }>;
}) {
  const { resource, id } = await params;
  const config = Object.hasOwn(resources, resource)
    ? resources[resource]
    : undefined;
  if (!config) notFound();
  const db = await requireAdmin();
  if (id === "new" && !config.create) notFound();
  let values: Record<string, unknown> = {
    sort_order: 0,
    priority: 0,
    cta_label: "Solicitar información",
    category: "Servicio",
    button_url: "/contacto",
  };
  if (resource === "posts")
    values = { category: "Noticias", published_at: new Date().toISOString() };
  if (id !== "new") {
    const { data, error } = await db
      .from(resource as keyof Rows)
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error)
      return (
        <p className="notice" role="alert">
          No se pudo cargar el registro. Revisa la conexión y las migraciones.
        </p>
      );
    if (!data) notFound();
    values = (
      resource === "site_settings"
        ? { ...defaultSettings, ...("data" in data ? data.data : {}) }
        : data
    ) as Record<string, unknown>;
  }
  const { data: sponsors } =
    resource === "campaigns"
      ? await db.from("sponsors").select("id,name").order("name")
      : { data: [] };
  const heading =
    id === "new"
      ? newLabel(config.singular)
      : resource === "pages"
        ? `Página ${pageLabels[id]?.label ?? id}`
        : resource === "sections"
          ? (sectionLabels[String(values.key)] ?? config.singular)
          : String(values.name ?? values.title ?? config.singular);
  const view =
    id === "new" || (resource === "posts" && !values.published) ? undefined : publicPath(resource, values, id);
  return (
    <>
      <Link className="text-link admin-back" href={config.fixedId ? "/admin" : `/admin/${resource}`}>
        ← {config.fixedId ? "Resumen" : config.label}
      </Link>
      <div className="admin-title">
        <div>
          <span className="eyebrow">
            {config.group} / {id === "new" ? newLabel(config.singular) : config.label}
          </span>
          <h1>{heading}</h1>
          <p>{config.description}</p>
        </div>
        {view && (
          <Link className="button button-outline" href={view} target="_blank" rel="noopener">
            <Icon name="eye" size={18} />
            Ver en el sitio
          </Link>
        )}
      </div>
      {resource === "leads" && (
        <section className="admin-card lead-card">
          {values.phone ? (
            <a
              className="button button-yellow"
              href={`https://wa.me/${String(values.phone).replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon name="whatsapp" size={18} />
              Escribir por WhatsApp
            </a>
          ) : null}
          <dl>
            <dt>WhatsApp</dt>
            <dd>
              {values.phone ? (
                <a
                  href={`https://wa.me/${String(values.phone).replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {String(values.phone)}
                </a>
              ) : (
                "No indicado"
              )}
            </dd>
            <dt>Correo</dt>
            <dd>{String(values.email || "No indicado")}</dd>
            <dt>Interés</dt>
            <dd>{String(values.interest || "General")}</dd>
            <dt>Origen</dt>
            <dd>{String(values.source || "No registrado")}</dd>
            {[
              "utm_source",
              "utm_medium",
              "utm_campaign",
              "utm_content",
              "referrer",
              "landing_path",
            ].some((k) => values[k]) && (
              <>
                <dt>Atribución</dt>
                <dd>
                  {(
                    [
                      ["Fuente", "utm_source"],
                      ["Medio", "utm_medium"],
                      ["Campaña", "utm_campaign"],
                      ["Contenido", "utm_content"],
                      ["Llegó desde", "referrer"],
                      ["Primera página", "landing_path"],
                    ] as const
                  )
                    .filter(([, k]) => values[k])
                    .map(([l, k]) => (
                      <span key={k} style={{ display: "block" }}>
                        {l}: {String(values[k])}
                      </span>
                    ))}
                </dd>
              </>
            )}
            <dt>Recibido · Colombia</dt>
            <dd>
              {new Intl.DateTimeFormat("es-CO", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "America/Bogota",
              }).format(new Date(String(values.created_at)))}
            </dd>
            <dt>Consentimiento</dt>
            <dd>
              {values.consent ? "Aceptado" : "Sin aceptación"}
              {values.consent_at
                ? ` · ${new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" }).format(new Date(String(values.consent_at)))}`
                : ""}
              {values.privacy_version || values.consent_version
                ? ` · aviso v${String(values.privacy_version || values.consent_version)}`
                : ""}
            </dd>
          </dl>
          {values.message ? (
            <p style={{ whiteSpace: "pre-wrap" }}>{String(values.message)}</p>
          ) : null}
        </section>
      )}
      <AdminEditor
        resource={resource}
        id={id}
        values={values}
        sponsors={sponsors ?? []}
      />
    </>
  );
}
