import { useEffect, useMemo } from 'react';
import * as T from 'three';
import type { Decor } from '../../../types/room';
import { getMiniArtworkTexture, getPegboardTextures } from '../../../three/proceduralTextures';
import {
  Assembly,
  canvasMap,
  details,
  horizontal,
  Model,
  Parts,
  Point,
  rounded,
  sides,
  tau,
  Theme,
} from './parts';

function plant(a: Parts, origin: Point, s: number, pot: string, t: Theme, large = false) {
  const pt = (x: number, y: number, z: number): Point => [
    origin[0] + x * s,
    origin[1] + y * s,
    origin[2] + z * s,
  ];
  const { cute, cyber, modern, cozy, brass, trim } = details(t);
  const low = cute ? 0.12 : modern ? 0.117 : 0.087;
  a.rod(pt(0, 0, 0), pt(0, 0.214, 0), low * s, pot, 'paint', 0.123 * s, 24);
  a.ring(pt(0, 0.209, 0), 0.119 * s, 0.01 * s, pot);
  a.ring(pt(0, 0.018, 0), low * s, 0.005 * s, cyber ? t.ledAccent : brass, cyber ? 'glow' : 'metal');
  a.rod(pt(0, 0.21, 0), pt(0, 0.215, 0), 0.11 * s, '#524036', 'paint', 0.11 * s, 24);
  if (large) {
    if (cute) a.ball(pt(0, 0.109, 0), [0.134 * s, 0.108 * s, 0.134 * s], pot);
    if (cozy || cute || cyber)
      for (const y of [0.146, 0.164])
        a.ring(pt(0, y, 0), 0.118 * s, 0.004 * s, cyber ? t.ledAccent : trim, cyber ? 'glow' : 'paint');
    else
      for (let i = 0; i < 24; i++) {
        const k = (i * tau) / 24;
        a.rod(
          pt(low * Math.sin(k), 0.024, low * Math.cos(k)),
          pt(0.122 * Math.sin(k), 0.201, 0.122 * Math.cos(k)),
          0.003 * s,
          pot,
          'paint',
          0.004 * s,
          6,
        );
      }
  }
  // Individually curved, folded leaves; opposite winding on the underside.
  const n = large ? 15 : 8;
  for (let i = 0; i < n; i++) {
    const angle = 2.39996 * i,
      k = i / (n - 1),
      x = Math.cos(angle),
      z = Math.sin(angle);
    const height = (large ? 0.67 : 0.36) * (0.4 + 0.6 * k) + 0.05 * Math.sin(i * 13.8),
      span = (0.24 - 0.118 * k) * (0.86 + 0.13 * Math.sin(i * 9));
    const base = pt(0.33 * x * span, 0.216 + height * 0.55, 0.33 * z * span);
    a.rod(pt(0.016 * x, 0.212, 0.016 * z), base, 0.003 * s, '#758658', 'paint', 0.002 * s, 5);
    const leaf = new T.PlaneGeometry(1, 1, 4, 6);
    const { uv, position } = leaf.attributes;
    for (let j = 0; j < position.count; j++) {
      const u = uv.getX(j) * 2 - 1,
        v = uv.getY(j);
      const r = span * (0.33 + 0.67 * v);
      const w = (0.044 + 0.021 * Math.cos(i)) * Math.sin(v * Math.PI) ** 0.67 * u;
      const y =
        0.216 +
        height * (0.55 + 0.45 * v) +
        (0.078 + 0.042 * (1 - k)) * Math.sin(v * Math.PI) -
        0.022 * Math.abs(u) * Math.sin(v * Math.PI);
      position.setXYZ(j, ...pt(x * r + z * w, y, z * r - x * w));
    }
    leaf.computeVertexNormals();
    const shade = (
      cyber ? ['#438281', '#7bbd99', '#4ca9b3'] : ['#4e754b', '#82a663', '#769657', '#4e835f']
    )[i % (cyber ? 3 : 4)];
    const reverse = leaf.clone(),
      index = reverse.index!;
    for (let j = 0; j < index.count; j += 3) {
      const b = index.getX(j + 1);
      index.setX(j + 1, index.getX(j + 2));
      index.setX(j + 2, b);
    }
    reverse.computeVertexNormals();
    a.add(leaf, [0, 0, 0], shade);
    a.add(reverse, [0, 0, 0], shade);
  }
}

