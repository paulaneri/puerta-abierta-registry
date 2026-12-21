export type ExcelRow = Record<string, any>;
export type ExcelColumn = { key: string; label: string; format?: 'date' | 'time' | 'birthday' | 'datetime'; value?: (row: ExcelRow) => unknown };
export type ExcelSection = keyof typeof fields;

const fields = {
  equipo: ['nombre|Nombre', 'apellido|Apellido', 'email|Email', 'telefono|Celular', 'fechaNacimiento|Fecha de nacimiento|date', 'cumpleanos|Cumpleaños|birthday', 'cargo|Cargo', 'especialidad|Especialidad', 'fechaIngreso|Fecha de ingreso|date', 'estado|Estado', 'experiencia|Experiencia', 'certificaciones|Certificaciones', 'equipoAmpliado|Equipo ampliado', 'id|Identificador'],
  participantes: ['nombre|Nombre', 'apellido|Apellido', 'apodo|Apodo', 'telefono|Celular', 'email|Email', 'fechaNacimiento|Fecha de nacimiento|date', 'cumpleanos|Cumpleaños|birthday', 'nacionalidad|Nacionalidad', 'direccion|Dirección', 'tieneDocumentacion|Tiene documentación', 'tipoDocumentacion|Tipo de documentación', 'tipoResidencia|Tipo de residencia', 'hijosACargo|Hijos a cargo', 'hijosDetalle|Detalle de hijos', 'fechaRegistro|Fecha de registro|date', 'origenRegistro|Origen del registro', 'fechaPrimerContacto|Primer contacto|date', 'descripcionRasgos|Descripción de rasgos', 'paradaZona|Parada / zona', 'personaContactoReferencia|Contacto de referencia', 'observacionesHistoria|Historia', 'acompanamientos|Acompañamientos', 'documentos|Documentos', 'alfabetizada|Alfabetizada', 'tramites_realizados|Trámites realizados', 'llamadas_recibidas|Llamadas recibidas', 'llamadas_realizadas|Llamadas realizadas', 'observaciones|Observaciones', 'viviendaTipo|Tipo de vivienda', 'viviendaContrato|Contrato de vivienda', 'ayudaHabitacional|Ayuda habitacional', 'coberturaSalud|Cobertura de salud', 'aportePrevisional|Aporte previsional', 'id|Identificador'],
  centroDia: ['fecha|Fecha|date', 'talleresActividades|Talleres / actividades', 'mujeresAsistieron|Participantes y entrevistas', 'llamadasRecibidas|Llamadas recibidas', 'llamadasHechas|Llamadas realizadas', 'articulacionInstituciones|Articulación con instituciones', 'tramites|Trámites', 'trabajoCampoResumen|Trabajo de Campo', 'equipoTrabajo|Equipo de trabajo', 'comentariosObservaciones|Comentarios / observaciones', 'id|Identificador'],
  trabajoCampo: ['fecha|Fecha|date', 'lugar|Lugar', 'actividad|Actividad', 'descripcion|Descripción', 'profesionales|Profesionales', 'encuentros|Encuentros con mujeres', 'ubicaciones|Puntos del recorrido', 'resultados|Resultados', 'createdAt|Fecha de creación|datetime', 'updatedAt|Última modificación|datetime', 'id|Identificador'],
  gastos: ['fecha|Fecha|date', 'descripcion|Descripción', 'etiqueta|Etiqueta', 'monto|Monto', 'detalleFactura|Detalle de factura', 'documentosAdjuntos|Documentos adjuntos', 'createdAt|Fecha de creación|datetime', 'id|Identificador'],
  contactos: ['referente|Referente', 'institucion|Institución', 'tipoContacto|Tipo de contacto', 'telefono|Celular', 'email|Email', 'paginaWeb|Página web', 'descripcion|Descripción', 'direccion|Dirección', 'servicio|Servicio', 'diaAtencion|Día de atención', 'horarioAtencion|Horario de atención', 'ciudad|Ciudad', 'provincia|Provincia', 'pais|País', 'createdAt|Fecha de creación|datetime', 'id|Identificador'],
  duplas: ['profesional1Nombre|Profesional 1', 'profesional2Nombre|Profesional 2', 'mujerNombre|Participante', 'fechaFormacion|Fecha de formación|date', 'activa|Activa', 'observaciones|Observaciones', 'createdAt|Fecha de creación|datetime', 'updatedAt|Última modificación|datetime', 'id|Identificador'],
  actividades: ['titulo|Título', 'descripcion|Descripción', 'estado|Estado', 'prioridad|Prioridad', 'fecha_limite|Fecha límite|date', 'hora_limite|Hora límite|time', 'responsableNombre|Responsable', 'orden|Orden', 'created_at|Fecha de creación|datetime', 'updated_at|Última modificación|datetime', 'id|Identificador'],
  calendario: ['titulo|Título', 'tipo|Tipo', 'fecha|Fecha|date', 'hora_inicio|Hora de inicio|time', 'hora_fin|Hora de fin|time', 'descripcion|Descripción', 'lugar|Lugar', 'participantes|Participantes', 'recordatorio|Recordatorio', 'repeticion|Repetición', 'fecha_fin_repeticion|Fin de repetición|date', 'created_at|Fecha de creación|datetime', 'updated_at|Última modificación|datetime', 'id|Identificador'],
  reuniones: ['fecha|Fecha|date', 'semana_numero|Semana', 'ano|Año', 'estado|Estado', 'reflexion|Reflexión', 'coordinacion|Coordinación', 'acta|Acta', 'numero_acta|Número de acta', 'observaciones|Comentarios', 'motivo_cancelacion|Motivo de cancelación', 'asignaciones|Detalle de asignaciones', 'id|Identificador'],
  albumes: ['nombre|Nombre', 'fecha|Fecha|date', 'evento|Evento', 'descripcion|Descripción', 'totalFotos|Cantidad de fotos', 'ultimaFoto|Última foto agregada|datetime', 'foto_portada_url|Portada', 'created_at|Fecha de creación|datetime', 'updated_at|Última modificación|datetime', 'id|Identificador'],
  fotos: ['nombre_archivo|Nombre de archivo', 'descripcion|Descripción', 'url|Enlace de la foto', 'orden|Orden', 'created_at|Fecha de carga|datetime', 'album_id|Álbum', 'id|Identificador'],
  usuarios: ['nombre|Nombre', 'apellido|Apellido', 'email|Email', 'role|Perfil', 'id|Identificador'],
  cargos: ['nombre|Nombre', 'descripcion|Descripción', 'activo|Activo', 'id|Identificador'],
  nacionalidades: ['nombre|Nombre', 'activa|Activa', 'id|Identificador'],
  lugares: ['nombre|Nombre', 'activo|Activo', 'id|Identificador'],
} as const;

