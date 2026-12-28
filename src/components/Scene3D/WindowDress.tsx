import { useMemo, useEffect } from 'react';
import * as T from 'three';
import type { AtmosphereMode, Decor } from '../../types/room';
import { Assembly, details, type Model, type Theme } from './Furniture/parts';

function cloth(side: number) {
  const geo = new T.PlaneGeometry(1, 1, 50, 32);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5,
      t = 0.5 - pos.getY(i);
    const knot = Math.exp(-((t - 0.61) ** 2) / 0.013);
    const pleat = Math.cos(8 * Math.PI * u + 0.5 * Math.sin(t * 7) + 0.3 * Math.sin(21 * u + side));
    const width = 0.34 - 0.22 * knot + 0.07 * t;
    const x =
      0.08 +
      0.045 * pleat * (1 - 0.68 * knot) +
      0.05 * Math.sin(t * 3.14) +
      0.015 * Math.sin(u * 28 + t * 9);
    const z = side * (0.55 + 0.095 * knot + (u - 0.5) * width + 0.017 * Math.sin(7 * t + side));
    const y = 2.346 - 1.43 * t + (0.022 * Math.cos(u * 24) + 0.052 * u) * t ** 5;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function WindowDress({
  theme,
  decor,
  atmosphere,
}: {
  theme: Theme;
  decor: Decor;
  atmosphere: AtmosphereMode;
}) {
  const { minimal, modern, cyber, cozy, cute } = details(theme);
  const style = decor.curtainStyle ?? (minimal || modern || cyber ? 'blind' : 'drape');
  const fabric = decor.curtain ?? theme.wardrobeFabric;
  const panels = useMemo(() => [cloth(-1), cloth(1)], []);
  useEffect(() => () => panels.forEach((g) => g.dispose()), [panels]);
  const accessories = useMemo<Model>(
    () => (a, t) => {
      const metal = cyber ? t.ledAccent : modern ? '#454956' : '#c69454';
      const ivory = cyber ? '#525379' : '#fff3db';
      if (style !== 'none') {
        a.rod([0.09, 2.386, -0.788], [0.09, 2.386, 0.788], 0.016, metal, 'metal');
        for (const side of [-1, 1]) {
          a.ball([0.09, 2.386, 0.78 * side], [0.034, 0.034, 0.041], metal, 'metal');
          a.rod([0, 2.386, 0.688 * side], [0.09, 2.386, 0.688 * side], 0.014, metal);
          if (style === 'drape') {
            for (let j = 0; j < 5; j++)
              a.ring([0.09, 2.362, side * (0.39 + j * 0.08)], 0.034, 0.006, metal, 'metal', [
                0,
                Math.PI / 2,
                0,
              ]);
            a.wire(
              [
                [0.02, 1.52, side * 0.715],
                [0.14, 1.46, side * 0.725],
                [0.197, 1.45, side * 0.64],
                [0.158, 1.47, side * 0.56],
                [0.04, 1.51, side * 0.58],
              ],
              0.016,
              metal,
            );
            a.rod([0.205, 1.454, 0.61 * side], [0.204, 1.31, 0.605 * side], 0.006, metal);
            a.rod(
              [0.204, 1.245, 0.605 * side],
              [0.204, 1.326, 0.605 * side],
              0.025,
              metal,
              'paint',
              0.009,
            );
          }
        }
      }
      if (style === 'blind') {
        a.box([0.076, 2.316, 0], [0.095, 0.079, 1.5], metal, 0.008, 'metal');
        for (let i = 0; i < 8; i++)
          a.box(
            [0.07, 2.255 - i * 0.042, 0],
            [0.089, 0.012, 1.405],
            fabric,
            0.004,
            'paint',
            [0, 0, 0.4],
          );
        for (const z of [-0.59, 0.59]) a.box([0.106, 2.098, z], [0.007, 0.36, 0.018], metal);
        a.rod([0.1, 2.2, 0.651], [0.1, 1.63, 0.651], 0.004, metal);
        a.ball([0.1, 1.63, 0.651], [0.015, 0.033, 0.015], metal);
      }
      // Projecting sill, sash catches and a trailing vine.
      a.box([0.049, 1.029, 0], [0.234, 0.055, 1.39], t.woodSecondary, 0.012);
      a.box([-0.052, 1.623, 0], [0.059, 0.038, 0.108], metal, 0.01, 'metal');
      a.rod([0.099, 1.06, 0.265], [0.099, 1.207, 0.265], 0.06, ivory, 'paint', 0.087, 24);
      a.ring([0.099, 1.204, 0.265], 0.085, 0.009, metal);
      for (let i = 0; i < 6; i++) {
        const z = 0.255 + 0.042 * i;
        const end = 0.64 + 0.065 * i + 0.075 * Math.sin(i * 7);
        a.wire(
          [
            [0.096, 1.19, 0.26],
            [0.14, 1.27, z],
            [0.204, 1.17, z - 0.03],
            [0.19, 0.94, z],
            [0.188, end, z + 0.04],
          ],
          0.004,
          '#667546',
        );
        for (let j = 0; j < 9; j++) {
          const k = j / 8,
            s = j % 2 ? -1 : 1;
          a.ball(
            [0.19 + 0.03 * Math.sin(k * 8 + i), 1.23 + (end - 1.23) * k, z + 0.032 * s + 0.046 * k],
            [0.013, 0.049 - k * 0.016, 0.026],
            ['#647f47', '#91a558', '#597f53', '#849b56'][(i + j) % 4],
            'paint',
            [0.69 * s, 0.55, 0.42],
          );
        }
      }
      if (cozy || cute) {
        for (let i = -3; i < 4; i++)
          a.ball(
            [0.164, 2.25 - 0.097 * Math.cos(i * 0.52), i * 0.16],
            [0.024, 0.024, 0.024],
            cute ? '#ffc3a7' : '#ffd490',
            'glow',
          );
        a.wire(
          [
            [0.17, 2.28, -0.56],
            [0.17, 2.15, 0],
            [0.17, 2.28, 0.56],
          ],
          0.004,
          metal,
        );
      }
    },
    [style, cyber, modern, cozy, cute, fabric],
  );
  return (
    <group position={[-2.25, 0, 1.35]}>
      <Assembly theme={theme} model={accessories} night={atmosphere === 'night'} />
      {style === 'drape' &&
        panels.map((geo, i) => (
          <mesh key={i} geometry={geo} castShadow receiveShadow>
            <meshStandardMaterial
              color={fabric}
              roughness={0.96}
              emissive={fabric}
              emissiveIntensity={atmosphere === 'night' ? 0.025 : 0.12}
              side={T.DoubleSide}
            />
          </mesh>
        ))}
    </group>
  );
}
