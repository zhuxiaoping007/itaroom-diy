import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import type { AtmosphereMode, BeddingConfig, Decor } from '../../types/room';
import type { FurnitureId } from '../../three/layout';
import { ROOM_STYLES, type RoomStyleTheme } from '../../constants/roomStyles';
import { loadCoverDataUrlTexture } from '../../three/proceduralTextures';
import { getCustomBeddingTexture } from '../../three/beddingTextures';
import { FurnitureUnit } from './FurnitureUnit';
import { Assembly } from './Furniture/parts';
import { Cabinet } from './Furniture/Cabinet';
import { Chair, Desk, Monitor } from './Furniture/Study';
import { Bed } from './Furniture/Bed';
import { floorPlant, Rug, TeaTable, WallFurniture } from './Furniture/Living';

interface RoomFurniture3DProps {
  theme: RoomStyleTheme;
  decor?: Decor;
  variants?: Partial<Record<FurnitureId, RoomStyleTheme['id']>>;
  atmosphere: AtmosphereMode;
  monitorWallpaper: string;
  bedding: BeddingConfig;
  lightboxImages: [string, string];
  onClickMonitor: () => void;
  onClickBed: () => void;
  onClickLightbox: (index: 0 | 1) => void;
}

function createPulledTissueGeometry(
  width: number,
  height: number,
  lean: number,
  phase: number,
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 14, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = (y + height * 0.5) / height;
    const u = x / (width * 0.5);
    const widthScale =
      (0.34 + 0.66 * Math.pow(t, 0.6)) * (1 - 0.38 * Math.pow(Math.max(0, t - 0.52) / 0.48, 1.5));
    const nx = x * widthScale;
    const ny = y + height * 0.5 + Math.sin((1 - Math.abs(u)) * Math.PI * 0.5) * 0.012 * t;
    const nz =
      Math.sin(t * Math.PI * 0.85) * 0.022 +
      t * t * lean +
      Math.sin(u * Math.PI * 2.2 + phase) * 0.008 * (0.2 + 0.8 * t);
    pos.setXYZ(i, nx, ny, nz);
  }
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function clickable(open: () => void) {
  return {
    onClick(e: ThreeEvent<MouseEvent>) {
      e.stopPropagation();
      if (e.delta <= 6) open();
    },
    onPointerOver(e: ThreeEvent<PointerEvent>) {
      e.stopPropagation();
      document.body.style.cursor = 'pointer';
    },
    onPointerOut() {
      document.body.style.cursor = '';
    },
  };
}

