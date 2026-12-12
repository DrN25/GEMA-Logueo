import { useState, useEffect, useMemo, useCallback } from 'react';
import { calculateRowRmr } from '../../utils/formulaEngine';
import { FileText, Printer, Download, RefreshCw, Loader2 } from 'lucide-react';
import WaterControlReport from './WaterControlReport';
import DailyOperationReport from './DailyOperationReport';
import IndividualDrillholeReport, {
  type IndividualReportData,
  type IndividualReportFigures,
} from './IndividualDrillholeReport';
import SectionHeader from '../../components/ui/SectionHeader';
import SegmentedTabs from '../../components/ui/SegmentedTabs';
import './reportsPrint.css';
import {
  type Taladro,
  type TaladroSummary,
  type WaterReading,
  type ActivityRow,
  getNextDay,
  calculateHoursWithDates,
} from './reportsPdfHelpers';

interface ReportsPdfProps {
  activeTaladro: Taladro;
  taladros: TaladroSummary[];
  onSelectTaladro: (name: string) => void;
  apiBase?: string;
}

export default function ReportsPdf({ activeTaladro, taladros, onSelectTaladro, apiBase = '' }: ReportsPdfProps) {
  const [activeTab, setActiveTab] = useState<'individual' | 'water' | 'daily'>('individual');
  const [individualReport, setIndividualReport] = useState<IndividualReportData | null>(null);
  const [individualFigures, setIndividualFigures] = useState<IndividualReportFigures | null>(null);
  const [individualLoading, setIndividualLoading] = useState<boolean>(false);
  const [individualError, setIndividualError] = useState<string | null>(null);
  const [exportingType, setExportingType] = useState<'docx' | 'pdf' | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTurno, setSelectedTurno] = useState<'D' | 'N'>('D');

  // --- LOCAL STATES FOR PERSISTENCE ---
  const [waterReadings, setWaterReadings] = useState<WaterReading[]>([]);
  const [cliente, setCliente] = useState<string>('Servicio de Investigación Geotécnica');
  const [dailyReportMetadata, setDailyReportMetadata] = useState({
    supervisor: 'RD/RB',
    equipo: 'PE7-132',
    modelo: '-',
    desdeTime: '07:00',
    hastaTime: '19:00',
    paralizacion: '0 hrs',
    perforista: 'V. Estrada',
    ayudante1: 'P. Landa',
    ayudante2: 'J. Cardozo',
    jefeProyecto: 'C. Tavera',
    planActividades: '- Continuar con la perforación',
    observaciones: '',
    observacionesGenerales: '',
    otrosParalizaciones: '',
    depthFrom: '',
    depthTo: '',

    hoja: '',
    zona: '',

    profInicioNQ3: '',
    profInicioHQ3: '',
    profInicioCasing: '',
    profFinalNQ3: '',
    profFinalHQ3: '',
    profFinalCasing: '',
    longNQ3: '',
    longHQ3: '',
    longCasing: '',

    qaqcDesde: '-',
    qaqcHasta: '-',
    qaqcLong: '-',
    qaqcComentarios: '-',

    permEnsayo: '-',
    permDesde: '-',
    permHasta: '-',
    permTramo: '-',
    permTipo: '-',
    permTipoK: '-',
    permObs: '-',

    fotoDesde: '-',
    fotoHasta: '-',
    fotoAvance: '-',
    fotoComentarios: '-',

    insumo1_prod: '-',
    insumo1_cant: '-',
    insumo2_prod: '-',
    insumo2_cant: '-',

    recOrientacionLabel: '',
    muestraRocaLajaLabel: '',
    resumenPerforacionComentario: '-',
    resumenLogueoComentario: '-',
    resumenQaqcComentario: '-',
    resumenTeleviewComentario: '-',
    resumenPltComentario: '-',
    resumenMuestreoComentario: '-',
  });

  const [dailyActivities, setDailyActivities] = useState<ActivityRow[]>([]);

  const availableDates = useMemo<string[]>(() => {
    if (!activeTaladro) return [];
    const dates = new Set<string>();
    if (activeTaladro.fecha_registro) dates.add(activeTaladro.fecha_registro);
    activeTaladro.ensayos_plt?.forEach(p => {
      if (p.fecha) dates.add(p.fecha);
    });
    if (dates.size === 0) {
      dates.add(new Date().toISOString().split('T')[0]);
    }
    return Array.from(dates).sort();
  }, [activeTaladro]);

  const handlePrint = () => {
    window.print();
  };

  useEffect(() => {
    if (activeTaladro) {
      const dates = new Set<string>();
      if (activeTaladro.fecha_registro) dates.add(activeTaladro.fecha_registro);
      activeTaladro.ensayos_plt?.forEach(p => {
        if (p.fecha) dates.add(p.fecha);
      });
      const sortedDates = Array.from(dates).sort();
      setSelectedDate(sortedDates[sortedDates.length - 1] || new Date().toISOString().split('T')[0]);
      setSelectedTurno((activeTaladro.turno as 'D' | 'N') || 'D');
    }
  }, [activeTaladro?.name]);

  useEffect(() => {
    if (!activeTaladro) return;
    const key = `geolog_water_readings_${activeTaladro.name}`;
    const cached = localStorage.getItem(key);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed.length < 36) {
        const padded = [...parsed];
        for (let i = parsed.length; i < 36; i++) {
          padded.push({
            id: `w_empty_${i}_${Date.now()}`,
            fecha: '',
            hora: '',
            turno: '',
            nivelAgua: '',
            profundidad: '',
            observacion: ''
          });
        }
        setWaterReadings(padded);
      } else {
        setWaterReadings(parsed);
      }
    } else {
      let fmtDate = selectedDate;
      if (selectedDate.includes('-')) {
        const [y, m, d] = selectedDate.split('-');
        fmtDate = `${parseInt(d)}/${parseInt(m)}/${y}`;
      }
      const initial: WaterReading[] = [
        { id: 'w1', fecha: fmtDate, hora: '21:00', turno: 'N', nivelAgua: 9.40, profundidad: 45.50, observacion: 'Inicio de turno' },
        { id: 'w2', fecha: fmtDate, hora: '08:30', turno: 'D', nivelAgua: 9.40, profundidad: 45.50, observacion: 'Inicio de turno' },
        { id: 'w3', fecha: fmtDate, hora: '21:00', turno: 'N', nivelAgua: 12.10, profundidad: 79.30, observacion: 'Inicio de turno' }
      ];
      for (let i = initial.length; i < 36; i++) {
        initial.push({
          id: `w_empty_${i}_${Date.now()}`,
          fecha: '',
          hora: '',
          turno: '',
          nivelAgua: '',
          profundidad: '',
          observacion: ''
        });
      }
      setWaterReadings(initial);
      localStorage.setItem(key, JSON.stringify(initial));
    }
  }, [activeTaladro?.name]);

  useEffect(() => {
    if (!activeTaladro) return;
    const cached = localStorage.getItem(`geolog_client_${activeTaladro.name}`);
    if (cached) {
      setCliente(cached);
    } else {
      setCliente('Servicio de Investigación Geotécnica');
    }
  }, [activeTaladro?.name]);

  const handleClienteChange = (val: string) => {
    setCliente(val);
    if (activeTaladro) {
      localStorage.setItem(`geolog_client_${activeTaladro.name}`, val);
    }
  };

  const handleWaterReadingsChange = (updated: WaterReading[]) => {
    setWaterReadings(updated);
    if (activeTaladro) {
      localStorage.setItem(`geolog_water_readings_${activeTaladro.name}`, JSON.stringify(updated));
    }
  };

  useEffect(() => {
    if (!activeTaladro || !selectedDate) return;
    const key = `geolog_daily_${activeTaladro.name}_${selectedDate}_${selectedTurno}`;
    const cached = localStorage.getItem(key);

    const startDepth = activeTaladro.corridas[0]?.de || 0.0;
    const endDepth = activeTaladro.corridas[activeTaladro.corridas.length - 1]?.a || 0.0;

    if (cached) {
      const data = JSON.parse(cached);
      const acts = (data.activities || []).map((a: any) => ({
        ...a,
        desdeFecha: a.desdeFecha || selectedDate,
        hastaFecha: a.hastaFecha || selectedDate
      }));
      setDailyReportMetadata(data.metadata);
      setDailyActivities(acts);
    } else {
      const defaultMeta = {
        supervisor: 'RD/RB',
        equipo: 'PE7-132',
        modelo: '-',
        desdeTime: selectedTurno === 'D' ? '07:00' : '19:00',
        hastaTime: selectedTurno === 'D' ? '19:00' : '07:00',
        paralizacion: '0 hrs',
        perforista: 'V. Estrada',
        ayudante1: 'P. Landa',
        ayudante2: 'J. Cardozo',
        jefeProyecto: 'C. Tavera',
        planActividades: '- Continuar con la perforación',
        observaciones: 'Ingrese notas geológicas adicionales aquí...',
        observacionesGenerales: '',
        otrosParalizaciones: '',
        depthFrom: String(startDepth.toFixed(2)),
        depthTo: String(endDepth.toFixed(2)),

        hoja: '',
        zona: '',

        profInicioNQ3: '',
        profInicioHQ3: '',
        profInicioCasing: '',
        profFinalNQ3: '',
        profFinalHQ3: '',
        profFinalCasing: '',
        longNQ3: '',
        longHQ3: '',
        longCasing: '',

        qaqcDesde: '-',
        qaqcHasta: '-',
        qaqcLong: '-',
        qaqcComentarios: '-',

        permEnsayo: '-',
        permDesde: '-',
        permHasta: '-',
        permTramo: '-',
        permTipo: '-',
        permTipoK: '-',
        permObs: '-',

        fotoDesde: '-',
        fotoHasta: '-',
        fotoAvance: '-',
        fotoComentarios: '-',

        insumo1_prod: '-',
        insumo1_cant: '-',
        insumo2_prod: '-',
        insumo2_cant: '-',

        recOrientacionLabel: `Recuperación de línea de orientacion sondaje ${activeTaladro.name}`,
        muestraRocaLajaLabel: `Muestra de roca en laja ${startDepth.toFixed(2)} m - ${endDepth.toFixed(2)} m, sondaje ${activeTaladro.name}`,
        resumenPerforacionComentario: '-',
        resumenLogueoComentario: '-',
        resumenQaqcComentario: '-',
        resumenTeleviewComentario: '-',
        resumenPltComentario: '-',
        resumenMuestreoComentario: '-',
      };

      const defaultActivities: ActivityRow[] = selectedTurno === 'N' ? [
        { id: 'a1', actividad: 'TRASLADO DE PERSONAL', desdeFecha: selectedDate, desde: '19:00', hastaFecha: selectedDate, hasta: '19:30', horas: 0.5, idHerramienta: '-' },
        { id: 'a2', actividad: 'INSPECCION DE MAQUINA Y HERRAMIENTAS DE GESTION', desdeFecha: selectedDate, desde: '19:30', hastaFecha: selectedDate, hasta: '20:30', horas: 1.0, idHerramienta: '-' },
        { id: 'a3', actividad: 'NIVEL DE AGUA', desdeFecha: selectedDate, desde: '20:30', hastaFecha: selectedDate, hasta: '21:00', horas: 0.5, idHerramienta: '-' },
        { id: 'a4', actividad: 'ACONDICIONANDO SONDAJE', desdeFecha: selectedDate, desde: '21:00', hastaFecha: selectedDate, hasta: '21:30', horas: 0.5, idHerramienta: '-' },
        { id: 'a5', actividad: 'PERFORACION CON BROCA', desdeFecha: selectedDate, desde: '21:30', hastaFecha: getNextDay(selectedDate), hasta: '01:00', horas: 3.5, idHerramienta: '629435' },
        { id: 'a6', actividad: 'MOVIMIENTO DE TUBERIA PARA EL ENSANCHADO', desdeFecha: getNextDay(selectedDate), desde: '01:00', hastaFecha: getNextDay(selectedDate), hasta: '02:00', horas: 1.0, idHerramienta: '-' },
        { id: 'a7', actividad: 'DESCANSO DEL PERSONAL', desdeFecha: getNextDay(selectedDate), desde: '02:00', hastaFecha: getNextDay(selectedDate), hasta: '03:00', horas: 1.0, idHerramienta: '-' },
        { id: 'a8', actividad: 'MOVIMIENTO DE TUBERIA PARA EL ENSANCHADO', desdeFecha: getNextDay(selectedDate), desde: '03:00', hastaFecha: getNextDay(selectedDate), hasta: '03:30', horas: 0.5, idHerramienta: '-' },
        { id: 'a9', actividad: 'ENSANCHE CON TRICONO', desdeFecha: getNextDay(selectedDate), desde: '03:30', hastaFecha: getNextDay(selectedDate), hasta: '06:30', horas: 3.0, idHerramienta: '629436' },
        { id: 'a10', actividad: 'TRASLADO DE PERSONAL', desdeFecha: getNextDay(selectedDate), desde: '06:30', hastaFecha: getNextDay(selectedDate), hasta: '07:00', horas: 0.5, idHerramienta: '-' }
      ] : [
        { id: 'a1', actividad: 'TRASLADO DE PERSONAL', desdeFecha: selectedDate, desde: '07:00', hastaFecha: selectedDate, hasta: '07:30', horas: 0.5, idHerramienta: '-' },
        { id: 'a2', actividad: 'INSPECCION DE MAQUINA Y HERRAMIENTAS DE GESTION', desdeFecha: selectedDate, desde: '07:30', hastaFecha: selectedDate, hasta: '08:30', horas: 1.0, idHerramienta: '-' },
        { id: 'a3', actividad: 'PERFORACION CON BROCA', desdeFecha: selectedDate, desde: '08:30', hastaFecha: selectedDate, hasta: '13:00', horas: 4.5, idHerramienta: '629435' },
        { id: 'a4', actividad: 'DESCANSO DEL PERSONAL', desdeFecha: selectedDate, desde: '13:00', hastaFecha: selectedDate, hasta: '14:00', horas: 1.0, idHerramienta: '-' },
        { id: 'a5', actividad: 'PERFORACION CON BROCA', desdeFecha: selectedDate, desde: '14:00', hastaFecha: selectedDate, hasta: '18:00', horas: 4.0, idHerramienta: '629435' },
        { id: 'a6', actividad: 'TRASLADO DE PERSONAL', desdeFecha: selectedDate, desde: '18:00', hastaFecha: selectedDate, hasta: '19:00', horas: 1.0, idHerramienta: '-' }
      ];

      setDailyReportMetadata(defaultMeta);
      setDailyActivities(defaultActivities);
      localStorage.setItem(key, JSON.stringify({ metadata: defaultMeta, activities: defaultActivities }));
    }
  }, [activeTaladro?.name, selectedDate, selectedTurno]);

  const saveDailyReport = (meta: typeof dailyReportMetadata, acts: ActivityRow[]) => {
    setDailyReportMetadata(meta);
    setDailyActivities(acts);
    if (activeTaladro && selectedDate) {
      const key = `geolog_daily_${activeTaladro.name}_${selectedDate}_${selectedTurno}`;
      localStorage.setItem(key, JSON.stringify({ metadata: meta, activities: acts }));
    }
  };

  const handleMetadataChange = (meta: any) => {
    saveDailyReport(meta, dailyActivities);
  };

  const handleActivitiesChange = (acts: ActivityRow[]) => {
    saveDailyReport(dailyReportMetadata, acts);
  };

  const filteredCorridas = useMemo(() => {
    if (!activeTaladro || !activeTaladro.corridas) return [];
    const from = parseFloat(dailyReportMetadata.depthFrom);
    const to = parseFloat(dailyReportMetadata.depthTo);
    if (isNaN(from) || isNaN(to)) return activeTaladro.corridas;

    return activeTaladro.corridas.filter(c => c.de >= from && c.a <= to);
  }, [activeTaladro?.corridas, dailyReportMetadata.depthFrom, dailyReportMetadata.depthTo]);

  const runningTotals = useMemo(() => {
    let totalMeters = 0;
    let totalRec = 0;
    filteredCorridas.forEach(c => {
      totalMeters += (c.a - c.de);
      totalRec += c.rec_m;
    });

    const firstCorrida = filteredCorridas[0];
    const lastCorrida = filteredCorridas[filteredCorridas.length - 1];
    const desdeVal = firstCorrida ? firstCorrida.de.toFixed(2) : '0.00';
    const hastaVal = lastCorrida ? lastCorrida.a.toFixed(2) : '0.00';

    const avgRecPercent = totalMeters > 0 ? (totalRec / totalMeters) * 100 : 0.0;
    return {
      count: filteredCorridas.length,
      desde: desdeVal,
      hasta: hastaVal,
      meters: parseFloat(totalMeters.toFixed(2)),
      rec: parseFloat(totalRec.toFixed(2)),
      recPercent: parseFloat(avgRecPercent.toFixed(2))
    };
  }, [filteredCorridas]);

  const pltStats = useMemo(() => {
    if (!activeTaladro || !activeTaladro.ensayos_plt) {
      return { count: 0, label: '', avgUcs: 0 };
    }
    const matches = activeTaladro.ensayos_plt.filter(p => p.fecha === selectedDate);
    const count = matches.length;
    const ucsSum = matches.reduce((sum, p) => sum + (p.ucs || 0), 0);
    const avgUcs = count > 0 ? parseFloat((ucsSum / count).toFixed(1)) : 0;

    let label = '';
    if (count > 0) {
      const sorted = [...matches].sort((a, b) => a.nro_muestra.localeCompare(b.nro_muestra));
      const firstSample = sorted[0]?.nro_muestra || '';
      const lastSample = sorted[sorted.length - 1]?.nro_muestra || '';
      label = ` (M${firstSample}-M${lastSample})`;
    }
    return { count, label, avgUcs };
  }, [activeTaladro?.ensayos_plt, selectedDate]);

  const geomechMetrics = useMemo(() => {
    if (filteredCorridas.length === 0) {
      return {
        avgRqd: 0,
        avgRmr89: 0,
        dominantLito: '-',
        avgRmrClass: '-'
      };
    }

    let rqdSum = 0;
    let rmr89Sum = 0;
    const litoCount: Record<string, number> = {};

    filteredCorridas.forEach(c => {
      const length = c.a - c.de;
      const rqdPct = length > 0 ? (c.rqd_m / length) * 100 : 0;
      rqdSum += rqdPct;

      const rmrResult = calculateRowRmr(c, activeTaladro.nivel_freatico || 97.0);
      if (rmrResult && !rmrResult.error) {
        rmr89Sum += rmrResult.rmr_89 || 0;
      }

      const mainLito = c.lito3 && c.lito3 !== "-1" ? c.lito3 : c.lito1;
      if (mainLito) {
        litoCount[mainLito] = (litoCount[mainLito] || 0) + 1;
      }
    });

    let dominantLito = '-';
    let maxCount = 0;
    Object.entries(litoCount).forEach(([lito, count]) => {
      if (count > maxCount) {
        maxCount = count;
        dominantLito = lito;
      }
    });

    const avgRqd = rqdSum / filteredCorridas.length;
    const avgRmr89 = rmr89Sum / filteredCorridas.length;

    let avgRmrClass = '-';
    if (avgRmr89 >= 81) avgRmrClass = "Muy Buena";
    else if (avgRmr89 >= 61) avgRmrClass = "Buena";
    else if (avgRmr89 >= 41) avgRmrClass = "Regular";
    else if (avgRmr89 >= 21) avgRmrClass = "Mala";
    else if (avgRmr89 > 0) avgRmrClass = "Muy Mala";

    return {
      avgRqd: parseFloat(avgRqd.toFixed(1)),
      avgRmr89: parseFloat(avgRmr89.toFixed(1)),
      dominantLito,
      avgRmrClass
    };
  }, [filteredCorridas, activeTaladro.nivel_freatico]);

  const structuralStats = useMemo(() => {
    if (!activeTaladro || !activeTaladro.discontinuidades) {
      return { count: 0, avgJrc: 0 };
    }
    const from = parseFloat(dailyReportMetadata.depthFrom);
    const to = parseFloat(dailyReportMetadata.depthTo);
    if (isNaN(from) || isNaN(to)) return { count: 0, avgJrc: 0 };

    const matches = activeTaladro.discontinuidades.filter(d => {
      const p = Number(d.profundidad);
      return Number.isFinite(p) && p >= from && p <= to;
    });
    const count = matches.length;
    const jrcSum = matches.reduce((sum, d) => sum + (Number(d.jrc10) || 0), 0);
    const avgJrc = count > 0 ? parseFloat((jrcSum / count).toFixed(1)) : 0;

    return { count, avgJrc };
  }, [activeTaladro?.discontinuidades, dailyReportMetadata.depthFrom, dailyReportMetadata.depthTo]);

  const waterReadingsForDate = useMemo(() => {
    const [y, m, d] = selectedDate.split('-');
    const formatted = `${parseInt(d)}/${parseInt(m)}/${y}`;

    const matches = waterReadings.filter(w => (w.fecha === formatted || w.fecha === selectedDate) && w.nivelAgua !== '');

    const ini = matches.find(m => m.hora <= '12:00' || m.observacion.toLowerCase().includes('inic') || m.observacion.toLowerCase().includes('comienzo')) || { hora: '21:00:00', profundidad: runningTotals.desde, nivelAgua: '12.10', observacion: '-' };
    const fin = matches.find(m => m.hora > '18:00' || m.observacion.toLowerCase().includes('fin') || m.observacion.toLowerCase().includes('termino')) || { hora: '-', profundidad: '-', nivelAgua: '-', observacion: '-' };
    const add = matches.find(m => m !== ini && m !== fin) || { hora: '-', profundidad: '-', nivelAgua: '-', observacion: '-' };

    return { ini, add, fin };
  }, [waterReadings, selectedDate, runningTotals.desde]);

  const addActivityRow = () => {
    const newAct: ActivityRow = {
      id: `a_${Date.now()}`,
      actividad: '',
      desdeFecha: selectedDate,
      desde: '07:00',
      hastaFecha: selectedDate,
      hasta: '12:00',
      horas: 5.0,
      idHerramienta: '-'
    };
    saveDailyReport(dailyReportMetadata, [...dailyActivities, newAct]);
  };

  const removeActivityRow = (id: string) => {
    saveDailyReport(dailyReportMetadata, dailyActivities.filter(a => a.id !== id));
  };

  const handleActivityChange = (id: string, field: keyof ActivityRow, val: any) => {
    const updated = dailyActivities.map(a => {
      if (a.id === id) {
        const updatedRow = { ...a, [field]: val };
        if (field === 'desde' || field === 'hasta' || field === 'desdeFecha' || field === 'hastaFecha') {
          updatedRow.horas = calculateHoursWithDates(
            updatedRow.desdeFecha,
            updatedRow.desde,
            updatedRow.hastaFecha,
            updatedRow.hasta
          );
        }
        return updatedRow;
      }
      return a;
    });
    saveDailyReport(dailyReportMetadata, updated);
  };

  const azimutDisplay = activeTaladro.surveys[0]?.azimuth !== undefined ? `${activeTaladro.surveys[0].azimuth}°` : '-';

  const fetchIndividualPreview = useCallback(async (signal?: AbortSignal) => {
    if (!activeTaladro) return;
    setIndividualLoading(true);
    setIndividualError(null);
    setExportError(null);
    try {
      const res = await fetch(`${apiBase}/api/reports/individual/preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(activeTaladro),
        signal,
      });
      if (!res.ok) {
        const detail = await res.text();
        throw new Error(detail || `Error HTTP ${res.status}`);
      }
      const data = await res.json();
      setIndividualReport(data.report);
      setIndividualFigures(data.figures);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setIndividualError(err?.message || 'Error al generar vista previa del informe.');
    } finally {
      if (!signal?.aborted) {
        setIndividualLoading(false);
      }
    }
  }, [activeTaladro, apiBase]);

  useEffect(() => {
    if (activeTab !== 'individual' || !activeTaladro) return;
    const ctrl = new AbortController();
    void fetchIndividualPreview(ctrl.signal);
    return () => ctrl.abort();
  }, [activeTab, fetchIndividualPreview, activeTaladro]);

  const handleDownloadIndividualFile = async (format: 'docx' | 'pdf') => {
    if (!activeTaladro || exportingType) return;
    setExportingType(format);
    setExportError(null);
    try {
      const res = await fetch(`${apiBase}/api/reports/individual/${format}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(activeTaladro),
      });
      if (!res.ok) {
        let msg = `Error HTTP ${res.status}`;
        try {
          const j = await res.json();
          if (j?.detail) msg = String(j.detail);
        } catch {
          // ignore
        }
        throw new Error(msg);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeName = (activeTaladro.name || 'sondaje').replace(/[^A-Za-z0-9._-]+/g, '_');
      a.download = `Reporte_individual_${safeName}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setExportError(err?.message || `No se pudo descargar el archivo ${format.toUpperCase()}.`);
    } finally {
      setExportingType(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-y-auto space-y-4 select-text">
      <SectionHeader
        icon={<FileText size={18} />}
        title="Reportes e Informes Técnicos"
        subtitle={
          activeTab === 'individual'
            ? 'Informe técnico individual generado automáticamente desde el sondaje y convertido DOCX ↔ PDF'
            : 'Replicación exacta de formatos físicos A4 del proyecto de perforación'
        }
        className="no-print"
        actions={
          <>
            <SegmentedTabs
              activeTab={activeTab}
              onChange={setActiveTab}
              tabs={[
                { id: 'individual', label: 'Informe Individual' },
                { id: 'water', label: 'Control de Agua' },
                { id: 'daily', label: 'Reporte Diario' },
              ]}
            />
            {activeTab === 'individual' ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void fetchIndividualPreview()}
                  disabled={individualLoading}
                  title="Regenerar vista previa del informe"
                  className="flex items-center gap-1.5 bg-navy-900 hover:bg-navy-800 text-slate-200 font-bold text-xs px-3 py-2 rounded-lg border border-navy-700 shadow-sm active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={13} className={individualLoading ? 'animate-spin' : ''} />
                  <span>Actualizar</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadIndividualFile('docx')}
                  disabled={exportingType !== null || individualLoading}
                  className="flex items-center gap-1.5 bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-xs px-3.5 py-2 rounded-lg border border-cyan-500/20 shadow-md active:scale-95 transition-all cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  {exportingType === 'docx' ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                  <span>Descargar DOCX</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadIndividualFile('pdf')}
                  disabled={exportingType !== null || individualLoading}
                  className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-3.5 py-2 rounded-lg border border-emerald-500/20 shadow-md active:scale-95 transition-all cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  {exportingType === 'pdf' ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                  <span>Descargar PDF</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-4 py-2 rounded-lg border border-emerald-500/20 shadow-md active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <Printer size={14} />
                <span>Exportar PDF / Imprimir</span>
              </button>
            )}
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Taladro Activo</label>
            <select
              value={activeTaladro.name}
              onChange={(e) => onSelectTaladro(e.target.value)}
              className="w-full bg-navy-900 border border-navy-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none font-semibold"
            >
              {taladros.map(t => <option key={t.name} value={t.name}>{t.name}</option>)}
            </select>
          </div>

          {activeTab !== 'individual' && (
            <>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Fecha del Reporte</label>
                <div className="flex gap-1.5">
                  <select
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="flex-1 bg-navy-900 border border-navy-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none font-bold"
                  >
                    {availableDates.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="bg-navy-900 border border-navy-800 rounded-lg px-2 text-xs text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Turno del Reporte</label>
                <select
                  value={selectedTurno}
                  onChange={(e) => setSelectedTurno(e.target.value as 'D' | 'N')}
                  className="w-full bg-navy-900 border border-navy-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none font-bold"
                >
                  <option value="D">Día (D)</option>
                  <option value="N">Noche (N)</option>
                </select>
              </div>
            </>
          )}
        </div>
        {exportError && (
          <div className="mt-2 px-3 py-2 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-semibold">
            {exportError}
          </div>
        )}
      </SectionHeader>

      {/* WYSIWYG White Paper Container */}
      <div className={activeTab === 'individual' ? 'w-full max-w-[960px] mx-auto pb-8 select-text' : 'print-card w-full max-w-[950px] mx-auto bg-white text-zinc-900 border border-zinc-200 shadow-2xl p-6 md:p-8 rounded-lg select-text'}>

        {/* Tab 1: Water Control Report */}
        {activeTab === 'water' && (
          <WaterControlReport
            activeTaladro={activeTaladro}
            waterReadings={waterReadings}
            onWaterReadingsChange={handleWaterReadingsChange}
            cliente={cliente}
            onClienteChange={handleClienteChange}
          />
        )}

        {/* Tab 2: Daily Operation Report */}
        {activeTab === 'daily' && (
          <DailyOperationReport
            activeTaladro={activeTaladro}
            selectedDate={selectedDate}
            selectedTurno={selectedTurno}
            dailyReportMetadata={dailyReportMetadata}
            onMetadataChange={handleMetadataChange}
            dailyActivities={dailyActivities}
            onActivitiesChange={handleActivitiesChange}
            filteredCorridas={filteredCorridas}
            runningTotals={runningTotals}
            pltStats={pltStats}
            geomechMetrics={geomechMetrics}
            structuralStats={structuralStats}
            waterReadingsForDate={waterReadingsForDate}
            addActivityRow={addActivityRow}
            removeActivityRow={removeActivityRow}
            handleActivityChange={handleActivityChange}
            azimutDisplay={azimutDisplay}
          />
        )}

        {/* Tab 3: Individual Technical Drillhole Report */}
        {activeTab === 'individual' && (
          <IndividualDrillholeReport
            report={individualReport}
            figures={individualFigures}
            loading={individualLoading}
            error={individualError}
          />
        )}

      </div>
    </div>
  );
}