export const floorPlant: Model = (a, t) => {
  const { cute, modern, cyber, minimal } = details(t);
  plant(
    a,
    [0, 0, 0],
    1.1,
    cute ? '#f4c0cf' : modern || cyber ? t.chairFabric : minimal ? '#edeceb' : '#bb7558',
    t,
    true,
  );
};
const wallFurniture: Model = (a, t) => {
  const { brass, cute, cyber, trim } = details(t);
  for (const y of [1.54, 2.02]) {
    a.box([1.36, y, -2.09], [1.28, 0.036, 0.28], '#fff', 0.006, 'shelf');
    for (const x of [0.88, 1.84]) {
      a.box([x, y - 0.09, -2.211], [0.026, 0.18, 0.02], brass, 0.004, 'metal');
      a.rod([x, y - 0.173, -2.211], [x, y - 0.023, -1.994], 0.009, brass, 'metal');
    }
    a.box([1.36, y - 0.021, -1.983], [1.166, 0.007, 0.024], t.ledAccent, 0.002, 'glow');
    if (cute)
      for (let i = 0; i < 16; i++)
        a.ball([0.76 + 0.08 * i, y - 0.014, -1.952], [0.041, 0.032, 0.011], trim);
  }
  plant(a, [0.91, 1.559, -2.095], 0.494, cute ? '#fff3ee' : '#c47d58', t);
  plant(a, [1.82, 2.039, -2.095], 0.442, cyber ? trim : '#7b8776', t);
  // Bookends and stacked journals sit at the outside edges of the shelves.
  for (let i = 0; i < 4; i++) {
    const h = 0.174 + 0.019 * Math.cos(i * 2);
    a.box(
      [0.842 + 0.045 * i, 2.039 + h / 2, -2.113],
      [0.041, h, 0.134],
      [trim, '#b7b597', '#f8e3c2', '#677f8b'][i],
      0.004,
    );
    a.box([0.842 + 0.045 * i, 2.064, -2.044], [0.038, 0.006, 0.003], brass);
  }
  a.box([1.41, 2.179, -2.131], [0.24, 0.28, 0.019], t.woodPrimary, 0.004);
  a.box([-2.16, 1.32, -1.27], [0.13, 0.02, 0.44], '#fff', 0.005, 'shelf');
  plant(a, [-2.16, 1.33, -1.4], 0.263, '#f7f0e7', t);
  for (const z of [-1.556, -0.084]) a.box([-2.212, 1.66, z], [0.023, 0.887, 0.024], t.woodGrain, 0.004);
  for (const y of [1.227, 2.093]) a.box([-2.212, y, -0.82], [0.023, 0.022, 1.493], t.woodGrain, 0.004);
  for (let j = 0; j < 3; j++) {
    const z = -0.23 - j * 0.126;
    a.wire(
      [
        [-2.208, 1.87, z],
        [-2.163, 1.856, z],
        [-2.154, 1.886, z],
      ],
      0.005,
      brass,
      'metal',
    );
  }
};
export function WallFurniture({ theme, night }: { theme: Theme; night: boolean }) {
  const peg = getPegboardTextures(theme.woodSecondary);
  return (
    <>
      <Assembly theme={theme} model={wallFurniture} night={night} />
      <mesh
        position={[-2.23, 1.66, -0.82]}
        userData={{ surfaceType: 'wall', wallSide: 'left', pegboard:true }}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.024, 0.86, 1.5]} />
        <meshStandardMaterial
          map={peg.map}
          bumpMap={peg.bumpMap}
          bumpScale={0.01}
          roughnessMap={peg.roughnessMap}
        />
      </mesh>
      <mesh position={[1.41, 2.179, -2.12]}>
        <planeGeometry args={[0.208, 0.248]} />
        <meshStandardMaterial map={getMiniArtworkTexture(1)} />
      </mesh>
    </>
  );
}

