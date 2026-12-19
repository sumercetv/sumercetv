"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { resources, deletable, pageLabels, type Field } from "@/lib/admin-config";
import { isPublicMedia } from "@/lib/links";
import { ImageField } from "./image-field";
import { Icon } from "./icons";
import { saveRecord, deleteRecord, type SaveState } from "@/app/admin/actions";

const initial: SaveState = { error: "", success: "" };

function slugPreview(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/** Agrupa los campos en bloques según la propiedad group del primer campo de cada bloque. */
function blocks(fields: Field[]) {
  const out: { title?: string; fields: Field[] }[] = [];
  for (const f of fields) {
    if (!out.length || f.group) out.push({ title: f.group, fields: [] });
    out[out.length - 1].fields.push(f);
  }
  return out;
}

function SeoPreview({ id, title, description }: { id: string; title: string; description: string }) {
  const path = pageLabels[id]?.path ?? "/";
  return (
    <aside className="admin-preview seo-preview" aria-label="Vista previa en Google">
      <span className="admin-preview-label">Así se vería en Google</span>
      <span className="seo-url">sumercetv.com{path === "/" ? "" : ` › ${path.slice(1)}`}</span>
      <strong>{title || "Título de la página"}</strong>
      <p>{description || "Descripción de la página."}</p>
    </aside>
  );
}

function NewsPreview({ values }: { values: Record<string, string> }) {
  const slug = slugPreview(values.slug || values.title || "");
  const img = values.image_url && isPublicMedia(values.image_url) ? values.image_url : "";
  return (
    <aside className="admin-preview news-preview" aria-label="Vista previa de la noticia">
      <span className="admin-preview-label">Así se verá la tarjeta</span>
      <div className="news-preview-card">
        <div className="news-preview-image">
          {img ? (
            <Image src={img} alt="" fill sizes="(max-width:700px) 100vw, 320px" />
          ) : (
            <span>
              <Icon name="photo" size={28} />
              Sin foto principal
            </span>
          )}
        </div>
        <div className="news-preview-copy">
          <span className="eyebrow">{values.category || "Noticias"}</span>
          <strong>{values.title || "Título de la noticia"}</strong>
          <p>{values.excerpt || "El resumen aparece aquí."}</p>
        </div>
      </div>
      <span className="seo-url">sumercetv.com/noticias/{slug || "…"}</span>
    </aside>
  );
}

export function AdminEditor({
  resource,
  id,
  values,
  sponsors = [],
}: {
  resource: string;
  id: string;
  values: Record<string, unknown>;
  sponsors?: { id: string; name: string }[];
}) {
  const config = resources[resource];
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, save, busy] = useActionState(saveRecord.bind(null, resource, id), initial);
  const [deleted, remove, deleting] = useActionState(deleteRecord.bind(null, resource, id), initial);
  function value(name: string) {
    const v = values[name];
    if (Array.isArray(v)) return v.join("\n");
    if (typeof v === "string" || typeof v === "number") return String(v);
    return "";
  }
  const [live, setLive] = useState<Record<string, string>>(() =>
    Object.fromEntries(config.fields.map((f) => [f.name, value(f.name)])),
  );
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (state.id && id === "new") router.replace(`/admin/${resource}/${state.id}`);
  }, [state.id, id, resource, router]);
  useEffect(() => {
    if (deleted.success) router.replace(`/admin/${resource}`);
  }, [deleted.success, resource, router]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function readForm() {
    const form = formRef.current;
    if (!form) return;
    const data = new FormData(form);
    setLive(Object.fromEntries(config.fields.map((f) => [f.name, String(data.get(f.name) ?? "")])));
    setDirty(true);
  }

  function renderField(f: Field) {
    const v = value(f.name);
    if (f.name === "image_url" || f.name === "poster_url")
      return (
        <ImageField
          key={f.name}
          name={f.name}
          label={f.label}
          hint={f.hint}
          initialValue={v}
          required={f.required}
          logo={resource === "sponsors"}
          onChange={readForm}
        />
      );
    if (f.type === "checkbox")
      return (
        <label className="check-field switch-field" key={f.name}>
          <input type="checkbox" role="switch" name={f.name} defaultChecked={values[f.name] === true} />
          <span>
            {f.label}
            {f.hint && <small>{f.hint}</small>}
          </span>
        </label>
      );
    const datetime =
      f.type === "datetime" && v ? new Date(Date.parse(v) - 5 * 3600000).toISOString().slice(0, 16) : v;
    const max =
      f.max ?? (f.name === "privacy" ? 12000 : f.type === "textarea" ? 4000 : f.type === "text" || !f.type ? 2048 : undefined);
    const length = (live[f.name] ?? "").length;
    return (
      <div className="field" key={f.name}>
        <label htmlFor={f.name}>
          {f.label}
          {f.required ? <span className="required"> *</span> : ""}
        </label>
        {f.type === "textarea" ? (
          <textarea
            id={f.name}
            name={f.name}
            defaultValue={v}
            required={f.required}
            maxLength={max}
            placeholder={f.placeholder}
            className={f.name === "body" && resource === "posts" ? "textarea-tall" : undefined}
          />
        ) : f.type === "select" ? (
          <select id={f.name} name={f.name} defaultValue={v || f.options?.[0] || ""}>
            {f.name === "sponsor_id" ? (
              <>
                <option value="">Sin asociación</option>
                {sponsors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </>
            ) : (
              f.options?.map((o) => (
                <option key={o} value={o}>
                  {f.optionLabels?.[o] ?? o}
                </option>
              ))
            )}
          </select>
        ) : (
          <input
            id={f.name}
            name={f.name}
            type={f.type === "datetime" ? "datetime-local" : f.type === "number" ? "number" : "text"}
            defaultValue={datetime}
            required={f.required}
            maxLength={f.type === "number" || f.type === "datetime" ? undefined : max}
            placeholder={f.placeholder}
            step={f.type === "number" ? 1 : undefined}
            min={f.type === "number" && f.name !== "priority" ? 0 : undefined}
            inputMode={f.type === "number" ? "numeric" : undefined}
          />
        )}
        {(f.hint || f.max) && (
          <span className="field-foot">
            {f.hint ? <small>{f.hint}</small> : <span />}
            {f.max && (
              <small className={`counter${length > f.max * 0.9 ? " counter-near" : ""}`} aria-live="polite">
                {length}/{f.max}
              </small>
            )}
          </span>
        )}
      </div>
    );
  }

  const labels = Object.fromEntries(config.fields.map((f) => [f.name, f.label]));
  const errors = state.error
    ? state.error.split(" · ").map((e) => {
        const [key, ...rest] = e.split(": ");
        return rest.length && labels[key] ? `${labels[key]}: ${rest.join(": ")}` : e;
      })
    : [];

  return (
    <div className={`admin-form${resource === "pages" || resource === "posts" ? " admin-form-preview" : ""}`}>
      <form action={save} ref={formRef} onInput={readForm} onChange={readForm}>
        {blocks(config.fields).map((b, i) => (
          <fieldset className="admin-fieldset" key={b.title ?? i}>
            {b.title && <legend>{b.title}</legend>}
            {b.fields.map(renderField)}
          </fieldset>
        ))}
        <div className="save-bar">
          <div className="save-bar-status" aria-live="polite">
            {errors.length > 0 ? (
              <div className="notice" role="alert">
                <strong>No se guardó. Revisa:</strong>
                <ul>
                  {errors.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </div>
            ) : state.success && !dirty ? (
              <p className="save-ok" role="status">
                <Icon name="circleCheck" size={18} /> {state.success}
              </p>
            ) : dirty ? (
              <p className="save-dirty">Tienes cambios sin guardar.</p>
            ) : (
              <p className="save-dirty">Sin cambios.</p>
            )}
          </div>
          <button className="button button-yellow" disabled={busy} onClick={() => setDirty(false)}>
            {busy && <span className="spinner" aria-hidden="true" />}
            {busy ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
      </form>
      {resource === "pages" && <SeoPreview id={id} title={live.title ?? ""} description={live.description ?? ""} />}
      {resource === "posts" && <NewsPreview values={live} />}
      {id !== "new" && deletable.includes(resource) && (
        <details className="danger-zone">
          <summary>Eliminar este registro</summary>
          <p className="form-hint">
            La eliminación es permanente. Si solo quieres ocultarlo, desmarca &quot;Publicado&quot; y guarda. Para
            eliminar, escribe ELIMINAR.
          </p>
          <form action={remove}>
            <div className="field">
              <label htmlFor="confirm">Confirmación</label>
              <input name="confirm" id="confirm" required pattern="ELIMINAR" autoComplete="off" />
            </div>
            <button className="button button-outline" disabled={deleting}>
              Eliminar definitivamente
            </button>
            {deleted.error && (
              <p className="notice" role="alert">
                {deleted.error}
              </p>
            )}
          </form>
        </details>
      )}
    </div>
  );
}
