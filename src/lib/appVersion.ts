// ─── App Version System ───────────────────────────────────────────────────────
// Add a new entry to VERSIONS every time a meaningful update is released.
// Each version can optionally include a `migrate` function that runs once
// when the user "applies" the update from the Admin panel.
// ─────────────────────────────────────────────────────────────────────────────

import { supabase } from "@/integrations/supabase/client";

export interface AppVersion {
  version: string;               // semver string, e.g. "1.2.0"
  date: string;                  // ISO date string
  title: string;                 // Short title shown in the UI
  description: string;           // What changed in this release
  type: "major" | "minor" | "patch" | "hotfix";
  changes: string[];             // Bullet list of changes
  migrate?: () => Promise<{ success: boolean; message: string }>;
}

// ─── Version registry ────────────────────────────────────────────────────────
// IMPORTANT: Always append at the end. Never reorder or remove entries.
export const VERSIONS: AppVersion[] = [
  {
    version: "1.0.0",
    date: "2025-01-01",
    title: "Lanzamiento inicial",
    description: "Primera versión estable del sistema de gestión.",
    type: "major",
    changes: [
      "Módulo de mujeres y registro de acompañamientos",
      "Módulo de equipo de trabajo",
      "Módulo de gastos con etiquetas",
      "Módulo de centro de día",
      "Módulo de trabajo de campo",
      "Calendario y eventos",
      "Reuniones semanales",
      "Galería de fotos",
      "Panel de administración",
    ],
  },
  {
    version: "1.1.0",
    date: "2025-06-01",
    title: "Mejoras de gestión y catálogos",
    description: "Incorporación de catálogos configurables y mejoras de UI.",
    type: "minor",
    changes: [
      "Catálogo de lugares para trabajo de campo",
      "Catálogo de cargos profesionales",
      "Catálogo de nacionalidades",
      "Búsqueda predictiva de lugares",
      "Selector multiselección de etiquetas en gastos",
    ],
  },
  {
    version: "1.2.0",
    date: "2025-10-01",
    title: "Exportación y portabilidad",
    description: "Sistema de backup y configuración para replicar la aplicación.",
    type: "minor",
    changes: [
      "Exportación de backup completo (SQL)",
      "Exportación de catálogos (SQL)",
      "Exportación de resumen de datos (JSON)",
      "Guía de despliegue (DEPLOYMENT.md)",
      "Asistente de configuración inicial (Setup Wizard)",
      "Panel de actualizaciones del sistema",
    ],
    migrate: async () => {
      // Example migration: verify the database-backup edge function exists
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;
        const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
        const url = `https://${projectId}.supabase.co/functions/v1/database-backup?mode=json_summary`;
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("La Edge Function aún no está desplegada");
        return { success: true, message: "Edge Function de backup verificada correctamente." };
      } catch (e) {
        return {
          success: false,
          message: `Atención: ${e instanceof Error ? e.message : "Error desconocido"}. Desplegá la función con: supabase functions deploy database-backup`,
        };
      }
    },
  },

  {
    version: "1.3.0",
    date: "2026-10-07",
    title: "Mapa de recorridos, rotación de roles y avisos de error",
    description: "Mapa de Trabajo de Campo, nueva rotación de roles de reuniones, permisos de coordinador y avisos de error claros.",
    type: "minor",
    changes: [
      "Mapa de recorridos en Trabajo de Campo con puntos por mujer y paradas",
      "Rotación de roles de reuniones desde octubre: sin repeticiones y reparto parejo",
      "Comentarios por reunión y exportación de imagen mensual",
      "Coordinador puede editar, archivar y borrar registros propios y ajenos",
      "PDF de la ficha completa de cada participante",
      "Hijos a cargo con nombre, fecha de nacimiento, CUIL y edad calculada",
      "Galería: conteo de fotos por álbum, quién agregó fotos y última carga",
      "Avisos de error con el motivo explicado en toda la aplicación",
      "Carteles de error visibles ante cualquier fallo inesperado",
      "Cambio de contraseña de usuarias desde Administración",
      "Tipo de evento Sensibilización con estadísticas",
      "Versión de la aplicación visible en el Panel de Administración",
    ],
  },

  {
    version: "1.4.0",
    date: "2026-10-29",
    title: "Aplicación instalable en celular y computadora",
    description: "La aplicación se puede instalar con su propio ícono en celulares y computadoras.",
    type: "minor",
    changes: [
      "Botón \"Instalar app\" en la barra superior",
      "Guía paso a paso para instalar en Android, iPhone y computadora",
      "Ícono propio de Puerta Abierta en la pantalla de inicio",
    ],
  },
  {
    version: "1.4.1",
    date: "2026-10-29",
    title: "Novedades actualizadas",
    description: "Se cargaron las novedades de octubre y se pueden volver a ver desde la portada.",
    type: "patch",
    changes: [
      "Novedades de octubre en la portada (instalar app, roles, avisos, permisos, galería)",
      "Botón \"Ver novedades\" para volver a leerlas cuando quieras",
    ],
  },

  {
    version: "1.4.2",
    date: "2026-11-12",
    title: "Fotos de la Galería visibles para todo el equipo",
    description: "Las fotos subidas a la Galería se guardan y se ven desde el servidor propio para todas las usuarias.",
    type: "patch",
    changes: [
      "Servidor propio: guardado y entrega de fotos de la Galería",
      "Todas las usuarias ven las fotos de cualquier álbum, no solo quien las subió",
      "Documentos de gastos y participantes protegidos: solo se ven con sesión iniciada",
    ],
  },

  // ── Add future versions below ──────────────────────────────────────────────
  {
    version: "1.4.3",
    date: "2026-11-16",
    title: "Corrección del bloqueo de sesión",
    description: "Se evita que una solicitud interrumpa la verificación de sesión de otra ventana.",
    type: "hotfix",
    changes: [
      "Verificación de sesión sin quitar el bloqueo a otra solicitud activa",
      "Aviso claro si la sesión no se puede verificar, sin dejar la pantalla cargando",
    ],
  },
  {
    version: "1.4.4",
    date: "2026-12-02",
    title: "Asignación manual de roles de reuniones",
    description: "Las personas elegidas manualmente se conservan y la rotación solo completa los roles vacíos.",
    type: "hotfix",
    changes: [
      "Las asignaciones manuales ya no se reemplazan al recargar Roles de Reuniones",
      "La rotación automática respeta los roles existentes y completa solo los faltantes",
    ],
  },
  {
    version: "1.4.5",
    date: "2026-12-02",
    title: "Guardado verificado de la asignación manual de roles",
    description: "El cambio manual de una persona en Roles de Reuniones se guarda por reunión y rol, y se comprueba que haya quedado guardado.",
    type: "hotfix",
    changes: [
      "La persona elegida se guarda por reunión y rol, sin depender del identificador de la fila",
      "Si el servidor no confirma el cambio, aparece un cartel con el motivo",
    ],
  },
  {
    version: "1.4.6",
    date: "2026-12-18",
    title: "Cambio de contraseña en el servidor propio",
    description: "Cambiar la contraseña de una persona desde Administración funciona también cuando la aplicación usa tu propia base de datos.",
    type: "hotfix",
    changes: [
      "El cambio de contraseña se hace en la base de datos propia, sin depender de Supabase",
      "Solo un administrador puede cambiarla, y el aviso dice el motivo si no se pudo",
    ],
  },
  {
    version: "1.4.7",
    date: "2026-12-18",
    title: "Preparación para la base de datos propia",
    description: "Compilación específica para PHP/MySQL con comprobaciones antes de subir al hosting. El traslado de datos se realiza por separado.",
    type: "hotfix",
    changes: [
      "Preparación del sitio y los servicios PHP en una misma carpeta",
      "Comprobación de que la compilación usa /api y no la conexión de Supabase",
      "Se preservan la configuración privada y los archivos existentes; no se ejecutan importaciones automáticamente",
    ],
  },
  {
    version: "1.4.8",
    date: "2026-12-23",
    title: "Verificación del paquete para la base propia",
    description: "Corrección de la comprobación del paquete PHP. No conecta ni traslada datos automáticamente.",
    type: "hotfix",
    changes: [
      "La preparación reconoce la dirección REST del cliente PHP sin rechazar una compilación válida",
      "Revisión de requisitos pendientes antes de conectar la base propia",
    ],
  },
  // {
  //   version: "1.4.0",
  //   date: "2026-XX-XX",
  //   title: "Nombre de la actualización",
  //   description: "Descripción general",
  //   type: "minor",
  //   changes: ["cambio 1", "cambio 2"],
  //   migrate: async () => {
  //     // optional DB or config migration
  //     return { success: true, message: "Migración completada." };
  //   },
  // },
];

