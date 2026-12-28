import { useEffect, useMemo } from 'react';
import * as T from 'three';
import { Assembly, canvasMap, details, Model, Point, sides, Theme } from './parts';

const bays = [
  { x: -0.65, w: 0.7, rows: [0.74, 1.18, 1.62, 2.06, 2.49] },
  { x: 0.37, w: 1.26, rows: [0.74, 1.1, 2.02, 2.49] },
];
const ink = '#fff';
const cabinet: Model = (a, t) => {
  const { cute, cozy, cyber, modern, minimal, dark, trim, brass, porcelain } = details(t);
  const frame = modern
    ? t.metalAccent
    : cyber
      ? t.woodSecondary
      : cute
        ? '#f9dfdc'
        : minimal
          ? '#f6f4ed'
          : t.woodPrimary;
  const led = cyber ? t.ledAccent : cute ? '#ffe0da' : modern ? '#ecf3fa' : '#ffe1a2';
  a.box([0, 1.248, -0.19], [2.072, 2.492, 0.022], ink, 0, 'wood');
  a.box([0, 0.046, 0], [2.035, 0.091, 0.366], dark ? t.metalAccent : t.woodGrain, 0.008);
  for (const x of [-1.02, -0.28, 1.02]) {
    a.box([x, 1.25, 0], [0.036, 2.5, 0.399], ink, 0.006, 'wood');
    a.box([x, 1.257, 0.21], [modern ? 0.029 : 0.044, 2.49, 0.029], frame, 0.007);
    if (cozy || cyber)
      a.box([x, 1.28, 0.227], [0.006, 2.38, 0.006], cyber ? trim : brass, 0, cyber ? 'glow' : 'metal');
  }
  a.box([0, 2.501, 0], [2.08, 0.042, 0.414], ink, 0.007, 'wood');
  if (cozy || cute) {
    a.box([0, 2.532, 0.005], [2.108, 0.033, 0.438], frame, 0.009);
    a.box([0, 2.554, 0.016], [2.132, 0.018, 0.457], frame, 0.008);
    if (cozy) a.box([0, 2.491, 0.23], [2.08, 0.01, 0.013], brass, 0.003, 'metal');
  }
  // Shaker-style lower drawers, with recessed panels and brass pulls.
  const n = minimal ? 2 : cyber ? 4 : 3;
  a.box([-0.65, 0.41, 0.008], [0.701, 0.657, 0.371], t.woodGrain);
  for (let i = 0; i < n; i++) {
    const h = 0.644 / n,
      y = 0.088 + (i + 0.5) * h;
    a.box([-0.65, y, 0.196], [0.685, h - 0.009, 0.032], frame, 0.011);
    if (!minimal && !cyber)
      a.box([-0.65, y, 0.214], [0.614, h - 0.057, 0.012], cute ? porcelain : t.woodSecondary, 0.005);
    if (cute || cozy) {
      for (const x of [-0.832, -0.468]) {
        a.rod([x, y, 0.212], [x, y, 0.242], 0.011, brass, 'metal');
        a.ball([x, y, 0.247], [0.024, 0.024, 0.018], cute ? trim : brass, 'metal');
      }
    } else {
      a.box(
        [-0.65, y + 0.016, 0.228],
        [0.182, 0.016, 0.028],
        cyber ? t.ledAccent : modern ? brass : t.metalAccent,
        0.005,
        cyber ? 'glow' : 'metal',
      );
    }
  }
  for (const y of [0.08, 0.4]) a.box([0.37, y, 0], [1.26, 0.028, 0.39], ink, 0.004, 'shelf');
  for (const { x, w, rows } of bays) {
    for (let i = 0; i < rows.length - 1; i++) {
      const low = rows[i],
        high = rows[i + 1];
      a.box([x, low, 0], [w, 0.028, 0.39], ink, 0.004, 'shelf');
      a.box([x, low, 0.197], [w, 0.022, 0.012], frame, 0.004);
      a.box([x, high - 0.022, 0.103], [w - 0.036, 0.014, 0.053], frame, 0.004);
      a.box([x, high - 0.031, 0.105], [w - 0.06, 0.008, 0.036], led, 0.003, 'glow');
      if (cyber || cozy)
        a.box(
          [x, low, 0.205],
          [w - 0.018, 0.004, 0.004],
          cyber ? trim : brass,
          0,
          cyber ? 'glow' : 'metal',
        );
    }
    // Clear frameless panes. Only edge strips catch the bright reflection.
    a.box([x, 1.614, 0.211], [w - 0.014, 1.713, 0.006], '#d7efff', 0, 'glass');
    for (const sign of sides) {
      const ex = x + sign * (w / 2 - 0.009);
      a.box([ex, 1.614, 0.218], [0.015, 1.718, 0.016], frame, 0.003);
      a.box([ex - sign * 0.011, 1.614, 0.221], [0.0032, 1.69, 0.003], '#c9e6ee', 0, 'metal');
      for (const y of [0.876, 2.33]) a.box([ex, y, 0.229], [0.024, 0.056, 0.011], brass, 0.004, 'metal');
      if (cute || cozy) {
        const path: Point[] = [];
        for (let j = 0; j <= 10; j++) {
          const theta = (j * Math.PI) / 20,
            r = cute ? 0.19 : 0.112;
          path.push([ex - sign * r * (1 - Math.cos(theta)), 2.45 - r + r * Math.sin(theta), 0.231]);
        }
        a.wire(path, cute ? 0.023 : 0.013, frame);
      }
    }
    if (cute) {
      const count = x < 0 ? 7 : 13;
      for (let i = 0; i < count; i++)
        a.ball(
          [x - w / 2 + (w * (i + 0.5)) / count, 2.461, 0.218],
          [(w / count) * 0.55, 0.042, 0.017],
          frame,
        );
    }
    const handle = x < 0 ? -0.33 : -0.23;
    a.box([handle, 1.485, 0.242], [0.016, 0.147, 0.023], brass, 0.006, 'metal');
    for (const y of [1.426, 1.544]) a.rod([handle, y, 0.207], [handle, y, 0.241], 0.009, brass, 'metal');
  }
  // Thin edge-lit acrylic back risers keep the foreground usable for placing goods.
  for (const [x, y, width] of [
    [-0.651, 0.754, 0.54],
    [-0.65, 1.634, 0.5],
    [0.085, 1.114, 0.52],
    [0.41, 2.034, 0.89],
  ]) {
    a.box([x, y + 0.034, -0.087], [width, 0.066, 0.142], '#def4ff', 0.004, 'glass');
    a.box([x, y + 0.067, -0.087], [width, 0.008, 0.142], porcelain, 0.003);
    a.box([x, y + 0.06, -0.014], [width, 0.005, 0.004], led, 0, 'glow');
  }
  if (cyber || modern || minimal) {
    for (const x of [-1.027, 1.027]) {
      const h = cyber ? 1.364 : 0.51;
      a.box([x, 2.42 - h / 2, 0.236], [0.008, h, 0.009], led, 0.003, 'glow');
      if (cyber) {
        for (let j = 0; j < 3; j++)
          a.box([x, 1.01 - 0.049 * j, 0.236], [0.012, 0.033, 0.012], trim, 0.001, 'glow');
      }
    }
  } else {
    const path: Point[] = [];
    for (let i = 0; i <= 16; i++) {
      const x = i / 8 - 1,
        y = 2.534 - 0.101 * Math.abs(Math.sin((i * Math.PI) / 8));
      path.push([x, y, 0.26]);
    }
    a.wire(path, 0.0034, '#896645');
    const down = (s: number) =>
      Array.from(
        { length: 11 },
        (_, i): Point => [s * (1 + 0.02 * Math.sin(i * 1.7)), 2.534 - i * 0.165, 0.26],
      );
    for (const s of sides) {
      const tail = down(s);
      a.wire(tail, 0.0034, '#896645');
      path.push(...tail.slice(1));
    }
    for (const [x, y, z] of path) {
      a.rod([x, y - 0.021, z], [x, y, z], 0.006, brass);
      a.ball([x, y - 0.028, z], [0.015, 0.02, 0.015], led, 'glow');
    }
  }
};

