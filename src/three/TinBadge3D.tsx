import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface TinBadgeBackTextures {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

let cachedBackTextures: TinBadgeBackTextures | null = null;

/**
 * Procedurally generates concentric lathe-brushed tinplate textures (color, bump, roughness)
 * with stamped concentric step rings, embossed micro-rim text, and pin-mount recess shadows.
 */
function getTinBadgeBackTextures(): TinBadgeBackTextures {
  if (cachedBackTextures) return cachedBackTextures;

  const size = 512;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.49;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Base brushed tinplate tone
  cCtx.fillStyle = '#C4CBD6';
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#565656';
  rCtx.fillRect(0, 0, size, size);

  // Anisotropic radial sheen wedges
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2;
    const a1 = ((i + 0.65) / 16) * Math.PI * 2;
    const isLight = i % 2 === 0;
    cCtx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.075)' : 'rgba(65, 74, 90, 0.055)';
    cCtx.beginPath();
    cCtx.moveTo(cx, cy);
    cCtx.arc(cx, cy, maxR, a0, a1);
    cCtx.closePath();
    cCtx.fill();

    rCtx.fillStyle = isLight ? 'rgba(20, 20, 20, 0.14)' : 'rgba(130, 130, 130, 0.12)';
    rCtx.beginPath();
    rCtx.moveTo(cx, cy);
    rCtx.arc(cx, cy, maxR, a0, a1);
    rCtx.closePath();
    rCtx.fill();
  }

  // 140 fine concentric lathe-brushed rings
  for (let r = 8; r < maxR; r += 1.7) {
    const wave = Math.sin(r * 0.47) * 0.5 + 0.5;
    cCtx.strokeStyle =
      wave > 0.5 ? 'rgba(255, 255, 255, 0.13)' : 'rgba(72, 82, 96, 0.10)';
    cCtx.lineWidth = 0.9;
    cCtx.beginPath();
    cCtx.arc(cx, cy, r, 0, Math.PI * 2);
    cCtx.stroke();

    const bv = Math.round(112 + wave * 34);
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.lineWidth = 0.9;
    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.stroke();

    const rv = Math.round(68 + (1 - wave) * 44);
    rCtx.strokeStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.lineWidth = 1;
    rCtx.beginPath();
    rCtx.arc(cx, cy, r, 0, Math.PI * 2);
    rCtx.stroke();
  }

  // Stamped inner concentric structural step grooves
  const stampedRadii = [maxR * 0.84, maxR * 0.58, maxR * 0.24];
  for (const sr of stampedRadii) {
    cCtx.strokeStyle = 'rgba(66, 74, 88, 0.32)';
    cCtx.lineWidth = 4;
    cCtx.beginPath();
    cCtx.arc(cx, cy, sr, 0, Math.PI * 2);
    cCtx.stroke();

    cCtx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    cCtx.lineWidth = 2;
    cCtx.beginPath();
    cCtx.arc(cx, cy, sr - 3, 0, Math.PI * 2);
    cCtx.stroke();

    bCtx.strokeStyle = '#3A3A3A';
    bCtx.lineWidth = 4;
    bCtx.beginPath();
    bCtx.arc(cx, cy, sr, 0, Math.PI * 2);
    bCtx.stroke();

    bCtx.strokeStyle = '#D4D4D4';
    bCtx.lineWidth = 2;
    bCtx.beginPath();
    bCtx.arc(cx, cy, sr - 3, 0, Math.PI * 2);
    bCtx.stroke();
  }

  // Two stamped pin-mount slot shadows at y = -0.20 (canvas y = cy - 0.20 * maxR)
  const slotY = cy - maxR * 0.2;
  for (const sx of [cx - maxR * 0.32, cx + maxR * 0.32]) {
    cCtx.fillStyle = 'rgba(42, 48, 58, 0.42)';
    cCtx.beginPath();
    cCtx.roundRect(sx - 12, slotY - 22, 24, 44, 8);
    cCtx.fill();

    bCtx.fillStyle = '#222222';
    bCtx.beginPath();
    bCtx.roundRect(sx - 12, slotY - 22, 24, 44, 8);
    bCtx.fill();
  }

  // Crisp micro-embossed bottom arc markings
  const arcText = 'ITAROOM · TIN BADGE · 58MM';
  const textR = maxR * 0.72;
  cCtx.save();
  cCtx.font = 'bold 15px monospace';
  cCtx.textAlign = 'center';
  cCtx.textBaseline = 'middle';
  for (let i = 0; i < arcText.length; i++) {
    const frac = i / (arcText.length - 1) - 0.5;
    const angle = Math.PI / 2 - frac * 1.15;
    const tx = cx + Math.cos(angle) * textR;
    const ty = cy + Math.sin(angle) * textR;
    cCtx.save();
    cCtx.translate(tx, ty);
    cCtx.rotate(angle - Math.PI / 2);
    cCtx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    cCtx.fillText(arcText[i], 0.8, 0.8);
    cCtx.fillStyle = 'rgba(68, 76, 90, 0.48)';
    cCtx.fillText(arcText[i], 0, 0);
    cCtx.restore();
  }
  cCtx.restore();

  // Outer perimeter shading right inside crimped bezel lip
  const rimShadow = cCtx.createRadialGradient(cx, cy, maxR * 0.84, cx, cy, maxR);
  rimShadow.addColorStop(0, 'rgba(30, 36, 46, 0)');
  rimShadow.addColorStop(1, 'rgba(30, 36, 46, 0.38)');
  cCtx.fillStyle = rimShadow;
  cCtx.beginPath();
  cCtx.arc(cx, cy, maxR, 0, Math.PI * 2);
  cCtx.fill();

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 4;

  cachedBackTextures = { map, bumpMap, roughnessMap };
  return cachedBackTextures;
}

