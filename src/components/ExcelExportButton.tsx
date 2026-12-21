import { useEffect, useMemo, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { buildExcelFile, columnsForSection, deliverExcel, excelFilename, type ExcelColumn, type ExcelRow, type ExcelSection } from '@/lib/excelExport';

type Props = { rows: ExcelRow[]; title: string; section?: ExcelSection; columns?: ExcelColumn[]; scope?: string; disabled?: boolean; className?: string };

export function ExcelExportButton({ rows, title, section, columns: customColumns, scope = 'Se incluyen todos los registros que coinciden con los filtros actuales, no solo la página visible.', disabled, className }: Props) {
  const columns = useMemo(() => customColumns || (section ? columnsForSection(section) : []), [section, customColumns]);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [file, setFile] = useState<Blob | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [preparing, setPreparing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const chosenColumns = useMemo(() => columns.filter(column => selected.includes(column.key)), [columns, selected]);

  useEffect(() => {
    let cancelled = false;
    setFile(null);
    setError('');
    if (!open || !chosenColumns.length || !rows.length) { setPreparing(false); return; }
    setPreparing(true);
    buildExcelFile(rows, chosenColumns, title).then(blob => {
      if (!cancelled) setFile(blob);
    }).catch(cause => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : 'No se pudo preparar el Excel. Intentá de nuevo.');
    }).finally(() => { if (!cancelled) setPreparing(false); });
    return () => { cancelled = true; };
  }, [open, rows, chosenColumns, title, retry]);

  const download = async () => {
    if (!file || preparing) return;
    setDownloading(true);
    try { await deliverExcel(file, excelFilename(title)); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : 'No se pudo descargar el Excel. Intentá de nuevo.'); }
    finally { setDownloading(false); }
  };
  const allSelected = columns.length > 0 && selected.length === columns.length;
  return (
    <>
      <Button type="button" variant="outline" className={`gap-2 shrink-0 ${className || ''}`} disabled={disabled || !rows.length} onClick={() => { setSelected(columns.map(column => column.key)); setOpen(true); }}>
        <Download className="h-4 w-4" />Exportar a Excel
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl flex flex-col overflow-hidden">
          <DialogHeader>
            <DialogTitle>Exportar a Excel — {title}</DialogTitle>
            <DialogDescription>Elegí qué datos querés descargar. {scope}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-between gap-2 items-center border-b pb-3">
            <label className="flex gap-2 items-center cursor-pointer font-medium">
              <Checkbox checked={allSelected ? true : selected.length ? 'indeterminate' : false} onCheckedChange={checked => setSelected(checked === true ? columns.map(column => column.key) : [])} />
              Todos los datos
            </label>
            <Button type="button" variant="ghost" size="sm" onClick={() => setSelected([])}>Desmarcar todos</Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto min-h-0 py-1 max-h-[45vh]">
            {columns.map(column => (
              <label key={column.key} className="flex items-center gap-2 cursor-pointer rounded-md border p-3 text-sm">
                <Checkbox checked={selected.includes(column.key)} onCheckedChange={checked => setSelected(current => checked === true ? [...current, column.key] : current.filter(key => key !== column.key))} />
                <span>{column.label}</span>
              </label>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">{rows.length.toLocaleString('es-AR')} registros · {selected.length} datos seleccionados</p>
          {!selected.length && <p className="text-sm text-muted-foreground">Seleccioná al menos un dato para descargar.</p>}
          {error && <div role="alert" className="text-sm text-destructive"><p>{error}</p><Button type="button" variant="outline" size="sm" onClick={() => setRetry(current => current + 1)}>Reintentar</Button></div>}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="button" className="gap-2" disabled={!file || preparing || downloading} onClick={download}>
              {preparing || downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {preparing ? 'Preparando Excel...' : downloading ? 'Descargando...' : 'Descargar Excel'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}