// ─── Current version (latest) ────────────────────────────────────────────────
export const CURRENT_VERSION = VERSIONS[VERSIONS.length - 1].version;

// ─── localStorage key ────────────────────────────────────────────────────────
const INSTALLED_VERSION_KEY = "pa_installed_version";

export const getInstalledVersion = (): string =>
  localStorage.getItem(INSTALLED_VERSION_KEY) ?? "0.0.0";

export const setInstalledVersion = (version: string) =>
  localStorage.setItem(INSTALLED_VERSION_KEY, version);

// ─── Semver comparator (simple, no deps) ─────────────────────────────────────
const parseSemver = (v: string) => v.split(".").map(Number);

export const isNewerThan = (a: string, b: string): boolean => {
  const [aMaj, aMin, aPat] = parseSemver(a);
  const [bMaj, bMin, bPat] = parseSemver(b);
  if (aMaj !== bMaj) return aMaj > bMaj;
  if (aMin !== bMin) return aMin > bMin;
  return aPat > bPat;
};

/** Returns all versions newer than the currently installed one */
export const getPendingUpdates = (): AppVersion[] => {
  const installed = getInstalledVersion();
  return VERSIONS.filter((v) => isNewerThan(v.version, installed));
};

/** Mark all versions up to `version` as applied */
export const markVersionInstalled = (version: string) => {
  setInstalledVersion(version);
};
