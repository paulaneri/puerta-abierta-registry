import { describe, expect, mock, test } from 'bun:test';

type Fila = {
  id: string;
  reunion_id: string;
  profesional_id: string;
  rol: string;
  presente: boolean;
};

let tabla: Fila[] = [];
let secuencia = 1;
let errorDeActualizacion: string | null = null;
let errorDeInsercion: string | null = null;

function ejecutar(table: string, op: string, data: any, filters: Array<[string, string]>) {
  if (table !== 'asignaciones_roles') return { data: [], error: null };
  const coincide = (f: Fila) => filters.every(([col, val]) => (f as any)[col] === val);

  if (op === 'select') return { data: tabla.filter(coincide), error: null };

  if (op === 'update') {
    if (errorDeActualizacion) return { data: null, error: { message: errorDeActualizacion } };
    const afectadas = tabla.filter(coincide);
    afectadas.forEach((f) => Object.assign(f, data));
    return { data: afectadas, error: null };
  }

  if (op === 'insert') {
    if (errorDeInsercion) return { data: null, error: { message: errorDeInsercion } };
    const fila: Fila = { id: `a${secuencia++}`, presente: true, ...data };
    tabla.push(fila);
    return { data: [fila], error: null };
  }

  if (op === 'delete') {
    tabla = tabla.filter((f) => !coincide(f));
    return { data: null, error: null };
  }

  return { data: null, error: null };
}

function constructorDeTabla(table: string) {
  let op: 'select' | 'insert' | 'update' | 'delete' = 'select';
  let data: any = null;
  const filters: Array<[string, string]> = [];

  const api: any = {
    update: (d: any) => { op = 'update'; data = d; return api; },
    insert: (d: any) => { op = 'insert'; data = d; return api; },
    delete: () => { op = 'delete'; return api; },
    select: (_cols?: string) => api,
    eq: (col: string, val: string) => { filters.push([col, val]); return api; },
    then: (res: any, rej?: any) => Promise.resolve(ejecutar(table, op, data, filters)).then(res, rej),
  };
  return api;
}

mock.module('../src/integrations/supabase/client', () => ({
  supabase: { from: (table: string) => constructorDeTabla(table) },
}));
mock.module('../src/lib/currentUser', () => ({
  getCurrentUserId: async () => 'usuario-prueba',
}));

const { reunionesStore } = await import('../src/lib/reunionesStore');

const reiniciar = (filas: Fila[]) => {
  tabla = filas;
  secuencia = 1;
  errorDeActualizacion = null;
  errorDeInsercion = null;
};

describe('fijarAsignacion (cambio manual de un rol de reunión)', () => {
  test('cambia la persona del rol aunque el id de la fila haya quedado viejo', async () => {
    reiniciar([
      { id: 'fila-vieja', reunion_id: 'r1', profesional_id: 'p1', rol: 'acta', presente: true },
    ]);

    const resultado = await reunionesStore.fijarAsignacion('r1', 'acta', 'p2');

    expect(resultado.ok).toBe(true);
    expect(tabla.filter((f) => f.reunion_id === 'r1' && f.rol === 'acta')).toHaveLength(1);
    expect(tabla[0].profesional_id).toBe('p2');
  });

  test('crea la asignación cuando el rol estaba vacío', async () => {
    reiniciar([]);

    const resultado = await reunionesStore.fijarAsignacion('r2', 'reflexion', 'p3');

    expect(resultado.ok).toBe(true);
    expect(tabla).toHaveLength(1);
    expect(tabla[0]).toMatchObject({ reunion_id: 'r2', rol: 'reflexion', profesional_id: 'p3' });
  });

  test('avisa el motivo cuando el servidor no permite guardar el cambio', async () => {
    reiniciar([
      { id: 'f1', reunion_id: 'r3', profesional_id: 'p1', rol: 'coordinacion', presente: true },
    ]);
    errorDeActualizacion = 'no autorizado';
    errorDeInsercion = 'no autorizado';

    const resultado = await reunionesStore.fijarAsignacion('r3', 'coordinacion', 'p5');

    expect(resultado.ok).toBe(false);
    expect(resultado.motivo).toContain('no autorizado');
    expect(tabla[0].profesional_id).toBe('p1');
  });
});
