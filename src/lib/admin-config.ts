import type { IconName } from "@/components/icons";

export type Field = {
  name: string;
  label: string;
  type?: "text" | "textarea" | "checkbox" | "number" | "select" | "datetime";
  hint?: string;
  options?: string[];
  /** Nombre visible de cada opción; el valor guardado sigue siendo la clave. */
  optionLabels?: Record<string, string>;
  required?: boolean;
  /** Límite que se muestra como contador mientras se escribe. */
  max?: number;
  placeholder?: string;
  /** Inicia un bloque del formulario con este título. */
  group?: string;
};

export type ResourceGroup = "Sitio web" | "Comercial" | "Canal" | "Configuración";

type Resource = {
  label: string;
  singular: string;
  fields: Field[];
  create: boolean;
  fixedId?: string;
  description: string;
  group: ResourceGroup;
  icon: IconName;
  /** Columna de orden para el listado (si no, se usa nombre o título). */
  orderBy?: string;
};

const published: Field = {
  name: "published",
  label: "Publicado (visible en el sitio)",
  type: "checkbox",
  group: "Publicación",
};
const order: Field = {
  name: "sort_order",
  label: "Orden de visualización",
  type: "number",
  hint: "Los números menores aparecen primero. Deja espacios (10, 20, 30) para poder intercalar después.",
};
const name: Field = { name: "name", label: "Nombre", required: true };
const description: Field = {
  name: "description",
  label: "Descripción",
  type: "textarea",
  required: true,
};
const image: Field = {
  name: "image_url",
  label: "Imagen",
  hint: "Elígela de Multimedia. Solo se aceptan imágenes de esa biblioteca.",
};
const link: Field = {
  name: "link_url",
  label: "Enlace de destino (HTTPS)",
  required: true,
  placeholder: "https://",
  hint: "Página a la que llega quien hace clic, por ejemplo la web o el WhatsApp de la marca.",
};
const authorized: Field = {
  name: "authorized",
  label: "Confirmo autorización para publicar esta marca y su material",
  type: "checkbox",
  group: "Publicación",
};

export const sectionLabels: Record<string, string> = {
  hero: "Portada principal",
  intro: "Conoce el canal",
  services: "Servicios en la portada",
  preview: "Televisión en línea",
  benefits: "Espacios para tu marca",
  sponsors: "Patrocinadores",
  contact: "Hablemos de tu idea (formulario)",
};

export const leadStatusLabels: Record<string, string> = {
  nuevo: "Nueva",
  contactado: "Contactada",
  "en-proceso": "En proceso",
  cerrado: "Cerrada",
};

/** Páginas públicas con encabezado y SEO editables (tabla pages). */
export const pageLabels: Record<string, { label: string; path: string }> = {
  inicio: { label: "Inicio", path: "/" },
  servicios: { label: "Servicios", path: "/servicios" },
  "en-vivo": { label: "En vivo", path: "/en-vivo" },
  contacto: { label: "Contacto", path: "/contacto" },
};

/**
 * En /servicios los planes se ubican según el comienzo de su nombre:
 * "Pauta …" va en Pauta en TV, "Plan …" en Planes de marketing (si dice MEDIO lleva "Recomendado")
 * y el resto en Producción y servicios.
 */
export function planPlacement(planName: string) {
  if (/^pauta\b/i.test(planName)) return { area: "Pauta en TV", recommended: false };
  if (/^plan\s/i.test(planName))
    return { area: "Planes de marketing", recommended: /medio/i.test(planName) };
  return { area: "Producción y servicios", recommended: false };
}