export function columnsForSection(section: ExcelSection): ExcelColumn[] {
  return fields[section].map(definition => {
    const [key, label, format] = definition.split('|');
    return { key, label, format: format as ExcelColumn['format'], ...(key === 'cumpleanos' ? { value: (row: ExcelRow) => row.fechaNacimiento } : {}) };
  });
}

const privateKey = /password|contrase[nñ]a|access_token|refresh_token|encrypted_password|secret/i;
const nestedLabels: Record<string, string> = {
  nombre: 'Nombre', apellido: 'Apellido', mujer: 'Participante', fecha: 'Fecha', fechaNacimiento: 'Fecha de nacimiento',
  entrevistaRealizada: 'Entrevista realizada', equipo: 'Equipo', notas: 'Notas', descripcion: 'Descripción', cantidad: 'Cantidad',
  tipo: 'Tipo', conversacion: 'Conversación', esRegistrada: 'Registrada', profesional_id: 'Profesional',
  profesionalNombre: 'Profesional', suplenteNombre: 'Suplente', presente: 'Presente', rol: 'Rol',
  etiqueta: 'Etiqueta', lat: 'Latitud', lng: 'Longitud', orden: 'Orden', nota: 'Nota', cuil: 'CUIL', url: 'Enlace',
};

function structuredText(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (Array.isArray(value)) return value.map(structuredText).join('\n');
  if (typeof value === 'object') return Object.entries(value).filter(([key]) => !privateKey.test(key))
    .map(([key, entry]) => `${nestedLabels[key] || key}: ${key === 'fecha' || key === 'fechaNacimiento' ? formatDate(entry) : structuredText(entry)}`).join('; ');
  return String(value);
}

function formatDate(value: unknown, birthday = false): string {
  if (!value) return '';
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}${birthday ? '' : `/${match[1]}`}` : String(value);
}

export function excelCell(row: ExcelRow, column: ExcelColumn): string | number {
  const value = column.value ? column.value(row) : row[column.key];
  if (column.format === 'date' || column.format === 'birthday') return formatDate(value, column.format === 'birthday');
  if (column.format === 'time') return value ? String(value).slice(0, 5) : '';
  if (column.format === 'datetime') {
    if (!value) return '';
    const raw = String(value);
    // PHP timestamps have no timezone. Preserve their components.
    if (!/[zZ]|[+-]\d{2}:\d{2}$/.test(raw)) return `${formatDate(raw)} ${raw.slice(11, 16)}`.trim();
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return raw;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return structuredText(value);
}

export async function buildExcelFile(rows: ExcelRow[], columns: ExcelColumn[], title: string): Promise<Blob> {
  if (!columns.length) throw new Error('Seleccioná al menos un dato para descargar.');
  if (!rows.length) throw new Error('No hay registros para descargar con los filtros actuales.');
  if (rows.length > 1_048_575) throw new Error('Hay demasiados registros para una hoja de Excel. Usá filtros para reducirlos.');
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Puerta Abierta Recreando';
  const name = title.replace(/[\\/*?:\[\]]/g, ' ').slice(0, 31) || 'Registros';
  const sheet = workbook.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.addRow(columns.map(column => column.label));
  for (const row of rows) {
    sheet.addRow(columns.map(column => {
      const value = excelCell(row, column);
      if (typeof value === 'string' && value.length > 32767) throw new Error(`El dato «${column.label}» supera el tamaño permitido por Excel. Descargalo por separado.`);
      return value; // Strings remain literal text, never formulas or hyperlinks.
    }));
  }
  sheet.getRow(1).font = { name: 'Arial', bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF465361' } };
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: rows.length + 1, column: columns.length } };
  sheet.columns.forEach((column, index) => {
    column.width = Math.min(48, Math.max(18, columns[index].label.length + 3));
    column.alignment = { vertical: 'top', wrapText: true };
    if (columns[index].key === 'monto') column.numFmt = '#,##0.00';
  });
  const buffer = await workbook.xlsx.writeBuffer();
  const bytes = new Uint8Array(buffer as ArrayBuffer).slice();
  return new Blob([bytes.buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export function excelFilename(title: string, today = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const base = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').toLowerCase();
  return `${base}_${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}.xlsx`;
}

export async function deliverExcel(blob: Blob, filename: string): Promise<void> {
  const file = new File([blob], filename, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (error) { if ((error as DOMException).name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}