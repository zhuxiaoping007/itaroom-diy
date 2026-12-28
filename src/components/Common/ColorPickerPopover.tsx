import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import { QUICKSAND_SWATCH_PALETTE } from '../../constants/roomConfig';

interface ColorPickerPopoverProps {
  color: string;
  anchorRect: DOMRect;
  onChange: (hex: string) => void;
  onClose: () => void;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface HSV {
  h: number; // 0..360
  s: number; // 0..100
  v: number; // 0..100
}

interface HSL {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 255, g: 110, b: 168 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function rgbToHsv({ r, g, b }: RGB): HSV {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;

  let h = 0;
  if (d > 1e-6) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max <= 1e-6 ? 0 : (d / max) * 100;
  const v = max * 100;
  return { h, s, v };
}

function hsvToRgb({ h, s, v }: HSV): RGB {
  const sn = clamp(s, 0, 100) / 100;
  const vn = clamp(v, 0, 100) / 100;
  const hn = ((h % 360) + 360) % 360;
  const c = vn * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = vn - c;

  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hn < 60) {
    rp = c;
    gp = x;
  } else if (hn < 120) {
    rp = x;
    gp = c;
  } else if (hn < 180) {
    gp = c;
    bp = x;
  } else if (hn < 240) {
    gp = x;
    bp = c;
  } else if (hn < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }

  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;

  let h = 0;
  let s = 0;
  if (d > 1e-6) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToRgb({ h, s, l }: HSL): RGB {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;

  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hn < 60) {
    rp = c;
    gp = x;
  } else if (hn < 120) {
    rp = x;
    gp = c;
  } else if (hn < 180) {
    gp = c;
    bp = x;
  } else if (hn < 240) {
    gp = x;
    bp = c;
  } else if (hn < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }

  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

export const ColorPickerPopover: React.FC<ColorPickerPopoverProps> = ({
  color,
  anchorRect,
  onChange,
  onClose,
}) => {
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const svBoxRef = useRef<HTMLDivElement | null>(null);
  const hueBarRef = useRef<HTMLDivElement | null>(null);

  const [hsv, setHsv] = useState<HSV>(() => rgbToHsv(hexToRgb(color)));
  const [hexDraft, setHexDraft] = useState<string>(() =>
    rgbToHex(hexToRgb(color)).replace('#', '')
  );
  const [pos, setPos] = useState<{ left: number; top: number }>({
    left: anchorRect.right + 12,
    top: anchorRect.top,
  });

  // Sync external color prop updates (preserving hue when color is achromatic)
  useEffect(() => {
    const targetHex = rgbToHex(hexToRgb(color));
    const currentHex = rgbToHex(hsvToRgb(hsv));
    if (targetHex !== currentHex) {
      const nextHsv = rgbToHsv(hexToRgb(targetHex));
      setHsv((prev) => ({
        h: nextHsv.s < 1 || nextHsv.v < 1 ? prev.h : nextHsv.h,
        s: nextHsv.s,
        v: nextHsv.v,
      }));
    }
    setHexDraft(targetHex.replace('#', ''));
  }, [color]);

  // Clamp position inside viewport next to anchor button
  useLayoutEffect(() => {
    const el = popoverRef.current;
    const width = el?.offsetWidth ?? 372;
    const height = el?.offsetHeight ?? 285;
    let left = anchorRect.right + 12;
    if (left + width > window.innerWidth - 12) {
      left = Math.max(12, anchorRect.left - width - 12);
    }
    if (left + width > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - width - 12);
    }
    let top = anchorRect.top - 24;
    if (top + height > window.innerHeight - 12) {
      top = Math.max(12, window.innerHeight - height - 12);
    }
    top = Math.max(12, top);
    setPos({ left, top });
  }, [anchorRect]);

  // Outside click & ESC dismissal
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const commitHsv = (next: HSV) => {
    setHsv(next);
    const hex = rgbToHex(hsvToRgb(next));
    setHexDraft(hex.replace('#', ''));
    onChange(hex);
  };

  const commitRgb = (nextRgb: RGB) => {
    const hex = rgbToHex(nextRgb);
    const nextHsv = rgbToHsv(nextRgb);
    setHsv((prev) => ({
      h: nextHsv.s < 1 || nextHsv.v < 1 ? prev.h : nextHsv.h,
      s: nextHsv.s,
      v: nextHsv.v,
    }));
    setHexDraft(hex.replace('#', ''));
    onChange(hex);
  };

