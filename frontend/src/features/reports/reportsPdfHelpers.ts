/**
 * Shared types and date/time duration helpers for Printable Field Reports (PDF).
 */
export type { Survey, Corrida, Discontinuidad, EnsayoPlt, Collar, Taladro, TaladroSummary } from '../../types/taladro';

export interface WaterReading {
  id: string;
  fecha: string;
  hora: string;
  turno: string;
  nivelAgua: number | '';
  profundidad: number | '';
  observacion: string;
}

export interface ActivityRow {
  id: string;
  actividad: string;
  desdeFecha: string;
  desde: string;
  hastaFecha: string;
  hasta: string;
  horas: number;
  idHerramienta: string;
}

export const getNextDay = (dateStr: string): string => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr + 'T12:00:00');
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  } catch {
    return dateStr;
  }
};

export const calculateHours = (desde: string, hasta: string): number => {
  if (!desde || !hasta) return 0;
  const [h1, m1] = desde.split(':').map(Number);
  const [h2, m2] = hasta.split(':').map(Number);
  if (isNaN(h1) || isNaN(m1) || isNaN(h2) || isNaN(m2)) return 0;
  let diffMins = (h2 * 60 + m2) - (h1 * 60 + m1);
  if (diffMins < 0) {
    diffMins += 24 * 60;
  }
  return parseFloat((diffMins / 60).toFixed(2));
};

export const calculateHoursWithDates = (
  desdeF: string,
  desdeH: string,
  hastaF: string,
  hastaH: string
): number => {
  if (!desdeF || !desdeH || !hastaF || !hastaH) return 0;
  try {
    const d1 = new Date(`${desdeF}T${desdeH}`);
    const d2 = new Date(`${hastaF}T${hastaH}`);
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) {
      return calculateHours(desdeH, hastaH);
    }
    const diffMs = d2.getTime() - d1.getTime();
    if (diffMs <= 0) return 0;
    return parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2));
  } catch {
    return calculateHours(desdeH, hastaH);
  }
};