export const RoomFurniture3D: React.FC<RoomFurniture3DProps> = ({
  theme,
  decor,
  variants,
  atmosphere,
  monitorWallpaper,
  bedding,
  lightboxImages,
  onClickMonitor,
  onClickBed,
  onClickLightbox,
}) => {
  const [, setTexTick] = useState(0);

  const monitorTex = useMemo(
    () => loadCoverDataUrlTexture(monitorWallpaper, 0.76 / 0.42, () => setTexTick((n) => n + 1)),
    [monitorWallpaper],
  );
  const lightboxTex0 = useMemo(
    () => loadCoverDataUrlTexture(lightboxImages[0], 1, () => setTexTick((n) => n + 1)),
    [lightboxImages],
  );
  const lightboxTex1 = useMemo(
    () => loadCoverDataUrlTexture(lightboxImages[1], 1, () => setTexTick((n) => n + 1)),
    [lightboxImages],
  );

  useEffect(() => {
    monitorTex.needsUpdate = true;
    lightboxTex0.needsUpdate = true;
    lightboxTex1.needsUpdate = true;
  }, [monitorTex, lightboxTex0, lightboxTex1]);

  const tissueGeoPrimary = useMemo(() => createPulledTissueGeometry(0.115, 0.095, 0.022, 0.4), []);
  const tissueGeoSecondary = useMemo(() => createPulledTissueGeometry(0.092, 0.072, -0.014, 2.3), []);

  useEffect(() => {
    return () => {
      tissueGeoPrimary.dispose();
      tissueGeoSecondary.dispose();
    };
  }, [tissueGeoPrimary, tissueGeoSecondary]);

  const duvetCustomMap = useMemo(
    () =>
      getCustomBeddingTexture(
        bedding.duvetColor,
        bedding.presetPattern,
        bedding.duvetImageUrl,
        bedding.printMode,
        bedding.printScale,
        () => setTexTick((n) => n + 1),
      ),
    [
      bedding.duvetColor,
      bedding.presetPattern,
      bedding.duvetImageUrl,
      bedding.printMode,
      bedding.printScale,
    ],
  );
  const pillowCustomMap = useMemo(
    () =>
      getCustomBeddingTexture(
        bedding.pillowColor,
        bedding.presetPattern,
        bedding.pillowImageUrl,
        bedding.printMode,
        bedding.printScale,
        () => setTexTick((n) => n + 1),
      ),
    [
      bedding.pillowColor,
      bedding.presetPattern,
      bedding.pillowImageUrl,
      bedding.printMode,
      bedding.printScale,
    ],
  );

  const night = atmosphere === 'night';
  const style = (id: FurnitureId) => ROOM_STYLES[variants?.[id] ?? theme.id] ?? theme;

  return (
    <group>
      <FurnitureUnit id="rug">
        <group position={[-1.18, 0, -0.78]}>
          <Rug theme={style('rug')} decor={decor} />
        </group>
      </FurnitureUnit>

      <FurnitureUnit id="desk">
        <group position={[-1.9, 0, -0.75]}>
          <Desk theme={style('desk')} night={night} />
          <group position={[-0.095, 0.848, 0.884]}>
            {[tissueGeoPrimary, tissueGeoSecondary].map((geometry, i) => (
              <mesh
                key={i}
                geometry={geometry}
                position={[i ? -0.004 : 0.002, 0, i ? 0.004 : 0]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial
                  color={i ? '#f3f2ee' : '#faf9f6'}
                  roughness={0.9}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}
          </group>
          <group
            position={[-0.16, 1.04, -0.06]}
            rotation={[0, Math.PI / 2, 0]}
            {...clickable(onClickMonitor)}
          >
            <Monitor theme={style('desk')} texture={monitorTex} night={night} />
          </group>
        </group>
      </FurnitureUnit>

      <FurnitureUnit id="chair">
        <group position={[-1.12, 0, -0.77]} rotation={[0, -0.42, 0]}>
          <Chair theme={style('chair')} />
        </group>
      </FurnitureUnit>

      <WallFurniture theme={theme} night={night} />

      <FurnitureUnit id="cabinet">
        <group position={[-0.76, 0, -2.04]}>
          <Cabinet theme={style('cabinet')} night={night} />
          {([0, 1] as const).map((i) => {
            const tex = i ? lightboxTex1 : lightboxTex0;
            return (
              <group
                key={i}
                position={[0.72, i ? 1.34 : 1.78, -0.15]}
                {...clickable(() => onClickLightbox(i))}
              >
                <mesh castShadow>
                  <boxGeometry args={[0.4, 0.4, 0.032]} />
                  <meshStandardMaterial color="#f7f5f0" roughness={0.35} />
                </mesh>
                <mesh position={[0, 0, 0.018]}>
                  <planeGeometry args={[0.36, 0.36]} />
                  <meshStandardMaterial
                    map={tex}
                    emissiveMap={tex}
                    emissive="#fff"
                    emissiveIntensity={night ? 0.92 : 0.42}
                    roughness={0.32}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      </FurnitureUnit>

      <FurnitureUnit id="bed">
        <group position={[1.36, 0, -1.16]} {...clickable(onClickBed)}>
          <Bed
            night={night}
            theme={style('bed')}
            sheet={bedding.sheetColor}
            duvet={duvetCustomMap}
            pillowMap={pillowCustomMap}
          />
        </group>
      </FurnitureUnit>

      <FurnitureUnit id="plant">
        <group position={[1.98, 0, 0.24]}>
          <Assembly theme={style('plant')} model={floorPlant} night={night} />
        </group>
      </FurnitureUnit>

      <FurnitureUnit id="coffee">
        <group position={[0.24, 0, 1.24]} rotation={[0, 0.12, 0]}>
          <TeaTable theme={style('coffee')} />
        </group>
      </FurnitureUnit>
    </group>
  );
};
