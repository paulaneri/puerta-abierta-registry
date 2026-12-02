import { describe, expect, test } from 'bun:test';
import { calcularRotacionJusta } from '../src/lib/rolesAutoAssignment';
import type { Profesional } from '../src/lib/equipoStore';
import type { RolReunion } from '../src/lib/reunionesStore';

const profesionales = Array.from({ length: 7 }, (_, indice) => ({
  id: `p${indice + 1}`,
  nombre: `Persona ${indice + 1}`,
  apellido: 'Prueba',
  equipoAmpliado: false,
} as Profesional));

const asignacion = (reunionId: string, profesionalId: string, rol: RolReunion) => ({
  reunion_id: reunionId,
  profesional_id: profesionalId,
  rol,
});

describe('asignaciones manuales de reuniones', () => {
  test('una reunión asignada manualmente conserva exactamente las tres personas elegidas', () => {
    const reuniones = [
      {
        id: 'r1',
        semana_numero: 40,
        fecha: '2026-10-05',
        asignaciones: [
          asignacion('r1', 'p7', 'reflexion'),
          asignacion('r1', 'p2', 'coordinacion'),
          asignacion('r1', 'p5', 'acta'),
        ],
      },
      { id: 'r2', semana_numero: 41, fecha: '2026-10-12', asignaciones: [] },
    ];

    const resultado = calcularRotacionJusta(reuniones, profesionales, new Map(), 0);

    expect(resultado.get('r1')).toEqual({
      reflexion: 'p7',
      coordinacion: 'p2',
      acta: 'p5',
    });
    const siguiente = resultado.get('r2')!;
    expect(new Set(Object.values(siguiente)).size).toBe(3);
    expect(Object.values(siguiente)).not.toContain('p7');
    expect(Object.values(siguiente)).not.toContain('p2');
    expect(Object.values(siguiente)).not.toContain('p5');
  });

  test('el cálculo completa roles vacíos sin reemplazar la asignación manual existente', () => {
    const reuniones = [
      {
        id: 'r1',
        semana_numero: 40,
        fecha: '2026-10-05',
        asignaciones: [asignacion('r1', 'p6', 'coordinacion')],
      },
    ];

    const resultado = calcularRotacionJusta(reuniones, profesionales, new Map(), 0);
    const calculada = resultado.get('r1')!;

    expect(calculada.coordinacion).toBe('p6');
    expect(calculada.reflexion).toBeTruthy();
    expect(calculada.acta).toBeTruthy();
    expect(new Set(Object.values(calculada)).size).toBe(3);
  });
});
