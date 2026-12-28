import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { AtmosphereMode, BeddingConfig } from '../../types/room';
import { RoomStyleTheme } from '../../constants/roomStyles';
import {
  getBeddingTextures,
  getDeskMatTexture,
  getMiniArtworkTexture,
  getPegboardTextures,
  getPersianRugTextures,
  getWoodTextures,
  loadCoverDataUrlTexture,
} from '../../three/proceduralTextures';
import { getCustomBeddingTexture } from '../../three/beddingTextures';

interface RoomFurniture3DProps {
  theme: RoomStyleTheme;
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
  phase: number
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 14, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = (y + height * 0.5) / height;
    const u = x / (width * 0.5);
    const widthScale =
      (0.34 + 0.66 * Math.pow(t, 0.6)) *
      (1 - 0.38 * Math.pow(Math.max(0, t - 0.52) / 0.48, 1.5));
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

function createWrinkledDuvetGeometry(
  width: number,
  height: number,
  length: number
): THREE.BufferGeometry {
  const geom = new THREE.BoxGeometry(width, height, length, 28, 6, 38);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const nx = x / (width / 2);
    const nz = z / (length / 2);
    const edgeDrop = Math.pow(Math.max(0, Math.abs(nx) - 0.72) / 0.28, 2) * 0.045;
    const footDrop = Math.pow(Math.max(0, nz - 0.78) / 0.22, 2) * 0.04;

    if (y > 0) {
      const fold1 = Math.sin(x * 7.5 + z * 4.2) * 0.013;
      const fold2 = Math.cos(x * 13.0 - z * 8.5) * 0.007;
      const fold3 = Math.sin(z * 11.5 + Math.cos(x * 5.0)) * 0.006;
      const puff = (1 - nx * nx * 0.35) * 0.018;
      pos.setY(i, y + fold1 + fold2 + fold3 + puff - edgeDrop - footDrop);
    } else {
      pos.setY(i, y - edgeDrop * 0.6 - footDrop * 0.6);
    }
  }
  geom.computeVertexNormals();
  return geom;
}

function createSculptedPillowGeometry(
  width: number,
  height: number,
  depth: number
): THREE.BufferGeometry {
  const geom = new THREE.BoxGeometry(width, height, depth, 18, 8, 14);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = x / (width / 2);
    const nz = z / (depth / 2);
    const r2 = Math.min(1, nx * nx * 0.55 + nz * nz * 0.55);
    const dome = Math.cos(r2 * (Math.PI / 2)) * (height * 0.48);
    const centerDip = Math.exp(-(nx * nx * 4 + nz * nz * 4)) * (height * 0.14);
    const signY = y >= 0 ? 1 : -1;
    pos.setY(i, y * 0.45 + signY * (dome - (signY > 0 ? centerDip : 0)));
  }
  geom.computeVertexNormals();
  return geom;
}

const PottedPlant: React.FC<{
  position: [number, number, number];
  scale?: number;
  potColor?: string;
}> = ({ position, scale = 1, potColor = '#A8694C' }) => (
  <group position={position} scale={scale}>
    <mesh castShadow receiveShadow position={[0, 0.12, 0]}>
      <cylinderGeometry args={[0.12, 0.09, 0.24, 16]} />
      <meshStandardMaterial color={potColor} roughness={0.75} />
    </mesh>
    <mesh position={[0, 0.235, 0]}>
      <cylinderGeometry args={[0.11, 0.11, 0.015, 14]} />
      <meshStandardMaterial color="#3B2C22" roughness={0.95} />
    </mesh>
    {[
      [0, 0.34, 0, 0.1, 0.2],
      [-0.08, 0.31, 0.06, -0.45, 0.4],
      [0.08, 0.32, 0.05, 0.42, -0.35],
      [0.02, 0.36, -0.07, -0.25, -0.4],
    ].map(([lx, ly, lz, rx, rz], idx) => (
      <mesh
        key={idx}
        castShadow
        position={[lx, ly, lz]}
        rotation={[rx, idx * 0.85, rz]}
        scale={[1.05, 0.2, 1.5]}
      >
        <sphereGeometry args={[0.08, 9, 7]} />
        <meshStandardMaterial color="#588B53" roughness={0.62} />
      </mesh>
    ))}
  </group>
);

