import { HarborCat } from '../components/Scene3D/Furniture/HarborCat';
import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import {
  FigureBackMode,
  FigureBaseStyle,
  FigureFinish,
  FigurePackaging,
  FigureSourceMode,
  GoodsAsset,
} from '../types/room';
import { buildExtrudedFigureResources, ExtrudedFigureData } from './figureBuilder';
import { loadGlbTemplate } from '@platform/glbLoader';

function createBackEmblemTexture(tintHex: string): THREE.CanvasTexture {
  return getCachedTex(`back-emblem:${tintHex}`, () => {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 160, 160);
    ctx.strokeStyle = 'rgba(130, 120, 136, 0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(80, 80, 62, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = tintHex;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? 34 : 13;
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const x = 80 + Math.cos(a) * r;
      const y = 80 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    return c;
  });
}

const procTexCache = new Map<string, THREE.CanvasTexture>();

function getCachedTex(
  key: string,
  draw: () => HTMLCanvasElement,
  srgb = true
): THREE.CanvasTexture {
  const existing = procTexCache.get(key);
  if (existing) return existing;
  const canvas = draw();
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (procTexCache.size > 48) {
    const firstKey = procTexCache.keys().next().value;
    if (firstKey) {
      procTexCache.get(firstKey)?.dispose();
      procTexCache.delete(firstKey);
    }
  }
  procTexCache.set(key, tex);
  return tex;
}

function createNameplateTexture(text: string, accentHex: string): THREE.CanvasTexture {
  const label = (text || 'COLLECTIBLE FIGURE').slice(0, 22);
  return getCachedTex(`nameplate:${label}:${accentHex}`, () => {
    const c = document.createElement('canvas');
    c.width = 360;
    c.height = 104;
    const ctx = c.getContext('2d')!;

    // Brushed metallic champagne/silver plaque
    const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, '#F6EAC8');
    grad.addColorStop(0.45, '#DFC486');
    grad.addColorStop(1, '#B3924D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle horizontal metallic brush lines
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    for (let y = 2; y < c.height; y += 3) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(c.width, y);
      ctx.stroke();
    }

    // Inner dark engraved border
    ctx.strokeStyle = '#4B3A1D';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, c.width - 20, c.height - 20);

    // Corner rivets
    for (const [rx, ry] of [
      [22, 22],
      [c.width - 22, 22],
      [22, c.height - 22],
      [c.width - 22, c.height - 22],
    ]) {
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.arc(rx, ry, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#2B2010';
    ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, c.width / 2, c.height / 2 + 1, c.width - 56);
    return c;
  });
}

function createMagicCircleTexture(colorHex: string): THREE.CanvasTexture {
  return getCachedTex(`magic:${colorHex}`, () => {
    const size = 512;
    const cx = size / 2;
    const cy = size / 2;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#181426';
    ctx.fillRect(0, 0, size, size);

    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 240);
    glow.addColorStop(0, colorHex);
    glow.addColorStop(0.45, `${colorHex}55`);
    glow.addColorStop(1, 'rgba(24,20,38,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = '#FFFFFF';
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 14;

    // Outer & inner concentric rings
    for (const [r, lw] of [
      [234, 5],
      [212, 2.5],
      [164, 4],
      [148, 2],
      [78, 3],
    ]) {
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Runic radial tick marks
    ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 214, cy + Math.sin(a) * 214);
      ctx.lineTo(cx + Math.cos(a) * 232, cy + Math.sin(a) * 232);
      ctx.stroke();
    }

    // Dual overlapping sacred squares + hexagram
    ctx.lineWidth = 3.5;
    for (let s = 0; s < 2; s++) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const a = (i / 4) * Math.PI * 2 + s * (Math.PI / 4);
        const px = cx + Math.cos(a) * 162;
        const py = cy + Math.sin(a) * 162;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    for (let t = 0; t < 2; t++) {
      ctx.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = (i / 3) * Math.PI * 2 + t * Math.PI - Math.PI / 2;
        const px = cx + Math.cos(a) * 144;
        const py = cy + Math.sin(a) * 144;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Orbiting mini star nodes
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 188, cy + Math.sin(a) * 188, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    return c;
  });
}