function tabletop(t: Theme, w: number, h: number, d: number) {
  if (t.id === 'cozy' || t.id === 'modern') return rounded([w, h, d], 0.009);
  // Superellipse around a slab with softened upper/lower edges, varying by silhouette.
  const g = new T.CylinderGeometry(1, 1, h, t.id === 'cyber' ? 8 : 72, 1, false, Math.PI / 8);
  const { position, uv } = g.attributes;
  const power = { wood: 0.44, minimal: 0.78, cute: 0.93, cyber: 0.42 }[t.id];
  const curve = (x: number) => Math.sign(x) * Math.abs(x) ** power;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i);
    const swell = t.id === 'cute' ? 1 + 0.054 * Math.cos(Math.atan2(x, z) * 7) : 1;
    const u = curve(x) * swell,
      v = curve(z) * swell;
    position.setXYZ(i, (u * w) / 2, position.getY(i), (v * d) / 2);
    uv.setXY(i, 0.5 + 0.46 * u, 0.5 - 0.46 * v);
  }
  g.computeVertexNormals();
  return g;
}
export const table: Model = (a, t) => {
  const { cute, cozy, modern, cyber, minimal, trim, porcelain, brass } = details(t);
  a.add(tabletop(t, 0.88, 0.042, 0.62), [0, 0.36, 0], '#fff', 'shelf');
  a.add(tabletop(t, 0.78, 0.032, 0.52), [0, 0.13, 0], '#fff', 'shelf');
  if (cyber || minimal) {
    a.rod([0, 0, 0], [0, 0.34, 0], 0.136, porcelain, 'paint', 0.082, 24);
    a.rod([0, 0, 0], [0, 0.025, 0], 0.246, t.metalAccent, 'metal', 0.245, 28);
    if (cyber) a.add(tabletop(t, 0.853, 0.011, 0.596), [0, 0.334, 0], t.ledAccent, 'glow');
  } else {
    for (const x of sides) {
      if (modern) a.box([x * 0.349, 0.02, 0], [0.038, 0.04, 0.477], t.metalAccent, 0.006, 'metal');
      for (const z of sides) {
        const xx = x * (cute ? 0.245 : modern ? 0.349 : 0.312),
          zz = z * (cute ? 0.143 : modern ? 0.218 : 0.179);
        if (modern) a.box([xx, 0.18, zz], [0.036, 0.35, 0.036], t.metalAccent, 0.003, 'metal');
        else {
          a.rod(
            [xx * 1.11, 0, zz * 1.13],
            [xx, 0.34, zz],
            cute ? 0.047 : 0.017,
            cute ? porcelain : t.woodPrimary,
            'paint',
            cute ? 0.047 : 0.033,
            16,
          );
          if (cozy) {
            a.ball([xx * 1.026, 0.253, zz * 1.032], [0.041, 0.047, 0.041], t.woodGrain);
            a.ring([xx * 1.026, 0.209, zz * 1.04], 0.027, 0.004, brass, 'metal');
          }
        }
      }
    }
  }
  // Glazed bottle with a few dried mimosa stems.
  const glass = cute ? '#d6999f' : cyber ? '#5476bd' : '#53847b';
  a.ball([-0.228, 0.449, -0.071], [0.063, 0.078, 0.063], glass, 'metal');
  a.rod([-0.228, 0.485, -0.071], [-0.228, 0.578, -0.071], 0.041, glass, 'metal', 0.021, 24);
  a.ring([-0.228, 0.575, -0.071], 0.021, 0.005, brass, 'metal');
  for (let i = 0; i < 5; i++) {
    const x = -0.228 + 0.094 * Math.cos(i * 2.4),
      z = -0.071 + 0.067 * Math.sin(i * 2.4),
      y = 0.672 + 0.059 * Math.sin(i * 3.76);
    a.rod([-0.228, 0.556, -0.071], [x, y, z], 0.002, '#768658', 'paint', 0.001, 5);
    for (let j = 0; j < 4; j++)
      a.ball(
        [x + 0.014 * Math.sin(j * 4), y + j * 0.01, z + 0.012 * Math.cos(j * 4)],
        [0.013, 0.016, 0.013],
        cute ? '#f5a7c6' : '#ebbe62',
      );
  }
  plant(a, [0.003, 0.382, -0.119], 0.323, porcelain, t);
  a.box([0.171, 0.393, 0.078], [0.25, 0.023, 0.178], trim, 0.004, 'paint', [0, -0.22, 0]);
  // Coaster, coffee and loop handle.
  a.rod([-0.131, 0.382, 0.11], [-0.131, 0.389, 0.11], 0.066, trim, 'paint', 0.066, 24);
  a.rod([-0.131, 0.389, 0.11], [-0.131, 0.465, 0.11], 0.034, porcelain, 'paint', 0.043, 24);
  a.ring([-0.131, 0.465, 0.11], 0.042, 0.003, porcelain);
  a.rod([-0.131, 0.4655, 0.11], [-0.131, 0.466, 0.11], 0.039, '#684331', 'paint', 0.039, 24);
  a.ring([-0.091, 0.426, 0.11], 0.022, 0.005, porcelain, 'paint', [0, 0, 0]);
  for (let i = 0; i < 3; i++)
    a.box(
      [-0.079, 0.156 + i * 0.021, 0.032],
      [0.277, 0.019, 0.194],
      [trim, t.chairFabric, porcelain][i],
      0.003,
      'paint',
      [0, 0.1 * i, 0],
    );
};
export function TeaTable({ theme }: { theme: Theme }) {
  return (
    <>
      <Assembly theme={theme} model={table} />
      <group position={[0.171, 0.405, 0.078]} rotation={[0, -0.22, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.244, 0.172]} />
          <meshStandardMaterial map={getMiniArtworkTexture(3)} />
        </mesh>
      </group>
    </>
  );
}

