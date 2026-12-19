"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useState } from "react";
import type { Media } from "@/lib/types";
import { isPublicMedia } from "@/lib/links";
import { Icon } from "./icons";

const MediaEditor = dynamic(() => import("./media-editor"), {
  ssr: false,
  loading: () => <p role="status">Abriendo editor…</p>,
});

export function ImageField({
  name,
  label,
  hint,
  initialValue,
  required,
  logo = false,
  onChange,
}: {
  name: string;
  label: string;
  hint?: string;
  initialValue: string;
  required?: boolean;
  /** Muestra la vista previa sobre fondo cuadriculado, como un logo transparente. */
  logo?: boolean;
  onChange?: () => void;
}) {
  const [value, setValueState] = useState(initialValue);
  const [media, setMedia] = useState<Media[] | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<Media | null>(null);
  const selected = media?.find((m) => m.url === value);
  function setValue(v: string) {
    setValueState(v);
    // Deja que el formulario lea el nuevo valor después de pintar.
    requestAnimationFrame(() => onChange?.());
  }
  async function load() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/media", { cache: "no-store" });
      if (response.redirected || !response.ok || !response.headers.get("content-type")?.includes("application/json"))
        throw new Error();
      const data = await response.json();
      setMedia(data.media);
      setOpen(true);
      if (!data.media.length) setMessage("La biblioteca está vacía. Sube una imagen en Multimedia.");
    } catch {
      setMessage("No se pudo abrir la biblioteca. Comprueba tu conexión y tu sesión.");
    } finally {
      setBusy(false);
    }
  }
  const valid = value && isPublicMedia(value);
  return (
    <div className="field image-field">
      <label htmlFor={name}>
        {label}
        {required ? <span className="required"> *</span> : ""}
      </label>
      <div className="image-field-row">
        <div className={`image-field-preview${logo ? " image-field-logo" : ""}`}>
          {valid ? (
            <Image src={value} width={320} height={180} alt="Imagen seleccionada" sizes="320px" />
          ) : (
            <span>
              <Icon name="photo" size={28} />
              {value ? "Esta dirección no es de la biblioteca" : "Sin imagen"}
            </span>
          )}
        </div>
        <div className="image-field-actions">
          <button className="button button-blue" type="button" disabled={busy} onClick={open ? () => setOpen(false) : load}>
            {busy ? <span className="spinner" aria-hidden="true" /> : <Icon name="photo" size={18} />}
            {busy ? "Cargando…" : open ? "Cerrar biblioteca" : value ? "Cambiar imagen" : "Elegir de Multimedia"}
          </button>
          {selected && (
            <button className="button button-outline" type="button" onClick={() => setEditing(selected)}>
              <Icon name="pencil" size={18} />
              Recortar o ajustar
            </button>
          )}
          {!required && value && (
            <button
              type="button"
              className="text-link"
              onClick={() => {
                setValue("");
                setMessage("Imagen retirada. Guarda los cambios para aplicarlo.");
              }}
            >
              Quitar imagen
            </button>
          )}
          <a href="/admin/media" target="_blank" rel="noopener noreferrer" className="text-link">
            Subir imágenes nuevas
            <Icon name="external" size={16} />
          </a>
        </div>
      </div>
      {open && media && media.length > 0 && (
        <div className="media-picker" role="listbox" aria-label="Imágenes de Multimedia">
          {media.map((m) => (
            <button
              type="button"
              key={m.id}
              role="option"
              aria-selected={m.url === value}
              className={`media-pick${logo ? " image-field-logo" : ""}`}
              onClick={() => {
                setValue(m.url);
                setOpen(false);
                setMessage("Imagen elegida. Guarda los cambios para publicarla.");
              }}
            >
              <Image src={m.url} alt="" width={160} height={100} sizes="160px" />
              <span>
                {m.name}
                <small>
                  {m.width} × {m.height}
                </small>
              </span>
            </button>
          ))}
        </div>
      )}
      <input
        id={name}
        name={name}
        className="image-field-url"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        required={required}
        maxLength={2048}
        aria-describedby={`${name}-hint`}
        placeholder="Dirección de la imagen (se llena al elegirla)"
      />
      <small id={`${name}-hint`}>{hint ?? "Usa imágenes de Multimedia. La imagen se publica al guardar."}</small>
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      {editing && (
        <MediaEditor
          source={editing}
          onClose={() => setEditing(null)}
          onSaved={(item) => {
            setMedia((items) => [item, ...(items ?? [])]);
            setValue(item.url);
            setEditing(null);
            setMessage("Copia editada elegida. Guarda los cambios para publicarla.");
          }}
        />
      )}
    </div>
  );
}