const MiniFramedPrint: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: [number, number];
  frameColor: string;
  variant: 0 | 1 | 2 | 3;
}> = ({
  position,
  rotation = [0, 0, 0],
  size = [0.22, 0.26],
  frameColor,
  variant,
}) => {
  const artTex = useMemo(() => getMiniArtworkTexture(variant), [variant]);
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[size[0], size[1], 0.018]} />
        <meshStandardMaterial color={frameColor} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[size[0] - 0.032, size[1] - 0.032]} />
        <meshStandardMaterial map={artTex} roughness={0.78} />
      </mesh>
    </group>
  );
};

export const RoomFurniture3D: React.FC<RoomFurniture3DProps> = ({
  theme,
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
    [monitorWallpaper]
  );
  const lightboxTex0 = useMemo(
    () => loadCoverDataUrlTexture(lightboxImages[0], 1, () => setTexTick((n) => n + 1)),
    [lightboxImages]
  );
  const lightboxTex1 = useMemo(
    () => loadCoverDataUrlTexture(lightboxImages[1], 1, () => setTexTick((n) => n + 1)),
    [lightboxImages]
  );

  useEffect(() => {
    monitorTex.needsUpdate = true;
    lightboxTex0.needsUpdate = true;
    lightboxTex1.needsUpdate = true;
  }, [monitorTex, lightboxTex0, lightboxTex1]);

  const tissueGeoPrimary = useMemo(
    () => createPulledTissueGeometry(0.115, 0.095, 0.022, 0.4),
    []
  );
  const tissueGeoSecondary = useMemo(
    () => createPulledTissueGeometry(0.092, 0.072, -0.014, 2.3),
    []
  );

  useEffect(() => {
    return () => {
      tissueGeoPrimary.dispose();
      tissueGeoSecondary.dispose();
    };
  }, [tissueGeoPrimary, tissueGeoSecondary]);

  const woodOak = useMemo(
    () => getWoodTextures(theme.woodPrimary, theme.woodGrain, false, 1),
    [theme.woodPrimary, theme.woodGrain]
  );
  const woodDesk = useMemo(
    () => getWoodTextures(theme.woodSecondary, theme.woodGrain, false, 1),
    [theme.woodSecondary, theme.woodGrain]
  );
  const pegboardTex = useMemo(
    () => getPegboardTextures(theme.woodSecondary),
    [theme.woodSecondary]
  );
  const persianRugTex = useMemo(
    () => getPersianRugTextures(theme.rugBase, theme.rugPattern),
    [theme.rugBase, theme.rugPattern]
  );
  const deskMatTex = useMemo(() => getDeskMatTexture(theme.ledAccent), [theme.ledAccent]);

  // Custom DIY Bedding PBR Maps + Bump
  const clothBump = useMemo(() => getBeddingTextures('#FFFFFF', '#CCCCCC', 2).bumpMap, []);
  const duvetCustomMap = useMemo(
    () =>
      getCustomBeddingTexture(
        bedding.duvetColor,
        bedding.presetPattern,
        bedding.duvetImageUrl,
        bedding.printMode,
        bedding.printScale,
        () => setTexTick((n) => n + 1)
      ),
    [
      bedding.duvetColor,
      bedding.presetPattern,
      bedding.duvetImageUrl,
      bedding.printMode,
      bedding.printScale,
    ]
  );
  const pillowCustomMap = useMemo(
    () =>
      getCustomBeddingTexture(
        bedding.pillowColor,
        bedding.presetPattern,
        bedding.pillowImageUrl,
        bedding.printMode,
        bedding.printScale,
        () => setTexTick((n) => n + 1)
      ),
    [
      bedding.pillowColor,
      bedding.presetPattern,
      bedding.pillowImageUrl,
      bedding.printMode,
      bedding.printScale,
    ]
  );

  const duvetGeom = useMemo(() => createWrinkledDuvetGeometry(1.06, 0.09, 1.56), []);
  const pillowGeom = useMemo(() => createSculptedPillowGeometry(0.58, 0.14, 0.36), []);

  useEffect(() => {
    return () => {
      duvetGeom.dispose();
      pillowGeom.dispose();
    };
  }, [duvetGeom, pillowGeom]);

  const isNight = atmosphere === 'night';
  const puckGlow = isNight ? 2.8 : 1.75;

  // Fairy light bead positions framing the corner showcase cabinet
  const fairyPoints = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    // Left vertical edge of showcase (X = -1.78, Z = -1.80)
    for (let i = 0; i < 10; i++) {
      pts.push([-1.78, 0.84 + i * 0.18, -1.8]);
    }
    // Top cornice edge across showcase (X: -1.76 .. +0.26, Y = 2.48, Z = -1.80)
    for (let i = 0; i < 12; i++) {
      pts.push([-1.7 + i * 0.18, 2.48 - Math.sin(i * 0.9) * 0.04, -1.8]);
    }
    // Right vertical edge of showcase (X = +0.28, Z = -1.80)
    for (let i = 0; i < 10; i++) {
      pts.push([0.28, 0.84 + i * 0.18, -1.8]);
    }
    return pts;
  }, []);

  return (
    <group>
      {/* ================= 1. LEFT WALL ITA-DESK + MONITOR + PEGBOARD (Reference Image 1) ================= */}
      {/* Ornate Vintage Rug under desk */}
      <mesh
        receiveShadow
        position={[-1.18, 0.01, -0.78]}
        userData={{ surfaceType: 'horizontal' }}
      >
        <boxGeometry args={[1.64, 0.016, 1.64]} />
        <meshStandardMaterial
          map={persianRugTex.map}
          bumpMap={persianRugTex.bumpMap}
          bumpScale={0.016}
          roughnessMap={persianRugTex.roughnessMap}
          roughness={0.94}
        />
      </mesh>

      {/* Main Oak Desk along Left Wall (X: -2.23..-1.57, Z: -1.88..+0.38, top Y = 0.74m) */}
      <group position={[-1.9, 0, -0.75]}>
        <mesh
          castShadow
          receiveShadow
          position={[0, 0.72, 0]}
          userData={{ surfaceType: 'horizontal' }}
        >
          <boxGeometry args={[0.66, 0.04, 2.26]} />
          <meshStandardMaterial
            map={woodDesk.map}
            bumpMap={woodDesk.bumpMap}
            roughnessMap={woodDesk.roughnessMap}
            roughness={0.5}
          />
        </mesh>
        {/* Solid Wood Front & Rear Side Panel Legs */}
        <mesh castShadow receiveShadow position={[0, 0.35, 1.09]}>
          <boxGeometry args={[0.62, 0.7, 0.04]} />
          <meshStandardMaterial map={woodDesk.map} roughness={0.55} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.35, -1.09]}>
          <boxGeometry args={[0.62, 0.7, 0.04]} />
          <meshStandardMaterial map={woodDesk.map} roughness={0.55} />
        </mesh>
        {/* Under-desk PC tower */}
        <mesh castShadow receiveShadow position={[-0.1, 0.22, -0.72]}>
          <boxGeometry args={[0.22, 0.44, 0.4]} />
          <meshStandardMaterial color="#EFECE6" roughness={0.5} />
        </mesh>

        {/* Anime Desk Mat + Mechanical Keyboard + Wrist Rest + Mouse */}
        <mesh receiveShadow position={[0.04, 0.744, -0.04]}>
          <boxGeometry args={[0.38, 0.005, 0.84]} />
          <meshStandardMaterial map={deskMatTex} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0.04, 0.758, -0.04]}>
          <boxGeometry args={[0.14, 0.022, 0.38]} />
          <meshStandardMaterial color="#F3EFEA" roughness={0.5} />
        </mesh>
        <mesh castShadow position={[0.14, 0.754, -0.04]}>
          <boxGeometry args={[0.06, 0.014, 0.36]} />
          <meshStandardMaterial map={woodOak.map} roughness={0.55} />
        </mesh>
        <mesh castShadow position={[0.04, 0.756, -0.34]}>
          <boxGeometry args={[0.09, 0.02, 0.06]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
        </mesh>

        {/* Switch Dock + Pastel Handheld Console + Round Speaker + Pen Organizer */}
        <group position={[-0.1, 0.78, -0.06]}>
          <mesh castShadow>
            <boxGeometry args={[0.04, 0.09, 0.18]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.4} />
          </mesh>
          <mesh position={[0.022, 0.01, -0.075]}>
            <boxGeometry args={[0.012, 0.08, 0.032]} />
            <meshStandardMaterial color="#87E3C6" roughness={0.4} />
          </mesh>
          <mesh position={[0.022, 0.01, 0.075]}>
            <boxGeometry args={[0.012, 0.08, 0.032]} />
            <meshStandardMaterial color="#9CD4FF" roughness={0.4} />
          </mesh>
        </group>
        <mesh castShadow position={[-0.08, 0.78, 0.25]} rotation={[0, Math.PI / 2, 0]}>
          <cylinderGeometry args={[0.042, 0.042, 0.055, 16]} />
          <meshStandardMaterial color="#ECEAE4" roughness={0.45} />
        </mesh>
        <group position={[-0.1, 0.79, 0.78]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.16, 0.1, 0.24]} />
            <meshStandardMaterial color="#2C2E35" roughness={0.5} />
          </mesh>
          {/* Recessed dark extraction slot */}
          <mesh position={[0, 0.0508, 0]}>
            <boxGeometry args={[0.022, 0.002, 0.13]} />
            <meshStandardMaterial color="#111216" roughness={0.88} />
          </mesh>
          {/* Pulled-out white tissues */}
          <mesh geometry={tissueGeoPrimary} position={[0.002, 0.048, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color="#FAF9F6"
              roughness={0.9}
              metalness={0}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh geometry={tissueGeoSecondary} position={[-0.004, 0.048, 0.004]} castShadow receiveShadow>
            <meshStandardMaterial
              color="#F3F2EE"
              roughness={0.92}
              metalness={0}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>

        {/* Wide Narrow-Bezel Monitor + Screen Light Bar (Clickable!) */}
        <group
          position={[-0.16, 1.04, -0.06]}
          rotation={[0, Math.PI / 2, 0]}
          onClick={(e) => {
            e.stopPropagation();
            if (e.delta > 6) return;
            onClickMonitor();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
          }}
        >
          <mesh castShadow position={[0, -0.22, -0.04]}>
            <boxGeometry args={[0.05, 0.2, 0.035]} />
            <meshStandardMaterial color="#23252A" roughness={0.4} />
          </mesh>
          <mesh castShadow position={[0, -0.29, 0.01]}>
            <boxGeometry args={[0.24, 0.018, 0.16]} />
            <meshStandardMaterial color="#23252A" roughness={0.4} />
          </mesh>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.8, 0.46, 0.03]} />
            <meshStandardMaterial color="#1F2126" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.017]}>
            <planeGeometry args={[0.76, 0.42]} />
            <meshStandardMaterial
              map={monitorTex}
              emissiveMap={monitorTex}
              emissive="#FFFFFF"
              emissiveIntensity={isNight ? 0.85 : 0.38}
              roughness={0.18}
            />
          </mesh>
        </group>

        {/* 2-Tier Clear Acrylic Dustproof Display Box at Desk-Cabinet Corner */}
        <group position={[-0.04, 0.74, -0.85]}>
          {/* Bottom & Middle White Acrylic Shelves (placeable!) */}
          <mesh
            castShadow
            receiveShadow
            position={[0, 0.008, 0]}
            userData={{ surfaceType: 'horizontal' }}
          >
            <boxGeometry args={[0.38, 0.016, 0.38]} />
            <meshStandardMaterial color="#F7F5F0" roughness={0.4} />
          </mesh>
          <mesh
            castShadow
            receiveShadow
            position={[0, 0.175, 0]}
            userData={{ surfaceType: 'horizontal' }}
          >
            <boxGeometry args={[0.38, 0.012, 0.38]} />
            <meshStandardMaterial color="#F7F5F0" roughness={0.4} />
          </mesh>
          <mesh
            castShadow
            receiveShadow
            position={[0, 0.34, 0]}
            userData={{ surfaceType: 'horizontal' }}
          >
            <boxGeometry args={[0.38, 0.012, 0.38]} />
            <meshPhysicalMaterial
              color="#EAF7FF"
              transparent
              opacity={0.35}
              depthWrite={false}
              roughness={0.08}
            />
          </mesh>
          {/* Transparent Acrylic Side Walls (non-occluding) */}
          <mesh position={[0, 0.175, 0]} renderOrder={4}>
            <boxGeometry args={[0.376, 0.325, 0.376]} />
            <meshPhysicalMaterial
              color="#EBF7FF"
              transparent
              opacity={0.14}
              depthWrite={false}
              roughness={0.06}
              clearcoat={1}
            />
          </mesh>
        </group>

        {/* Dark Brown Leather Ergonomic Swivel Chair */}
        <group position={[0.78, 0, -0.02]} rotation={[0, -0.42, 0]}>
          <mesh castShadow position={[0, 0.24, 0]}>
            <cylinderGeometry args={[0.032, 0.036, 0.3, 12]} />
            <meshStandardMaterial color="#23252A" metalness={0.65} roughness={0.3} />
          </mesh>
          {[0, 1, 2, 3, 4].map((idx) => (
            <group key={idx} rotation={[0, (idx / 5) * Math.PI * 2, 0]}>
              <mesh castShadow position={[0.15, 0.07, 0]}>
                <boxGeometry args={[0.3, 0.026, 0.035]} />
                <meshStandardMaterial color="#23252A" metalness={0.6} roughness={0.35} />
              </mesh>
              <mesh castShadow position={[0.27, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.028, 0.028, 0.022, 10]} />
                <meshStandardMaterial color="#18191D" roughness={0.65} />
              </mesh>
            </group>
          ))}
          <mesh
            castShadow
            receiveShadow
            position={[0, 0.43, 0]}
            userData={{ surfaceType: 'horizontal' }}
          >
            <boxGeometry args={[0.48, 0.08, 0.48]} />
            <meshStandardMaterial color={theme.chairFabric} roughness={0.78} />
          </mesh>
          <mesh castShadow receiveShadow position={[0.2, 0.72, 0]} rotation={[0, 0, -0.1]}>
            <boxGeometry args={[0.08, 0.48, 0.44]} />
            <meshStandardMaterial color={theme.chairFabric} roughness={0.78} />
          </mesh>
        </group>
      </group>

      {/* Large Wooden Wall Pegboard above Monitor (X = -2.23, Y = 1.66, Z = -0.82) */}
      <group position={[-2.23, 1.66, -0.82]}>
        <mesh
          castShadow
          receiveShadow
          userData={{ surfaceType: 'wall', wallSide: 'left' }}
        >
          <boxGeometry args={[0.024, 0.86, 1.5]} />
          <meshStandardMaterial
            map={pegboardTex.map}
            bumpMap={pegboardTex.bumpMap}
            bumpScale={0.015}
            roughnessMap={pegboardTex.roughnessMap}
            roughness={0.65}
          />
        </mesh>
        {/* Pegboard Mini Bottom Display Shelf */}
        <mesh
          castShadow
          receiveShadow
          position={[0.07, -0.34, -0.45]}
          userData={{ surfaceType: 'horizontal' }}
        >
          <boxGeometry args={[0.13, 0.02, 0.44]} />
          <meshStandardMaterial color="#F2EFE9" roughness={0.55} />
        </mesh>
        <PottedPlant position={[0.07, -0.33, -0.58]} scale={0.28} potColor="#EFECE6" />
      </group>

      {/* ================= 2. CORNER FLOOR-TO-CEILING ILLUMINATED DISPLAY SHOWCASE (Image 1) ================= */}
      <group position={[-0.76, 0, -2.04]}>
        {/* Outer Cabinet Frame & Back Panel (X: -1.04..+1.04, width = 2.08m, depth = 0.40m, height = 2.52m) */}
        <mesh castShadow receiveShadow position={[0, 1.26, -0.19]}>
          <boxGeometry args={[2.08, 2.52, 0.025]} />
          <meshStandardMaterial map={woodOak.map} roughness={0.58} />
        </mesh>
        {/* Left, Center Divider & Right Vertical Panels */}
        {[-1.02, -0.28, 1.02].map((vx, i) => (
          <mesh key={i} castShadow receiveShadow position={[vx, 1.26, 0]}>
            <boxGeometry args={[0.032, 2.52, 0.4]} />
            <meshStandardMaterial map={woodOak.map} roughness={0.56} />
          </mesh>
        ))}
        {/* Top Cornice */}
        <mesh castShadow receiveShadow position={[0, 2.5, 0]}>
          <boxGeometry args={[2.08, 0.04, 0.42]} />
          <meshStandardMaterial map={woodOak.map} roughness={0.56} />
        </mesh>

        {/* LEFT 4-TIER ILLUMINATED TOWER (X: -1.00 .. -0.30, width = 0.70m) */}
        {[0.74, 1.18, 1.62, 2.06].map((sy, idx) => (
          <group key={idx} position={[-0.65, sy, 0]}>
            <mesh
              castShadow
              receiveShadow
              userData={{ surfaceType: 'horizontal' }}
            >
              <boxGeometry args={[0.7, 0.028, 0.39]} />
              <meshStandardMaterial map={woodOak.map} roughness={0.52} />
            </mesh>
            {/* Glowing Warm Puck Downlight flush on Underside of Shelf Above */}
            <mesh position={[0, idx === 3 ? 0.414 : 0.42, 0.02]}>
              <cylinderGeometry args={[0.045, 0.045, 0.012, 16]} />
              <meshStandardMaterial
                color="#FFF8E6"
                emissive="#FFDC99"
                emissiveIntensity={puckGlow}
              />
            </mesh>
          </group>
        ))}

        {/* RIGHT WIDE SHOWCASE + LOWER MANGA BOOKCASE (X: -0.26 .. +1.00, width = 1.26m) */}
        {/* Lower 2-tier Manga Bookcase (Y: 0..0.74m) */}
        {[0.08, 0.4, 0.74].map((sy, idx) => (
          <mesh
            key={idx}
            castShadow
            receiveShadow
            position={[0.37, sy, 0]}
            userData={{ surfaceType: 'horizontal' }}
          >
            <boxGeometry args={[1.26, 0.028, 0.39]} />
            <meshStandardMaterial map={woodOak.map} roughness={0.52} />
          </mesh>
        ))}
        {/* Row of Colorful Anime Manga Spines in Bookcase */}
        {Array.from({ length: 24 }).map((_, i) => {
          const palette = [
            '#E07A5F',
            '#3D5A80',
            '#F2CC8F',
            '#81B29A',
            '#EAE4DC',
            '#9E6B8A',
            '#2B2D42',
          ];
          const col = palette[i % palette.length];
          const row = i < 12 ? 0 : 1;
          const bx = -0.18 + (i % 12) * 0.095;
          const by = row === 0 ? 0.21 : 0.54;
          return (
            <mesh key={i} castShadow position={[bx, by, 0.02]}>
              <boxGeometry args={[0.055, 0.22, 0.24]} />
              <meshStandardMaterial color={col} roughness={0.72} />
            </mesh>
          );
        })}

        {/* Upper Showcase Shelves (Y = 1.10 & 2.02) */}
        {[
          { sy: 1.1, ceilingOffset: 0.9 },
          { sy: 2.02, ceilingOffset: 0.454 },
        ].map(({ sy, ceilingOffset }, idx) => (
          <group key={idx} position={[0.37, sy, 0]}>
            <mesh
              castShadow
              receiveShadow
              userData={{ surfaceType: 'horizontal' }}
            >
              <boxGeometry args={[1.26, 0.028, 0.39]} />
              <meshStandardMaterial map={woodOak.map} roughness={0.52} />
            </mesh>
            <mesh position={[0, ceilingOffset, 0.02]}>
              <cylinderGeometry args={[0.055, 0.055, 0.012, 16]} />
              <meshStandardMaterial
                color="#FFF8E6"
                emissive="#FFDC99"
                emissiveIntensity={puckGlow}
              />
            </mesh>
          </group>
        ))}

        {/* Two Clickable Backlit Glowing Anime Lightboxes inside Right Showcase (Image 1!) */}
        {[
          { idx: 0 as const, y: 1.78, tex: lightboxTex0 },
          { idx: 1 as const, y: 1.34, tex: lightboxTex1 },
        ].map(({ idx, y, tex }) => (
          <group
            key={idx}
            position={[0.72, y, -0.15]}
            onClick={(e) => {
              e.stopPropagation();
              if (e.delta > 6) return;
              onClickLightbox(idx);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = '';
            }}
          >
            <mesh castShadow>
              <boxGeometry args={[0.4, 0.4, 0.032]} />
              <meshStandardMaterial color="#F7F5F0" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0, 0.018]}>
              <planeGeometry args={[0.36, 0.36]} />
              <meshStandardMaterial
                map={tex}
                emissiveMap={tex}
                emissive="#FFFFFF"
                emissiveIntensity={isNight ? 0.92 : 0.42}
                roughness={0.32}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Warm Golden Fairy String Lights around Corner Showcase */}
      <group>
        {fairyPoints.map(([fx, fy, fz], idx) => (
          <mesh key={idx} position={[fx, fy, fz]}>
            <sphereGeometry args={[0.018, 8, 8]} />
            <meshStandardMaterial
              color="#FFF5D6"
              emissive="#FFCC66"
              emissiveIntensity={isNight ? 3.2 : 2.1}
            />
          </mesh>
        ))}
      </group>

      {/* ================= 3. RIGHT HALF SINGLE BED + DIY BEDDING + SHELVES (Image 2 Right Half) ================= */}
      <group
        position={[1.36, 0, -1.16]}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 6) return;
          onClickBed();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
        }}
      >
        {/* Oak Bed Frame & Corner Legs */}
        <mesh castShadow receiveShadow position={[0, 0.21, 0]}>
          <boxGeometry args={[1.08, 0.1, 2.0]} />
          <meshStandardMaterial
            map={woodOak.map}
            bumpMap={woodOak.bumpMap}
            roughnessMap={woodOak.roughnessMap}
            roughness={0.58}
          />
        </mesh>
        {[
          [-0.49, 0.11, -0.94],
          [0.49, 0.11, -0.94],
          [-0.49, 0.11, 0.94],
          [0.49, 0.11, 0.94],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} castShadow receiveShadow position={[lx, ly, lz]}>
            <boxGeometry args={[0.06, 0.22, 0.06]} />
            <meshStandardMaterial map={woodOak.map} roughness={0.58} />
          </mesh>
        ))}

        {/* Slatted Oak Headboard against Right-Back Wall */}
        <group position={[0, 0.56, -0.98]}>
          <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
            <boxGeometry args={[1.08, 0.055, 0.05]} />
            <meshStandardMaterial map={woodOak.map} roughness={0.56} />
          </mesh>
          <mesh castShadow receiveShadow position={[-0.5, -0.04, 0]}>
            <boxGeometry args={[0.055, 0.52, 0.05]} />
            <meshStandardMaterial map={woodOak.map} roughness={0.56} />
          </mesh>
          <mesh castShadow receiveShadow position={[0.5, -0.04, 0]}>
            <boxGeometry args={[0.055, 0.52, 0.05]} />
            <meshStandardMaterial map={woodOak.map} roughness={0.56} />
          </mesh>
          {[-0.33, -0.16, 0, 0.16, 0.33].map((sx, i) => (
            <mesh key={i} castShadow position={[sx, 0.01, 0]}>
              <boxGeometry args={[0.036, 0.38, 0.028]} />
              <meshStandardMaterial map={woodOak.map} roughness={0.58} />
            </mesh>
          ))}
        </group>

        {/* Mattress with Custom Fitted Sheet */}
        <mesh
          castShadow
          receiveShadow
          position={[0, 0.35, -0.01]}
          userData={{ surfaceType: 'horizontal' }}
        >
          <boxGeometry args={[1.02, 0.18, 1.9]} />
          <meshStandardMaterial
            color={bedding.sheetColor}
            bumpMap={clothBump}
            bumpScale={0.01}
            roughness={0.88}
          />
        </mesh>

        {/* Sculpted Custom Pillow */}
        <mesh
          castShadow
          receiveShadow
          geometry={pillowGeom}
          position={[0, 0.49, -0.71]}
          rotation={[0.08, 0, 0]}
          userData={{ surfaceType: 'horizontal' }}
        >
          <meshStandardMaterial
            map={pillowCustomMap}
            bumpMap={clothBump}
            bumpScale={0.012}
            roughness={0.86}
          />
        </mesh>

        {/* Sculpted Wrinkled Custom Duvet */}
        <mesh
          castShadow
          receiveShadow
          geometry={duvetGeom}
          position={[0, 0.47, 0.16]}
          userData={{ surfaceType: 'horizontal' }}
        >
          <meshStandardMaterial
            map={duvetCustomMap}
            bumpMap={clothBump}
            bumpScale={0.016}
            roughness={0.86}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Dual Floating Oak Wall Shelves above Right-Half Bed */}
      <group position={[1.36, 0, -2.09]}>
        {[1.54, 2.02].map((sy, idx) => (
          <group key={idx} position={[0, sy, 0]}>
            <mesh
              castShadow
              receiveShadow
              userData={{ surfaceType: 'horizontal' }}
            >
              <boxGeometry args={[1.28, 0.036, 0.28]} />
              <meshStandardMaterial map={woodOak.map} roughness={0.52} />
            </mesh>
            {[-0.48, 0.48].map((bx, bi) => (
              <mesh key={bi} castShadow position={[bx, -0.04, -0.06]}>
                <boxGeometry args={[0.03, 0.06, 0.12]} />
                <meshStandardMaterial color={theme.metalAccent} roughness={0.4} />
              </mesh>
            ))}
          </group>
        ))}
        <PottedPlant position={[-0.45, 1.56, 0]} scale={0.48} potColor="#C87D5C" />
        <MiniFramedPrint
          position={[0.05, 2.17, -0.04]}
          size={[0.24, 0.28]}
          frameColor={theme.woodPrimary}
          variant={1}
        />
        <PottedPlant position={[0.46, 2.04, 0]} scale={0.42} potColor="#4E584D" />
      </group>

      {/* Terracotta Potted Plant beside Bed Corner */}
      <PottedPlant position={[1.98, 0, 0.24]} scale={1.15} potColor="#A8694C" />

      {/* Front-Center Low Coffee Table (Image 2) */}
      <group position={[0.24, 0, 1.24]} rotation={[0, 0.12, 0]}>
        <mesh
          castShadow
          receiveShadow
          position={[0, 0.36, 0]}
          userData={{ surfaceType: 'horizontal' }}
        >
          <boxGeometry args={[0.88, 0.042, 0.62]} />
          <meshStandardMaterial map={woodDesk.map} roughness={0.5} />
        </mesh>
        <mesh
          castShadow
          receiveShadow
          position={[0, 0.13, 0]}
          userData={{ surfaceType: 'horizontal' }}
        >
          <boxGeometry args={[0.78, 0.032, 0.52]} />
          <meshStandardMaterial map={woodOak.map} roughness={0.55} />
        </mesh>
        {[
          [-0.38, 0.18, -0.25],
          [0.38, 0.18, -0.25],
          [-0.38, 0.18, 0.25],
          [0.38, 0.18, 0.25],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} castShadow receiveShadow position={[lx, ly, lz]}>
            <boxGeometry args={[0.045, 0.36, 0.045]} />
            <meshStandardMaterial color="#D8D4CC" roughness={0.48} />
          </mesh>
        ))}
        {/* Emerald Glass Bottle Vase */}
        <mesh castShadow position={[-0.24, 0.45, -0.08]}>
          <cylinderGeometry args={[0.036, 0.055, 0.16, 14]} />
          <meshPhysicalMaterial
            color="#4E8C5B"
            transparent
            opacity={0.78}
            roughness={0.12}
            clearcoat={1}
          />
        </mesh>
        <PottedPlant position={[0.02, 0.38, -0.1]} scale={0.32} potColor="#C8B9A6" />
        <mesh castShadow receiveShadow position={[0.2, 0.39, 0.08]} rotation={[0, -0.22, 0]}>
          <boxGeometry args={[0.28, 0.015, 0.22]} />
          <meshStandardMaterial map={getMiniArtworkTexture(3)} roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
};
