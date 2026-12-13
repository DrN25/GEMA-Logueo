import React, { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Maximize2, Trash2, RefreshCw, X, AlertCircle } from 'lucide-react';
import type { RunPhotoInfo } from './interactiveHelpers';

interface RunPhotoCardProps {
  sondajeName: string;
  runKey: string;
  runLabel: string;
  photoInfo?: RunPhotoInfo;
  apiBase: string;
  onPhotoUpdated: (runKey: string, info: RunPhotoInfo | null) => void;
}

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export default function RunPhotoCard({
  sondajeName,
  runKey,
  runLabel,
  photoInfo,
  apiBase,
  onPhotoUpdated,
}: RunPhotoCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [captionDraft, setCaptionDraft] = useState(photoInfo?.caption || '');
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setCaptionDraft(photoInfo?.caption || '');
    setErrorMsg(null);
  }, [runKey, photoInfo?.caption]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen]);

  const cleanBase = apiBase ? apiBase.replace(/\/+$/, '') : '';
  const resolveImgUrl = (rawUrl: string) =>
    rawUrl.startsWith('http') ? rawUrl : `${cleanBase}${rawUrl}`;

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !sondajeName) return;

    if (file.size > MAX_PHOTO_BYTES) {
      setErrorMsg('La fotografía supera el máximo permitido de 5 MB.');
      return;
    }

    setUploading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (captionDraft.trim()) {
        formData.append('caption', captionDraft.trim());
      }
      const res = await fetch(
        `${cleanBase}/api/lgg-photos/${encodeURIComponent(sondajeName)}/${encodeURIComponent(runKey)}`,
        { method: 'POST', body: formData }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Error HTTP ${res.status}`);
      }
      const data = await res.json();
      onPhotoUpdated(runKey, {
        url: resolveImgUrl(data.url),
        caption: data.caption || captionDraft.trim() || `${runLabel}`,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo subir la fotografía.');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveCaption = async () => {
    if (!photoInfo || !sondajeName) return;
    const trimmed = captionDraft.trim();
    if (trimmed === (photoInfo.caption || '')) return;
    try {
      await fetch(
        `${cleanBase}/api/lgg-photos/${encodeURIComponent(sondajeName)}/${encodeURIComponent(runKey)}/caption`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ caption: trimmed }),
        }
      );
      onPhotoUpdated(runKey, { ...photoInfo, caption: trimmed });
    } catch {
      setErrorMsg('No se pudo actualizar la descripción de la foto.');
    }
  };

  const handleDelete = async () => {
    if (!sondajeName) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `${cleanBase}/api/lgg-photos/${encodeURIComponent(sondajeName)}/${encodeURIComponent(runKey)}`,
        { method: 'DELETE' }
      );
      if (!res.ok) {
        throw new Error(`Error HTTP ${res.status}`);
      }
      onPhotoUpdated(runKey, null);
    } catch {
      setErrorMsg('No se pudo eliminar la fotografía.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <section
      aria-label="Fotografía de caja de la corrida"
      className="rounded-xl border border-navy-800 bg-navy-900/50 p-3 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
          <Camera size={14} className="text-cyan-400" />
          <span>Foto de Caja</span>
        </h4>
        <span className="text-xs font-semibold text-slate-400">
          {photoInfo ? '1 / 1 adjunta' : '0 / 1 (máx. 5 MB)'}
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelected}
        className="hidden"
      />

      {photoInfo ? (
        <div className="space-y-2">
          <div className="relative aspect-video rounded-lg overflow-hidden border border-navy-800 bg-navy-950 group">
            <img
              src={resolveImgUrl(photoInfo.url)}
              alt={photoInfo.caption || `Caja ${runLabel}`}
              className="w-full h-full object-cover cursor-zoom-in transition-transform duration-300 group-hover:scale-[1.03]"
              onClick={() => setLightboxOpen(true)}
            />
            <div className="absolute top-2 right-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Ver fotografía en pantalla completa"
                title="Ampliar fotografía"
                className="p-1.5 rounded-lg bg-[#0f172a]/85 text-white hover:bg-[#1e293b] shadow cursor-pointer"
              >
                <Maximize2 size={13} />
              </button>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                aria-label="Reemplazar fotografía"
                title="Reemplazar fotografía"
                className="p-1.5 rounded-lg bg-cyan-600/90 text-white hover:bg-cyan-500 shadow cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={13} className={uploading ? 'animate-spin' : ''} />
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={uploading}
                aria-label="Eliminar fotografía"
                title="Eliminar fotografía"
                className="p-1.5 rounded-lg bg-red-600/90 text-white hover:bg-red-500 shadow cursor-pointer disabled:opacity-50"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>

          <input
            type="text"
            value={captionDraft}
            onChange={(e) => setCaptionDraft(e.target.value)}
            onBlur={handleSaveCaption}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            placeholder="Nota o número de caja (ej. Caja 04 · seco)..."
            className="w-full rounded-lg border border-navy-700 bg-navy-950/75 px-2.5 py-1.5 text-xs font-medium text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading || !sondajeName}
          className="w-full aspect-[16/7] rounded-lg border-2 border-dashed border-navy-700 hover:border-cyan-500/60 bg-navy-950/40 hover:bg-navy-950/80 flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer disabled:opacity-50"
        >
          {uploading ? (
            <RefreshCw size={18} className="animate-spin text-cyan-400" />
          ) : (
            <Camera size={18} />
          )}
          <span className="text-xs font-bold">
            {uploading ? 'Subiendo fotografía...' : 'Adjuntar foto de caja'}
          </span>
        </button>
      )}

      {errorMsg && (
        <div className="flex items-start gap-1.5 text-xs font-semibold text-red-500">
          <AlertCircle size={13} className="shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {lightboxOpen && photoInfo && createPortal(
        <div
          className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="bg-navy-900 border border-navy-700 rounded-2xl max-w-5xl w-full p-4 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-navy-800 pb-2">
              <p className="text-sm font-bold text-slate-100">
                {sondajeName} · {runLabel} {photoInfo.caption ? `— ${photoInfo.caption}` : ''}
              </p>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Cerrar vista ampliada"
                className="p-1.5 rounded-lg bg-navy-800 text-slate-200 hover:bg-navy-700 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <img
              src={resolveImgUrl(photoInfo.url)}
              alt={photoInfo.caption || runLabel}
              className="w-full h-auto max-h-[80vh] object-contain mx-auto rounded-lg"
            />
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}
