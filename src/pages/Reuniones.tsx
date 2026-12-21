import { ExcelExportButton } from "@/components/ExcelExportButton";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { 
  Calendar, 
  Users, 
  CalendarDays
} from "lucide-react";
import { 
  reunionesStore, 
  type ReunionConAsignaciones,
  type RolReunion
} from "@/lib/reunionesStore";
import { equipoStore, type Profesional } from "@/lib/equipoStore";
import { CalendarioMensual } from "@/components/reuniones/CalendarioMensual";
import { CalendarioAnual } from "@/components/reuniones/CalendarioAnual";
import { GestionParticipantes } from "@/components/reuniones/GestionParticipantes";
import { supabase } from "@/integrations/supabase/client";
import { calcularAsignacionesAutomaticas, calcularRotacionJusta, mesDeReunion, MES_INICIO_REGLA_MENSUAL } from "@/lib/rolesAutoAssignment";

const Reuniones = () => {
  const currentYear = new Date().getFullYear();
  
  // Siempre mostrar el año en curso
  const [ano] = useState(currentYear);
  const [reuniones, setReuniones] = useState<ReunionConAsignaciones[]>([]);
  const [profesionales, setProfesionales] = useState<Profesional[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("mensual");

  const autoFixInProgressRef = useRef(false);

  // Cargar datos
  const cargarDatos = async () => {
    setLoading(true);
    try {
      let [reunionesData, profesionalesData] = await Promise.all([
        reunionesStore.getReuniones(ano),
        equipoStore.getProfesionalesActivos()
      ]);

      // Filtrar solo profesionales del Equipo Coordinador (equipoAmpliado = false)
      const profesionalesCoordinador = profesionalesData.filter(p => !p.equipoAmpliado);

      // Cargar disponibilidad explícita (si existe) para respetarla en el auto-asignador
      const reunionIds = reunionesData.map(r => r.id);
      const disponibilidadMap = new Map<string, Set<string>>();
      if (reunionIds.length > 0) {
        const { data: dispRows, error: dispError } = await supabase
          .from('disponibilidad_reuniones')
          .select('reunion_id, profesional_id, disponible')
          .in('reunion_id', reunionIds);

        if (dispError) {
          console.error('Error cargando disponibilidad:', dispError);
        } else {
          (dispRows || []).forEach(row => {
            if (!row.disponible) return;
            if (!disponibilidadMap.has(row.reunion_id)) {
              disponibilidadMap.set(row.reunion_id, new Set());
            }
            disponibilidadMap.get(row.reunion_id)!.add(row.profesional_id);
          });
        }
      }

      const ROLES: RolReunion[] = ['reflexion', 'coordinacion', 'acta'];
      const reunionesActivasOrdenadas = reunionesData
        .filter(r => r.estado !== 'cancelada')
        .slice()
        .sort((a, b) => a.semana_numero - b.semana_numero);

      const hayRolesSinAsignar = reunionesActivasOrdenadas.some(r =>
        ROLES.some(rol => !r.asignaciones.some(a => a.rol === rol))
      );

      const hayRepeticionConsecutiva = reunionesActivasOrdenadas.some((r, idx) => {
        if (idx === 0) return false;
        const prev = reunionesActivasOrdenadas[idx - 1];
        return ROLES.some(rol => {
          const a1 = prev.asignaciones.find(a => a.rol === rol)?.profesional_id;
          const a2 = r.asignaciones.find(a => a.rol === rol)?.profesional_id;
          return !!a1 && !!a2 && a1 === a2;
        });
      });

      // Desde octubre: sin repetir rol en el mes y cantidad de roles equiparada
      const idxOctubre = reunionesActivasOrdenadas.findIndex(
        r => (mesDeReunion(r) ?? 0) >= MES_INICIO_REGLA_MENSUAL
      );
      const desdeOctubre = idxOctubre >= 0 ? reunionesActivasOrdenadas.slice(idxOctubre) : [];
      const hayRepeticionMensual = desdeOctubre.some((r, idx) =>
        desdeOctubre.slice(0, idx).some(prev =>
          mesDeReunion(prev) === mesDeReunion(r) &&
          r.asignaciones.some(a =>
            prev.asignaciones.some(p => p.rol === a.rol && p.profesional_id === a.profesional_id)
          )
        )
      );
      let hayDesequilibrio = false;
      if (desdeOctubre.length > 0 && profesionalesCoordinador.length > 0) {
        const totales = new Map<string, number>(profesionalesCoordinador.map(p => [p.id, 0]));
        desdeOctubre.forEach(r => r.asignaciones.forEach(a => {
          if (totales.has(a.profesional_id)) totales.set(a.profesional_id, totales.get(a.profesional_id)! + 1);
        }));
        const vals = [...totales.values()];
        hayDesequilibrio = Math.max(...vals) - Math.min(...vals) > 1;
      }
      void hayRepeticionMensual; void hayDesequilibrio;
      const corregirDesdeOctubre = false; // desde octubre lo maneja la rotación justa

      // Auto-corrección (solo si detectamos problemas y hay profesionales para asignar)
      if (
        (hayRolesSinAsignar || hayRepeticionConsecutiva || corregirDesdeOctubre) &&
        profesionalesCoordinador.length > 0 &&
        !autoFixInProgressRef.current
      ) {
        autoFixInProgressRef.current = true;

        // Mantener todas las asignaciones existentes como fijas. El cálculo
        // automático completa únicamente los roles vacíos y no pisa cambios manuales.
        const soloOctubre = corregirDesdeOctubre && !hayRolesSinAsignar && !hayRepeticionConsecutiva;
        const startIdx = soloOctubre ? idxOctubre : 0;
        const reunionesParaCalculo = reunionesActivasOrdenadas;

        const nuevasAsignacionesTodas = calcularAsignacionesAutomaticas(
          reunionesParaCalculo,
          profesionalesCoordinador,
          disponibilidadMap,
          startIdx > 0 ? reunionesParaCalculo[startIdx].id : undefined
        );
        const reunionesCambiadas = reunionesActivasOrdenadas.slice(startIdx).filter(r => {
          const nuevas = nuevasAsignacionesTodas.get(r.id);
          if (!nuevas) return false;
          return ROLES.some(rol =>
            r.asignaciones.find(a => a.rol === rol)?.profesional_id !== nuevas[rol]
          );
        });
        const idsCambio = reunionesCambiadas.map(r => r.id);

        if (idsCambio.length > 0) {
          const okDelete = await reunionesStore.eliminarAsignacionesMultiples(idsCambio);
          if (okDelete) {
            const asignacionesParaInsertar: { reunion_id: string; profesional_id: string; rol: RolReunion }[] = [];
            idsCambio.forEach(reunionId => {
              const asigs = nuevasAsignacionesTodas.get(reunionId)!;
              ROLES.forEach(rol => {
                if (asigs[rol]) {
                  asignacionesParaInsertar.push({ reunion_id: reunionId, profesional_id: asigs[rol], rol });
                }
              });
            });

            const okInsert = await reunionesStore.asignarRolesMultiples(asignacionesParaInsertar);
            if (!okInsert) {
              toast.error('No se pudo corregir la asignación automática de roles');
            } else {
              reunionesData = await reunionesStore.getReuniones(ano);
              toast.success('Se completaron los roles que estaban sin asignar');
            }
          } else {
            toast.error('No se pudieron limpiar asignaciones para recalcular');
          }
        }

        autoFixInProgressRef.current = false;
      }

      // Rotación justa desde octubre (tiene en cuenta los meses anteriores)
      if (profesionalesCoordinador.length >= 3 && !autoFixInProgressRef.current) {
        const ordenadas = reunionesData
          .filter(r => r.estado !== 'cancelada')
          .slice()
          .sort((a, b) => a.semana_numero - b.semana_numero);
        const idxOct = ordenadas.findIndex(r => (mesDeReunion(r) ?? 0) >= MES_INICIO_REGLA_MENSUAL);
        if (idxOct >= 0) {
          const rot = calcularRotacionJusta(ordenadas, profesionalesCoordinador, disponibilidadMap, idxOct);
          const cambiadas = ordenadas.slice(idxOct).filter(r => {
            const n = rot.get(r.id);
            if (!n) return false;
            return ROLES.some(rol => r.asignaciones.find(a => a.rol === rol)?.profesional_id !== n[rol])
              || r.asignaciones.length !== 3;
          });
          if (cambiadas.length > 0) {
            autoFixInProgressRef.current = true;
            const idsCambio = cambiadas.map(r => r.id);
            const okDel = await reunionesStore.eliminarAsignacionesMultiples(idsCambio);
            if (okDel) {
              const filas: { reunion_id: string; profesional_id: string; rol: RolReunion }[] = [];
              idsCambio.forEach(id => {
                const n = rot.get(id)!;
                ROLES.forEach(rol => filas.push({ reunion_id: id, profesional_id: n[rol], rol }));
              });
              if (await reunionesStore.asignarRolesMultiples(filas)) {
                reunionesData = await reunionesStore.getReuniones(ano);
                toast.success('Roles desde octubre reorganizados con la nueva rotación');
              } else {
                toast.error('No se pudieron guardar los roles reorganizados');
              }
            } else {
              toast.error('No se pudieron reorganizar los roles desde octubre');
            }
            autoFixInProgressRef.current = false;
          }
        }
      }

      setReuniones(reunionesData);
      setProfesionales(profesionalesCoordinador);
    } catch (error) {
      console.error('Error cargando datos:', error);
      toast.error('Error al cargar los datos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, [ano]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 to-secondary/5 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-secondary/5 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-3">
              <Calendar className="h-7 w-7 text-primary" />
              Roles de Reuniones
            </h1>
            <p className="text-muted-foreground mt-1">
              Asignación semanal de roles para reuniones de equipo coordinador
            </p>
              <div className="mt-3"><ExcelExportButton rows={reuniones.map(reunion => ({ ...reunion, ...Object.fromEntries(["reflexion", "coordinacion", "acta"].map(rol => [rol, reunion.asignaciones.filter(a => a.rol === rol).map(a => profesionales.filter(p => p.id === a.profesional_id).map(p => `${p.nombre} ${p.apellido}`).join(", ")).join(", ")])), asignaciones: reunion.asignaciones.map(a => ({ ...a, profesionalNombre: profesionales.filter(p => p.id === a.profesional_id).map(p => `${p.nombre} ${p.apellido}`).join(", ") })) }))} section="reuniones" title="Roles de Reuniones" /></div>
          </div>
          
          {/* Año actual */}
          <div className="flex items-center gap-2">
            <span className="text-lg font-semibold min-w-[60px] text-center bg-primary/10 px-4 py-2 rounded-md">{ano}</span>
          </div>
        </div>

        {/* Pestañas */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 h-auto">
            <TabsTrigger value="mensual" className="flex items-center gap-2 py-3">
              <CalendarDays className="h-4 w-4" />
              <span className="hidden sm:inline">Calendario Mensual</span>
              <span className="sm:hidden">Mensual</span>
            </TabsTrigger>
            <TabsTrigger value="anual" className="flex items-center gap-2 py-3">
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline">Calendario Anual</span>
              <span className="sm:hidden">Anual</span>
            </TabsTrigger>
            <TabsTrigger value="participantes" className="flex items-center gap-2 py-3">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Participantes</span>
              <span className="sm:hidden">Equipo</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="mensual" className="mt-6">
            <CalendarioMensual 
              reuniones={reuniones}
              profesionales={profesionales}
              onReunionesChange={cargarDatos}
              ano={ano}
            />
          </TabsContent>

          <TabsContent value="anual" className="mt-6">
            <CalendarioAnual 
              reuniones={reuniones}
              profesionales={profesionales}
              onReunionesChange={cargarDatos}
              ano={ano}
            />
          </TabsContent>

          <TabsContent value="participantes" className="mt-6">
            <GestionParticipantes profesionales={profesionales} reuniones={reuniones} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Reuniones;