function createAcrylicStarTexture(colorHex: string): THREE.CanvasTexture {
  return getCachedTex(`acrylicStar:${colorHex}`, () => {
    const size = 512;
    const cx = size / 2;
    const cy = size / 2;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 245);
    bg.addColorStop(0, '#FFFFFF');
    bg.addColorStop(0.55, colorHex);
    bg.addColorStop(1, '#DCEEFF');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 224, 0, Math.PI * 2);
    ctx.stroke();

    // Etched 8-point starburst
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 196 : 68;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    return c;
  });
}

function createGrassTerrainTexture(colorHex: string): THREE.CanvasTexture {
  return getCachedTex(`terrain:${colorHex}`, () => {
    const size = 256;
    const cx = size / 2;
    const cy = size / 2;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#6FA663';
    ctx.fillRect(0, 0, size, size);

    const g = ctx.createRadialGradient(cx, cy, 12, cx, cy, 125);
    g.addColorStop(0, '#96C97D');
    g.addColorStop(0.75, '#669E5B');
    g.addColorStop(1, '#4C7944');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Fine grass flecks & blossoms
    for (let i = 0; i < 320; i++) {
      const x = ((i * 97) % 240) + 8;
      const y = ((i * 151) % 240) + 8;
      ctx.fillStyle = i % 19 === 0 ? colorHex : i % 2 === 0 ? '#AEDD94' : '#4E8245';
      ctx.fillRect(x, y, i % 19 === 0 ? 4 : 2, i % 19 === 0 ? 4 : 5);
    }
    return c;
  });
}

function createWindowBoxTextures(title: string, accentHex: string) {
  const safeTitle = (title || 'MY OSHI FIGURE').slice(0, 18);
  const backTex = getCachedTex(`wbox-back:${safeTitle}:${accentHex}`, () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 680;
    const ctx = c.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, '#FFF5FA');
    grad.addColorStop(0.5, '#F4ECFF');
    grad.addColorStop(1, accentHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    // Collector sunburst radial stripes
    ctx.save();
    ctx.translate(c.width / 2, c.height * 0.45);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * Math.PI * 2;
      const a1 = ((i + 0.45) / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 520, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#3B2B4B';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1/7 SCALE PAINTED FIGURE', c.width / 2, 54);
    ctx.font = 'bold 34px "PingFang SC", sans-serif';
    ctx.fillText(safeTitle, c.width / 2, 102);

    return c;
  });

  const bannerTex = getCachedTex(`wbox-banner:${safeTitle}:${accentHex}`, () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 140;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#FFFDFB';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, c.width, 14);
    ctx.fillRect(0, c.height - 10, c.width, 10);

    // Gold/Sakura LIMITED badge
    ctx.fillStyle = '#FF7DA8';
    ctx.beginPath();
    ctx.roundRect(24, 34, 126, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1/7 SCALE', 87, 61);

    ctx.fillStyle = '#2B2235';
    ctx.font = 'bold 34px "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(safeTitle, 168, 66, 320);

    ctx.fillStyle = '#7C6C8A';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('ITAROOM COLLECTOR EDITION · PVC / ABS', 26, 108);
    return c;
  });

  return { backTex, bannerTex };
}

interface Figure3DProps {
  asset: GoodsAsset;
  targetHeight: number;
  detailed?: boolean;
}

/**
 * Renders an extruded matte-PVC 3D collectible figure
 * standing on a customized plinth base, optionally enclosed in an illuminated dustbox or window box.
 * Feet are strictly grounded on baseH.
 */
