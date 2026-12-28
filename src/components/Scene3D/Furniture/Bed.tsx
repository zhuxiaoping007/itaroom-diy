import * as T from 'three';
import {
  Assembly,
  details,
  horizontal,
  Model,
  Point,
  rounded,
  sides,
  tau,
  Theme,
  useOwnedGeometry,
} from './parts';
import { getBeddingTextures } from '../../../three/proceduralTextures';

const bedFrame: Model = (a, t) => {
  const { cute, cozy, cyber, modern, minimal, trim, porcelain, brass } = details(t);
  const timber = '#ffffff';
  a.box([0, 0.211, 0], [1.09, 0.098, 2], timber, 0.017, 'wood');
  if (minimal || cyber) {
    a.box([0, 0.085, 0], [0.86, 0.17, 1.78], t.metalAccent, 0.012);
    if (cyber) a.box([0, 0.157, 0], [1.062, 0.022, 1.972], t.ledAccent, 0.009, 'glow');
  } else
    for (const x of sides) {
      for (const z of sides) {
        a.rod(
          [x * 0.48, 0, z * 0.92],
          [x * 0.46, 0.18, z * 0.9],
          cute ? 0.048 : 0.026,
          modern ? t.metalAccent : t.woodPrimary,
          'paint',
          0.043,
        );
        if (cozy) a.ball([x * 0.48, 0.055, z * 0.92], [0.047, 0.044, 0.047], t.woodGrain);
      }
    }
  if (cute) {
    for (let i = -2; i <= 2; i++) {
      const h = 0.39 + 0.124 * Math.cos(i * 0.65),
        x = i * 0.213;
      a.box([x, 0.26 + h / 2, -0.98], [0.226, h, 0.093], i % 2 ? t.chairFabric : '#f8ceda', 0.044);
      a.ball([x, 0.23 + h, -0.98], [0.113, 0.126, 0.047], i % 2 ? t.chairFabric : '#f8ceda');
      a.ball([x, 0.18 + h, -0.927], [0.019, 0.019, 0.01], porcelain);
    }
  } else if (modern || minimal || cyber) {
    const n = cyber ? 3 : modern ? 2 : 1;
    a.box([0, 0.57, -0.99], [1.07, 0.66, 0.056], t.metalAccent, 0.018);
    for (let i = 0; i < n; i++) {
      a.box(
        [((i - (n - 1) / 2) * 1.04) / n, 0.615, -0.945],
        [1.04 / n - 0.016, 0.535, 0.072],
        minimal ? t.wardrobeFabric : t.chairFabric,
        0.033,
      );
    }
    if (cyber) {
      for (const x of sides)
        a.box([x * 0.433, 0.716, -0.901], [0.015, 0.29, 0.014], trim, 0.003, 'glow', [0, 0, x * -0.32]);
      a.box([0, 0.896, -0.967], [0.78, 0.016, 0.024], t.ledAccent, 0.004, 'glow');
    }
  } else {
    for (const x of sides) {
      a.rod([x * 0.497, 0.24, -0.98], [x * 0.497, cozy ? 0.843 : 0.914, -0.98], 0.034, t.woodPrimary);
      if (cozy) a.ball([x * 0.497, 0.847, -0.98], [0.043, 0.052, 0.043], brass, 'metal');
    }
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.082;
      a.rod(
        [x, 0.295, -0.98],
        [x, cozy ? 0.784 + 0.114 * (1 - (x / 0.5) ** 2) : 0.859, -0.98],
        0.014,
        t.woodPrimary,
      );
    }
    if (cozy) {
      a.wire(
        [
          [-0.493, 0.785, -0.98],
          [-0.24, 0.868, -0.98],
          [0, 0.896, -0.98],
          [0.24, 0.868, -0.98],
          [0.493, 0.785, -0.98],
        ],
        0.037,
        t.woodGrain,
      );
      a.box([0, 0.59, -0.942], [0.93, 0.31, 0.065], '#b48059', 0.031);
      for (let i = -3; i <= 3; i++) a.ball([i * 0.126, 0.61, -0.907], [0.011, 0.011, 0.008], brass);
    } else a.box([0, 0.872, -0.98], [1.085, 0.082, 0.086], timber, 0.026, 'wood');
  }
  // Welt and lower seam of the fitted mattress cover.
  for (const y of [0.287, 0.408]) {
    const path: Point[] = [];
    for (const [x, z] of [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ]) {
      path.push(
        [x * 0.462, y, z * 0.951 - 0.01],
        [x * 0.499, y, z * 0.94 - 0.01],
        [x * 0.51, y, z * 0.901 - 0.01],
      );
      if (x * z > 0) path.splice(-3, 3, ...path.slice(-3).reverse());
    }
    const stitched: Point[] = [];
    path.forEach((pt, i) => {
      const next = path[(i + 1) % path.length];
      const steps = Math.ceil(Math.hypot(next[0] - pt[0], next[2] - pt[2]) / 0.085);
      for (let j = 0; j < steps; j++)
        stitched.push([
          pt[0] + (j * (next[0] - pt[0])) / steps,
          y,
          pt[2] + (j * (next[2] - pt[2])) / steps,
        ]);
    });
    a.wire(stitched, 0.0048, porcelain, 'paint', true);
  }
  // Reading lamp with a folded paper shade and a weighted base.
  const x = 0.676,
    z = -0.792;
  const h = cozy ? 1.344 : 1.052;
  a.rod([x, 0.004, z], [x, 0.045, z], 0.133, trim, 'metal', 0.124, 28);
  a.rod([x, 0.045, z], [x, h, z], 0.012, cozy ? brass : t.metalAccent, 'metal');
  if (!cozy) {
    a.rod([x, 0.483, z], [x, 0.525, z], 0.154, t.woodSecondary, 'paint', 0.154, 28);
    a.ring([x, 0.523, z], 0.15, 0.004, brass, 'metal');
  }
  if (cute || modern || minimal) {
    a.ball([x, h, z], [0.136, 0.119, 0.136], t.ledAccent, 'shade');
    a.rod([x, h - 0.126, z], [x, h - 0.09, z], 0.069, brass, 'metal', 0.095);
  } else if (cyber) {
    a.ring([x, h + 0.052, z], 0.123, 0.018, t.ledAccent, 'glow', [0, 0.65, 0.05]);
  } else {
    const shade = new T.CylinderGeometry(0.09, 0.162, 0.211, 64, 1, true);
    const pos = shade.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const k = (i % 65) % 2 ? 0.93 : 1;
      pos.setXYZ(i, pos.getX(i) * k, pos.getY(i), pos.getZ(i) * k);
    }
    shade.computeVertexNormals();
    a.add(shade, [x, h, z], cozy ? '#ffc77e' : '#ffe6b5', 'shade');
    a.rod([x, h - 0.101, z], [x, h + 0.096, z], 0.148, '#ffdda2', 'glow', 0.081, 28);
    a.ring([x, h - 0.105, z], 0.157, 0.006, brass, 'metal');
    a.ring([x, h + 0.105, z], 0.087, 0.005, brass, 'metal');
    a.rod([x + 0.073, h, z], [x + 0.073, h - 0.214, z], 0.002, brass);
    a.ball([x + 0.073, h - 0.216, z], [0.009, 0.014, 0.009], brass, 'metal');
  }
};

