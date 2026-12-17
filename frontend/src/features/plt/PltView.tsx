import { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { BarChart3, Compass, FileSpreadsheet, Layers } from 'lucide-react';
import type { EnsayoPlt } from '../../types/taladro';
import type { ValidationAlert } from '../../types/validation';
import type { ProjectScope } from '../../utils/projectScope';
import ExcelImportModal from '../../components/common/ExcelImportModal';
import PltQaqcPanel from './components/PltQaqcPanel';
import PltInteractiveRegistro from './PltInteractiveRegistro';
import PltResumenTab from './PltResumenTab';
import PltExplorerTab from './PltExplorerTab';
import PltTaladroPicker from './PltTaladroPicker';
import {
  fetchTaladroPicker,
  type PltSearchParams,
  type PltSubTab,
  type PltTaladroPickerItem,
} from './pltApi';
import BaseEditableGrid from '../../components/common/BaseEditableGrid';
import {
  FOCUS_GRID_CELL_EVENT,
  dispatchFocusGridCell,
  type FocusCellEventDetail,
} from '../../components/common/grid/types';
import { usePltState } from './usePltState';
import { getPltColumns } from './pltColumns';
import GeotechModuleLayout from '../../components/layout/GeotechModuleLayout';
import './pltStation.css';

interface PltViewProps {
  apiBase?: string;
  selectedProject?: ProjectScope;
  pltSubTab?: PltSubTab;
  onPltSubTabChange?: (tab: PltSubTab) => void;
  explorerPreset?: Partial<PltSearchParams> | null;
  onExplorerPresetConsumed?: () => void;
  onSetExplorerPreset?: (preset: Partial<PltSearchParams> | null) => void;
  activeTaladroName?: string | null;
  onOpenTaladro?: (codigo: string) => void;
  ensayos_plt: EnsayoPlt[];
  onEnsayosPltChange: (plts: EnsayoPlt[]) => void;
  corridas: any[];
  collar: any;
  alerts: ValidationAlert[];
  darkMode?: boolean;
  onImportExcel?: (importedRows: any[]) => void;
  selectedRowIndex: number | null;
  onSelectRow: (index: number | null) => void;
}

const EDITABLE_FIELDS: (keyof EnsayoPlt)[] = [
  'fecha',
  'nro_muestra',
  'nro_caja',
  'corrida_desde',
  'corrida_hasta',
  'from_m',
  'to_m',
  'este_m',
  'norte_m',
  'elevacion_msnm',
  'tipo_de_ensayo',
  'diametro_taladro_nominacion',
  'litologia_1',
  'litologia_2',
  'litologia_3',
  'd_mm',
  'p_instr_kn',
  'tipo_rotura_code',
  'direccion_rotura_code',
  'ejecutadoPor',
  'observaciones'
];

const SUB_TABS = [
  { id: 'plt', label: 'Ensayos PLT Regulares' },
  { id: 'qaqc', label: 'Análisis QA/QC PLT' }
];

export default function PltView({
  apiBase = '',
  selectedProject = 'Todos',
  pltSubTab = 'resumen',
  onPltSubTabChange,
  explorerPreset = null,
  onExplorerPresetConsumed,
  onSetExplorerPreset,
  activeTaladroName = null,
  onOpenTaladro,
  ensayos_plt,
  onEnsayosPltChange,
  corridas,
  collar,
  alerts,
  darkMode = true,
  onImportExcel,
  selectedRowIndex,
  onSelectRow

}: PltViewProps) {
  const [viewMode, setViewMode] = useState<'interactivo' | 'tabla'>('interactivo');
  const [showKpis, setShowKpis] = useState(true);
  const [pickerTaladros, setPickerTaladros] = useState<PltTaladroPickerItem[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);

  useEffect(() => {
    if (pltSubTab !== 'registro' || pickerTaladros.length > 0) return;
    let alive = true;
    setPickerLoading(true);
    fetchTaladroPicker(apiBase)
      .then((items) => {
        if (alive) setPickerTaladros(items);
      })
      .catch(() => {
        if (alive) setPickerTaladros([]);
      })
      .finally(() => {
        if (alive) setPickerLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [apiBase, pltSubTab, pickerTaladros.length]);

  const {
    activeSubTab,
    setActiveSubTab,
    isImportModalOpen,
    setIsImportModalOpen,
    handleCellChange,
    updateRowPatch,
    applyBatchPatch,
    reorderRows,
    addRow,
    addSpecimenFromCorrida,
    deleteRow,
    duplicateRow,
    handleExportExcel
  } = usePltState({ apiBase, ensayos_plt, onEnsayosPltChange, corridas, collar, selectedRowIndex, onSelectRow });

  // Si se dispara enfoque de celda desde alertas globales en modo Tabla, asegurar pestaña de grilla activa
  useEffect(() => {
    const onFocusGrid = (evt: Event) => {
      const detail = (evt as CustomEvent<FocusCellEventDetail>).detail;
      if (detail?.idPrefix === 'plt-cell' && viewMode === 'tabla') {
        setActiveSubTab('plt');
      }
    };
    window.addEventListener(FOCUS_GRID_CELL_EVENT, onFocusGrid);
    return () => window.removeEventListener(FOCUS_GRID_CELL_EVENT, onFocusGrid);
  }, [viewMode, setActiveSubTab]);

  // --- PATRÓN DE CALLBACKS ESTABLES CON REF ---
  const cellChangeRef = useRef(handleCellChange);
  const deleteRowRef = useRef(deleteRow);
  const duplicateRowRef = useRef(duplicateRow);
  cellChangeRef.current = handleCellChange;
  deleteRowRef.current = deleteRow;
  duplicateRowRef.current = duplicateRow;

  const stableHandleCellChange = useCallback(
    (idx: number, field: keyof EnsayoPlt, val: any) => cellChangeRef.current(idx, field, val),
    []
  );
  const stableDeleteRow = useCallback(
    (idx: number) => deleteRowRef.current(idx),
    []
  );
  const stableDuplicateRow = useCallback(
    (idx: number) => duplicateRowRef.current(idx),
    []
  );

  const columns = useMemo(() => {
    return getPltColumns({
      darkMode,
      collar,
      handleCellChange: stableHandleCellChange,
      deleteRow: stableDeleteRow,
      duplicateRow: stableDuplicateRow
    });
  }, [darkMode, collar, stableHandleCellChange, stableDeleteRow, stableDuplicateRow]);

  const handleAlertFix = (fieldId: string) => {
    setActiveSubTab('plt');

    // Extraer índice y nombre de campo de "plt-cell-<col>-<idx>" o legado "plt-<col>-<idx>"
    const parts = fieldId.split('-');
    let index: number | null = null;
    let fieldName = '';

    if (parts.length >= 2) {
      const lastPart = parts[parts.length - 1];
      const parsedIndex = parseInt(lastPart, 10);
      if (!isNaN(parsedIndex)) {
        index = parsedIndex;
        if (parts[1] === 'cell' && parts.length >= 4) {
          fieldName = parts[2];
        } else {
          fieldName = parts[1];
        }
      }
    }

    if (index !== null) {
      onSelectRow(index); // Asegurar que la fila se seleccione en App.tsx
      if (fieldName) {
        setTimeout(() => {
          dispatchFocusGridCell({
            idPrefix: 'plt-cell',
            rowIndex: index!,
            colKey: fieldName,
            openEditor: true,
          });
        }, 60);
        return;
      }
    }

    setTimeout(() => {
      let el: HTMLElement | null = null;

      if (index !== null && fieldName) {
        el =
          document.getElementById(`plt-cell-${index}-${fieldName}`) ||
          document.getElementById(`plt-cell-${fieldName}-${index}`);
      }

      // Fallback a buscar por el fieldId original si existe en DOM
      if (!el) {
        el = document.getElementById(fieldId);
      }

      // Si aún no se ha renderizado el input, forzamos un click en el elemento TD
      if (!el && index !== null && fieldName) {
        const tdEl = document.getElementById(`plt-cell-td-${index}-${fieldName}`);
        if (tdEl) {
          tdEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
          tdEl.click();
          return;
        }
      }

      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        el.focus();
        if (el.tagName === 'INPUT') {
          (el as HTMLInputElement).select();
        }
      }
    }, 120);
  };

  const resolvedTaladroName = activeTaladroName || collar?.name || null;

  if (pltSubTab === 'resumen') {
    return (
      <div className="flex-1 min-w-0 overflow-y-auto p-2.5 sm:p-4 lg:p-6">
        <PltResumenTab
          apiBase={apiBase}
          selectedProject={selectedProject}
          onExplore={(preset) => {
            onSetExplorerPreset?.(preset || {});
            onPltSubTabChange?.('explorador');
          }}
          onOpenTaladro={(codigo) => {
            onOpenTaladro?.(codigo);
            onPltSubTabChange?.('registro');
          }}
          onNewRegister={() => onPltSubTabChange?.('registro')}
        />
      </div>
    );
  }

  if (pltSubTab === 'explorador') {
    return (
      <div className="flex-1 flex flex-col min-h-0 min-w-0 lg:overflow-hidden overflow-y-auto p-2.5 sm:p-4 lg:p-5">
        <PltExplorerTab
          apiBase={apiBase}
          selectedProject={selectedProject}
          darkMode={darkMode}
          initialPreset={explorerPreset}
          onPresetConsumed={onExplorerPresetConsumed}
          onOpenTaladro={(codigo) => {
            onOpenTaladro?.(codigo);
            onPltSubTabChange?.('registro');
          }}
          onGoToRegister={() => onPltSubTabChange?.('registro')}
        />
      </div>
    );
  }

  if (!resolvedTaladroName) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md glass-panel rounded-2xl border border-navy-800 bg-navy-900/95 p-7 shadow-2xl space-y-5 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-500">
            <Compass size={28} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-black text-slate-100 tracking-tight">
              Registro PLT por Sondaje
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Selecciona un sondaje para visualizar y registrar sus ensayos PLT regulares.
            </p>
          </div>
          <div className="text-left">
            <PltTaladroPicker
              taladros={pickerTaladros}
              selectedTaladro={null}
              loading={pickerLoading}
              label="Buscar sondaje"
              onSelect={(codigo) => {
                if (codigo) onOpenTaladro?.(codigo);
              }}
            />
          </div>
          {onPltSubTabChange && (
            <button
              type="button"
              onClick={() => onPltSubTabChange('resumen')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border border-navy-800 bg-navy-950 hover:bg-navy-850 text-slate-200 transition-colors cursor-pointer"
            >
              <BarChart3 size={14} className="text-cyan-400" />
              <span>Ver Resumen PLT</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {viewMode === 'interactivo' ? (
        <div className="flex-1 min-h-0 min-w-0 overflow-y-auto p-2 sm:p-4 lg:p-5">
          <PltInteractiveRegistro
            apiBase={apiBase}
            activeTaladroName={resolvedTaladroName}
            pickerTaladros={pickerTaladros}
            pickerLoading={pickerLoading}
            collar={collar}
            corridas={corridas}
            ensayosPlt={ensayos_plt}
            alerts={alerts}
            darkMode={darkMode}
            selectedRowIndex={selectedRowIndex}
            onSelectRow={onSelectRow}
            onOpenTaladro={(codigo) => {
              if (codigo) onOpenTaladro?.(codigo);
            }}
            onPatchRow={updateRowPatch}
            onPatchBatch={applyBatchPatch}
            onReorderRows={reorderRows}
            onAddSpecimenFromCorrida={addSpecimenFromCorrida}
            onDeleteRow={deleteRow}
            onSwitchToTable={() => {
              setActiveSubTab('plt');
              setViewMode('tabla');
            }}
            onOpenImport={() => setIsImportModalOpen(true)}
            onExportExcel={handleExportExcel}
          />
        </div>
      ) : (
        <GeotechModuleLayout
          activeSubTab={activeSubTab}
          setActiveSubTab={setActiveSubTab}
          subTabs={SUB_TABS}
          title="Registro de Ensayos PLT (Point Load Test)"
          subtitle="Ensayos de carga puntual diametral, axial y cilíndrico para determinación del UCS e índice ISRM"
          icon={<FileSpreadsheet size={18} />}
          tabBarExtra={
            <button
              type="button"
              onClick={() => setViewMode('interactivo')}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 text-xs font-bold cursor-pointer whitespace-nowrap transition-colors"
              title="Cambiar a la vista interactiva por muestra PLT"
            >
              <Layers size={13} />
              <span className="hidden sm:inline">Vista interactiva</span>
            </button>
          }
          showKpis={showKpis}
          setShowKpis={setShowKpis}
          showFilters={false}
          setShowFilters={() => {}}
          onImportClick={() => setIsImportModalOpen(true)}
          onExportClick={handleExportExcel}
          isExportDisabled={!ensayos_plt || ensayos_plt.length === 0}
          activeTaladroName={resolvedTaladroName}
          geologo={collar?.geologo || ''}
          onAddRow={addRow}
          addBtnLabel="Agregar Ensayo"
          recordCount={ensayos_plt.length}
          recordLabel="muestras"
        >
          {activeSubTab === 'plt' ? (
            <BaseEditableGrid
              data={ensayos_plt}
              columns={columns}
              selectedRowIndex={selectedRowIndex}
              onSelectRow={onSelectRow}
              onCellChange={stableHandleCellChange}
              alerts={alerts}
              idPrefix="plt-cell"
              onAddRow={addRow}
              getRowKey={(row, idx) => row.nro_muestra || idx}
              editableFields={EDITABLE_FIELDS}
              darkMode={darkMode}
              minWidth="3400px"
            />
          ) : (
            <div className="flex-1 overflow-y-auto min-h-0 pr-1 scrollbar-thin">
              <PltQaqcPanel
                activeTaladroName={resolvedTaladroName}
                proyecto={collar?.proyecto}
                ensayos_plt={ensayos_plt}
                alerts={alerts}
                onFocusField={handleAlertFix}
                onSwitchTab={setActiveSubTab}
                darkMode={darkMode}
              />
            </div>
          )}
        </GeotechModuleLayout>
      )}

      <ExcelImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        activeTaladroName={resolvedTaladroName}
        importType="PLT"
        onImport={(importedRows) => {
          if (onImportExcel) {
            onImportExcel(importedRows);
          }
        }}
      />
    </>
  );
}