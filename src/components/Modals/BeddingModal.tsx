import React, { useRef } from 'react';
import { BedDouble, Check, RotateCcw, Upload, X } from 'lucide-react';
import {
  BeddingConfig,
  BeddingPatternPreset,
  GoodsAsset,
} from '../../types/room';
import { DEFAULT_BEDDING } from '../../constants/roomConfig';
import { compressImageDataUrl, readFileAsDataUrl } from '../../utils/imageLoader';

interface BeddingModalProps {
  isOpen: boolean;
  bedding: BeddingConfig;
  goodsBox: GoodsAsset[];
  onChangeBedding: (patch: Partial<BeddingConfig>) => void;
  onClose: () => void;
}

const COLOR_SWATCHES = [
  { name: '奶油白', hex: '#EFECE5' },
  { name: '樱花粉', hex: '#F9D6E2' },
  { name: '雾霾蓝', hex: '#9BB7CC' },
  { name: '鼠尾草绿', hex: '#9FBAAE' },
  { name: '薰衣草紫', hex: '#D3C5F2' },
  { name: '深空灰', hex: '#555A64' },
];

export const BeddingModal: React.FC<BeddingModalProps> = ({
  isOpen,
  bedding,
  goodsBox,
  onChangeBedding,
  onClose,
}) => {
  const duvetInputRef = useRef<HTMLInputElement | null>(null);
  const pillowInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleUpload = async (target: 'duvet' | 'pillow', file: File) => {
    if (!file.type.startsWith('image/')) return;
    const rawUrl = await readFileAsDataUrl(file);
    const url = await compressImageDataUrl(rawUrl, 960);
    if (target === 'duvet') {
      onChangeBedding({ duvetImageUrl: url });
    } else {
      onChangeBedding({ pillowImageUrl: url });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="pastel-scroll max-h-[88cqh] w-full max-w-xl overflow-y-auto rounded-2xl border border-studio-line bg-studio-soft p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-studio-soft text-studio-ink">
              <BedDouble className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-studio-ink">床品定制</h2>
              <p className="text-[11px] text-studio-secondary">
                调整配色、织物纹理与印花图案
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-studio-secondary transition hover:bg-studio-soft hover:text-studio-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {/* 1. Independent Part Colors */}
          <div className="space-y-2.5 rounded-xl border border-studio-line bg-studio-paper p-3.5">
            {(
              [
                { key: 'duvetColor', label: '被套' },
                { key: 'sheetColor', label: '床单' },
                { key: 'pillowColor', label: '枕头' },
              ] as const
            ).map(({ key, label }) => (
              <div key={key} className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-studio-ink">{label}</span>
                <div className="flex items-center gap-1.5">
                  {COLOR_SWATCHES.map((sw) => {
                    const active = bedding[key].toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        title={sw.name}
                        onClick={() => onChangeBedding({ [key]: sw.hex })}
                        style={{ backgroundColor: sw.hex }}
                        className={`flex h-5 w-5 items-center justify-center rounded-full border transition ${
                          active
                            ? 'scale-110 border-studio-accent ring-1 ring-studio-accent ring-offset-1'
                            : 'border-black/15 hover:scale-105'
                        }`}
                      >
                        {active && (
                          <Check
                            className={`h-3 w-3 ${
                              sw.hex.toLowerCase() === '#555a64'
                                ? 'text-white'
                                : 'text-studio-ink'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                  <input
                    type="color"
                    value={bedding[key]}
                    onChange={(e) => onChangeBedding({ [key]: e.target.value })}
                    className="h-5 w-6 cursor-pointer rounded border border-studio-line bg-transparent p-0"
                    title="自定义颜色"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* 2. Fabric Preset Pattern */}
          <div className="rounded-xl border border-studio-line bg-studio-paper p-3.5">
            <span className="mb-2 block text-[11px] font-medium text-studio-secondary">
              织物纹理
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'solid', label: '纯色亚麻' },
                  { id: 'plaid', label: '格纹' },
                  { id: 'stripe', label: '条纹' },
                ] as Array<{ id: BeddingPatternPreset; label: string }>
              ).map((pat) => (
                <button
                  key={pat.id}
                  type="button"
                  onClick={() => onChangeBedding({ presetPattern: pat.id })}
                  className={`rounded-md py-1.5 text-xs font-medium transition ${
                    bedding.presetPattern === pat.id
                      ? 'bg-studio-tint text-studio-active'
                      : 'bg-studio-soft text-studio-ink hover:text-studio-ink'
                  }`}
                >
                  {pat.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Custom Anime Print Upload & GoodsBox Picker */}
          <div className="space-y-3 rounded-xl border border-studio-line bg-studio-paper p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-studio-secondary">
                印花图案
              </span>
              {(bedding.duvetImageUrl || bedding.pillowImageUrl) && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeBedding({
                      duvetImageUrl: undefined,
                      pillowImageUrl: undefined,
                    })
                  }
                  className="text-[11px] font-medium text-[#DC2626] hover:underline"
                >
                  清除印花
                </button>
              )}
            </div>

            <input
              ref={duvetInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload('duvet', file);
                e.target.value = '';
              }}
            />
            <input
              ref={pillowInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload('pillow', file);
                e.target.value = '';
              }}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => duvetInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-studio-line bg-studio-soft py-2 text-xs font-medium text-studio-ink transition hover:border-studio-accent hover:bg-studio-paper"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>上传被套图</span>
              </button>
              <button
                type="button"
                onClick={() => pillowInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-studio-line bg-studio-soft py-2 text-xs font-medium text-studio-ink transition hover:border-studio-accent hover:bg-studio-paper"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>上传枕套图</span>
              </button>
            </div>

            {/* Print Mode + Scale */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex rounded-lg bg-studio-soft p-0.5">
                <button
                  type="button"
                  onClick={() => onChangeBedding({ printMode: 'single' })}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    bedding.printMode === 'single'
                      ? 'bg-studio-tint text-studio-active'
                      : 'text-studio-ink hover:text-studio-ink'
                  }`}
                >
                  单幅居中
                </button>
                <button
                  type="button"
                  onClick={() => onChangeBedding({ printMode: 'tile' })}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    bedding.printMode === 'tile'
                      ? 'bg-studio-tint text-studio-active'
                      : 'text-studio-ink hover:text-studio-ink'
                  }`}
                >
                  平铺
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-studio-secondary">缩放</span>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.05}
                  value={bedding.printScale}
                  onChange={(e) =>
                    onChangeBedding({ printScale: parseFloat(e.target.value) })
                  }
                  className="pastel-slider w-24"
                />
                <span className="w-8 text-right text-[11px] font-medium tabular-nums text-studio-ink">
                  {bedding.printScale.toFixed(1)}x
                </span>
              </div>
            </div>

            {/* Pick directly from Goods Box */}
            {goodsBox.length > 0 && (
              <div className="border-t border-studio-line pt-2.5">
                <span className="mb-1.5 block text-[11px] font-medium text-studio-secondary">
                  从谷子盒选图
                </span>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {goodsBox.slice(0, 8).map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() =>
                        onChangeBedding({ duvetImageUrl: asset.imageDataUrl })
                      }
                      title={asset.name}
                      className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-studio-line bg-studio-soft p-0.5 transition hover:border-studio-accent"
                    >
                      <img
                        src={asset.imageDataUrl}
                        alt={asset.name}
                        className="h-full w-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onChangeBedding({ ...DEFAULT_BEDDING })}
            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-studio-ink transition hover:bg-studio-soft hover:text-studio-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>恢复默认</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-studio-brand px-4 py-2 text-xs font-medium text-white transition hover:brightness-110"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
};