// Continuous cloth UVs follow the fabric around the side and foot of the mattress.
// A rolled hem, diagonal tension lines and asymmetrical valleys break up the silhouette.
function duvetPoint(u: number, v: number): Point {
  const s = u * 2 - 1,
    w = Math.abs(s),
    raw = w * 0.682,
    depth = -0.56 + v * 1.703;
  const side = Math.max(0, raw - 0.456),
    foot = Math.max(0, depth - 0.885);
  const sx = side / 0.226,
    fz = foot / 0.258;
  const curl = (d: number) => 0.103 * Math.tanh(d / 0.103);
  const x =
    Math.sign(s) *
    (Math.min(raw, 0.456) + curl(side) + sx * 0.016 + sx * 0.012 * Math.sin(depth * 21 + s));
  const z =
    Math.min(depth, 0.885) +
    curl(foot) +
    fz * 0.041 +
    fz * 0.012 * Math.cos(23 * x) +
    0.022 * Math.sin(x * 8) * (1 - v) ** 7;
  const drop = (d: number) => Math.sqrt(d * d + 0.0036) - 0.06;
  const ripple =
    0.009 * Math.cos(18 * x - 6 * z) +
    0.006 * Math.sin(9 * x + 13 * z) +
    0.005 * Math.cos(z * 24 + Math.cos(x * 18));
  const tuck =
    0.031 * Math.exp(-((v - 0.056) ** 2) / 0.002) - 0.009 * Math.exp(-((v - 0.111) ** 2) / 0.00032);
  const fold = 0.015 * Math.sin(22 * z + 7 * x) * w ** 3 + 0.014 * Math.cos(27 * x - z) * v ** 5;
  const y =
    0.522 +
    0.016 * (1 - w * w) +
    ripple +
    fold +
    tuck -
    Math.hypot(drop(side), drop(foot)) -
    0.023 * (w ** 12 + v ** 18);
  return [x, y, z];
}
function cloth() {
  const g = new T.PlaneGeometry(1, 1, 46, 64);
  const { uv, position } = g.attributes;
  for (let i = 0; i < position.count; i++) position.setXYZ(i, ...duvetPoint(uv.getX(i), 1 - uv.getY(i)));
  g.computeVertexNormals();
  return g;
}
function pillow() {
  const g = new T.BoxGeometry(0.673, 0.15, 0.396, 20, 4, 14),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / 0.3365,
      y = p.getY(i) / 0.075,
      z = p.getZ(i) / 0.198;
    const tension = Math.max(0, (1 - x * x) * (1 - z * z)) ** 0.44;
    p.setXYZ(
      i,
      x * (0.3365 - 0.019 * z * z + 0.008 * (1 - y * y)),
      y * (0.009 + 0.091 * tension - 0.019 * tension ** 7) + 0.012 * x * x * z * z,
      z * (0.198 - 0.014 * x * x + 0.005 * Math.sin(16 * x) * y * y),
    );
  }
  g.computeVertexNormals();
  return g;
}
const mattress = () => rounded([1.02, 0.18, 1.9], 0.042);

