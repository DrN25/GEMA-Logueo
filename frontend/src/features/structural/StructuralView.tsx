import { useState, useMemo, useRef, useCallback } from 'react';
import { Share2, ArrowLeft, Layers, X } from 'lucide-react';
import * as XLSX from 'xlsx';
import type { ValidationAlert } from '../../types/validation';
import { computeRunTelemetryMetrics } from '../../utils/formulaEngine';
import {
  EST_STRUCTURE_OPTIONS,
  EST_WEATHERING_OPTIONS,
  findMatchingLggRunByDepth,
} from './estUiHelpers';
import ExcelImportModal from '../../components/common/ExcelImportModal';
import BaseEditableGrid from '../../components/common/BaseEditableGrid';
import { useStructuralState } from './useStructuralState';
import { getStructuralColumns, type Discontinuidad, type Corrida } from './structuralColumns';
import StructuralQaqcPanel from './components/StructuralQaqcPanel';
import GeotechModuleLayout from '../../components/layout/GeotechModuleLayout';
import EstInteractiveStation from './interactive/EstInteractiveStation';

interface StructuralViewProps {
  isActive?: boolean;
  discontinuidades: Discontinuidad[];
  corridas: Corrida[];
  onDiscontinuidadesChange: (discontinuidades: Discontinuidad[]) => void;
  geologo: string;
  activeTaladroName: string;
  serverTaladroName?: string;
  photoSyncNonce?: number;
  activeTaladroProyecto?: string;
  profFinalEoh?: number;
  waterTableM?: number;
  apiBase?: string;
  alerts: ValidationAlert[];
  onImportExcel?: (rawRows: any[]) => void;
  darkMode?: boolean;
  sidebarCollapsed?: boolean;
  onFocusField?: (fieldId: string) => void;
  selectedRowIndex: number | null;
  onSelectRow: (index: number | null) => void;
  returnToLggContext?: { corridaIndex: number; corridaLabel: string } | null;
  onReturnToLgg?: () => void;
  onDismissReturnToLgg?: () => void;
  onOpenRunInLgg?: (corridaIndex: number) => void;
}

const EDITABLE_COLS: (keyof Discontinuidad)[] = [
  'profundidad', 'lito1', 'lito2', 'lito3', 'tipo_estructura', 'alfa', 'beta', 'dip', 'azimuth', 'forma', 'rugosidad',
  'jrc10', 'abertura', 'weathering', 'espesor', 'relleno1', 'relleno2',
  'dureza_pared', 'agua', 'geotecnico', 'comentario'
];

const SUB_TABS = [
  { id: 'lgest', label: 'Logueo Estructural (LG EST)' },
  { id: 'qaqc', label: 'Análisis QA/QC' }
];