function wash(t: Theme) {
  const { cyber, cute, modern, cozy } = details(t);
  return canvasMap(384, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    const colors = cyber
      ? ['#9ff9ff', '#537cd6', '#453679', '#181e37']
      : modern
        ? ['#fffdea', '#dfd7c8', '#91857c', '#5c4e45']
        : cute
          ? ['#fffbde', '#ffe5d2', '#efbea8', '#cc8e91']
          : cozy
            ? ['#ffebbe', '#f8bb72', '#b4764b', '#77442f']
            : ['#fff7dc', '#ffe8bb', '#eac698', '#b58761'];
    colors.forEach((color, i) => g.addColorStop([0, 0.16, 0.62, 1][i], color));
    c.fillStyle = g;
    c.fillRect(0, 0, 384, 256);
    const edge = c.createLinearGradient(0, 0, 384, 0);
    for (const u of [0, 0.05, 0.2, 0.8, 0.95, 1])
      edge.addColorStop(u, 'rgba(44,20,35,' + 0.33 * Math.exp(-Math.min(u, 1 - u) * 20) + ')');
    c.fillStyle = edge;
    c.fillRect(0, 0, 384, 256);
    for (const x of [96, 288]) {
      const cone = c.createRadialGradient(x, 20, 0, x, 20, 138);
      cone.addColorStop(0, 'rgba(255,255,230,.63)');
      cone.addColorStop(1, 'rgba(255,252,202,0)');
      c.fillStyle = cone;
      c.fillRect(0, 0, 384, 256);
    }
  });
}