function yarn(base: string, accent: string, pattern: Decor['rugPattern']) {
  return canvasMap(512, 512, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 512);
    c.strokeStyle = c.fillStyle = accent;
    c.lineWidth = 6;
    c.strokeRect(16, 16, 480, 480);
    c.globalAlpha = 0.86;
    if (pattern === 'stripe') {
      for (let i = 0; i < 12; i++) {
        c.fillRect(26, 28 + 39 * i, 460, 13);
        c.fillRect(26, 46 + 39 * i, 460, 3);
      }
    } else if (pattern === 'flower') {
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 6; j++) {
          const x = 65 + 76 * i,
            y = 65 + 76 * j;
          c.fillStyle = (i + j) % 2 ? accent : '#fff7e7';
          for (let k = 0; k < 6; k++) {
            const theta = (k * tau) / 6;
            c.beginPath();
            c.ellipse(x + 14 * Math.cos(theta), y + 14 * Math.sin(theta), 12, 8, theta, 0, tau);
            c.fill();
          }
          c.fillStyle = '#dbac73';
          c.beginPath();
          c.arc(x, y, 7, 0, tau);
          c.fill();
        }
    } else {
      c.lineWidth = 3;
      c.strokeRect(33, 33, 446, 446);
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 9; j++) {
          const x = 64 + 48 * i,
            y = 64 + 48 * j;
          c.save();
          c.translate(x, y);
          c.rotate(Math.PI / 4);
          if ((i + j) % 2) c.strokeRect(-11, -11, 22, 22);
          else c.fillRect(-5, -5, 10, 10);
          c.restore();
        }
    }
    for (let i = 0; i < 512; i += 3) {
      c.fillStyle = '#fff7e623';
      c.fillRect(0, i, 512, 1);
      c.fillStyle = '#2c171515';
      c.fillRect(i, 0, 1, 512);
    }
  });
}
const rugEdges: Model = (a, t) => {
  for (const z of sides)
    for (let i = 0; i < 64; i++) {
      const x = (i - 31.5) * 0.025;
      a.rod(
        [x, 0.011, z * 0.814],
        [x + 0.008 * Math.sin(i * 5), 0.008, z * (0.846 + 0.009 * Math.sin(i * 2))],
        0.005,
        t.rugPattern,
        'paint',
        0.006,
        5,
      );
    }
};
export function Rug({ theme, decor }: { theme: Theme; decor?: Decor }) {
  const base = decor?.rug || theme.rugBase;
  const pattern =
    decor?.rugPattern ??
    (theme.id === 'cute'
      ? 'flower'
      : theme.id === 'modern' || theme.id === 'minimal'
        ? 'stripe'
        : 'woven');
  const map = useMemo(() => yarn(base, theme.rugPattern, pattern), [base, theme.rugPattern, pattern]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <>
      <mesh receiveShadow position={[0, 0.01, 0]} userData={horizontal}>
        <boxGeometry args={[1.64, 0.016, 1.64]} />
        <meshStandardMaterial map={map} bumpMap={map} bumpScale={0.003} roughness={0.96} />
      </mesh>
      <Assembly theme={theme} model={rugEdges} />
    </>
  );
}