export default function StructuralView({
  isActive = true,
  discontinuidades,
  corridas,
  onDiscontinuidadesChange,
  geologo,
  activeTaladroName,
  serverTaladroName,
  photoSyncNonce = 0,
  activeTaladroProyecto = '',
  profFinalEoh,
  waterTableM = 97.0,
  apiBase = '',
  alerts,
  onImportExcel,
  darkMode = true,
  sidebarCollapsed = false,
  onFocusField,
  selectedRowIndex,
  onSelectRow,
  returnToLggContext = null,
  onReturnToLgg,
  onDismissReturnToLgg,
  onOpenRunInLgg,
}: StructuralViewProps) {
  const [viewMode, setViewMode] = useState<'interactivo' | 'tabla'>('interactivo');
  const [activeSubTab, setActiveSubTab] = useState<'lgest' | 'qaqc'>('lgest');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showKpis, setShowKpis] = useState(true);

  const {
    filteredDiscontinuidades,
    filterTipoEst,
    setFilterTipoEst,
    filterWeathering,
    setFilterWeathering,
    handleCellChange,
    patchDiscontinuidadRow,
    addDiscontinuidadRow,
    insertDiscontinuidadRow,
    deleteRow,
  } = useStructuralState({
    discontinuidades,
    corridas,
    onDiscontinuidadesChange,
    geologo,
    proyecto: activeTaladroProyecto,
    onSelectRow
  });

  // --- PATRÓN DE CALLBACKS ESTABLES CON REF ---
  const deleteRowRef = useRef(deleteRow);
  const insertRowRef = useRef(insertDiscontinuidadRow);

  deleteRowRef.current = deleteRow;
  insertRowRef.current = insertDiscontinuidadRow;

  const stableDeleteRow = useCallback(
    (idx: number) => deleteRowRef.current(idx),
    []
  );
  const stableInsertRow = useCallback(
    (idx: number) => insertRowRef.current(idx),
    []
  );

  // Enriquecer corridas con Rec%, RQD% y RMR usando la misma lógica SSOT de LGG para consistencia visual
  const enrichedCorridas = useMemo(
    () =>
      corridas.map((c) => {
        const metrics = computeRunTelemetryMetrics(c, waterTableM);
        return {
          ...c,
          rec_pct: c.rec_pct ?? metrics.rec_pct,
          rqd_pct: c.rqd_pct ?? metrics.rqd_pct,
          rmr76Score: metrics.rmr76Score,
          rmr89Score: metrics.rmr89Score,
          rmr76Class: metrics.rmr76Class,
          rmr89Class: metrics.rmr89Class,
        };
      }),
    [corridas, waterTableM]
  );

  // --- CONFIGURACIÓN DE COLUMNAS PARA EL GRID BASE ---
  const structuralColumns = useMemo(() => {
    return getStructuralColumns({
      darkMode,
      activeTaladroName,
      corridas,
      proyecto: activeTaladroProyecto,
      deleteRow: stableDeleteRow,
      insertDiscontinuidadRow: stableInsertRow,
    });
  }, [darkMode, activeTaladroName, corridas, activeTaladroProyecto, stableDeleteRow, stableInsertRow]);

  const handleExportExcel = () => {
    try {
      const exportRows = discontinuidades.map((disc) => {
        const depthNum = Number(disc.profundidad);
        const matchingCorrida =
          disc.profundidad !== '' && Number.isFinite(depthNum) && depthNum >= 0
            ? findMatchingLggRunByDepth(depthNum, corridas)
            : null;
        const lito1 = (disc as any).lito1 || disc.litologia || (matchingCorrida ? matchingCorrida.lito1 : '');
        const lito2 = (disc as any).lito2 ?? (matchingCorrida ? (matchingCorrida.lito2 || '') : '');
        const lito3 = (disc as any).lito3 ?? (matchingCorrida ? (matchingCorrida.lito3 || '') : '');

        return {
          'Nro': disc.id,
          'Taladro': activeTaladroName,
          'de:': disc.de,
          'a:': disc.a,
          'Profundidad (m)': disc.profundidad,
          'Lito 1': lito1,
          'Lito 2': lito2,
          'Lito 3': lito3,
          'Tipo de Estructura': disc.tipo_estructura,
          'Alfa (°)': disc.alfa,
          'Beta (°)': disc.beta,
          'Dip (°)': disc.dip ?? '',
          'Azimuth (°)': disc.azimuth ?? '',
          'Forma': disc.forma,
          'Rugosidad (ISRM)': disc.rugosidad,
          'JRC10': disc.jrc10,
          'Abertura (mm)': disc.abertura,
          'Grado Intemperismo': disc.weathering,
          'Espesor Relleno (mm)': disc.espesor,
          'Tipo de Relleno 1': disc.relleno1,
          'Tipo de Relleno 2': disc.relleno2 || '',
          'Dureza de la pared de Estructura': disc.dureza_pared,
          'Presen. Agua (ISRM)': disc.agua,
          'Geotécnico': disc.geotecnico,
          'Comentario': disc.comentario || '',
          'Corrida': disc.corrida
        };
      });

      const ws = XLSX.utils.json_to_sheet(exportRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'LG EST.');
      XLSX.writeFile(wb, `${activeTaladroName}_Logueo_Estructural.xlsx`);
    } catch (err) {
      console.error(err);
      alert('Error al exportar los datos a Excel.');
    }
  };

  const filterPanelContent = (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-navy-950/40 p-3.5 sm:p-4 border border-navy-800/60 rounded-xl">
      <div className="space-y-1">
        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Tipo Estructura</label>
        <select
          value={filterTipoEst}
          onChange={(e) => setFilterTipoEst(e.target.value)}
          className="w-full bg-navy-950 border border-navy-800 hover:border-navy-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="">TODAS</option>
          {EST_STRUCTURE_OPTIONS.filter(o => o !== "" && o !== "-1").map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Meteorización (Weathering)</label>
        <select
          value={filterWeathering}
          onChange={(e) => setFilterWeathering(e.target.value)}
          className="w-full bg-navy-950 border border-navy-800 hover:border-navy-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="">TODAS</option>
          {EST_WEATHERING_OPTIONS.filter(o => o !== "" && o !== "-1").map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <>
      {viewMode === 'interactivo' ? (
        <EstInteractiveStation
          isActive={isActive}
          discontinuidades={discontinuidades}
          corridas={enrichedCorridas}
          alerts={alerts}
          selectedRowIndex={selectedRowIndex}
          onSelectRow={onSelectRow}
          onCellChange={handleCellChange}
          onRowPatch={patchDiscontinuidadRow}
          onAddDiscontinuidad={addDiscontinuidadRow}
          onInsertDiscontinuidad={insertDiscontinuidadRow}
          onDeleteDiscontinuidad={deleteRow}
          darkMode={darkMode}
          activeTaladroName={activeTaladroName}
          serverTaladroName={serverTaladroName}
          photoSyncNonce={photoSyncNonce}
          activeTaladroGeologo={geologo}
          activeTaladroProyecto={activeTaladroProyecto}
          profFinalEoh={profFinalEoh}
          waterTableM={waterTableM}
          apiBase={apiBase}
          onImportClick={() => setIsImportModalOpen(true)}
          onExportClick={handleExportExcel}
          onSwitchToTable={() => setViewMode('tabla')}
          onOpenRunInLgg={onOpenRunInLgg}
          returnToLggContext={returnToLggContext}
          onReturnToLgg={onReturnToLgg}
          onDismissReturnToLgg={onDismissReturnToLgg}
        />
      ) : (
      <GeotechModuleLayout
        activeSubTab={activeSubTab}
        setActiveSubTab={setActiveSubTab}
        subTabs={SUB_TABS}
        tabBarExtra={
          <button
            type="button"
            onClick={() => setViewMode('interactivo')}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 text-xs font-bold cursor-pointer whitespace-nowrap transition-colors"
            title="Cambiar a la vista interactiva por estructura"
          >
            <Layers size={13} />
            <span className="hidden sm:inline">Vista interactiva</span>
          </button>
        }
        title="Logueo Estructural Orientado (LG EST)"
        subtitle="Registro individual de discontinuidades orientadas y parámetros de juntas"
        icon={<Share2 size={18} />}
        showKpis={showKpis}
        setShowKpis={setShowKpis}
        showFilters={showFilters}
        setShowFilters={setShowFilters}
        onImportClick={() => setIsImportModalOpen(true)}
        onExportClick={handleExportExcel}
        isExportDisabled={!discontinuidades || discontinuidades.length === 0}
        filterContent={filterPanelContent}
        activeTaladroName={activeTaladroName}
        geologo={geologo}
        onAddRow={addDiscontinuidadRow}
        addBtnLabel="Agregar estructura"
        recordCount={filteredDiscontinuidades.length}
        recordLabel={filteredDiscontinuidades.length === 1 ? 'estruc.' : 'estrucs.'}
        sidebarCollapsed={sidebarCollapsed}
      >
        {activeSubTab === 'lgest' ? (
          <div className="flex-1 flex flex-col min-h-0 gap-2">
            {returnToLggContext && onReturnToLgg && (
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border border-cyan-500/35 bg-cyan-500/10 text-xs">
                <div className="flex items-center gap-2 font-semibold text-slate-200">
                  <span>Editando discontinuidad vinculada desde {returnToLggContext.corridaLabel}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onReturnToLgg}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold transition-colors cursor-pointer"
                  >
                    <ArrowLeft size={13} />
                    <span>Volver a {returnToLggContext.corridaLabel} (LGG)</span>
                  </button>
                  {onDismissReturnToLgg && (
                    <button
                      type="button"
                      onClick={onDismissReturnToLgg}
                      aria-label="Cerrar acceso de retorno"
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-navy-800/60 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
            )}
            <BaseEditableGrid<{ disc: Discontinuidad, originalIndex: number }>
              data={filteredDiscontinuidades}
              columns={structuralColumns}
              selectedRowIndex={selectedRowIndex !== null ? filteredDiscontinuidades.findIndex(fd => fd.originalIndex === selectedRowIndex) : null}
              onSelectRow={(idx) => {
                if (filteredDiscontinuidades[idx]) {
                  onSelectRow(filteredDiscontinuidades[idx].originalIndex);
                } else {
                  onSelectRow(null);
                }
              }}
              onCellChange={(displayIdx, field, val) => {
                const origIdx = filteredDiscontinuidades[displayIdx]?.originalIndex;
                if (origIdx !== undefined) {
                  handleCellChange(origIdx, field as keyof Discontinuidad, val);
                }
              }}
              onAddRow={addDiscontinuidadRow}
              alerts={alerts}
              idPrefix="struct-cell"
              getRowKey={(row, idx) => row.disc.id || idx}
              getAlertRowIndex={(row) => row.originalIndex}
              editableFields={EDITABLE_COLS as any}
              darkMode={darkMode}
              minWidth="3000px"
            />
          </div>
        ) : (
          <StructuralQaqcPanel
            discontinuidades={discontinuidades}
            alerts={alerts}
            onFocusField={onFocusField}
            onSwitchTab={setActiveSubTab}
            darkMode={darkMode}
          />
        )}
      </GeotechModuleLayout>
      )}

      <ExcelImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        activeTaladroName={activeTaladroName}
        importType="STRUCT"
        onImport={(importedRows) => {
          if (onImportExcel) {
            onImportExcel(importedRows);
          }
        }}
      />
    </>
  );
}