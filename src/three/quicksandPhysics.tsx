import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  GoodsAsset,
  QuicksandPreset,
  QuicksandShape,
  SandLayer,
} from '../types/room';
import {
  QUICKSAND_PRESETS,
  resolveQuicksandRecipes,
  SAND_DENSITY_WEIGHT,
} from '../constants/roomConfig';
import { loadDataUrlTexture } from './proceduralTextures';

export interface QuicksandBlockHandle {
  shake: () => void;
}

interface QuicksandBlock3DProps {
  asset: GoodsAsset;
  width: number;
  height: number;
  depth: number;
  mode: 'room' | 'inspector';
}

interface ParticleState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  drag: number;
  gravityMul: number;
  swayAmp: number;
  size: number;
  grainFactor: number;
  stackDepth: number;
  phase: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  spinX: number;
  spinY: number;
  spinZ: number;
  layerIdx: number;
  localIdx: number;
}

function createRoundedBoxShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw * 0.45, hh * 0.45);
  shape.moveTo(-hw + cr, -hh);
  shape.lineTo(hw - cr, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  shape.lineTo(hw, hh - cr);
  shape.quadraticCurveTo(hw, hh, hw - cr, hh);
  shape.lineTo(-hw + cr, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  shape.lineTo(-hw, -hh + cr);
  shape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return shape;
}

function createQuicksandShapeGeometry(kind: QuicksandShape): THREE.BufferGeometry {
  switch (kind) {
    case 'sand':
      return new THREE.CircleGeometry(0.46, 14);
    case 'hex':
      return new THREE.CircleGeometry(0.56, 6);
    case 'star': {
      // 5-point crisp star
      const shape = new THREE.Shape();
      const pts = 10;
      for (let i = 0; i < pts; i++) {
        const a = (i / pts) * Math.PI * 2 - Math.PI / 2;
        const rad = i % 2 === 0 ? 0.56 : 0.24;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) shape.moveTo(px, py);
        else shape.lineTo(px, py);
      }
      shape.closePath();
      return new THREE.ShapeGeometry(shape);
    }
    case 'heart': {
      const shape = new THREE.Shape();
      shape.moveTo(0, -0.45);
      shape.bezierCurveTo(-0.56, -0.1, -0.58, 0.42, -0.24, 0.44);
      shape.bezierCurveTo(-0.08, 0.45, 0, 0.28, 0, 0.22);
      shape.bezierCurveTo(0, 0.28, 0.08, 0.45, 0.24, 0.44);
      shape.bezierCurveTo(0.58, 0.42, 0.56, -0.1, 0, -0.45);
      return new THREE.ShapeGeometry(shape);
    }
    case 'sakura': {
      // Single authentic sakura petal with subtle tip cleft
      const shape = new THREE.Shape();
      shape.moveTo(0, -0.48);
      shape.quadraticCurveTo(-0.52, -0.08, -0.32, 0.44);
      shape.lineTo(-0.08, 0.27);
      shape.lineTo(0, 0.43);
      shape.lineTo(0.08, 0.27);
      shape.lineTo(0.32, 0.44);
      shape.quadraticCurveTo(0.52, -0.08, 0, -0.48);
      shape.closePath();
      return new THREE.ShapeGeometry(shape);
    }
    case 'crystal': {
      // Faceted asymmetric diamond / ice-shard polygon
      const shape = new THREE.Shape();
      shape.moveTo(-0.14, 0.58);
      shape.lineTo(0.42, 0.22);
      shape.lineTo(0.28, -0.46);
      shape.lineTo(-0.22, -0.56);
      shape.lineTo(-0.46, -0.05);
      shape.closePath();
      return new THREE.ShapeGeometry(shape);
    }
  }
}

/**
 * 3D Quicksand Acrylic Block with independent multi-recipe particle layers:
 * - Strictly isolated depth layers:
 *   Backplate (-0.36d) -> Liquid Chamber (-0.19d..+0.11d) -> Foreground Print (+0.36d) -> Crystal Shell
 * - Supports 1..3 independent SandLayer recipes, each keeping its exact color, 3D shape geometry,
 *   grain size, density proportion, and size-coupled viscous cascade dynamics.
 */