  const currentRgb = hsvToRgb(hsv);
  const currentHex = rgbToHex(currentRgb);
  const currentHsl = rgbToHsl(currentRgb);

  const handleSvDrag = (clientX: number, clientY: number) => {
    const box = svBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const s = clamp(((clientX - rect.left) / Math.max(1, rect.width)) * 100, 0, 100);
    const v = clamp((1 - (clientY - rect.top) / Math.max(1, rect.height)) * 100, 0, 100);
    commitHsv({ ...hsv, s, v });
  };

  const handleHueDrag = (clientY: number) => {
    const bar = hueBarRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const h = clamp(((clientY - rect.top) / Math.max(1, rect.height)) * 360, 0, 359.9);
    commitHsv({ ...hsv, h });
  };

  const startDrag = (
    initialEvent: React.PointerEvent,
    onMoveFn: (x: number, y: number) => void
  ) => {
    initialEvent.preventDefault();
    initialEvent.stopPropagation();
    onMoveFn(initialEvent.clientX, initialEvent.clientY);

    const onMove = (ev: PointerEvent) => {
      onMoveFn(ev.clientX, ev.clientY);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return createPortal(
    <div
      ref={popoverRef}
      style={{ left: pos.left, top: pos.top }}
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed z-[120] w-[372px] select-none rounded-xl border border-[#ECECEF] bg-white p-3.5 shadow-xl"
    >
      <div className="flex gap-2.5">
        {/* 1. 2D Saturation x Value Square */}
        <div
          ref={svBoxRef}
          onPointerDown={(e) => startDrag(e, handleSvDrag)}
          style={{ backgroundColor: `hsl(${Math.round(hsv.h)}, 100%, 50%)` }}
          className="relative h-[210px] w-[210px] shrink-0 cursor-crosshair overflow-hidden rounded-lg border border-black/10"
        >
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(to right, #FFFFFF, rgba(255,255,255,0))',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(to top, #000000, rgba(0,0,0,0))',
            }}
          />
          <div
            style={{
              left: `${hsv.s}%`,
              top: `${100 - hsv.v}%`,
              backgroundColor: currentHex,
            }}
            className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(24,24,27,0.75)]"
          />
        </div>

        {/* 2. Vertical Rainbow Hue Bar */}
        <div
          ref={hueBarRef}
          onPointerDown={(e) => startDrag(e, (_x, y) => handleHueDrag(y))}
          style={{
            background:
              'linear-gradient(to bottom, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
          }}
          className="relative h-[210px] w-[20px] shrink-0 cursor-ns-resize rounded-md border border-black/10"
        >
          <div
            style={{ top: `${(hsv.h / 360) * 100}%` }}
            className="pointer-events-none absolute -left-0.5 -right-0.5 h-2 -translate-y-1/2 rounded-sm border border-[#18181B]/70 bg-white shadow-sm"
          />
        </div>

        {/* 3. Right Swatch + Editable HEX / RGB / HSL Info Panel */}
        <div className="flex w-[98px] flex-1 flex-col justify-between">
          <div
            className="h-10 w-full rounded-lg border border-black/10"
            style={{ backgroundColor: currentHex }}
          />

          <div className="mt-1.5 space-y-1 text-[10px]">
            {/* HEX */}
            <label className="flex items-center justify-between gap-1">
              <span className="font-medium text-[#71717A]">#</span>
              <input
                type="text"
                maxLength={6}
                value={hexDraft}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase();
                  setHexDraft(val);
                  if (val.length === 6) {
                    commitRgb(hexToRgb(val));
                  }
                }}
                onBlur={() => setHexDraft(currentHex.replace('#', ''))}
                className="w-[74px] rounded-md border border-[#E4E4E7] bg-[#F8F8FA] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#18181B] outline-none focus:border-[#18181B] focus:bg-white"
              />
            </label>

