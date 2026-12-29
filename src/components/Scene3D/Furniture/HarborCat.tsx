import { useMemo } from 'react';
import { ConeGeometry, OctahedronGeometry } from 'three';
import { ROOM_STYLES } from '../../../constants/roomStyles';
import { Assembly, sides, type Model } from './parts';

// Sculpt in units of the figure's body height so the inspector uses the same model.
export function HarborCat({ coat, detailed }: { coat: number; detailed: boolean }) {
  const model = useMemo<Model>(
    () => (a) => {
      const milk = '#fff4dd',
        ink = '#24394d',
        ginger = '#de8b46',
        gold = '#ffca66';
      const fur = [milk, ink, ginger, milk][coat],
        scarf = ['#217879', '#ce5942', '#2b738b', '#bd5970'][coat];
      const bib = coat === 1 ? '#dfd5be' : milk;
      a.wire(
        [
          [0, 0.16, -0.12],
          [0.22, 0.12, -0.15],
          [0.32, 0.18, -0.11],
          [0.34, 0.33, -0.08],
          [0.29, 0.36, 0],
        ],
        0.048,
        fur,
      );
      a.ball([0.29, 0.36, 0], [0.05, 0.05, 0.05], bib);
      a.ball([0, 0.25, -0.02], [0.224, 0.26, 0.188], fur);
      a.ball([0, 0.21, 0.104], [0.155, 0.185, 0.075], bib);
      a.ball([0, 0.651, 0], [0.34, 0.267, 0.269], fur);
      for (const sign of sides) {
        a.ball([sign * 0.155, 0.087, -0.022], [0.109, 0.084, 0.129], fur);
        a.ball([sign * 0.092, 0.18, 0.122], [0.069, 0.163, 0.075], fur);
        a.ball([sign * 0.097, 0.053, 0.17], [0.082, 0.054, 0.082], milk);
        const ear = coat === 3 && sign < 0 ? ginger : fur;
        a.add(new ConeGeometry(0.142, 0.305, 16), [sign * 0.218, 0.859, 0], ear, 'paint', [
          0,
          0,
          -sign * 0.33,
        ]);
        a.add(
          new ConeGeometry(0.084, 0.19, 16).scale(1, 1, 0.4),
          [sign * 0.233, 0.868, 0.066],
          '#eb9987',
          'paint',
          [0.25, 0, -sign * 0.33],
        );
        if (coat === 3 && sign < 0) a.ball([-0.145, 0.73, 0.169], [0.122, 0.14, 0.08], ginger);
        a.ball([sign * 0.122, 0.658, 0.248], [0.041, 0.053, 0.025], coat === 1 ? gold : '#262333');
        a.ball([sign * 0.122 - 0.009, 0.677, 0.269], [0.012, 0.013, 0.009], '#fff');
        a.ball([sign * 0.19, 0.589, 0.211], [0.043, 0.019, 0.009], '#eb9689', 'paint', [
          0,
          sign * 0.48,
          0,
        ]);
        a.ball([sign * 0.043, 0.585, 0.248], [0.064, 0.048, 0.029], bib);
        a.wire(
          [
            [0, 0.59, 0.278],
            [sign * 0.023, 0.57, 0.277],
            [sign * 0.046, 0.581, 0.277],
          ],
          0.005,
          ink,
        );
        for (let i = 0; i < 2; i++)
          a.wire(
            [
              [sign * 0.156, 0.568 - i * 0.018, 0.218],
              [sign * 0.218, 0.567 - i * 0.026, 0.199],
              [sign * 0.29, 0.572 - i * 0.038, 0.166],
            ],
            0.004,
            coat === 1 ? milk : ink,
          );
      }
      a.ball([0, 0.609, 0.276], [0.022, 0.014, 0.014], '#a55b4f');
      a.ring([0, 0.406, 0], 0.174, 0.039, scarf);
      a.box([0, 0.335, 0.19], [0.133, 0.133, 0.026], scarf, 0.012, 'paint', [0, 0, Math.PI / 4]);
      a.add(new OctahedronGeometry(0.042).scale(1, 1.28, 0.6), [0, 0.34, 0.215], gold, 'metal');
      for (let i = -1; i <= 1; i++)
        a.ball(
          [i * 0.07, 0.823, 0.2 - Math.abs(i) * 0.018],
          [0.016, 0.061, 0.014],
          coat === 2 ? '#ac592c' : gold,
          'paint',
          [-0.7, 0, -i * 0.3],
        );
    },
    [coat],
  );
  return <Assembly detailed={detailed} model={model} theme={ROOM_STYLES.wood} />;
}
