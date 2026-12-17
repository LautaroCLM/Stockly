import React, { useRef, useState, useSyncExternalStore } from 'react';
import { ImageIcon, Loader2, Palette, Trash2, Upload } from 'lucide-react';
import { BACKGROUND_IMAGES } from '@/lib/background/catalog';
import { MAX_DIM, readBackgroundSetting, subscribeToBackground, writeBackgroundSetting } from '@/lib/background/backgroundSettings';
import { deleteCustomImage, saveCustomImage } from '@/lib/background/customImageStore';
import { BackgroundImageError, resizeImageFile } from '@/lib/background/resizeImage';
import { BackgroundTile } from './BackgroundTile';
import { useCustomBackgroundPreview } from './useCustomBackgroundPreview';

const COVER = 'absolute inset-0 w-full h-full object-cover';

/** Fondo del modo ultra: colores, uno de fábrica o una imagen propia guardada solo en este equipo. */
export const BackgroundPicker: React.FC = () => {
  const { choice, dim } = useSyncExternalStore(subscribeToBackground, readBackgroundSetting);
  const { preview, refresh } = useCustomBackgroundPreview();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      await saveCustomImage(await resizeImageFile(file));
      writeBackgroundSetting({ choice: 'custom' });
      refresh();
    } catch (e) {
      setError(e instanceof BackgroundImageError ? e.message : 'No se pudo guardar la imagen en este equipo.');
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const removeCustom = async () => {
    await deleteCustomImage().catch(() => undefined);
    writeBackgroundSetting(choice === 'custom' ? { choice: 'none' } : {});
    refresh();
  };

  return (
    <div className="rounded-lg border border-border bg-surface-2 p-2.5 space-y-2.5">
      <div className="flex items-center gap-3">
        <ImageIcon size={16} className="text-primary" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-text-primary">Fondo</p>
          <p className="text-[11px] text-text-muted">Se ve detrás del vidrio. Tu imagen queda guardada solo en este equipo.</p>
        </div>
      </div>

      <div role="radiogroup" aria-label="Fondo" className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        <BackgroundTile label="Colores" selected={choice === 'none'} onSelect={() => writeBackgroundSetting({ choice: 'none' })}>
          <span className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgb(var(--c-primary)/0.7),transparent_60%),radial-gradient(circle_at_80%_80%,rgb(var(--c-accent)/0.6),transparent_60%)] bg-bg flex items-center justify-center">
            <Palette size={16} className="text-white/80" />
          </span>
        </BackgroundTile>
        {BACKGROUND_IMAGES.map((b) => (
          <BackgroundTile key={b.id} label={b.label} selected={choice === b.id} onSelect={() => writeBackgroundSetting({ choice: b.id })}>
            <img src={b.thumb} alt="" loading="lazy" className={COVER} />
          </BackgroundTile>
        ))}
        {preview ? (
          <BackgroundTile label="Tu imagen" selected={choice === 'custom'} onSelect={() => writeBackgroundSetting({ choice: 'custom' })}>
            <img src={preview} alt="" className={COVER} />
          </BackgroundTile>
        ) : (
          <BackgroundTile label="Subir imagen" selected={false} dashed onSelect={() => fileInput.current?.click()}>
            <span className="absolute inset-0 flex items-center justify-center text-text-muted">
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
            </span>
          </BackgroundTile>
        )}
      </div>

      <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={(e) => void upload(e.target.files?.[0])} />
      {preview && (
        <div className="flex gap-3 text-[11px]">
          <button type="button" onClick={() => fileInput.current?.click()} disabled={busy}
            className="flex items-center gap-1 text-text-secondary hover:text-text-primary disabled:opacity-50">
            {busy ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />} Cambiar mi imagen
          </button>
          <button type="button" onClick={() => void removeCustom()} className="flex items-center gap-1 text-text-muted hover:text-danger">
            <Trash2 size={12} /> Quitar
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-[11px] text-danger">{error}</p>}

      {choice !== 'none' && (
        <label className="flex items-center gap-3 text-[11px] text-text-secondary">
          <span className="shrink-0">Velo sobre la imagen</span>
          <input type="range" min={0} max={MAX_DIM * 100} step={5} value={Math.round(dim * 100)}
            onChange={(e) => writeBackgroundSetting({ dim: Number(e.target.value) / 100 })} className="flex-1 accent-primary" />
          <span className="w-9 text-right tabular-nums">{Math.round(dim * 100)}%</span>
        </label>
      )}

      <p className="text-[10px] text-text-muted">
        Fotos de{' '}
        {BACKGROUND_IMAGES.map((b, i) => (
          <React.Fragment key={b.id}>
            {i > 0 && (i === BACKGROUND_IMAGES.length - 1 ? ' y ' : ', ')}
            <a href={b.authorUrl} target="_blank" rel="noreferrer" className="underline hover:text-text-secondary">{b.author}</a>
          </React.Fragment>
        ))}{' '}
        en Unsplash.
      </p>
    </div>
  );
};
