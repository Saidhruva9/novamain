import React, { useId, useState } from 'react';
import { processCoverImage } from '../lib/gameBundle';

interface CoverArtPickerProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
}

export default function CoverArtPicker({
  value,
  onChange,
  label = 'Game Cover Art (Thumbnail)',
}: CoverArtPickerProps) {
  const inputId = useId();
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file?: File) => {
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      const dataUrl = await processCoverImage(file);
      onChange(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load cover image.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="cover-art-picker">
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-semibold">{label}</label>
        {value && (
          <button
            type="button"
            className="text-[11px] font-semibold text-red-400 hover:underline"
            onClick={() => {
              onChange('');
              setError(null);
            }}
          >
            Remove Cover
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-3 items-start">
        <label
          htmlFor={inputId}
          className="relative aspect-video w-full rounded-lg border border-dashed border-[var(--line)] bg-[var(--bg)] overflow-hidden flex flex-col items-center justify-center cursor-pointer hover:border-purple-400 transition-colors"
          title="Click to upload cover image"
        >
          <input
            id={inputId}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
              e.target.value = '';
            }}
          />
          {value ? (
            <img src={value} alt="Cover preview" className="w-full h-full object-cover" />
          ) : (
            <div className="text-center px-2 py-3">
              <div className="text-lg">🖼️</div>
              <div className="text-[11px] font-semibold">
                {processing ? 'Processing...' : 'Upload Cover'}
              </div>
              <div className="text-[10px] muted">PNG / JPG / WebP</div>
            </div>
          )}
        </label>

        <div className="flex flex-col gap-2">
          <input
            type="url"
            className="field text-xs"
            placeholder="Or paste cover image URL (https://... or /images/...)"
            value={value.startsWith('data:') ? '' : value}
            onChange={(e) => {
              setError(null);
              onChange(e.target.value);
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor={inputId} className="btn ghost sm cursor-pointer text-[11px]">
              {value ? 'Change Image File' : 'Choose Image File'}
            </label>
            <span className="text-[11px] muted">
              Recommended 16:9 (960×540). Auto-detected if your ZIP contains <code>cover.png</code> / <code>cover.webp</code> / <code>cover.jpg</code>.
            </span>
          </div>
          {error && <div className="text-[11px] text-red-400">{error}</div>}
        </div>
      </div>
    </div>
  );
}
