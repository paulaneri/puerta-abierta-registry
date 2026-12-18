// ─── Novedades de la plataforma ──────────────────────────────────────────────
// Mensajes temporales que se muestran en la Home la primera vez que una
// persona entra después de una actualización de la plataforma.
// Agregá una entrada nueva arriba de todo cada vez que se publique un cambio.
// Solo cambios de la plataforma (funcionalidades), nunca contenidos.
// ─────────────────────────────────────────────────────────────────────────────

import { supabase } from "@/integrations/supabase/client";

export interface Novedad {
  id: string;      // identificador único y estable
  fecha: string;   // ISO date (aaaa-mm-dd)
  mensaje: string; // texto que se muestra
}

export const NOVEDADES: Novedad[] = [
  {
    id: "2026-12-18-preparacion-base-propia",
    fecha: "2026-12-18",
    mensaje: "Preparamos una actualización específica para el servidor propio. La conexión y el traslado de registros deben completarse en el hosting antes de utilizarla.",
  },
  {
    id: "2026-12-18-cambio-password-servidor-propio",
    fecha: "2026-12-18",
    mensaje: "Cambiar la contraseña de una persona desde Administración ahora funciona también con tu propia base de datos, sin depender de Supabase.",
  },
  {
    id: "2026-12-02-asignacion-manual-verificada",
    fecha: "2026-12-02",
    mensaje: "Al cambiar una persona en Roles de Reuniones, la aplicación comprueba que el cambio haya quedado guardado; si no se pudo, aparece un cartel con el motivo.",
  },
  {
    id: "2026-12-02-asignacion-manual-reuniones",
    fecha: "2026-12-02",
    mensaje: "En Roles de Reuniones, las personas que asignes manualmente ahora quedan guardadas y no son reemplazadas por la rotación automática.",
  },
  {
    id: "2026-11-16-bloqueo-sesion",
    fecha: "2026-11-16",
    mensaje: "Corregimos el bloqueo de sesión que podía mostrar un error al entrar; si la sesión no se puede verificar, ahora el aviso explica qué hacer.",
  },
  {
    id: "2026-10-29-instalar-app",
    fecha: "2026-10-29",
    mensaje:
      "Ahora podés instalar la aplicación en tu celular o computadora: tocá \"Instalar app\" en la barra de arriba.",
  },
  {
    id: "2026-10-20-avisos-error",
    fecha: "2026-10-20",
    mensaje:
      "Si algo falla al guardar, aparece un cartel que explica el motivo (sesión vencida, sin conexión, falta un dato, etc.).",
  },
  {
    id: "2026-10-15-coordinadoras",
    fecha: "2026-10-15",
    mensaje:
      "Las coordinadoras pueden editar, archivar y borrar registros propios y de otras usuarias.",
  },
  {
    id: "2026-10-10-rotacion-roles",
    fecha: "2026-10-10",
    mensaje:
      "Desde octubre los roles de reuniones rotan de forma justa: nadie tiene rol dos semanas seguidas y todas pasan por los tres roles.",
  },
  {
    id: "2026-10-05-galeria",
    fecha: "2026-10-05",
    mensaje:
      "En la Galería cada álbum muestra cuántas fotos tiene y cuándo se agregaron fotos nuevas.",
  },
  {
    id: "2026-09-15-mapa-trabajo-campo",
    fecha: "2026-09-15",
    mensaje:
      "Trabajo de Campo ahora tiene mapa: marcá dónde se encontró a cada mujer y mirá el recorrido de cada salida o todos juntos en la pestaña Mapa.",
  },
  {
    id: "2026-09-10-responsive",
    fecha: "2026-09-10",
    mensaje:
      "La aplicación se ve y se usa mejor desde el celular y la tablet.",
  },
  {
    id: "2026-09-05-contrasenas-perfil",
    fecha: "2026-09-05",
    mensaje:
      "En Administración la columna ahora se llama Perfil y se puede crear o cambiar la contraseña de cada usuaria.",
  },
  {
    id: "2026-09-01-comentarios-reuniones",
    fecha: "2026-09-01",
    mensaje:
      "En Roles de Reuniones podés dejar un comentario en cada reunión y se incluye en la imagen del mes.",
  },
  {
    id: "2026-08-25-ficha-pdf",
    fecha: "2026-08-25",
    mensaje:
      "Desde la ficha de cada participante podés descargar un PDF con toda su información.",
  },
  {
    id: "2026-08-11-novedades",
    fecha: "2026-08-11",
    mensaje:
      "¡Bienvenida! Ahora la Home te avisa con mensajes como este cada vez que se agrega algo nuevo a la plataforma.",
  },
  {
    id: "2026-08-05-favicon-compartir",
    fecha: "2026-08-05",
    mensaje:
      "Al compartir el enlace de la aplicación ya se ve el logo de Puerta Abierta Recreando.",
  },
  {
    id: "2026-07-20-sensibilizacion",
    fecha: "2026-07-20",
    mensaje:
      "Se agregó el tipo de evento Sensibilización en el Calendario y ya se contabiliza en Estadísticas.",
  },
  {
    id: "2026-07-10-hijos-a-cargo",
    fecha: "2026-07-10",
    mensaje:
      "Al editar una participante podés cargar el detalle de hijos a cargo (nombre, fecha de nacimiento con edad calculada y CUIL).",
  },
];

const VISTAS_KEY = "pa_novedades_vistas";
const META_KEY = "novedades_vistas";

const claveLocal = (userId?: string | null) =>
  userId ? `${VISTAS_KEY}_${userId}` : VISTAS_KEY;

const leerLocal = (userId?: string | null): string[] => {
  try {
    const raw = localStorage.getItem(claveLocal(userId));
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
};

const guardarLocal = (ids: string[], userId?: string | null) => {
  try {
    localStorage.setItem(claveLocal(userId), JSON.stringify(ids));
  } catch {
    /* almacenamiento no disponible */
  }
};

/** @deprecated usar getNovedadesPendientes (async) */
export const getNovedadesVistas = (): string[] => leerLocal();

/**
 * Novedades que esta persona todavía no vio.
 * El registro se guarda en el perfil del usuario (metadata de Supabase), de
 * modo que persiste entre sesiones, dispositivos y navegadores.
 */
export const getNovedadesPendientes = async (): Promise<Novedad[]> => {
  let userId: string | null = null;
  let vistas: string[] = [];

  try {
    const { data } = await supabase.auth.getUser();
    userId = data.user?.id ?? null;
    const meta = data.user?.user_metadata?.[META_KEY];
    if (Array.isArray(meta)) vistas = meta as string[];
  } catch {
    /* sin sesión: se usa solo el almacenamiento local */
  }

  const locales = leerLocal(userId);
  const todas = new Set([...vistas, ...locales, ...leerLocal()]);

  return NOVEDADES.filter((n) => !todas.has(n.id));
};

/** Marca novedades como vistas para que no vuelvan a aparecer */
export const marcarNovedadesVistas = async (ids: string[]) => {
  if (!ids.length) return;

  let userId: string | null = null;
  let previas: string[] = [];

  try {
    const { data } = await supabase.auth.getUser();
    userId = data.user?.id ?? null;
    const meta = data.user?.user_metadata?.[META_KEY];
    if (Array.isArray(meta)) previas = meta as string[];
  } catch {
    /* sin sesión */
  }

  const todas = [...new Set([...previas, ...leerLocal(userId), ...ids])];
  guardarLocal(todas, userId);

  if (userId) {
    try {
      await supabase.auth.updateUser({ data: { [META_KEY]: todas } });
    } catch {
      /* si falla, queda al menos el registro local */
    }
  }
};
