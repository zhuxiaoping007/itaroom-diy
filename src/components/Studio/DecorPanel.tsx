import { Landscape, RoomThumbnail } from './Previews';
import { useEffect, useRef, useState } from 'react';
import {
  Armchair,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowUpLeft,
  ArrowUpRight,
  BedDouble,
  ChevronRight,
  Check,
  Circle,
  Flower2,
  House,
  LampDesk,
  PanelsTopLeft,
  Paintbrush,
  RotateCcw,
  RotateCw,
  Rows3,
  Table2,
} from 'lucide-react';
import type { useRoomStore } from '../../hooks/useRoomStore';
import { ROOM_STYLES, OUTDOOR_SCENES, type RoomStyleTheme } from '../../constants/roomStyles';
import type { FurnitureId, FurniturePose, RoomStyleId } from '../../types/room';
import { origin } from '../../three/layout';
import { InlineColorPicker } from '../Common/ColorPickerPopover';

type Store = ReturnType<typeof useRoomStore>;
const furniture = [
  ['desk', '书桌', LampDesk],
  ['chair', '椅子', Armchair],
  ['cabinet', '痛柜', Rows3],
  ['bed', '床', BedDouble],
  ['coffee', '茶几', Table2],
  ['rug', '地毯', Circle],
  ['plant', '绿植', Flower2],
] as const;
const surfaces = {
  wall: {
    label: '墙纸',
    key: 'wallPattern',
    patterns: { plaster: '灰泥', panel: '护墙板', concrete: '水泥', cyber: '装甲' },
  },
  floor: {
    label: '地板',
    key: 'floorPattern',
    patterns: { planks: '木纹', tile: '方砖', herringbone: '人字拼' },
  },
  curtain: {
    label: '窗帘',
    key: 'curtainStyle',
    patterns: { drape: '布帘', blind: '百叶', none: '无窗帘' },
  },
  rug: {
    label: '地毯',
    key: 'rugPattern',
    patterns: { woven: '编织', stripe: '条纹', flower: '花朵' },
  },
} as const;
type Surface = keyof typeof surfaces;
const surfaceKeys = Object.keys(surfaces) as Surface[];
const palette = ['#F9F4EA', '#DBBE98', '#A47858', '#D67E77', '#F0BDCD', '#BCC9B3', '#849DAA', '#363B50'];

function Styles({
  selected,
  onChange,
}: {
  selected?: RoomStyleId;
  onChange: (style: RoomStyleId) => void;
}) {
  return (
    <div className="studio-grid studio-styles">
      {Object.values(ROOM_STYLES).map((style) => (
        <button
          key={style.id}
          title={style.desc}
          aria-pressed={selected === style.id}
          onClick={() => onChange(style.id)}
        >
          <RoomThumbnail id={style.id} />
          <span>{style.name}</span>
          {selected === style.id && <Check />}
        </button>
      ))}
    </div>
  );
}