const hems: Model = (a, t) => {
  const edge: Point[] = [];
  for (let i = 0; i <= 36; i++) edge.push(duvetPoint(i / 36, 0));
  for (let i = 1; i <= 48; i++) edge.push(duvetPoint(1, i / 48));
  for (let i = 1; i <= 36; i++) edge.push(duvetPoint(1 - i / 36, 1));
  for (let i = 1; i < 48; i++) edge.push(duvetPoint(0, 1 - i / 48));
  a.wire(edge, 0.008, t.pillowColor, 'paint', true);
  for (const v of [0.107, 0.118]) {
    a.wire(
      Array.from({ length: 40 }, (_, i) => duvetPoint(i / 39, v)),
      0.0024,
      t.bedSheet,
    );
  }
  // A small pleated round bolster tucked against the headboard.
  const c = t.id === 'wood' ? '#98aca1' : t.chairFabric;
  a.ball([-0.311, 0.594, -0.788], [0.159, 0.151, 0.092], c, 'paint', [-0.26, -0.2, 0.24]);
  a.ball([-0.311, 0.606, -0.701], [0.022, 0.022, 0.014], t.pillowColor);
  for (let i = 0; i < 12; i++) {
    const k = (tau * i) / 12;
    a.wire(
      [
        [-0.311, 0.606, -0.705],
        [-0.311 + 0.084 * Math.cos(k), 0.606 + 0.082 * Math.sin(k), -0.71],
        [-0.311 + 0.15 * Math.cos(k), 0.594 + 0.142 * Math.sin(k), -0.779],
      ],
      0.0025,
      c,
    );
  }
};
export function Bed({
  theme,
  night,
  sheet,
  duvet,
  pillowMap,
}: {
  theme: Theme;
  night: boolean;
  sheet: string;
  duvet: T.Texture;
  pillowMap: T.Texture;
}) {
  const bed = useOwnedGeometry(mattress),
    cover = useOwnedGeometry(cloth),
    cushion = useOwnedGeometry(pillow);
  const bump = getBeddingTextures('#FFFFFF', '#CCCCCC', 2).bumpMap;
  return (
    <>
      <Assembly model={bedFrame} theme={theme} night={night} />
      <Assembly model={hems} theme={theme} />
      <mesh geometry={bed} position={[0, 0.35, -0.01]} castShadow receiveShadow userData={horizontal}>
        <meshStandardMaterial color={sheet} bumpMap={bump} bumpScale={0.004} roughness={0.88} />
      </mesh>
      <mesh geometry={cover} castShadow receiveShadow userData={horizontal}>
        <meshStandardMaterial
          map={duvet}
          side={T.DoubleSide}
          bumpMap={bump}
          bumpScale={0.006}
          roughness={0.94}
        />
      </mesh>
      <mesh
        geometry={cushion}
        position={[0.056, 0.514, -0.715]}
        rotation={[0.17, 0.038, 0]}
        castShadow
        receiveShadow
        userData={horizontal}
      >
        <meshStandardMaterial map={pillowMap} bumpMap={bump} bumpScale={0.004} roughness={0.89} />
      </mesh>
    </>
  );
}
