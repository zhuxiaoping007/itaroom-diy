import * as T from 'three';
import { useEffect, useMemo } from 'react';
import { Assembly, details, horizontal, Model, Point, rounded, sides, tau, Theme } from './parts';
import { getDeskMatTexture, getWoodTextures } from '../../../three/proceduralTextures';

const workstation: Model = (a, t) => {
  const { cute, cozy, cyber, minimal, modern, dark, trim, porcelain, brass } = details(t);
  const edge = dark ? t.metalAccent : cozy ? t.woodGrain : t.woodSecondary;
  const cabinetX = 0.024;
  // Distinct desk bases: C-legs, solid waterfall ends, turned wood or sled frame.
  if (cyber) {
    a.box([-0.209, 0.36, 0], [0.15, 0.69, 1.52], t.metalAccent, 0.019);
    a.box([0, 0.693, 0], [0.627, 0.018, 2.18], t.ledAccent, 0.008, 'glow');
    for (const z of sides) {
      a.box([-0.089, 0.051, z * 0.71], [0.445, 0.09, 0.127], t.woodPrimary, 0.018);
      a.box(
        [-0.135, 0.354, z * 0.71],
        [0.121, 0.726, 0.117],
        t.woodSecondary,
        0.017,
        'paint',
        [0, 0, 0.32],
      );
      a.box([-0.069, 0.366, z * 0.71], [0.013, 0.69, 0.038], trim, 0.003, 'glow', [0, 0, 0.32]);
    }
  } else if (minimal) {
    for (const z of sides) a.box([0, 0.35, z * 1.09], [0.633, 0.703, 0.057], porcelain, 0.011);
  } else {
    for (const z of sides) {
      for (const x of sides) {
        const leg: Point = [x * 0.265, 0.013, z * 1.042];
        if (modern) a.box([x * 0.268, 0.35, z * 1.04], [0.036, 0.7, 0.04], edge, 0.004, 'metal');
        else {
          a.rod(leg, [x * 0.246, 0.71, z * 1.013], cute ? 0.037 : 0.023, edge, 'paint', 0.038, 18);
          a.rod(
            [leg[0], 0, leg[2]],
            [leg[0], 0.051, leg[2]],
            cute ? 0.037 : 0.024,
            brass,
            'metal',
            cute ? 0.038 : 0.026,
          );
          if (cozy)
            for (const y of [0.09, 0.536, 0.597])
              a.ball(
                [x * (0.265 - 0.026 * y), y, z * (1.042 - 0.04 * y)],
                [0.046, 0.043, 0.046],
                t.woodPrimary,
              );
        }
      }
      if (modern) a.box([0, 0.019, z * 1.04], [0.566, 0.038, 0.042], edge, 0.004, 'metal');
    }
    a.box([-0.261, 0.621, 0], [0.043, 0.155, 2.066], edge, 0.008);
  }
  // Half-height drawer pedestal and narrow pencil drawer.
  const count = cyber || minimal ? 2 : 3;
  const dh = cyber ? 0.25 : cozy ? 0.49 : 0.42;
  a.box([cabinetX, 0.699 - dh / 2, 0.797], [0.527, dh, 0.421], edge, 0.016);
  for (let i = 0; i < count; i++) {
    const h = dh / count,
      y = 0.7 - (i + 0.5) * h;
    a.box(
      [0.292, y, 0.797],
      [0.034, h - 0.009, 0.407],
      cute ? '#f8dbe4' : modern ? t.woodPrimary : porcelain,
      0.009,
    );
    if (cozy || cute) a.ball([0.328, y, 0.797], [0.019, 0.023, 0.023], cute ? trim : brass, 'metal');
    else
      a.box(
        [0.316, y + 0.02, 0.797],
        [0.02, 0.014, 0.158],
        cyber ? t.ledAccent : t.metalAccent,
        0.005,
        cyber ? 'glow' : 'metal',
      );
  }
  if (!cyber) a.box([0.09, 0.657, 0.01], [0.417, 0.076, 1.089], edge, 0.011);
  if (cute)
    for (let i = 0; i < 12; i++) a.ball([0.292, 0.626, -0.49 + 0.09 * i], [0.018, 0.028, 0.048], trim);
  // PC enclosure with stacked illuminated fans on its front fascia.
  a.box([-0.044, 0.265, -0.824], [0.434, 0.516, 0.243], porcelain, 0.018);
  a.box([0.171, 0.254, -0.824], [0.009, 0.414, 0.209], dark ? '#121728' : '#8e8e94', 0.004);
  for (let i = 0; i < 2; i++) {
    const y = 0.156 + i * 0.196;
    a.ring([0.182, y, -0.824], 0.078, 0.008, t.ledAccent, 'glow', [0, Math.PI / 2, 0]);
    for (let j = 0; j < 7; j++) {
      const angle = (tau * j) / 7;
      a.ball(
        [0.179, y + 0.04 * Math.cos(angle), -0.824 + 0.04 * Math.sin(angle)],
        [0.005, 0.033, 0.014],
        t.chairFabric,
        'paint',
        [angle + 0.43, 0, 0],
      );
    }
    a.rod([0.18, y, -0.824], [0.188, y, -0.824], 0.02, porcelain);
  }
  a.ball([0.179, 0.488, -0.758], [0.005, 0.008, 0.008], trim, 'glow');

  // Keycap rows and individual modifiers share a single draw call.
  a.box([0.049, 0.753, 0.003], [0.145, 0.015, 0.371], dark ? '#131827' : t.chairFabric, 0.007);
  const capColor = dark ? '#66718b' : '#fff9f1';
  for (let row = 0; row < 5; row++) {
    const rowWidths = row === 4 ? [1, 1, 1, 6, 1, 1, 1, 1] : [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
    let offset = 0;
    for (const width of rowWidths) {
      const modifier = width === 6 || offset === 0 || offset === 12;
      a.box(
        [-0.002 + row * 0.026, 0.765, 0.003 + (6.5 - offset - width / 2) * 0.027],
        [0.022, 0.011, width * 0.027 - 0.003],
        modifier ? trim : capColor,
      );
      offset += width;
    }
  }
  a.box([0.164, 0.755, 0.003], [0.051, 0.019, 0.373], t.woodSecondary, 0.009);
  a.ball([0.066, 0.762, -0.302], [0.062, 0.025, 0.038], porcelain);
  a.ball([0.04, 0.783, -0.302], [0.011, 0.005, 0.004], trim);
  a.wire(
    [
      [0.004, 0.755, -0.302],
      [-0.056, 0.751, -0.286],
      [-0.093, 0.751, -0.338],
      [-0.191, 0.751, -0.35],
      [-0.244, 0.746, -0.21],
    ],
    0.002,
    t.metalAccent,
  );
  // Console, speakers and headphone stand.
  a.box([-0.092, 0.784, -0.045], [0.052, 0.086, 0.198], porcelain, 0.009);
  a.box([-0.061, 0.804, -0.045], [0.012, 0.074, 0.141], t.metalAccent, 0.005);
  for (const sign of sides) {
    a.box(
      [-0.059, 0.803, -0.045 + sign * 0.087],
      [0.018, 0.08, 0.031],
      sign < 0 ? '#7bc8be' : '#ee9895',
      0.008,
    );
    a.ball([-0.047, 0.815, -0.045 + sign * 0.087], [0.006, 0.008, 0.008], '#464554');
    const z = -0.055 + sign * 0.423;
    a.box([-0.151, 0.817, z], [0.108, 0.154, 0.104], porcelain, 0.016);
    a.rod([-0.105, 0.802, z], [-0.091, 0.802, z], 0.039, t.metalAccent, 'paint', 0.038, 24);
    a.ring([-0.089, 0.802, z], 0.03, 0.003, brass, 'metal', [0, Math.PI / 2, 0]);
    a.ball([-0.088, 0.866, z], [0.008, 0.012, 0.012], t.chairFabric);
  }
  const hx = -0.154,
    hz = 0.579;
  a.rod([hx, 0.742, hz], [hx, 0.759, hz], 0.086, edge, 'metal', 0.083, 24);
  a.rod([hx, 0.753, hz], [hx, 1.035, hz], 0.009, brass, 'metal');
  a.box([hx + 0.022, 1.037, hz], [0.093, 0.013, 0.056], edge, 0.006);
  const arc = Array.from(
    { length: 13 },
    (_, i): Point => [
      hx + 0.047,
      0.929 + 0.125 * Math.sin((Math.PI * i) / 12),
      hz + 0.108 * Math.cos((Math.PI * i) / 12),
    ],
  );
  a.wire(arc, 0.014, edge);
  a.wire(
    arc.map(([x, y, z]): Point => [x + 0.011, y, z]),
    0.004,
    brass,
    'metal',
  );
  for (const s of sides) {
    a.ball([hx + 0.047, 0.905, hz + s * 0.095], [0.054, 0.064, 0.028], edge);
    a.ball([hx + 0.047, 0.903, hz + s * 0.074], [0.055, 0.065, 0.022], t.chairFabric);
    a.ring(
      [hx + 0.047, 0.905, hz + s * 0.121],
      0.034,
      0.004,
      cyber ? t.ledAccent : brass,
      cyber ? 'glow' : 'metal',
      [0, 0, 0],
    );
  }
  // Paper box in the near corner.
  a.box([-0.095, 0.791, 0.884], [0.173, 0.102, 0.239], t.woodPrimary, 0.014);
  a.box([-0.095, 0.841, 0.884], [0.168, 0.014, 0.235], porcelain, 0.007);
  a.box([-0.095, 0.849, 0.884], [0.024, 0.004, 0.118], t.chairFabric, 0.002);
  // Acrylic showcase edges are opaque so the outline survives light backgrounds.
  for (const x of sides)
    for (const z of sides)
      a.rod(
        [-0.04 + x * 0.184, 0.746, -0.85 + z * 0.184],
        [-0.04 + x * 0.184, 1.082, -0.85 + z * 0.184],
        0.004,
        '#b6d4db',
        'metal',
      );
  for (const y of [0.753, 0.912, 1.079])
    a.box([0.151, y, -0.85], [0.004, 0.005, 0.378], t.ledAccent, 0, 'glow');
};

const backHeight = { wood: 0.393, cozy: 0.473, cute: 0.378, minimal: 0.307, modern: 0.505, cyber: 0.59 };
function upholsteredBack(t: Theme) {
  const h = backHeight[t.id],
    w = t.id === 'cute' ? 0.562 : 0.484;
  // Wrap the chair back around the sitter. RoundedBox has few center vertices,
  // so use a dense subdivided cushion surface for the central bend.
  const smooth = new T.BoxGeometry(0.096, h, w, 6, 14, 20);
  const q = smooth.attributes.position;
  const radius = 0.044;
  const v = new T.Vector3(),
    inner = new T.Vector3();
  const ext = new T.Vector3(0.048 - radius, h / 2 - radius, w / 2 - radius),
    lo = ext.clone().negate();
  for (let i = 0; i < q.count; i++) {
    v.fromBufferAttribute(q, i);
    inner.copy(v).clamp(lo, ext);
    v.sub(inner).normalize().multiplyScalar(radius).add(inner);
    const u = (v.z * 2) / w;
    q.setXYZ(i, v.x - 0.103 * u * u + 0.13 * v.y, v.y - 0.034 * u * u, v.z * (1 - 0.06 * v.y));
  }
  smooth.computeVertexNormals();
  return smooth;
}

const chair: Model = (a, t) => {
  const { cute, cozy, cyber, minimal, modern, dark, trim, porcelain, brass } = details(t);
  const frame = dark ? t.metalAccent : cute ? porcelain : cozy ? t.woodGrain : t.woodPrimary;
  const h = backHeight[t.id];
  if (minimal || cyber || modern) {
    a.rod([0, 0.078, 0], [0, 0.352, 0], 0.032, frame, 'metal', 0.027);
    a.rod([0, 0.259, 0], [0, 0.392, 0], 0.021, brass, 'metal');
    for (let i = 0; i < 5; i++) {
      const x = Math.cos((i * tau) / 5),
        z = Math.sin((i * tau) / 5);
      a.rod([0, 0.119, 0], [x * 0.252, 0.081, z * 0.252], 0.026, frame, 'metal', 0.014);
      a.ball([x * 0.252, 0.05, z * 0.252], [0.035, 0.035, 0.034], t.metalAccent);
      if (cyber) a.ball([x * 0.252, 0.085, z * 0.252], [0.015, 0.009, 0.015], t.ledAccent, 'glow');
    }
  } else {
    for (const x of sides)
      for (const z of sides) {
        a.rod(
          [x * 0.215, 0.01, z * 0.215],
          [x * 0.158, 0.398, z * 0.161],
          0.016,
          frame,
          'paint',
          0.029,
          18,
        );
        a.rod([x * 0.215, 0.008, z * 0.215], [x * 0.211, 0.05, z * 0.211], 0.017, brass, 'metal', 0.018);
      }
  }
  a.box([0, 0.37, 0], [0.43, 0.053, 0.434], frame, 0.024);
  a.add(upholsteredBack(t), [0.211, 0.412 + h / 2, 0], t.chairFabric);
  for (const s of sides) {
    const z = 0.236 * s;
    const arm: Point[] = [
      [-0.131, 0.372, z],
      [-0.13, 0.601, z],
      [-0.059, 0.644, z],
      [0.109, 0.639, z],
      [0.154, 0.587, z],
      [0.153, 0.38, z],
    ];
    a.wire(arm, minimal ? 0.012 : 0.019, frame, 'metal');
    if (!minimal)
      a.box(
        [-0.002, 0.652, z],
        [0.279, 0.054, 0.064],
        cute ? porcelain : cozy || modern ? t.chairFabric : frame,
        0.026,
      );
    if (cyber || modern)
      a.box([0.277, 0.543, s * 0.102], [0.032, 0.32, 0.026], frame, 0.012, 'metal', [0, 0, -0.126]);
  }
  if (cyber) {
    a.box([0.263, 1.028, 0], [0.12, 0.179, 0.34], t.woodSecondary, 0.038);
    for (const s of sides) {
      a.wire(
        [
          [0.201, 0.467, s * 0.194],
          [0.233, 0.75, s * 0.177],
          [0.259, 0.906, s * 0.14],
          [0.304, 0.996, s * 0.143],
        ],
        0.012,
        t.ledAccent,
        'glow',
      );
      a.box([0.275, 0.797, s * 0.085], [0.012, 0.116, 0.029], trim, 0.003, 'glow', [s * 0.34, 0, 0]);
    }
  } else if (cute) {
    for (let i = -2; i <= 2; i++)
      a.ball(
        [0.211, 0.764 - 0.014 * i * i, i * 0.104],
        [0.065, 0.095, 0.081],
        i % 2 ? t.chairFabric : '#f5c7d5',
      );
    for (const s of sides)
      a.ball([0.284, 0.622, 0.056 * s], [0.031, 0.055, 0.065], '#ffeddc', 'paint', [s * 0.44, 0, 0]);
    a.ball([0.31, 0.62, 0], [0.021, 0.025, 0.027], trim);
  } else if (cozy) {
    for (let i = -2; i <= 2; i++)
      for (let j = 0; j < 2; j++)
        a.ball(
          [0.252 - 0.014 * i * i + 0.019 * j, 0.603 + 0.155 * j, i * 0.086],
          [0.012, 0.014, 0.014],
          brass,
          'metal',
        );
  } else if (!minimal)
    a.wire(
      [
        [0.17, 0.415, -0.192],
        [0.198, 0.707, -0.178],
        [0.268, 0.772, 0],
        [0.198, 0.707, 0.178],
        [0.17, 0.415, 0.192],
      ],
      0.016,
      frame,
    );
};
const seat = () => rounded([0.484, 0.096, 0.493], 0.046);
export function Chair({ theme }: { theme: Theme }) {
  const cushion = useMemo(seat, []);
  useEffect(() => () => cushion.dispose(), [cushion]);
  return (
    <>
      <Assembly theme={theme} model={chair} />
      <mesh geometry={cushion} position={[0, 0.422, 0]} userData={horizontal} castShadow receiveShadow>
        <meshStandardMaterial color={theme.chairFabric} roughness={0.92} />
      </mesh>
    </>
  );
}
const monitor: Model = (a, t) => {
  const { cyber, dark, cute } = details(t);
  const frame = cute ? '#e7b5c9' : dark ? '#141726' : '#292832';
  a.box([0, -0.202, -0.041], [0.059, 0.181, 0.046], frame, 0.008);
  a.box([0, -0.293, -0.018], [0.252, 0.014, 0.151], frame, 0.006);
  a.box([0, 0, 0], [0.8, 0.46, 0.03], frame, 0.013);
  a.box([0, 0.241, 0], [0.084, 0.026, 0.043], frame, 0.009);
  a.rod([-0.221, 0.243, 0.033], [0.221, 0.243, 0.033], 0.012, frame, 'metal');
  a.box([0, 0.233, 0.04], [0.41, 0.005, 0.009], t.ledAccent, 0.002, 'glow');
  a.ball([0.366, -0.22, 0.017], [0.004, 0.003, 0.002], cyber ? t.ledAccent : '#b0f8dc', 'glow');
};
export function Monitor({ theme, night, texture }: { theme: Theme; night: boolean; texture: T.Texture }) {
  return (
    <>
      <Assembly theme={theme} model={monitor} night={night} />
      <mesh position={[0, 0, 0.017]}>
        <planeGeometry args={[0.76, 0.42]} />
        <meshStandardMaterial
          map={texture}
          emissiveMap={texture}
          emissive="#fff"
          emissiveIntensity={night ? 0.85 : 0.38}
          roughness={0.18}
        />
      </mesh>
    </>
  );
}
export function Desk({ theme, night }: { theme: Theme; night: boolean }) {
  const wood = getWoodTextures(theme.woodSecondary, theme.woodGrain, false, 1);
  const top = useMemo(() => rounded([0.66, 0.04, 2.26], theme.id === 'cute' ? 0.02 : 0.009), [theme.id]);
  useEffect(() => () => top.dispose(), [top]);
  return (
    <>
      <Assembly model={workstation} theme={theme} night={night} />
      <mesh geometry={top} position={[0, 0.72, 0]} castShadow receiveShadow userData={horizontal}>
        <meshStandardMaterial
          map={wood.map}
          roughnessMap={wood.roughnessMap}
          bumpMap={wood.bumpMap}
          bumpScale={0.004}
        />
      </mesh>
      <mesh position={[0.04, 0.744, -0.04]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[0.84, 0.005, 0.38]} />
        <meshStandardMaterial map={getDeskMatTexture(theme.ledAccent)} roughness={0.89} />
      </mesh>
      <group position={[-0.04, 0.74, -0.85]}>
        {[0.008, 0.175, 0.34].map((y, i) => (
          <mesh key={i} position={[0, y, 0]} userData={horizontal} castShadow={i < 2} receiveShadow>
            <boxGeometry args={[0.38, i === 0 ? 0.016 : 0.012, 0.38]} />
            <meshStandardMaterial
              color={i === 2 ? '#cfeef4' : '#fcf6ec'}
              transparent={i === 2}
              opacity={i === 2 ? 0.19 : 1}
              depthWrite={i !== 2}
              roughness={0.32}
            />
          </mesh>
        ))}
        <mesh position={[0, 0.175, 0]} renderOrder={4}>
          <boxGeometry args={[0.376, 0.325, 0.376]} />
          <meshStandardMaterial
            color="#ebf7ff"
            transparent
            opacity={0.09}
            depthWrite={false}
            roughness={0.08}
          />
        </mesh>
      </group>
    </>
  );
}