/**
 * Builds a radially domed circular disc with exact planar artwork UVs so the badge
 * illustration curves naturally over the front tin shell.
 */
function createDomedDiscGeometry(
  radius: number,
  baseZ: number,
  domeRise: number,
  radialSegs: number,
  ringSegs: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let ring = 0; ring <= ringSegs; ring++) {
    const t = ring / ringSegs;
    const r = radius * t;
    const z = baseZ + domeRise * (1 - t * t);
    // Analytical dome normal: dz/dr = -2 * domeRise * t / radius
    const slope = (2 * domeRise * t) / Math.max(1e-5, radius);

    for (let seg = 0; seg <= radialSegs; seg++) {
      const theta = (seg / radialSegs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const x = r * cosT;
      const y = r * sinT;

      positions.push(x, y, z);

      const n = new THREE.Vector3(cosT * slope, sinT * slope, 1).normalize();
      normals.push(n.x, n.y, n.z);

      uvs.push(0.5 + x / (radius * 2), 0.5 + y / (radius * 2));
    }
  }

  const stride = radialSegs + 1;
  for (let ring = 0; ring < ringSegs; ring++) {
    for (let seg = 0; seg < radialSegs; seg++) {
      const a = ring * stride + seg;
      const b = (ring + 1) * stride + seg;
      const c = (ring + 1) * stride + seg + 1;
      const d = ring * stride + seg + 1;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

interface TinBadge3DProps {
  radius: number;
  thickness?: number;
  frontTexture: THREE.Texture;
  holoMat?: THREE.ShaderMaterial | null;
  detailed?: boolean;
}

/**
 * Realistic 3D Tinplate Can Badge (马口铁吧唧):
 * - Gently domed front artwork face + optional holo overlay
 * - Rolled outer crimped rim bezel wrapping around to the back 90%-100% ring
 * - Stepped annular recess groove + brushed concentric tinplate backplate
 * - 3D stainless steel safety pin assembly (mount loops, coil spring, needle shaft, C-clasp)
 */
export const TinBadge3D: React.FC<TinBadge3DProps> = ({
  radius,
  thickness = radius * 0.16,
  frontTexture,
  holoMat = null,
  detailed = true,
}) => {
  const halfT = thickness * 0.5;
  const recessZ = thickness * 0.22; // inner backplate recessed ~0.28 * thickness inside rolled lip
  const frontBaseZ = halfT * 0.6;
  const domeRise = thickness * 0.24;

  const backTextures = useMemo(() => getTinBadgeBackTextures(), []);

  const geos = useMemo(() => {
    const segs = detailed ? 56 : 32;
    const tubeSegs = detailed ? 20 : 10;
    const wireR = radius * (detailed ? 0.015 : 0.018);

    // 1. Rolled outer crimped tin casing (Lathe around +Y, rotated +90 deg X -> +Y maps to +Z)
    const lathePts = [
      new THREE.Vector2(radius * 0.855, -recessZ),
      new THREE.Vector2(radius * 0.892, -recessZ),
      new THREE.Vector2(radius * 0.908, -halfT * 0.88),
      new THREE.Vector2(radius * 0.94, -halfT),
      new THREE.Vector2(radius * 0.972, -halfT * 0.86),
      new THREE.Vector2(radius * 0.994, -halfT * 0.42),
      new THREE.Vector2(radius, 0),
      new THREE.Vector2(radius * 0.994, halfT * 0.36),
      new THREE.Vector2(radius * 0.968, halfT * 0.58),
      new THREE.Vector2(radius * 0.92, frontBaseZ),
    ];
    const shellGeo = new THREE.LatheGeometry(lathePts, segs);
    shellGeo.computeVertexNormals();

    // 2. Domed front artwork disc + optional holo layer
    const frontGeo = createDomedDiscGeometry(
      radius * 0.975,
      frontBaseZ + 0.004 * radius,
      domeRise,
      segs,
      detailed ? 8 : 5
    );
    const holoGeo = createDomedDiscGeometry(
      radius * 0.915,
      frontBaseZ + 0.012 * radius,
      domeRise * 1.01,
      segs,
      detailed ? 6 : 4
    );

    // 3. Two stamped arch bridge mount loops (straddling horizontally fixed bar in YZ plane)
    const archRadius = radius * 0.044;
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -archRadius, 0.004 * radius),
      new THREE.Vector3(0, -archRadius * 0.65, -radius * 0.036),
      new THREE.Vector3(0, 0, -radius * 0.052),
      new THREE.Vector3(0, archRadius * 0.65, -radius * 0.036),
      new THREE.Vector3(0, archRadius, 0.004 * radius),
    ]);
    const archGeo = new THREE.TubeGeometry(archCurve, tubeSegs, wireR * 1.15, 8, false);

    // 4. Left 2.5-turn helical coil spring bridging fixed bar (-0.022r) to needle shaft (-0.086r)
    const coilPts: THREE.Vector3[] = [];
    const coilSteps = detailed ? 48 : 24;
    const turns = 2.5;
    const coilR = radius * 0.048;
    const coilCenterX = -radius * 0.49;
    for (let i = 0; i <= coilSteps; i++) {
      const t = i / coilSteps;
      const angle = t * turns * Math.PI * 2;
      // Spiral slightly along Z from backplate bar (-0.022r) out to needle shaft (-0.086r)
      const cx = coilCenterX + Math.sin(angle) * coilR;
      const cy = Math.cos(angle) * coilR * 0.85;
      const cz = -radius * 0.022 - t * (radius * 0.064);
      coilPts.push(new THREE.Vector3(cx, cy, cz));
    }
    const coilGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(coilPts),
      coilSteps,
      wireR,
      8,
      false
    );

    // 5. Right C-shaped safety catch clasp cradling the needle shaft
    const claspPts = [
      new THREE.Vector3(0, -radius * 0.042, 0.003 * radius),
      new THREE.Vector3(0, -radius * 0.046, -radius * 0.072),
      new THREE.Vector3(0, -radius * 0.015, -radius * 0.104),
      new THREE.Vector3(0, radius * 0.036, -radius * 0.095),
      new THREE.Vector3(0, radius * 0.048, -radius * 0.055),
    ];
    const claspGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(claspPts),
      tubeSegs,
      wireR * 1.35,
      8,
      false
    );

    return { shellGeo, frontGeo, holoGeo, archGeo, coilGeo, claspGeo, wireR };
  }, [radius, halfT, recessZ, frontBaseZ, domeRise, detailed]);

  useEffect(() => {
    return () => {
      geos.shellGeo.dispose();
      geos.frontGeo.dispose();
      geos.holoGeo.dispose();
      geos.archGeo.dispose();
      geos.coilGeo.dispose();
      geos.claspGeo.dispose();
    };
  }, [geos]);

  const pinY = radius * 0.2;

  return (
    <group>
      {/* 1. Outer Rolled Crimped Tin Casing (Beveled front edge + 90%-100% back rolled lip) */}
      <mesh
        geometry={geos.shellGeo}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#D5DCE6"
          metalness={0.85}
          roughness={0.22}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 2. Front Gently Domed Artwork Cap */}
      <mesh geometry={geos.frontGeo} castShadow>
        <meshStandardMaterial
          map={frontTexture}
          transparent
          alphaTest={0.05}
          roughness={0.18}
          metalness={0.14}
          side={THREE.DoubleSide}
        />
      </mesh>
      {holoMat && <mesh geometry={geos.holoGeo} material={holoMat} />}

      {/* 3. Stepped Annular Recess Shadow Groove inside back rolled rim */}
      <mesh
        position={[0, 0, -recessZ - 0.0015 * radius]}
        rotation={[0, Math.PI, 0]}
      >
        <ringGeometry args={[radius * 0.86, radius * 0.905, detailed ? 48 : 28]} />
        <meshStandardMaterial
          color="#6C7482"
          metalness={0.68}
          roughness={0.46}
        />
      </mesh>

      {/* 4. Recessed Concentric Brushed Tinplate Backplate */}
      <mesh
        position={[0, 0, -recessZ]}
        rotation={[0, Math.PI, 0]}
        receiveShadow
      >
        <circleGeometry args={[radius * 0.888, detailed ? 48 : 28]} />
        <meshStandardMaterial
          map={backTextures.map}
          bumpMap={backTextures.bumpMap}
          bumpScale={0.004 * radius}
          roughnessMap={backTextures.roughnessMap}
          metalness={0.78}
          roughness={0.34}
        />
      </mesh>

      {/* 5. 3D Stainless Steel Safety Pin Assembly */}
      <group position={[0, pinY, -recessZ]}>
        {/* Two Arched Pin-Mount Bridges clamping the back wire */}
        <mesh position={[-radius * 0.32, 0, 0]} geometry={geos.archGeo}>
          <meshStandardMaterial color="#D8E0EB" metalness={0.9} roughness={0.18} />
        </mesh>
        <mesh position={[radius * 0.32, 0, 0]} geometry={geos.archGeo}>
          <meshStandardMaterial color="#D8E0EB" metalness={0.9} roughness={0.18} />
        </mesh>

        {/* Fixed Horizontal Back Wire Bar */}
        <mesh
          position={[-radius * 0.01, 0, -radius * 0.022]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[geos.wireR, geos.wireR, radius * 0.96, 10]} />
          <meshStandardMaterial color="#EEF3FA" metalness={0.94} roughness={0.14} />
        </mesh>

        {/* Left 2.5-turn Helical Coil Spring */}
        <mesh geometry={geos.coilGeo} castShadow>
          <meshStandardMaterial color="#EEF3FA" metalness={0.94} roughness={0.14} />
        </mesh>

        {/* Main Stainless Steel Needle Shaft + Tapered Tip */}
        <mesh
          position={[0, 0, -radius * 0.086]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry
            args={[geos.wireR * 0.92, geos.wireR * 0.92, radius * 0.96, 10]}
          />
          <meshStandardMaterial color="#F2F6FC" metalness={0.96} roughness={0.12} />
        </mesh>
        <mesh
          position={[radius * 0.505, 0, -radius * 0.086]}
          rotation={[0, 0, -Math.PI / 2]}
          castShadow
        >
          <coneGeometry args={[geos.wireR * 0.92, radius * 0.055, 10]} />
          <meshStandardMaterial color="#F2F6FC" metalness={0.96} roughness={0.12} />
        </mesh>

        {/* Right C-Shaped Safety Catch Clasp */}
        <mesh position={[radius * 0.465, 0, 0]} geometry={geos.claspGeo} castShadow>
          <meshStandardMaterial color="#DFE6F0" metalness={0.92} roughness={0.16} />
        </mesh>
        {detailed && (
          <mesh position={[radius * 0.465, 0, -radius * 0.014]}>
            <boxGeometry args={[radius * 0.042, radius * 0.072, radius * 0.028]} />
            <meshStandardMaterial
              color="#C8D2E0"
              metalness={0.9}
              roughness={0.2}
            />
          </mesh>
        )}
      </group>
    </group>
  );
};
