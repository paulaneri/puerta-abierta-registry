import { type RolReunion } from "@/lib/reunionesStore";
import { type Profesional } from "@/lib/equipoStore";

interface AsignacionRol {
  reunion_id: string;
  profesional_id: string;
  rol: RolReunion;
}

interface ReunionParaAsignar {
  id: string;
  semana_numero: number;
  fecha?: string;
  asignaciones: AsignacionRol[];
}

/** Mes (1-12) desde el cual rige: nadie repite el mismo rol en un mismo mes */
export const MES_INICIO_REGLA_MENSUAL = 10;

export const mesDeReunion = (r: { fecha?: string }): number | null => {
  if (!r.fecha) return null;
  const m = parseInt(r.fecha.slice(5, 7), 10);
  return isNaN(m) ? null : m;
};




/**
 * Calcula las asignaciones automáticas de roles siguiendo las reglas:
 * 1. Si una persona tiene "acta" una semana, no puede tener "reflexión" ni "coordinación" la semana siguiente
 * 2. No tendrá el mismo rol hasta que hayan pasado todos los participantes por ese rol
 * 3. Primera prioridad: Participantes que no tuvieron ningún rol la semana anterior
 * 4. Segunda prioridad: Participantes que no tuvieron el mismo rol específico
 */
export const calcularAsignacionesAutomaticas = (
  reuniones: ReunionParaAsignar[],
  profesionales: Profesional[],
  disponibilidadPorReunion: Map<string, Set<string>>,
  reunionDesde?: string // ID de la reunión desde la cual recalcular
): Map<string, { reflexion: string; coordinacion: string; acta: string }> => {
  const resultado = new Map<string, { reflexion: string; coordinacion: string; acta: string }>();
  
  if (profesionales.length === 0) return resultado;
  
  // Ordenar reuniones por semana
  const reunionesOrdenadas = [...reuniones].sort((a, b) => a.semana_numero - b.semana_numero);
  
  // Encontrar el índice desde donde empezar
  let startIndex = 0;
  if (reunionDesde) {
    const idx = reunionesOrdenadas.findIndex(r => r.id === reunionDesde);
    if (idx > 0) startIndex = idx;
  }
  
  // Historial de asignaciones: profesionalId -> array de {semana, rol}
  const historial: Map<string, { semana: number; rol: RolReunion }[]> = new Map();
  profesionales.forEach(p => historial.set(p.id, []));
  
  // Procesar reuniones anteriores para construir historial
  for (let i = 0; i < startIndex; i++) {
    const reunion = reunionesOrdenadas[i];
    reunion.asignaciones.forEach(a => {
      const hist = historial.get(a.profesional_id);
      if (hist) {
        hist.push({ semana: reunion.semana_numero, rol: a.rol });
      }
    });
  }
  
  // Contadores de veces que cada profesional ha tenido cada rol
  const contadorRoles: Map<string, Map<RolReunion, number>> = new Map();
  profesionales.forEach(p => {
    contadorRoles.set(p.id, new Map([['reflexion', 0], ['coordinacion', 0], ['acta', 0]]));
  });
  
  // Inicializar contadores con el historial existente
  historial.forEach((asigs, profId) => {
    asigs.forEach(a => {
      const contador = contadorRoles.get(profId);
      if (contador) {
        contador.set(a.rol, (contador.get(a.rol) || 0) + 1);
      }
    });
  });
  
  // Asignar roles desde startIndex
  for (let i = startIndex; i < reunionesOrdenadas.length; i++) {
    const reunion = reunionesOrdenadas[i];
    const reunionAnterior = i > 0 ? reunionesOrdenadas[i - 1] : null;
    
    // Obtener profesionales disponibles para esta reunión.
    // Regla:
    // - Si existe disponibilidad explícita para la reunión, usar SOLO ese subconjunto
    // - Si no hay registros (no se cargó/definió disponibilidad), asumir todo el equipo disponible
    const disponiblesSet = disponibilidadPorReunion.get(reunion.id);
    const profesionalesDisponibles = disponiblesSet
      ? profesionales.filter(p => disponiblesSet.has(p.id))
      : profesionales;
    
    if (profesionalesDisponibles.length === 0) continue;
    
    const asignacionReunion: { reflexion: string; coordinacion: string; acta: string } = {
      reflexion: '',
      coordinacion: '',
      acta: ''
    };

    // Prefijar asignaciones existentes (si las hay) y tratarlas como “fijas”
    // para que el recalculado solo complete los huecos.
    const asignadosEstaReunion = new Set<string>();
    reunion.asignaciones.forEach(a => {
      if (!asignacionReunion[a.rol]) {
        asignacionReunion[a.rol] = a.profesional_id;
        asignadosEstaReunion.add(a.profesional_id);

        // Contabilizar también estas asignaciones fijas para mantener la rotación justa.
        const contador = contadorRoles.get(a.profesional_id);
        if (contador) {
          contador.set(a.rol, (contador.get(a.rol) || 0) + 1);
        }
      }
    });
    
    // Obtener quién tuvo cada rol en la reunión anterior
    let tuvoActaAnterior: string | null = null;
    let tuvoReflexionAnterior: string | null = null;
    let tuvoCoordinacionAnterior: string | null = null;
    
    if (reunionAnterior) {
      const asigAnterior = resultado.get(reunionAnterior.id);
      if (asigAnterior) {
        tuvoActaAnterior = asigAnterior.acta || null;
        tuvoReflexionAnterior = asigAnterior.reflexion || null;
        tuvoCoordinacionAnterior = asigAnterior.coordinacion || null;
      } else {
        const asigActa = reunionAnterior.asignaciones.find(a => a.rol === 'acta');
        const asigReflexion = reunionAnterior.asignaciones.find(a => a.rol === 'reflexion');
        const asigCoordinacion = reunionAnterior.asignaciones.find(a => a.rol === 'coordinacion');
        if (asigActa) tuvoActaAnterior = asigActa.profesional_id;
        if (asigReflexion) tuvoReflexionAnterior = asigReflexion.profesional_id;
        if (asigCoordinacion) tuvoCoordinacionAnterior = asigCoordinacion.profesional_id;
      }
    }
    
    // Obtener quién tuvo cualquier rol en la reunión anterior
    const tuvoRolAnterior = new Set<string>();
    if (tuvoActaAnterior) tuvoRolAnterior.add(tuvoActaAnterior);
    if (tuvoReflexionAnterior) tuvoRolAnterior.add(tuvoReflexionAnterior);
    if (tuvoCoordinacionAnterior) tuvoRolAnterior.add(tuvoCoordinacionAnterior);
    
    // Mapa de rol anterior por persona
    const rolAnteriorPorPersona = new Map<string, RolReunion>();
    if (tuvoActaAnterior) rolAnteriorPorPersona.set(tuvoActaAnterior, 'acta');
    if (tuvoReflexionAnterior) rolAnteriorPorPersona.set(tuvoReflexionAnterior, 'reflexion');
    if (tuvoCoordinacionAnterior) rolAnteriorPorPersona.set(tuvoCoordinacionAnterior, 'coordinacion');
    
    // Asignar cada rol en orden específico: acta primero (porque tiene más restricciones)
    const rolesOrdenados: RolReunion[] = ['acta', 'coordinacion', 'reflexion'];
    
    for (const rol of rolesOrdenados) {
      // Si ya viene asignado (fijo), no lo recalculamos
      if (asignacionReunion[rol]) continue;

      // Estricto: no haber tenido NINGÚN rol la semana anterior (ni persona ni rol se repiten)
      const candidatosEstrictos = profesionalesDisponibles.filter(p => {
        if (asignadosEstaReunion.has(p.id)) return false;
        if (tuvoRolAnterior.has(p.id)) return false;
        return true;
      });

      // Relajado: permite haber tenido otro rol antes, pero nunca el mismo rol consecutivo,
      // y manteniendo la restricción del acta.
      const candidatosRelajados = profesionalesDisponibles.filter(p => {
        if (asignadosEstaReunion.has(p.id)) return false;
        if (rolAnteriorPorPersona.get(p.id) === rol) return false;
        if ((rol === 'reflexion' || rol === 'coordinacion') && tuvoActaAnterior === p.id) return false;
        return true;
      });
      
      // Fallback total: cualquiera que no esté asignado en esta reunión
      const candidatosFallback = profesionalesDisponibles.filter(p => !asignadosEstaReunion.has(p.id));

      // Último recurso: ampliar a TODO el equipo (ignorando disponibilidad explícita),
      // pero SIEMPRE evitando duplicar profesional dentro de la misma reunión.
      const candidatosUltimoRecurso = profesionales.filter(p => !asignadosEstaReunion.has(p.id));

      // Elegir el conjunto de candidatos a usar
      let candidatos = candidatosEstrictos;
      if (candidatos.length === 0) candidatos = candidatosRelajados;
      if (candidatos.length === 0) candidatos = candidatosFallback;
      if (candidatos.length === 0) candidatos = candidatosUltimoRecurso;

      if (candidatos.length === 0) {
        // Si no hay candidatos sin duplicar, no podemos asignar 3 roles distintos.
        continue;
      }
      
      if (candidatos.length === 0) {
        // Caso extremo: no hay profesionales (imposible asignar)
        continue;
      }
      
      // Regla desde octubre: nadie repite el mismo rol dentro del mismo mes
      const mesActual = mesDeReunion(reunion);
      if (mesActual !== null && mesActual >= MES_INICIO_REGLA_MENSUAL) {
        const yaTuvoRolEnMes = (pid: string) =>
          reunionesOrdenadas.some((r, j) => {
            if (j === i || mesDeReunion(r) !== mesActual) return false;
            const asig = resultado.get(r.id);
            if (asig) return asig[rol] === pid;
            return r.asignaciones.some(a => a.rol === rol && a.profesional_id === pid);
          });
        const sinRepetirMes = candidatos.filter(p => !yaTuvoRolEnMes(p.id));
        if (sinRepetirMes.length > 0) {
          candidatos = sinRepetirMes;
        } else {
          const relajadosMes = candidatosFallback.filter(p => !yaTuvoRolEnMes(p.id));
          if (relajadosMes.length > 0) candidatos = relajadosMes;
        }
      }

      const totalRoles = (pid: string) => {
        const c = contadorRoles.get(pid);
        return c ? (c.get('reflexion') || 0) + (c.get('coordinacion') || 0) + (c.get('acta') || 0) : 0;
      };

      // Ordenar candidatos por prioridad
      candidatos.sort((a, b) => {
        // Primera prioridad: quien no tuvo rol la semana anterior
        const tuvoPrevA = tuvoRolAnterior.has(a.id) ? 1 : 0;
        const tuvoPrevB = tuvoRolAnterior.has(b.id) ? 1 : 0;
        if (tuvoPrevA !== tuvoPrevB) return tuvoPrevA - tuvoPrevB;

        // Segunda prioridad: equiparar la cantidad total de roles entre integrantes
        const totA = totalRoles(a.id);
        const totB = totalRoles(b.id);
        if (totA !== totB) return totA - totB;

        // Tercera prioridad: quien menos veces ha tenido este rol específico
        const countA = contadorRoles.get(a.id)?.get(rol) || 0;
        const countB = contadorRoles.get(b.id)?.get(rol) || 0;
        return countA - countB;
      });
      
      const seleccionado = candidatos[0];
      asignacionReunion[rol] = seleccionado.id;
      asignadosEstaReunion.add(seleccionado.id);
      
      // Actualizar contador
      const contador = contadorRoles.get(seleccionado.id);
      if (contador) {
        contador.set(rol, (contador.get(rol) || 0) + 1);
      }
    }
    
    resultado.set(reunion.id, asignacionReunion);
    
    // Actualizar historial
    Object.entries(asignacionReunion).forEach(([rol, profId]) => {
      if (profId) {
        const hist = historial.get(profId);
        if (hist) {
          hist.push({ semana: reunion.semana_numero, rol: rol as RolReunion });
        }
      }
    });
  }
  
  return resultado;
};