// Atlas columns hold complete spines. Pages, covers and UVs are baked into one mesh.
function library() {
  const count = 19;
  const map = canvasMap(64 * count, 320, (c) => {
    const colors = ['#c9685d', '#475a70', '#b5beb0', '#cd9261', '#7c9e98', '#daacac', '#53646c'];
    const titles = ['青空日記', '星の海', '雨と猫', '花の庭', '喫茶室', '春風', '夜行線'];
    for (let i = 0; i < count; i++) {
      const x = i * 64,
        series = Math.floor(i / 3),
        color = colors[series];
      c.fillStyle = i % 4 === 3 ? color : '#fcf3df';
      c.fillRect(x, 0, 64, 320);
      c.fillStyle = color;
      c.fillRect(x, 0, 64, 50);
      c.fillRect(x, 249, 64, 71);
      c.fillStyle = '#fff7df';
      c.textAlign = 'center';
      c.font = 'bold 26px serif';
      c.fillText('0' + (1 + (i % 3)), x + 32, 36);
      c.fillRect(x + 8, 260, 48, 3);
      c.fillRect(x + 14, 268, 36, 2);
      c.beginPath();
      c.arc(x + 32, 294, 9, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = i % 4 === 3 ? '#fff4e2' : color;
      c.font = 'bold 35px serif';
      Array.from(titles[series]).forEach((s, j) => c.fillText(s, x + 32, 99 + 40 * j));
      const band = c.createLinearGradient(x, 0, x + 64, 0);
      band.addColorStop(0, '#45292288');
      band.addColorStop(0.16, '#ffffff40');
      band.addColorStop(0.85, '#4e312608');
      band.addColorStop(1, '#321c1660');
      c.fillStyle = band;
      c.fillRect(x, 0, 64, 320);
    }
  });

  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const pages = new T.BoxGeometry(1, 1, 1);
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < count; i++) {
      const col = row ? count - 1 - i : i;
      const x = 0.37 + (i - 9) * 0.0625,
        y = row ? 0.414 : 0.094,
        h = 0.235 + 0.035 * Math.sin(Math.floor(col / 3) * 5) + 0.005 * (i % 2),
        z = 0.145 + 0.009 * Math.sin(i * 17);
      const base = positions.length / 3;
      const { position, uv: coords } = pages.attributes;
      for (let j = 0; j < position.count; j++) {
        positions.push(
          x + position.getX(j) * 0.059,
          y + h * (0.5 + position.getY(j)),
          z + 0.235 * (position.getZ(j) - 0.5),
        );
        uv.push(
          (col + 0.025 + coords.getX(j) * 0.95) / count,
          Math.abs(position.getY(j)) > 0.49 && j >= 8 && j < 16 ? 0.4 : coords.getY(j),
        );
      }
      for (const k of pages.index!.array) indices.push(base + k);
    }
  pages.dispose();
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return { geometry, map };
}

export function Cabinet({ theme, night }: { theme: Theme; night: boolean }) {
  const map = useMemo(() => wash(theme), [theme]);
  const books = useMemo(library, []);
  useEffect(() => () => map.dispose(), [map]);
  useEffect(
    () => () => {
      books.geometry.dispose();
      books.map.dispose();
    },
    [books],
  );
  return (
    <>
      <Assembly theme={theme} model={cabinet} night={night} />
      <mesh geometry={books.geometry} receiveShadow castShadow>
        <meshStandardMaterial map={books.map} />
      </mesh>
      {bays.map(({ x, w, rows }) =>
        rows.slice(1).map((y, i) => (
          <mesh key={x + '-' + i} position={[x, (y + rows[i]) / 2, -0.176]}>
            <planeGeometry args={[w, y - rows[i] - 0.026]} />
            <meshStandardMaterial
              map={map}
              emissive="#fff"
              emissiveMap={map}
              emissiveIntensity={night ? 0.7 : 0.25}
              roughness={0.94}
            />
          </mesh>
        )),
      )}
    </>
  );
}