function Materials({ theme, store }: { theme: RoomStyleTheme; store: Store }) {
  const { decor, setDecor, beginEdit, endEdit } = store;
  const [surface, setSurface] = useState<Surface>('wall');
  const [custom, setCustom] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!custom) return;
    picker.current?.scrollIntoView({ block: 'nearest' });
    window.addEventListener('pointerup', endEdit);
    window.addEventListener('pointercancel', endEdit);
    return () => {
      window.removeEventListener('pointerup', endEdit);
      window.removeEventListener('pointercancel', endEdit);
      endEdit();
    };
  }, [custom, endEdit]);
  const { label, key, patterns } = surfaces[surface];
  const modern = ['minimal', 'modern', 'cyber'].includes(theme.id);
  const rugStyle = decor.variants?.rug ?? theme.id;
  const defaults = {
    wallPattern: theme.wallKind,
    floorPattern: modern ? 'tile' : theme.id === 'cozy' ? 'herringbone' : 'planks',
    curtainStyle: modern ? 'blind' : 'drape',
    rugPattern:
      rugStyle === 'cute' ? 'flower' : ['modern', 'minimal'].includes(rugStyle) ? 'stripe' : 'woven',
  };
  const color = (target: Surface) =>
    decor[target] ??
    {
      wall: theme.wallMain,
      floor: theme.floorBase,
      curtain: theme.wardrobeFabric,
      rug: ROOM_STYLES[rugStyle].rugBase,
    }[target];
  const current = color(surface);
  const changeColor = (value: string) => setDecor({ [surface]: value });
  const activePattern = decor[key] ?? defaults[key];
  return (
    <section>
      <div className="studio-heading">
        <h3>材质与配色</h3>
        <button
          onClick={() => setDecor({ [surface]: undefined, [key]: undefined })}
          disabled={!decor[surface] && !decor[key]}
        >
          <RotateCcw />
          还原{label}
        </button>
      </div>
      <div className="studio-materials">
        <div
          className="studio-grid grid-cols-4 studio-parts"
          style={{ '--choice': surfaceKeys.indexOf(surface) } as React.CSSProperties}
        >
          {surfaceKeys.map((id) => (
            <button
              key={id}
              aria-pressed={surface === id}
              onClick={() => {
                setCustom(false);
                setSurface(id);
              }}
            >
              <i className="studio-dot" style={{ background: color(id) }} />
              {surfaces[id].label}
            </button>
          ))}
        </div>
        <div
          className="studio-grid studio-textures"
          style={{ gridTemplateColumns: 'repeat(' + Object.keys(patterns).length + ', 1fr)' }}
        >
          {Object.entries(patterns).map(([id, name]) => (
            <button key={id} aria-pressed={activePattern === id} onClick={() => setDecor({ [key]: id })}>
              <i className="studio-pattern" data-pattern={id} style={{ backgroundColor: current }} />
              {name}
            </button>
          ))}
        </div>
        {activePattern !== 'none' && (
          <>
            <div className="studio-swatches">
              {palette.map((hex) => (
                <button
                  key={hex}
                  aria-pressed={current.toUpperCase() === hex}
                  title={hex}
                  aria-label={label + ' ' + hex}
                  onClick={() => changeColor(hex)}
                >
                  <i style={{ background: hex }} />
                </button>
              ))}
              <button
                title={'自定义' + label + '颜色'}
                aria-label={'自定义' + label + '颜色'}
                aria-expanded={custom}
                aria-pressed={custom}
                onClick={() => setCustom(!custom)}
              >
                <Paintbrush />
              </button>
            </div>
            {custom && (
              <div ref={picker} className="studio-colors" onPointerDownCapture={beginEdit}>
                <InlineColorPicker
                  color={current}
                  swatches={[]}
                  onChange={changeColor}
                  onClose={() => setCustom(false)}
                />
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export function DecorPanel({
  store,
  onBedding,
  onReset,
}: {
  store: Store;
  onBedding: () => void;
  onReset: () => void;
}) {
  return (
    <>
      <section>
        <div className="studio-heading">
          <h3>房间风格</h3>
          <button onClick={onReset}>
            <House />
            空房 / 示例
          </button>
        </div>
        <Styles selected={store.roomStyle} onChange={store.setRoomStyle} />
      </section>
      <Materials theme={ROOM_STYLES[store.roomStyle]} store={store} />
      <button className="studio-link" onClick={onBedding}>
        <span className="sheet-sample" style={{ backgroundColor: store.bedding.sheetColor }}>
          <i style={{ backgroundColor: store.bedding.pillowColor }} />
          <b
            style={{
              backgroundColor: store.bedding.duvetColor,
              backgroundImage: store.bedding.duvetImageUrl
                ? 'url("' + store.bedding.duvetImageUrl + '")'
                : undefined,
            }}
          />
        </span>
        床品定制
        <ChevronRight />
      </button>
      <section>
        <div className="studio-heading">
          <h3>窗外景色</h3>
        </div>
        <div className="studio-grid grid-cols-3 studio-skies">
          {Object.values(OUTDOOR_SCENES).map(({ id, name, desc }) => {
            return (
              <button
                key={id}
                title={desc}
                aria-pressed={store.outdoorScene === id}
                onClick={() => store.setOutdoorScene(id)}
              >
                <Landscape id={id} />
                <span>{name}</span>
                {store.outdoorScene === id && <Check />}
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}

export function FurniturePanel({
  store,
  selected,
  onSelect,
  onChange,
  onBedding,
}: {
  store: Store;
  selected: FurnitureId;
  onSelect: (id: FurnitureId) => void;
  onChange: (id: FurnitureId, pose: FurniturePose) => void;
  onBedding: () => void;
}) {
  const [step, setStep] = useState(10);
  const pose = store.decor.furniture?.[selected] ?? origin;
  const variant = store.decor.variants?.[selected];
  const update = (patch: Partial<FurniturePose>) => onChange(selected, { ...pose, ...patch });
  const turn = (degrees: number) =>
    update({ angle: (pose.angle + (degrees * Math.PI) / 180) % (Math.PI * 2) });
  const degrees = (Math.round((pose.angle * 180) / Math.PI) + 360) % 360;
  const setVariant = (id?: RoomStyleId) =>
    store.setDecor({ variants: { ...store.decor.variants, [selected]: id } });
  const name = furniture.find(([id]) => id === selected)?.[1];
  return (
    <>
      <section>
        <div className="studio-heading">
          <h3>选择家具</h3>
          <small>可拖动画面中框选的家具</small>
        </div>
        <div className="studio-grid grid-cols-4">
          {furniture.map(([id, label, Icon]) => (
            <button key={id} aria-pressed={selected === id} onClick={() => onSelect(id)}>
              <Icon />
              {label}
            </button>
          ))}
        </div>
      </section>
      <section>
        <div className="studio-heading">
          <h3>调整{name}</h3>
          <button onClick={() => onChange(selected, origin)}>
            <RotateCcw />
            位置复位
          </button>
        </div>
        <div className="studio-grid grid-cols-3">
          {[2, 10, 25].map((n) => (
            <button key={n} aria-pressed={step === n} onClick={() => setStep(n)}>
              每步 {n} cm
            </button>
          ))}
        </div>
        <div className="studio-nudge">
          <div className="studio-grid grid-cols-2">
            <button
              aria-label="向左移动"
              title="向左移动"
              onClick={() => update({ x: pose.x - step / 100 })}
            >
              <ArrowUpLeft />
            </button>
            <button
              aria-label="向后移动"
              title="向后移动"
              onClick={() => update({ z: pose.z - step / 100 })}
            >
              <ArrowUpRight />
            </button>
            <button
              aria-label="向前移动"
              title="向前移动"
              onClick={() => update({ z: pose.z + step / 100 })}
            >
              <ArrowDownLeft />
            </button>
            <button
              aria-label="向右移动"
              title="向右移动"
              onClick={() => update({ x: pose.x + step / 100 })}
            >
              <ArrowDownRight />
            </button>
          </div>
          <div className="studio-grid grid-cols-2">
            <button onClick={() => turn(15)} aria-label="逆时针旋转15度">
              <RotateCcw />
              15°
            </button>
            <button onClick={() => turn(-15)} aria-label="顺时针旋转15度">
              <RotateCw />
              15°
            </button>
            <button onClick={() => turn(90)} aria-label="逆时针旋转90度">
              <RotateCcw />
              90°
            </button>
            <button onClick={() => turn(-90)} aria-label="顺时针旋转90度">
              <RotateCw />
              90°
            </button>
          </div>
        </div>
        <small>
          按全屋视角移动 · X {Math.round(pose.x * 100)} cm · Z {Math.round(pose.z * 100)} cm · {degrees}°
        </small>
      </section>
      <section>
        <div className="studio-heading">
          <h3>{name}款式</h3>
          <button aria-pressed={!variant} onClick={() => setVariant()}>
            <PanelsTopLeft />
            跟随房间
          </button>
        </div>
        <Styles selected={variant} onChange={setVariant} />
      </section>
      {selected === 'bed' && (
        <button className="studio-link" onClick={onBedding}>
          <BedDouble />
          床品定制
          <ChevronRight />
        </button>
      )}
    </>
  );
}