/**
 * Obtiene el mejor candidato para reemplazar un rol eliminado
 */
export const obtenerMejorCandidatoParaRol = (
  rol: RolReunion,
  reunionActual: ReunionParaAsignar,
  reunionAnterior: ReunionParaAsignar | null,
  profesionales: Profesional[],
  profesionalesExcluidos: string[],
  historialAsignaciones: Map<string, { semana: number; rol: RolReunion }[]>
): string | null => {
  const candidatos = profesionales.filter(p => !profesionalesExcluidos.includes(p.id));
  
  if (candidatos.length === 0) return null;
  
  // Quien tuvo acta en la reunión anterior
  let tuvoActaAnterior: string | null = null;
  if (reunionAnterior) {
    const asigActa = reunionAnterior.asignaciones.find(a => a.rol === 'acta');
    if (asigActa) tuvoActaAnterior = asigActa.profesional_id;
  }
  
  // Quien tuvo cualquier rol la semana anterior
  const tuvoRolAnterior = new Set<string>();
  if (reunionAnterior) {
    reunionAnterior.asignaciones.forEach(a => tuvoRolAnterior.add(a.profesional_id));
  }
  
  // Filtrar y ordenar candidatos
  const candidatosFiltrados = candidatos.filter(p => {
    // Regla del Acta: Si tuvo acta la semana anterior, no puede tener reflexión ni coordinación
    if ((rol === 'reflexion' || rol === 'coordinacion') && tuvoActaAnterior === p.id) {
      return false;
    }
    return true;
  });
  
  if (candidatosFiltrados.length === 0) {
    return candidatos[0]?.id || null;
  }
  
  // Ordenar por prioridad
  candidatosFiltrados.sort((a, b) => {
    // Primera prioridad: quien no tuvo rol la semana anterior
    const tuvoPrevA = tuvoRolAnterior.has(a.id) ? 1 : 0;
    const tuvoPrevB = tuvoRolAnterior.has(b.id) ? 1 : 0;
    if (tuvoPrevA !== tuvoPrevB) return tuvoPrevA - tuvoPrevB;
    
    // Segunda prioridad: quien menos veces ha tenido este rol
    const histA = historialAsignaciones.get(a.id) || [];
    const histB = historialAsignaciones.get(b.id) || [];
    const countA = histA.filter(h => h.rol === rol).length;
    const countB = histB.filter(h => h.rol === rol).length;
    return countA - countB;
  });
  
  return candidatosFiltrados[0]?.id || null;
};