export const Figure3D: React.FC<Figure3DProps> = ({
  asset,
  targetHeight,
  detailed = true,
}) => {
  const [figData, setFigData] = useState<ExtrudedFigureData | null>(null);
  const [glbInstance, setGlbInstance] = useState<THREE.Group | null>(null);

  const cat = asset.id.startsWith('demo-harbor-fig-') ? ['frieren','gojo','nezuko','violet'].indexOf(asset.id.slice('demo-harbor-fig-'.length)) : -1;
  const sourceMode: FigureSourceMode = __WEB_BUILD__
    ? asset.figureSourceMode ?? (asset.figureGlbDataUrl ? 'glb-3d' : '2d-sculpt')
    : '2d-sculpt';
  const finish: FigureFinish = asset.figureFinish ?? 'pvc';
  const backMode: FigureBackMode = asset.figureBackMode ?? 'ivory';
  const baseStyle: FigureBaseStyle = asset.figureBaseStyle ?? 'classic';
  const baseColor: string = asset.figureBaseColor ?? '#282B3A';
  const magicGlow: boolean = asset.figureMagicGlow ?? true;
  const nameplateText: string = asset.figureNameplate?.trim() || asset.name;
  const packaging: FigurePackaging = asset.figurePackaging ?? 'bare';

  const cutoutSrc = asset.figureCutoutDataUrl || asset.imageDataUrl;

  useEffect(() => {
    if (cat>=0 || sourceMode !== '2d-sculpt') {
      setFigData(null);
      return;
    }
    let alive = true;
    buildExtrudedFigureResources(cutoutSrc, detailed)
      .then((res) => {
        if (alive) setFigData(res);
      })
      .catch((err) => {
        console.warn('Failed to build extruded figure geometry:', err);
      });
    return () => {
      alive = false;
    };
  }, [sourceMode, cutoutSrc, detailed,cat]);

  useEffect(() => {
    if (!__WEB_BUILD__ || sourceMode !== 'glb-3d' || !asset.figureGlbDataUrl) {
      setGlbInstance(null);
      return;
    }
    let alive = true;
    loadGlbTemplate(asset.figureGlbDataUrl)
      .then((template) => {
        if (alive) setGlbInstance(template ? template.clone(true) : null);
      })
      .catch((err) => {
        console.warn('Failed to load offline GLB figure model:', err);
      });
    return () => {
      alive = false;
    };
  }, [sourceMode, asset.figureGlbDataUrl]);

  const nameplateTex = useMemo(
    () => createNameplateTexture(nameplateText, baseColor),
    [nameplateText, baseColor]
  );
  const magicTex = useMemo(() => createMagicCircleTexture(baseColor), [baseColor]);
  const acrylicStarTex = useMemo(() => createAcrylicStarTexture(baseColor), [baseColor]);
  const grassTex = useMemo(() => createGrassTerrainTexture(baseColor), [baseColor]);
  const windowBoxTex = useMemo(
    () => createWindowBoxTextures(nameplateText, baseColor),
    [nameplateText, baseColor]
  );

  const baseH = targetHeight * 0.085;
  const figH = targetHeight * 0.915;
  const widthRatio = cat>=0?.78:figData?.widthRatio ?? 0.62;
  const baseR = Math.max(targetHeight * 0.27, figH * widthRatio * 0.56);

  const shellColor = useMemo(() => {
    if (backMode === 'warm-grey') return '#DDD8D2';
    if (backMode === 'character-tint' || backMode === 'matte-tint') {
      return figData?.dominantTintColor ?? '#EAE4DD';
    }
    return '#F6F2EA';
  }, [backMode, figData]);

  const backEmblemTex = useMemo(() => createBackEmblemTexture(baseColor), [baseColor]);

  const figureMaterials = useMemo(() => {
    if (!figData) return null;

    const frontMat =
      finish === 'pearl'
        ? new THREE.MeshPhysicalMaterial({
            map: figData.colorMap,
            transparent: false,
            roughness: 0.28,
            metalness: 0.14,
            clearcoat: 0.85,
            clearcoatRoughness: 0.14,
            iridescence: 0.65,
            iridescenceIOR: 1.38,
            sheen: 0.45,
            sheenColor: new THREE.Color('#FFE8F6'),
          })
        : finish === 'crystal'
          ? new THREE.MeshPhysicalMaterial({
              map: figData.colorMap,
              transparent: false,
              roughness: 0.14,
              metalness: 0.26,
              clearcoat: 1.0,
              clearcoatRoughness: 0.06,
              reflectivity: 0.96,
              iridescence: 0.25,
            })
          : new THREE.MeshPhysicalMaterial({
              map: figData.colorMap,
              transparent: false,
              roughness: 0.5,
              metalness: 0.04,
              clearcoat: 0.16,
              clearcoatRoughness: 0.35,
            });

    const shellMat = new THREE.MeshPhysicalMaterial({
      color: shellColor,
      transparent: false,
      roughness: finish === 'crystal' ? 0.25 : finish === 'pearl' ? 0.35 : 0.6,
      metalness: 0.05,
      clearcoat: finish === 'crystal' ? 0.85 : finish === 'pearl' ? 0.65 : 0.12,
      clearcoatRoughness: finish === 'crystal' ? 0.12 : 0.35,
    });

    return [frontMat, shellMat];
  }, [figData, finish, shellColor]);

  useEffect(() => {
    return () => {
      figureMaterials?.forEach((m) => m.dispose());
    };
  }, [figureMaterials]);

  const ready =
    __WEB_BUILD__ && sourceMode === 'glb-3d'
      ? Boolean(glbInstance)
      : Boolean(figData && figureMaterials);
  if (cat<0&&!ready) {
    return (
      <mesh position={[0, targetHeight * 0.4, 0]}>
        <cylinderGeometry args={[baseR * 0.7, baseR * 0.8, targetHeight * 0.6, 16]} />
        <meshStandardMaterial color="#FFE4EF" transparent opacity={0.4} />
      </mesh>
    );
  }

  const renderBase = () => {
    const segs = detailed ? 48 : 28;
    const plaqueW = baseR * 0.92;
    const plaqueH = baseH * 0.68;

    return (
      <group>
        {/* Base Plinth Geometry by Style */}
        {baseStyle === 'classic' && (
          <group>
            <mesh position={[0, baseH * 0.35, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[baseR * 0.94, baseR, baseH * 0.7, segs]} />
              <meshPhysicalMaterial
                color={baseColor}
                roughness={0.35}
                metalness={0.12}
                clearcoat={0.4}
              />
            </mesh>
            <mesh position={[0, baseH * 0.82, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[baseR * 0.88, baseR * 0.94, baseH * 0.32, segs]} />
              <meshPhysicalMaterial
                color={baseColor}
                roughness={0.28}
                clearcoat={0.55}
              />
            </mesh>
            <mesh position={[0, baseH * 0.98, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[baseR * 0.82, baseR * 0.86, segs]} />
              <meshStandardMaterial color="#E6D2A2" metalness={0.85} roughness={0.22} />
            </mesh>
          </group>
        )}

        {baseStyle === 'acrylic-star' && (
          <group>
            <mesh position={[0, baseH * 0.5, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[baseR * 0.96, baseR, baseH, segs]} />
              <meshPhysicalMaterial
                color={baseColor}
                transparent
                opacity={0.72}
                roughness={0.08}
                clearcoat={1}
                clearcoatRoughness={0.05}
              />
            </mesh>
            <mesh position={[0, baseH * 1.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[baseR * 0.92, segs]} />
              <meshPhysicalMaterial
                map={acrylicStarTex}
                transparent
                opacity={0.86}
                roughness={0.12}
                clearcoat={0.9}
              />
            </mesh>
          </group>
        )}

        {baseStyle === 'magic-circle' && (
          <group>
            <mesh position={[0, baseH * 0.48, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[baseR * 0.96, baseR * 1.02, baseH * 0.96, segs]} />
              <meshStandardMaterial color="#1D1A2B" roughness={0.38} metalness={0.35} />
            </mesh>
            <mesh position={[0, baseH * 0.98, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[baseR * 0.94, segs]} />
              <meshStandardMaterial
                map={magicTex}
                emissiveMap={magicTex}
                emissive={baseColor}
                emissiveIntensity={magicGlow ? 1.55 : 0.25}
                roughness={0.28}
              />
            </mesh>
          </group>
        )}

        {baseStyle === 'terrain-grass' && (
          <group>
            <mesh position={[0, baseH * 0.45, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[baseR * 0.97, baseR * 1.03, baseH * 0.9, segs]} />
              <meshStandardMaterial color="#3A312A" roughness={0.78} />
            </mesh>
            <mesh position={[0, baseH * 0.94, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[baseR * 0.95, baseR * 0.96, baseH * 0.14, segs]} />
              <meshStandardMaterial map={grassTex} roughness={0.88} />
            </mesh>
            {/* Miniature decorative diorama pebbles */}
            {[
              [-baseR * 0.48, baseR * 0.25, 0.12],
              [baseR * 0.44, -baseR * 0.22, 0.1],
              [baseR * 0.28, baseR * 0.48, 0.085],
            ].map(([sx, sz, sr], idx) => (
              <mesh
                key={idx}
                position={[sx, baseH * 1.02, sz]}
                scale={[1.2, 0.65, 1]}
                castShadow
              >
                <dodecahedronGeometry args={[baseR * sr, 0]} />
                <meshStandardMaterial color="#9BA2A8" roughness={0.82} />
              </mesh>
            ))}
          </group>
        )}

        {/* Angled Front Engraved Metal Nameplate (tucked cleanly inside dustbox; hidden in windowbox) */}
        {packaging !== 'windowbox' && (
          <group
            position={[0, baseH * 0.44, baseR * 0.86]}
            rotation={[-0.36, 0, 0]}
          >
            <mesh castShadow>
              <boxGeometry args={[plaqueW, plaqueH, baseH * 0.14]} />
              <meshStandardMaterial color="#C8A96A" metalness={0.85} roughness={0.26} />
            </mesh>
            <mesh position={[0, 0, baseH * 0.075]}>
              <planeGeometry args={[plaqueW * 0.94, plaqueH * 0.88]} />
              <meshStandardMaterial map={nameplateTex} metalness={0.65} roughness={0.28} />
            </mesh>
          </group>
        )}
      </group>
    );
  };

  const renderPackaging = () => {
    if (packaging === 'bare') return null;

    if (packaging === 'dustbox') {
      const boxW = Math.max(baseR * 2.24, figH * widthRatio * 1.12);
      const boxD = Math.max(baseR * 2.12, figH * 0.46);
      const boxH = targetHeight * 1.09;
      const bottomH = Math.max(0.01, baseH * 0.45);
      const topH = Math.max(0.008, baseH * 0.34);
      const wallH = Math.max(0.02, boxH - bottomH - topH);

      return (
        <group>
          {/* Off-White Acrylic Bottom Plate (matches desk display box in Image 3) */}
          <mesh position={[0, bottomH * 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[boxW, bottomH, boxD]} />
            <meshStandardMaterial color="#F7F5F0" roughness={0.4} />
          </mesh>

          {detailed && (
            <pointLight
              position={[0, boxH - topH * 1.5, boxD * 0.18]}
              intensity={1.35}
              distance={boxH * 2.4}
              color="#FFF3D6"
            />
          )}

          {/* Frameless Clear Acrylic Side Walls */}
          <mesh position={[0, bottomH + wallH * 0.5, 0]} renderOrder={5}>
            <boxGeometry args={[boxW * 0.99, wallH, boxD * 0.99]} />
            <meshPhysicalMaterial
              color="#EBF7FF"
              transparent
              opacity={0.14}
              depthWrite={false}
              roughness={0.06}
              clearcoat={1}
            />
          </mesh>

          {/* Frosted Translucent Acrylic Top Lid Plate */}
          <mesh position={[0, boxH - topH * 0.5, 0]} renderOrder={6}>
            <boxGeometry args={[boxW, topH, boxD]} />
            <meshPhysicalMaterial
              color="#EAF7FF"
              transparent
              opacity={0.35}
              depthWrite={false}
              roughness={0.08}
            />
          </mesh>
        </group>
      );
    }

    // 'windowbox': Unopened Anime Collector Window Box
    const boxW = Math.max(baseR * 2.32, figH * widthRatio * 1.15);
    const boxD = Math.max(baseR * 2.15, figH * 0.48);
    const boxH = targetHeight * 1.12;
    const wallT = boxW * 0.025;
    const bannerH = boxH * 0.22;

    return (
      <group>
        {/* Solid Bottom & Top Box Panels */}
        <mesh position={[0, wallT * 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[boxW, wallT, boxD]} />
          <meshStandardMaterial color="#FFFDFB" roughness={0.55} />
        </mesh>
        <mesh position={[0, boxH - wallT * 0.5, 0]} castShadow>
          <boxGeometry args={[boxW, wallT, boxD]} />
          <meshStandardMaterial color={baseColor} roughness={0.45} />
        </mesh>

        {/* Printed Inner Collector Back Wall */}
        <mesh position={[0, boxH * 0.5, -boxD * 0.5 + wallT * 0.5]} castShadow receiveShadow>
          <boxGeometry args={[boxW, boxH, wallT]} />
          <meshStandardMaterial map={windowBoxTex.backTex} roughness={0.55} />
        </mesh>

        {/* Left Solid Side Panel */}
        <mesh position={[-boxW * 0.5 + wallT * 0.5, boxH * 0.5, 0]} castShadow>
          <boxGeometry args={[wallT, boxH, boxD]} />
          <meshStandardMaterial color={baseColor} roughness={0.48} />
        </mesh>

        {/* Front Printed Lower Title Banner + Top Header Trim */}
        <mesh position={[0, bannerH * 0.5, boxD * 0.5 - wallT * 0.35]} castShadow>
          <boxGeometry args={[boxW, bannerH, wallT]} />
          <meshStandardMaterial map={windowBoxTex.bannerTex} roughness={0.48} />
        </mesh>
        <mesh position={[0, boxH - boxH * 0.045, boxD * 0.5 - wallT * 0.35]}>
          <boxGeometry args={[boxW, boxH * 0.09, wallT]} />
          <meshStandardMaterial color={baseColor} roughness={0.45} />
        </mesh>

        {/* Front & Right Clear PVC Window Plastic Sheet */}
        <mesh position={[0, boxH * 0.54, 0]} renderOrder={5}>
          <boxGeometry args={[boxW * 0.985, boxH * 0.88, boxD * 0.985]} />
          <meshPhysicalMaterial
            color="#F2FAFF"
            transparent
            opacity={0.16}
            depthWrite={false}
            side={THREE.FrontSide}
            roughness={0.05}
            clearcoat={1}
            clearcoatRoughness={0.04}
            reflectivity={0.95}
          />
        </mesh>
      </group>
    );
  };

  return (
    <group>
      {/* 1. Customized 3D Figure Base (grounded at y = 0) */}
      {renderBase()}

      {/* 2. Subtle Frosted Acrylic Support Post + 2.5D Scenic Depth Halo & Crystals */}
      {cat<0&&sourceMode === '2d-sculpt' && (
        <>
        <mesh position={[0, baseH + figH * 0.17, -figH * 0.095]}>
          <cylinderGeometry args={[figH * 0.012, figH * 0.016, figH * 0.34, 10]} />
          <meshPhysicalMaterial
            color="#EAF6FF"
            transparent
            opacity={0.5}
            roughness={0.12}
            clearcoat={1}
          />
        </mesh>

        {/* Rear Sculpted Acrylic Ring / Starlight Halo for 2.5D Silhouette Depth */}
        {(baseStyle === 'magic-circle' || baseStyle === 'acrylic-star' || magicGlow) && (
          <group position={[0, baseH + figH * 0.56, -figH * 0.135]}>
            <mesh>
              <torusGeometry args={[figH * 0.25, figH * 0.009, 10, detailed ? 36 : 20]} />
              <meshPhysicalMaterial
                color={baseColor}
                emissive={magicGlow ? baseColor : '#000000'}
                emissiveIntensity={magicGlow ? 0.45 : 0}
                transparent
                opacity={0.62}
                roughness={0.15}
                clearcoat={0.9}
              />
            </mesh>
          </group>
        )}

        {/* Foreground Faceted Crystal Clusters near Feet on Plinth */}
        {[
          [-baseR * 0.48, baseR * 0.24, 0.28, 1.0],
          [baseR * 0.46, baseR * 0.2, -0.34, 0.82],
        ].map(([cx, cz, rotZ, scaleF], idx) => (
          <mesh
            key={idx}
            position={[cx, baseH + figH * 0.042 * scaleF, cz]}
            rotation={[0.14, idx * 1.1, rotZ]}
            scale={[0.7, 1.45 * scaleF, 0.7]}
            castShadow
          >
            <octahedronGeometry args={[baseR * 0.11, 0]} />
            <meshPhysicalMaterial
              color={baseColor}
              emissive={magicGlow ? baseColor : '#000000'}
              emissiveIntensity={magicGlow ? 0.3 : 0}
              transparent
              opacity={0.78}
              roughness={0.1}
              clearcoat={1}
            />
          </mesh>
        ))}
        </>
      )}

      {/* 3. Sculpted Figure Body (strictly grounded on baseH) */}
      <group position={[0, baseH, 0]} scale={[figH, figH, figH]}>
        {cat>=0?<HarborCat coat={cat} detailed={detailed}/>:__WEB_BUILD__ && sourceMode === 'glb-3d' && glbInstance ? (
          <primitive object={glbInstance} />
        ) : (
          figData &&
          figureMaterials && (
            <group>
              <mesh
                geometry={figData.geometry}
                material={figureMaterials}
                castShadow
                receiveShadow
              />
              {/* Rear Embossed Collector Stamp on Flat Back Shell */}
              <mesh
                position={[0, figData.centerY, figData.backZ - 0.002]}
                rotation={[0, Math.PI, 0]}
              >
                <planeGeometry args={[0.14, 0.14]} />
                <meshStandardMaterial
                  map={backEmblemTex}
                  transparent
                  roughness={0.65}
                  metalness={0.15}
                  depthWrite={false}
                />
              </mesh>
            </group>
          )
        )}
      </group>

      {/* 4. Optional Dustbox / Collector Window Box */}
      {renderPackaging()}
    </group>
  );
};