            {/* RGB */}
            {(
              [
                ['R', currentRgb.r, (n: number) => commitRgb({ ...currentRgb, r: n })],
                ['G', currentRgb.g, (n: number) => commitRgb({ ...currentRgb, g: n })],
                ['B', currentRgb.b, (n: number) => commitRgb({ ...currentRgb, b: n })],
              ] as Array<[string, number, (n: number) => void]>
            ).map(([label, val, apply]) => (
              <label key={label} className="flex items-center justify-between gap-1">
                <span className="font-medium text-[#71717A]">{label}</span>
                <input
                  type="number"
                  min={0}
                  max={255}
                  value={val}
                  onChange={(e) => {
                    const n = clamp(parseInt(e.target.value || '0', 10) || 0, 0, 255);
                    apply(n);
                  }}
                  className="w-[74px] rounded-md border border-[#E4E4E7] bg-[#F8F8FA] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#18181B] outline-none focus:border-[#18181B] focus:bg-white"
                />
              </label>
            ))}

            {/* HSL */}
            {(
              [
                ['H', currentHsl.h, 360, (n: number) => commitRgb(hslToRgb({ ...currentHsl, h: n }))],
                ['S', currentHsl.s, 100, (n: number) => commitRgb(hslToRgb({ ...currentHsl, s: n }))],
                ['L', currentHsl.l, 100, (n: number) => commitRgb(hslToRgb({ ...currentHsl, l: n }))],
              ] as Array<[string, number, number, (n: number) => void]>
            ).map(([label, val, maxVal, apply]) => (
              <label key={label} className="flex items-center justify-between gap-1">
                <span className="font-medium text-[#71717A]">{label}</span>
                <input
                  type="number"
                  min={0}
                  max={maxVal}
                  value={val}
                  onChange={(e) => {
                    const n = clamp(parseInt(e.target.value || '0', 10) || 0, 0, maxVal);
                    apply(n);
                  }}
                  className="w-[74px] rounded-md border border-[#E4E4E7] bg-[#F8F8FA] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#18181B] outline-none focus:border-[#18181B] focus:bg-white"
                />
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Footer Quick Swatches + Done */}
      <div className="mt-2.5 flex items-center justify-between border-t border-[#ECECEF] pt-2">
        <div className="flex items-center gap-1.5">
          {QUICKSAND_SWATCH_PALETTE.map((sw) => (
            <button
              key={sw.hex}
              type="button"
              onClick={() => commitRgb(hexToRgb(sw.hex))}
              title={`${sw.label} (${sw.hex})`}
              className={`h-4 w-4 rounded-full border transition hover:scale-110 ${
                currentHex === sw.hex.toUpperCase()
                  ? 'border-[#18181B] ring-2 ring-[#18181B]/20'
                  : 'border-black/15'
              }`}
              style={{ backgroundColor: sw.hex }}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1 rounded-md bg-[#18181B] px-2.5 py-1 text-[10px] font-medium text-white transition hover:bg-[#27272A]"
        >
          <Check className="h-3 w-3" />
          <span>完成</span>
        </button>
      </div>
    </div>,
    document.body
  );
};

interface InlineColorPickerProps {
  color: string;
  onChange: (hex: string) => void;
  swatches?: Array<{ hex: string; label?: string }>;
  onClose?: () => void;
}

export const InlineColorPicker: React.FC<InlineColorPickerProps> = ({
  color,
  onChange,
  swatches = QUICKSAND_SWATCH_PALETTE,
  onClose,
}) => {
  const svBoxRef = useRef<HTMLDivElement | null>(null);
  const hueBarRef = useRef<HTMLDivElement | null>(null);

  const [hsv, setHsv] = useState<HSV>(() => rgbToHsv(hexToRgb(color)));
  const [hexDraft, setHexDraft] = useState<string>(() =>
    rgbToHex(hexToRgb(color)).replace('#', '')
  );

  useEffect(() => {
    const targetHex = rgbToHex(hexToRgb(color));
    const currentHex = rgbToHex(hsvToRgb(hsv));
    if (targetHex !== currentHex) {
      const nextHsv = rgbToHsv(hexToRgb(targetHex));
      setHsv((prev) => ({
        h: nextHsv.s < 1 || nextHsv.v < 1 ? prev.h : nextHsv.h,
        s: nextHsv.s,
        v: nextHsv.v,
      }));
    }
    setHexDraft(targetHex.replace('#', ''));
  }, [color]);

  const commitHsv = (next: HSV) => {
    setHsv(next);
    const hex = rgbToHex(hsvToRgb(next));
    setHexDraft(hex.replace('#', ''));
    onChange(hex);
  };

  const commitRgb = (nextRgb: RGB) => {
    const hex = rgbToHex(nextRgb);
    const nextHsv = rgbToHsv(nextRgb);
    setHsv((prev) => ({
      h: nextHsv.s < 1 || nextHsv.v < 1 ? prev.h : nextHsv.h,
      s: nextHsv.s,
      v: nextHsv.v,
    }));
    setHexDraft(hex.replace('#', ''));
    onChange(hex);
  };

  const currentHex = rgbToHex(hsvToRgb(hsv));

  const handleSvDrag = (clientX: number, clientY: number) => {
    const box = svBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const s = clamp(((clientX - rect.left) / Math.max(1, rect.width)) * 100, 0, 100);
    const v = clamp((1 - (clientY - rect.top) / Math.max(1, rect.height)) * 100, 0, 100);
    commitHsv({ ...hsv, s, v });
  };

  const handleHueDrag = (clientX: number) => {
    const bar = hueBarRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const h = clamp(((clientX - rect.left) / Math.max(1, rect.width)) * 360, 0, 359.9);
    commitHsv({ ...hsv, h });
  };

  const startDrag = (
    initialEvent: React.PointerEvent,
    onMoveFn: (x: number, y: number) => void
  ) => {
    initialEvent.preventDefault();
    initialEvent.stopPropagation();
    onMoveFn(initialEvent.clientX, initialEvent.clientY);

    const onMove = (ev: PointerEvent) => onMoveFn(ev.clientX, ev.clientY);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="mt-1.5 space-y-2 rounded-lg border border-studio-line bg-studio-soft p-2 select-none"
    >
      {/* Compact 2D Saturation x Value Square */}
      <div
        ref={svBoxRef}
        onPointerDown={(e) => startDrag(e, handleSvDrag)}
        style={{ backgroundColor: `hsl(${Math.round(hsv.h)}, 100%, 50%)` }}
        className="relative h-[120px] w-full cursor-crosshair overflow-hidden rounded-md border border-black/10"
      >
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to right, #FFFFFF, rgba(255,255,255,0))',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to top, #000000, rgba(0,0,0,0))',
          }}
        />
        <div
          style={{
            left: `${hsv.s}%`,
            top: `${100 - hsv.v}%`,
            backgroundColor: currentHex,
          }}
          className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(24,24,27,0.7)]"
        />
      </div>

      {/* Horizontal Rainbow Hue Bar */}
      <div
        ref={hueBarRef}
        onPointerDown={(e) => startDrag(e, (x) => handleHueDrag(x))}
        style={{
          background:
            'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
        }}
        className="relative h-3 w-full cursor-ew-resize rounded-full border border-black/10"
      >
        <div
          style={{ left: `${(hsv.h / 360) * 100}%` }}
          className="pointer-events-none absolute -top-0.5 -bottom-0.5 w-2 -translate-x-1/2 rounded-sm border border-black/70 bg-white shadow-sm"
        />
      </div>

      {/* HEX Input + Swatches + Done */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span
            className="h-5 w-5 shrink-0 rounded border border-black/15"
            style={{ backgroundColor: currentHex }}
          />
          <div className="flex items-center rounded-md border border-studio-line bg-studio-paper px-1.5 py-0.5">
            <span className="mr-0.5 text-[10px] font-medium text-studio-secondary">#</span>
            <input
              type="text"
              maxLength={6}
              value={hexDraft}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase();
                setHexDraft(val);
                if (val.length === 6) commitRgb(hexToRgb(val));
              }}
              onBlur={() => setHexDraft(currentHex.replace('#', ''))}
              className="w-[52px] bg-transparent font-mono text-[10px] font-medium text-studio-ink outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {swatches.map((sw) => (
            <button
              key={sw.hex}
              type="button"
              onClick={() => commitRgb(hexToRgb(sw.hex))}
              title={sw.label ? `${sw.label} (${sw.hex})` : sw.hex}
              className={`h-3.5 w-3.5 rounded-full border transition hover:scale-110 ${
                currentHex === sw.hex.toUpperCase()
                  ? 'border-studio-accent ring-1 ring-studio-accent ring-offset-1'
                  : 'border-black/15'
              }`}
              style={{ backgroundColor: sw.hex }}
            />
          ))}
        </div>
      </div>

      {onClose && (
        <div className="flex justify-end border-t border-studio-line pt-1.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-studio-brand px-2.5 py-0.5 text-[10px] font-medium text-white transition hover:brightness-110"
          >
            完成
          </button>
        </div>
      )}
    </div>
  );
};