/**
 * Rotación justa desde octubre (considera todo el historial anterior del año):
 * - Nadie tiene rol dos semanas seguidas.
 * - 3 personas distintas por semana.
 * - Nadie repite un rol hasta que el resto del equipo haya pasado por él.
 * - Equilibrio de cantidad total y por rol; variación de posición.
 * Es determinística: con los mismos datos siempre da el mismo resultado.
 */
export const calcularRotacionJusta = (
  reunionesOrdenadas: ReunionParaAsignar[],
  profesionales: Profesional[],
  disponibilidadPorReunion: Map<string, Set<string>>,
  startIndex: number
): Map<string, { reflexion: string; coordinacion: string; acta: string }> => {
  const resultado = new Map<string, { reflexion: string; coordinacion: string; acta: string }>();
  if (profesionales.length < 3) return resultado;
  const ROLES: RolReunion[] = ['reflexion', 'coordinacion', 'acta'];
  const ids = profesionales.map(p => p.id);
  const N = ids.length;

  // Historial secuencial de titulares por rol y semanas
  const titulares: Record<RolReunion, string[]> = { reflexion: [], coordinacion: [], acta: [] };
  const conteo = new Map<string, Record<RolReunion, number>>();
  ids.forEach(id => conteo.set(id, { reflexion: 0, coordinacion: 0, acta: 0 }));
  let semanaAnterior = new Set<string>();

  const registrar = (asig: Partial<Record<RolReunion, string>>) => {
    const s = new Set<string>();
    ROLES.forEach(r => {
      const pid = asig[r];
      if (!pid) return;
      titulares[r].push(pid);
      const c = conteo.get(pid);
      if (c) c[r]++;
      s.add(pid);
    });
    semanaAnterior = s;
  };

  for (let i = 0; i < startIndex; i++) {
    const a: Partial<Record<RolReunion, string>> = {};
    reunionesOrdenadas[i].asignaciones.forEach(x => { a[x.rol] = x.profesional_id; });
    registrar(a);
  }

  // Asignaciones desde que la persona hizo ese rol por última vez
  const distancia = (pid: string, r: RolReunion) => {
    const t = titulares[r];
    for (let k = t.length - 1; k >= 0; k--) if (t[k] === pid) return t.length - 1 - k;
    return Infinity;
  };
  const total = (pid: string) => { const c = conteo.get(pid)!; return c.reflexion + c.coordinacion + c.acta; };

  // Esquema cíclico perfecto (N>=6, N no múltiplo de 3): en la semana k el rol r
  // lo tiene orden[(3k + r) mod N]. Cumple todas las reglas; se elige el orden
  // de personas que mejor continúa el historial de los meses anteriores.
  let orden: string[] | null = null;
  if (N >= 6 && N % 3 !== 0 && N <= 8) {
    const permutar = (arr: string[]): string[][] => arr.length <= 1 ? [arr] :
      arr.flatMap((x, i) => permutar([...arr.slice(0, i), ...arr.slice(i + 1)]).map(p => [x, ...p]));
    let mejorCosto = Infinity;
    for (const perm of permutar(ids)) {
      let costo = 0;
      const prev = semanaAnterior;
      for (let k = 0; k < N && costo < mejorCosto; k++) {
        ROLES.forEach((r, ri) => {
          const pid = perm[(3 * k + ri) % N];
          if (k === 0 && prev.has(pid)) costo += 100000;
          // Rol hecho hace poco antes de octubre: posponerlo
          const d = distancia(pid, r) + k;
          if (d < N - 1) costo += 1000 * (N - 1 - d);
          costo += 0.01 * (conteo.get(pid)![r] * (N - k));
        });
      }
      if (costo < mejorCosto) { mejorCosto = costo; orden = perm; }
    }
  }

  for (let i = startIndex; i < reunionesOrdenadas.length; i++) {
    const reunion = reunionesOrdenadas[i];

    // Las asignaciones existentes son puntos fijos: pueden haber sido elegidas
    // manualmente y nunca deben reemplazarse durante una recarga o recálculo.
    const fijas: Partial<Record<RolReunion, string>> = {};
    const profesionalesFijos = new Set<string>();
    reunion.asignaciones.forEach(a => {
      if (fijas[a.rol] || profesionalesFijos.has(a.profesional_id)) return;
      fijas[a.rol] = a.profesional_id;
      profesionalesFijos.add(a.profesional_id);
    });

    if (ROLES.every(rol => fijas[rol])) {
      const asig = {
        reflexion: fijas.reflexion!,
        coordinacion: fijas.coordinacion!,
        acta: fijas.acta!,
      };
      resultado.set(reunion.id, asig);
      registrar(asig);
      continue;
    }

    if (orden) {
      const k = i - startIndex;
      const disp0 = disponibilidadPorReunion.get(reunion.id);
      const propuesta: Partial<Record<RolReunion, string>> = { ...fijas };
      const elegidos = new Set(profesionalesFijos);
      let valida = true;

      ROLES.forEach((rol, ri) => {
        if (propuesta[rol]) return;
        const pid = orden![(3 * k + ri) % N];
        if (semanaAnterior.has(pid) || elegidos.has(pid) || (disp0 && !disp0.has(pid))) {
          valida = false;
          return;
        }
        propuesta[rol] = pid;
        elegidos.add(pid);
      });

      if (valida && ROLES.every(rol => propuesta[rol])) {
        const asig = {
          reflexion: propuesta.reflexion!,
          coordinacion: propuesta.coordinacion!,
          acta: propuesta.acta!,
        };
        resultado.set(reunion.id, asig);
        registrar(asig);
        continue;
      }
    }

    const disp = disponibilidadPorReunion.get(reunion.id);
    let pool = disp ? ids.filter(id => disp.has(id)) : ids.slice();
    if (pool.length < 3) pool = ids.slice();
    const opciones = ROLES.map(rol => fijas[rol] ? [fijas[rol]!] : pool);

    let mejor: string[] | null = null;
    let mejorPuntaje = Infinity;
    for (const a of opciones[0]) for (const b of opciones[1]) for (const c of opciones[2]) {
      if (a === b || a === c || b === c) continue;
      const elegidos = [a, b, c];
      let p = 0;
      elegidos.forEach((pid, k) => {
        const r = ROLES[k];
        if (semanaAnterior.has(pid)) p += 100000;
        const d = distancia(pid, r);
        if (d < N - 1) p += 1000 * (N - 1 - d);
        p += 20 * total(pid) + 10 * conteo.get(pid)![r];
        p -= Math.min(d, 2 * N);
      });
      // Variación: desempate rotativo según la semana
      p += ((ids.indexOf(a) + ids.indexOf(b) * 2 + ids.indexOf(c) * 3 + i) % N) * 0.01;
      if (p < mejorPuntaje) { mejorPuntaje = p; mejor = elegidos; }
    }
    if (!mejor) continue;
    const asig = { reflexion: mejor[0], coordinacion: mejor[1], acta: mejor[2] };
    resultado.set(reunion.id, asig);
    registrar(asig);
  }
  return resultado;
};