export const QuicksandBlock3D = forwardRef<QuicksandBlockHandle, QuicksandBlock3DProps>(
  ({ asset, width, height, depth, mode }, ref) => {
    const rootRef = useRef<THREE.Group | null>(null);
    const meshRefs = useRef<Record<string, THREE.InstancedMesh | null>>({});
    const [, setTexTick] = useState(0);

    const presetId: QuicksandPreset = asset.quicksandPreset ?? 'sakura';
    const preset = QUICKSAND_PRESETS[presetId];

    const recipes: SandLayer[] = useMemo(
      () => resolveQuicksandRecipes(asset),
      [asset]
    );

    const bgTex = useMemo(() => {
      if (!asset.quicksandBgDataUrl) return null;
      return loadDataUrlTexture(asset.quicksandBgDataUrl, () =>
        setTexTick((n) => n + 1)
      );
    }, [asset.quicksandBgDataUrl]);

    const fgTex = useMemo(() => {
      const src = asset.quicksandFgDataUrl || asset.imageDataUrl;
      return loadDataUrlTexture(src, () => setTexTick((n) => n + 1));
    }, [asset.quicksandFgDataUrl, asset.imageDataUrl]);

    const outerGeo = useMemo(() => {
      const shape = createRoundedBoxShape(width, height, width * 0.075);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: depth * 0.05,
        bevelSize: width * 0.008,
        bevelSegments: 2,
      });
      geo.center();
      return geo;
    }, [width, height, depth]);

    const layerEntries = useMemo(() => {
      const totalPool = mode === 'inspector' ? 2800 : 580;
      const minPerLayer = mode === 'inspector' ? 120 : 36;

      const weights = recipes.map(
        (layer) =>
          SAND_DENSITY_WEIGHT[layer.density] / Math.pow(Math.max(0.55, layer.size), 0.35)
      );
      const weightSum = weights.reduce((acc, w) => acc + w, 0) || 1;

      const counts = weights.map((w) =>
        Math.max(minPerLayer, Math.round((w / weightSum) * totalPool))
      );
      // Adjust largest-weight layer so total matches totalPool accurately
      const currentSum = counts.reduce((acc, c) => acc + c, 0);
      if (counts.length > 0 && currentSum !== totalPool) {
        let maxIdx = 0;
        for (let i = 1; i < weights.length; i++) {
          if (weights[i] > weights[maxIdx]) maxIdx = i;
        }
        counts[maxIdx] = Math.max(minPerLayer, counts[maxIdx] + (totalPool - currentSum));
      }

      return recipes.map((layer, idx) => {
        return {
          layer,
          layerIdx: idx,
          slotKey: `${layer.id}#${idx}`,
          count: counts[idx],
          geometry: createQuicksandShapeGeometry(layer.shape),
        };
      });
    }, [recipes, mode]);

    useEffect(() => {
      return () => {
        outerGeo.dispose();
        for (const entry of layerEntries) {
          entry.geometry.dispose();
        }
      };
    }, [outerGeo, layerEntries]);

    // Flush inner chamber bounds with the 0.97 x 0.975 rounded acrylic window
    const innerW = width * 0.945;
    const innerH = height * 0.955;
    const cornerR = width * 0.065;
    // Strictly confine particles to [-0.20d, +0.12d] well behind foreground (+0.36d)
    const chamberMinZ = -depth * 0.2;
    const chamberMaxZ = depth * 0.12;
    const chamberCenterZ = (chamberMinZ + chamberMaxZ) * 0.5;
    const innerD = chamberMaxZ - chamberMinZ;

    // Initialize particles with per-recipe size & differential fluid fall physics
    const particlesRef = useRef<ParticleState[]>([]);
    useEffect(() => {
      const list: ParticleState[] = [];
      let globalIdx = 0;

      for (const entry of layerEntries) {
        const { layer, layerIdx, count } = entry;
        const gSize = layer.size;
        const isFinePowder = gSize <= 0.75;
        const isCoarseSequin = gSize > 1.25;
        const tumbleMul = isCoarseSequin ? 1.65 + (gSize - 1.25) * 0.8 : 1.0;

        for (let localIdx = 0; localIdx < count; localIdx++) {
          const i = globalIdx++;
          const rx = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
          const ry = ((Math.sin(i * 78.233) * 24634.6345) % 1 + 1) % 1;
          const rz = ((Math.sin(i * 39.425) * 19283.1234) % 1 + 1) % 1;

          // Base radius differs between sand powder and shaped sequins, scaled strictly by layer.size
          const baseSize =
            layer.shape === 'sand'
              ? width * (0.0085 + (i % 4) * 0.0018)
              : width * (0.017 + (i % 4) * 0.0032);

          // Differential drag, gravity response, and turbulent sway per grain tier
          let drag: number;
          let gravityMul: number;
          let swayAmp: number;
          if (isFinePowder) {
            drag = 0.942 + (i % 10) * 0.002; // 0.942..0.960 misty slow settle
            gravityMul = 0.68 + (i % 7) * 0.02; // 0.68..0.80
            swayAmp = 0.1;
          } else if (isCoarseSequin) {
            drag = 0.885 + (i % 10) * 0.0038; // 0.885..0.919 staggered sparkle sink
            gravityMul = 1.15 + (i % 8) * 0.032; // 1.15..1.37
            swayAmp = 0.22;
          } else {
            drag = 0.915 + (i % 10) * 0.0026; // 0.915..0.938 medium balance
            gravityMul = 0.95 + (i % 7) * 0.022; // 0.95..1.08
            swayAmp = 0.14;
          }

          const rStack = ((Math.sin((i + 17) * 54.123) * 18421.73) % 1 + 1) % 1;
          const stackDepth = Math.pow(rStack, 2.6);

          list.push({
            x: (rx - 0.5) * innerW,
            y: -innerH * 0.5 + stackDepth * (innerH * 0.085),
            z: chamberCenterZ + (rz - 0.5) * innerD,
            vx: 0,
            vy: 0,
            vz: 0,
            drag: THREE.MathUtils.clamp(drag, 0.86, 0.965),
            gravityMul,
            swayAmp,
            size: baseSize * gSize,
            grainFactor: gSize,
            stackDepth,
            phase: rx * Math.PI * 2,
            rotX: rx * Math.PI,
            rotY: ry * Math.PI,
            rotZ: rz * Math.PI * 2,
            spinX: (i % 3 === 0 ? 1 : -1) * (0.55 + (i % 4) * 0.36) * tumbleMul,
            spinY: (i % 2 === 0 ? 1 : -1) * (0.6 + (i % 5) * 0.32) * tumbleMul,
            spinZ: (i % 2 === 0 ? 1 : -1) * (0.7 + (i % 5) * 0.28) * tumbleMul,
            layerIdx,
            localIdx,
          });
        }
      }
      particlesRef.current = list;
    }, [layerEntries, innerW, innerH, innerD, chamberCenterZ, width]);

    // Use pure scalar lightness jitter (0.88..1.08) so material.color * instanceColor
    // preserves 100% pure saturated hue per layer without washing out to white!
    useEffect(() => {
      const col = new THREE.Color();

      for (const entry of layerEntries) {
        const mesh = meshRefs.current[entry.slotKey];
        if (!mesh) continue;
        for (let localIdx = 0; localIdx < entry.count; localIdx++) {
          const lum = 0.88 + ((localIdx * 17 + entry.layerIdx * 11) % 9) * 0.025;
          col.setRGB(lum, lum, lum);
          mesh.setColorAt(localIdx, col);
        }
        if (mesh.instanceColor) {
          mesh.instanceColor.needsUpdate = true;
        }
      }
    }, [layerEntries]);

    useImperativeHandle(
      ref,
      () => ({
        shake: () => {
          for (const p of particlesRef.current) {
            const kickScale = 0.85 + p.gravityMul * 0.2;
            p.vx += (Math.random() - 0.5) * width * 2.3 * kickScale;
            p.vy += (Math.random() - 0.2) * height * 1.9 * kickScale;
            p.vz += (Math.random() - 0.5) * depth * 0.4;
          }
        },
      }),
      [width, height, depth]
    );

    const dummy = useMemo(() => new THREE.Object3D(), []);
    const worldDown = useMemo(() => new THREE.Vector3(0, -1, 0), []);
    const worldQuat = useMemo(() => new THREE.Quaternion(), []);
    const invQuat = useMemo(() => new THREE.Quaternion(), []);
    const localG = useMemo(() => new THREE.Vector3(), []);

    useFrame((state, delta) => {
      const root = rootRef.current;
      if (!root) return;

      const meshes = layerEntries.map((e) => meshRefs.current[e.slotKey]);
      if (meshes.some((m) => !m)) return;

      const dt = Math.min(0.035, delta);
      const t = state.clock.elapsedTime;

      // Compute gravity direction in the quicksand block's local coordinate frame
      root.getWorldQuaternion(worldQuat);
      invQuat.copy(worldQuat).invert();
      localG.copy(worldDown).set(0, -1, 0).applyQuaternion(invQuat);

      // Base oil chamber gravity scaled to block height
      const gScale = height * 0.54;
      const baseGx = localG.x * gScale;
      const baseGy = localG.y * gScale;
      const baseGz = localG.z * gScale * 0.3;

      const halfW = innerW / 2;
      const halfH = innerH / 2;

      const particles = particlesRef.current;
      const yGravityWeight = Math.abs(localG.y);
      const xGravityWeight = Math.abs(localG.x);
      const cornerCx = halfW - cornerR;
      const cornerCy = halfH - cornerR;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Compact sandbank settling cleanly all the way down to the bottom edge (~8.5% max height)
        const pileNoise = Math.sin(p.phase * 3.0) * 0.015 * height;
        const yBank = p.stackDepth * 0.085 * innerH * Math.max(0.15, yGravityWeight);
        const xBank = p.stackDepth * 0.08 * innerW * xGravityWeight;
        const contourSlope = Math.max(
          0,
          Math.abs(p.x / halfW) * 0.012 * innerH + pileNoise * 0.25
        );
        const minX = -halfW + xBank;
        const maxX = halfW - xBank;
        const minY = Math.min(-innerH * 0.04, -halfH + yBank + contourSlope);
        const maxY = Math.max(innerH * 0.04, halfH - yBank - contourSlope);

        const edgeRest =
          (localG.y < -0.5 && p.y <= minY + 0.01) ||
          (localG.y > 0.5 && p.y >= maxY - 0.01) ||
          (localG.x < -0.5 && p.x <= minX + 0.01) ||
          (localG.x > 0.5 && p.x >= maxX - 0.01);

        const swirl = edgeRest ? 0 : p.swayAmp;
        const turbX = swirl === 0 ? 0 : Math.sin(t * 2.4 + p.phase + p.y * 12) * width * swirl;
        const turbY = swirl === 0 ? 0 : Math.cos(t * 2.1 + p.phase + p.x * 12) * height * swirl * 0.35;

        const gx = baseGx * p.gravityMul;
        const gy = baseGy * p.gravityMul;
        const gz = baseGz * p.gravityMul;

        p.vx = (p.vx + (gx + turbX) * dt) * (edgeRest ? 0.78 : p.drag);
        p.vy = (p.vy + (gy + turbY) * dt) * (edgeRest ? 0.78 : p.drag);
        p.vz = (p.vz + gz * dt) * 0.88;

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;

        if (p.x < minX) {
          p.x = minX;
          p.vx *= -0.25;
        } else if (p.x > maxX) {
          p.x = maxX;
          p.vx *= -0.25;
        }
        if (p.y < minY) {
          p.y = minY;
          p.vy *= -0.18;
          p.vx *= 0.82;
        } else if (p.y > maxY) {
          p.y = maxY;
          p.vy *= -0.18;
          p.vx *= 0.82;
        }

        // Rounded corner clamp so bottom/top corner sand hugs the curved acrylic edge neatly
        if (Math.abs(p.x) > cornerCx && Math.abs(p.y) > cornerCy) {
          const sx = p.x >= 0 ? 1 : -1;
          const sy = p.y >= 0 ? 1 : -1;
          const dx = p.x - sx * cornerCx;
          const dy = p.y - sy * cornerCy;
          const dist = Math.hypot(dx, dy);
          if (dist > cornerR) {
            const scale = cornerR / dist;
            p.x = sx * cornerCx + dx * scale;
            p.y = sy * cornerCy + dy * scale;
          }
        }
        if (p.z < chamberMinZ) {
          p.z = chamberMinZ;
          p.vz *= -0.2;
        } else if (p.z > chamberMaxZ) {
          p.z = chamberMaxZ;
          p.vz *= -0.2;
        }

        const speed = Math.abs(p.vx) + Math.abs(p.vy);
        if (speed > 0.008) {
          const factor = dt * (1 + speed * 4.5);
          p.rotZ += p.spinZ * factor;
          if (p.grainFactor > 0.95) {
            p.rotX += p.spinX * factor * 0.7;
            p.rotY += p.spinY * factor * 0.7;
          }
        }

        const glint =
          p.grainFactor > 1.2
            ? 0.82 + 0.44 * Math.sin(t * 5.8 + p.phase * 3.0)
            : 0.85 + 0.3 * Math.sin(t * 4.6 + p.phase * 3.0);

        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(
          p.rotX + Math.sin(p.phase + t * 1.5) * 0.28,
          p.rotY + Math.cos(p.phase + t * 1.3) * 0.28,
          p.rotZ
        );
        dummy.scale.setScalar(p.size * glint);
        dummy.updateMatrix();

        const targetMesh = meshes[p.layerIdx];
        if (targetMesh) {
          targetMesh.setMatrixAt(p.localIdx, dummy.matrix);
        }
      }

      for (const m of meshes) {
        if (m) m.instanceMatrix.needsUpdate = true;
      }
    });

    return (
      <group ref={rootRef}>
        {/* 1. Backplate Card with alpha-clipped rounded corners (Strictly Behind Chamber) */}
        <mesh position={[0, 0, -depth * 0.36]} renderOrder={1}>
          <planeGeometry args={[width * 0.97, height * 0.975]} />
          <meshStandardMaterial
            map={bgTex ?? undefined}
            color={bgTex ? '#FFFFFF' : preset.bgBottom}
            roughness={0.4}
            transparent
            alphaTest={0.05}
            depthWrite
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* 2. Per-Recipe Viscous Oil Sand & Sequin Instanced Layers */}
        {layerEntries.map((entry) => (
          <instancedMesh
            key={`${entry.slotKey}-${entry.layer.shape}-${entry.count}`}
            ref={(el) => {
              meshRefs.current[entry.slotKey] = el;
            }}
            args={[entry.geometry, undefined, entry.count]}
            renderOrder={2}
          >
            <meshStandardMaterial
              color={entry.layer.color}
              emissive={entry.layer.color}
              emissiveIntensity={0.22}
              roughness={0.28}
              metalness={0.18}
              depthWrite
              side={THREE.DoubleSide}
            />
          </instancedMesh>
        ))}

        {/* 3. Foreground Character & Props Layer (Strict Safe Z Clearance in Front of All Sand!) */}
        <mesh position={[0, 0, depth * 0.36]} renderOrder={3}>
          <planeGeometry args={[width * 0.97, height * 0.975]} />
          <meshPhysicalMaterial
            map={fgTex}
            transparent
            alphaTest={0.35}
            depthWrite
            roughness={0.18}
            clearcoat={0.8}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* 4. Ultra-Thin Crystal Clear Acrylic Block Shell */}
        <mesh geometry={outerGeo} castShadow receiveShadow renderOrder={4}>
          <meshPhysicalMaterial
            color="#F4FBFF"
            transparent
            opacity={0.14}
            depthWrite={false}
            roughness={0.03}
            metalness={0.04}
            clearcoat={1}
            clearcoatRoughness={0.02}
            reflectivity={0.98}
          />
        </mesh>
      </group>
    );
  }
);