export const resources: Record<string, Resource> = {
  sections: {
    label: "Secciones de inicio",
    singular: "Sección",
    create: true,
    group: "Sitio web",
    icon: "home",
    orderBy: "sort_order",
    description:
      "Textos, imágenes y botones de cada bloque de la portada. Cada bloque existe una sola vez.",
    fields: [
      {
        name: "key",
        label: "Bloque de la portada",
        type: "select",
        options: ["hero", "intro", "services", "preview", "benefits", "sponsors", "contact"],
        optionLabels: sectionLabels,
        hint: "Define dónde se muestra este texto en la portada.",
      },
      { name: "title", label: "Título", required: true, max: 180, group: "Texto" },
      { name: "body", label: "Texto", type: "textarea", max: 4000 },
      {
        name: "items",
        label: "Puntos destacados (uno por línea)",
        type: "textarea",
        hint: "En la portada principal salen como puntos breves bajo el texto; en Espacios para tu marca, como lista numerada. Déjalo vacío para ocultarlos.",
      },
      {
        name: "image_url",
        label: "Imagen del bloque (opcional)",
        hint: "Se usa en Portada principal, Conoce el canal, Televisión en línea y Espacios para tu marca. Foto horizontal de al menos 1600 × 1000 px.",
        group: "Imagen",
      },
      {
        name: "image_alt",
        label: "Descripción de la imagen",
        hint: "Qué se ve en la imagen, en una frase. Si la dejas vacía se usa el título.",
        max: 200,
      },
      { name: "button_label", label: "Texto del botón", group: "Botón", max: 80 },
      {
        name: "button_url",
        label: "Enlace del botón",
        placeholder: "/servicios",
        hint: "Ruta del sitio como /servicios o /contacto, o un enlace que empiece por https://.",
      },
      { ...order, group: "Publicación" },
      { ...published, group: undefined },
    ],
  },
  pages: {
    label: "Páginas y SEO",
    singular: "Página",
    create: false,
    group: "Sitio web",
    icon: "seo",
    description:
      "Encabezado corto de cada página y lo que sale en Google y en la pestaña del navegador. El encabezado de Inicio se edita en Secciones de inicio.",
    fields: [
      {
        name: "heading",
        label: "Encabezado visible (H1)",
        hint: "Título corto que se ve arriba de la página. Déjalo vacío para usar el predeterminado.",
        max: 180,
        group: "Encabezado de la página",
      },
      {
        name: "introduction",
        label: "Frase bajo el encabezado",
        type: "textarea",
        hint: "Una o dos frases cortas: el encabezado ahora es compacto para que el contenido se vea de inmediato.",
        max: 1000,
      },
      {
        name: "title",
        label: "Título en Google y en la pestaña",
        required: true,
        max: 100,
        hint: "Ideal entre 50 y 60 caracteres. Incluir Chiquinquirá o Boyacá ayuda en búsquedas locales.",
        group: "Google y redes sociales",
      },
      {
        name: "description",
        label: "Descripción en Google",
        type: "textarea",
        required: true,
        max: 200,
        hint: "Ideal entre 120 y 160 caracteres. Explica qué encuentra la persona al entrar.",
      },
    ],
  },
  posts: {
    label: "Noticias y blog",
    singular: "Noticia",
    create: true,
    group: "Sitio web",
    icon: "news",
    description:
      "Artículos con foto para la portada y la página /noticias. Solo se ven los publicados cuya fecha ya llegó.",
    fields: [
      {
        name: "title",
        label: "Título",
        required: true,
        max: 160,
        hint: "Claro y concreto, idealmente menos de 80 caracteres.",
        group: "Contenido",
      },
      {
        name: "excerpt",
        label: "Resumen",
        type: "textarea",
        max: 300,
        hint: "Una o dos frases. Aparece en la portada, en /noticias y al compartir en redes.",
      },
      {
        name: "body",
        label: "Texto del artículo",
        type: "textarea",
        max: 20000,
        hint: "Deja una línea en blanco entre párrafos. Para un subtítulo, empieza la línea con ## (por ejemplo: ## Lo que debes saber).",
      },
      {
        name: "image_url",
        label: "Foto principal",
        hint: "Obligatoria para publicar. Foto horizontal propia o con permiso, de al menos 1200 × 675 px.",
        group: "Foto",
      },
      {
        name: "image_alt",
        label: "Descripción de la foto",
        max: 200,
        hint: "Qué se ve en la foto, en una frase. Ayuda a personas con lector de pantalla y a Google.",
      },
      {
        name: "category",
        label: "Categoría",
        type: "select",
        options: ["Noticias", "Comunidad", "Eventos", "Marcas", "Programación"],
        group: "Detalles",
      },
      { name: "author", label: "Autor (opcional)", max: 80 },
      {
        name: "slug",
        label: "Dirección web (opcional)",
        max: 90,
        placeholder: "se-genera-sola-con-el-titulo",
        hint: "Se genera sola a partir del título. Si la cambias después de publicar, el enlace anterior deja de funcionar.",
      },
      {
        name: "published_at",
        label: "Fecha de publicación · hora de Colombia",
        type: "datetime",
        required: true,
        hint: "Si eliges una fecha futura, el artículo aparece solo cuando llegue.",
        group: "Publicación",
      },
      {
        name: "featured",
        label: "Destacar en la portada (la más reciente destacada sale en grande)",
        type: "checkbox",
      },
      { ...published, group: undefined },
    ],
  },
  services: {
    label: "Servicios y productos",
    singular: "Servicio",
    create: true,
    group: "Comercial",
    icon: "package",
    orderBy: "sort_order",
    description:
      "Catálogo de Producción y servicios en /servicios. Publica solo ofertas confirmadas; los borradores no se ven.",
    fields: [
      { ...name, max: 180 },
      { ...description, max: 4000 },
      {
        name: "category",
        label: "Categoría",
        required: true,
        hint: "Los servicios se agrupan por categoría en un desplegable. Escribe la categoría igual en todos los que van juntos.",
      },
      { ...image, label: "Imagen (opcional)", hint: "Foto horizontal de al menos 1200 × 750 px, elegida de Multimedia." },
      {
        name: "cta_label",
        label: "Texto del botón de solicitud",
        required: true,
        max: 80,
      },
      { ...order, group: "Publicación" },
      { ...published, group: undefined },
    ],
  },
  plans: {
    label: "Planes y pauta",
    singular: "Plan",
    create: true,
    group: "Comercial",
    icon: "listDetails",
    orderBy: "sort_order",
    description:
      "El nombre decide dónde aparece en /servicios: \"Pauta …\" en Pauta en TV, \"Plan …\" en Planes de marketing y los demás en Producción y servicios.",
    fields: [
      {
        ...name,
        max: 180,
        hint: "Empieza con \"Pauta\" para que salga en Pauta en TV, o con \"Plan\" para Planes de marketing. Un plan con MEDIO en el nombre lleva la etiqueta Recomendado.",
      },
      { ...description, max: 4000 },
      {
        name: "features",
        label: "Características (una por línea)",
        type: "textarea",
        hint: "En los planes se ven las primeras 5 y el resto en \"Ver todo lo incluido\". En la pauta, cada línea es una opción de salidas diarias (por ejemplo: 20 salidas diarias de 30 s).",
      },
      { name: "benefits", label: "Beneficios", type: "textarea" },
      {
        name: "price_cop",
        label: "Precio en COP (opcional)",
        type: "number",
        hint: "Solo el número, sin puntos ni signo (por ejemplo 350000). Déjalo vacío si no quieres mostrar precio.",
        group: "Precio",
      },
      {
        name: "period",
        label: "Periodicidad",
        placeholder: "por mes",
        hint: "Ejemplo: por mes. Déjalo vacío si no aplica.",
      },
      { ...order, group: "Publicación" },
      { ...published, group: undefined },
    ],
  },
  sponsors: {
    label: "Patrocinadores",
    singular: "Patrocinador",
    create: true,
    group: "Comercial",
    icon: "award",
    orderBy: "sort_order",
    description:
      "En el sitio cada patrocinador se ve solo con su logo. Para publicarlo, confirma también la autorización de la marca.",
    fields: [
      {
        ...name,
        max: 180,
        hint: "No se muestra como texto: se usa como descripción del logo para Google y lectores de pantalla.",
      },
      {
        ...image,
        label: "Logo del patrocinador",
        required: true,
        hint: "PNG o WebP con fondo transparente, horizontal, de unos 480 × 200 px. En el sitio ocupa un espacio de 240 × 100 px.",
        group: "Logo",
      },
      { ...link, group: "Enlace" },
      {
        ...description,
        required: false,
        label: "Notas internas (opcional)",
        hint: "No se muestra en el sitio. Sirve para recordar qué contrató la marca o datos de contacto.",
      },
      authorized,
      order,
      published,
    ],
  },
  campaigns: {
    label: "Campañas publicitarias",
    singular: "Campaña",
    create: true,
    group: "Comercial",
    icon: "ad",
    orderBy: "priority",
    description:
      "Anuncios bajo el reproductor de En vivo. Solo se muestran si están publicados, autorizados y dentro de sus fechas.",
    fields: [
      { ...name, max: 180 },
      { ...description, required: false, label: "Texto del anuncio (opcional)" },
      {
        name: "sponsor_id",
        label: "Patrocinador asociado (opcional)",
        type: "select",
        hint: "Si se asocia, el patrocinador también debe estar publicado y autorizado.",
      },
      {
        ...image,
        label: "Pieza gráfica",
        required: true,
        hint: "Principal y grilla: imagen horizontal de 1200 × 750 px. Banner: franja ancha de 1600 × 400 px.",
        group: "Anuncio",
      },
      link,
      {
        name: "position",
        label: "Ubicación",
        type: "select",
        options: ["principal", "grid", "banner"],
        optionLabels: {
          principal: "Principal (grande, bajo el reproductor)",
          grid: "Grilla (tarjetas)",
          banner: "Banner (franja ancha)",
        },
      },
      {
        name: "starts_at",
        label: "Inicio · hora de Colombia",
        type: "datetime",
        required: true,
        group: "Vigencia",
      },
      {
        name: "ends_at",
        label: "Fin · hora de Colombia",
        type: "datetime",
        required: true,
      },
      {
        name: "priority",
        label: "Prioridad",
        type: "number",
        hint: "Los números mayores aparecen primero.",
      },
      authorized,
      published,
    ],
  },
  leads: {
    label: "Solicitudes comerciales",
    singular: "Solicitud",
    create: false,
    group: "Comercial",
    icon: "inbox",
    description:
      "Mensajes del formulario del sitio. Información privada: cambia el estado según el avance de la conversación.",
    fields: [
      {
        name: "status",
        label: "Estado comercial",
        type: "select",
        options: ["nuevo", "contactado", "en-proceso", "cerrado"],
        optionLabels: leadStatusLabels,
      },
    ],
  },
  stream_config: {
    label: "Señal en vivo",
    singular: "Señal",
    create: false,
    fixedId: "main",
    group: "Canal",
    icon: "broadcast",
    description:
      "Fuente del reproductor de /en-vivo. La señal HLS debe servirse por HTTPS y permitir CORS desde sumercetv.com.",
    fields: [
      { name: "title", label: "Título de la señal", required: true, max: 180 },
      {
        name: "source_type",
        label: "Tipo de fuente",
        type: "select",
        options: ["hls", "embed"],
        optionLabels: {
          hls: "HLS (.m3u8): señal propia del canal",
          embed: "Insertado de YouTube o Vimeo",
        },
        group: "Fuente",
      },
      {
        name: "source_url",
        label: "Dirección de la señal",
        placeholder: "https://…/index.m3u8",
        hint: "HLS: la dirección .m3u8 con https. YouTube: https://www.youtube-nocookie.com/embed/ID. Vimeo: https://player.vimeo.com/video/ID.",
      },
      {
        name: "poster_url",
        label: "Imagen de portada del reproductor",
        hint: "Se ve antes de reproducir o si la señal no responde. Horizontal 16:9, de al menos 1280 × 720 px.",
        group: "Portada",
      },
      {
        name: "enabled",
        label: "Habilitar fuente (no garantiza que la señal esté al aire)",
        type: "checkbox",
        group: "Publicación",
      },
      { ...published, group: undefined },
    ],
  },
  site_settings: {
    label: "Ajustes generales",
    singular: "Configuración",
    create: false,
    fixedId: "general",
    group: "Configuración",
    icon: "settings",
    description:
      "Datos de contacto, textos legales y bloque de Fundadores. Completa solo datos oficiales.",
    fields: [
      {
        name: "institutional",
        label: "Presentación institucional",
        type: "textarea",
        required: true,
        group: "Presentación",
      },
      {
        name: "institutional_ready",
        label: "Presentación institucional aprobada",
        type: "checkbox",
      },
      {
        name: "facebook",
        label: "Facebook oficial (HTTPS)",
        placeholder: "https://www.facebook.com/…",
        group: "Contacto y redes",
      },
      { name: "email", label: "Correo comercial" },
      { name: "phone", label: "Teléfono visible" },
      {
        name: "whatsapp",
        label: "WhatsApp",
        placeholder: "573001234567",
        hint: "57 seguido de 10 dígitos, sin espacios. Si lo dejas vacío no sale el botón de WhatsApp en el sitio.",
      },
      {
        name: "privacy",
        label: "Resumen del aviso de datos (uso interno)",
        type: "textarea",
        required: true,
        hint: "No se muestra en el sitio. La política completa está en /privacidad y toma la razón social, el NIT y la dirección de src/config/site.ts.",
        group: "Formulario de contacto",
      },
      {
        name: "privacy_ready",
        label: "Política aprobada: el formulario recibe solicitudes",
        type: "checkbox",
      },
      {
        name: "founders_enabled",
        label: "Mostrar bloque Patrocinadores Fundadores en /servicios",
        type: "checkbox",
        group: "Patrocinadores Fundadores",
      },
      {
        name: "founders_total",
        label: "Cupos de fundadores (total)",
        type: "number",
        hint: "Puedes ampliarlo cuando quieras. El bloque se oculta solo cuando no quedan cupos.",
      },
      {
        name: "founders_taken",
        label: "Cupos ya tomados",
        type: "number",
        hint: "Al público se le muestra: Quedan (total − tomados) cupos.",
      },
      {
        name: "founders_benefit",
        label: "Beneficio del fundador",
        hint: "Ejemplo: Tarifa congelada 12 meses. Publica solo beneficios aprobados.",
      },
    ],
  },
};

export const resourceGroups: ResourceGroup[] = ["Sitio web", "Comercial", "Canal", "Configuración"];

export const deletable = ["sections", "services", "plans", "sponsors", "campaigns", "posts", "leads"];

/** Dirección pública de un registro, para el botón "Ver en el sitio". */
export function publicPath(resource: string, values: Record<string, unknown>, id: string) {
  if (resource === "pages") return pageLabels[id]?.path ?? "/";
  if (resource === "posts")
    return typeof values.slug === "string" && values.slug ? `/noticias/${values.slug}` : "/noticias";
  if (resource === "sections") return "/";
  if (resource === "services" || resource === "plans") return "/servicios";
  if (resource === "sponsors" || resource === "campaigns" || resource === "stream_config") return "/en-vivo";
  if (resource === "site_settings") return "/contacto";
  return undefined;
}

const feminine = new Set(["Sección", "Página", "Noticia", "Campaña", "Solicitud", "Señal", "Configuración"]);
/** "Nuevo servicio", "Nueva noticia". */
export function newLabel(singular: string) {
  return `${feminine.has(singular) ? "Nueva" : "Nuevo"} ${singular.toLowerCase()}`;
}
