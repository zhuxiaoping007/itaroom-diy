import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import type { AtmosphereMode, OutdoorSceneId } from '../../types/room';
import { getSceneryBackdropTexture } from '../../three/proceduralTextures';
import { canvasMap } from './Furniture/parts';

type Props = { sceneId: OutdoorSceneId; atmosphere: AtmosphereMode };
const mask = { stencilWrite: true, stencilRef: 1, stencilFunc: T.EqualStencilFunc };
const angle: [number, number, number] = [0, Math.PI / 2, 0];

function landscape({ sceneId, atmosphere }: Props) {
  const night = atmosphere === 'night',
    sunset = atmosphere === 'sunset';
  const fg = night ? '#272744' : sunset ? '#806071' : '#597f75';
  let seed = 135;
  const rand = () => (seed = (16807 * seed) % 2147483647) / 2147483647;
  return canvasMap(1024, 640, (c) => {
    function oval(x: number, y: number, w: number, h: number, color: string, rot = 0) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, w, h, rot, 0, Math.PI * 2);
      c.fill();
    }
    function shape(color: string, ...pts: number[]) {
      c.fillStyle = color;
      c.beginPath();
      for (let j = 0; j < pts.length; j += 2) c.lineTo(pts[j], pts[j + 1]);
      c.closePath();
      c.fill();
    }
    if (sceneId === 'ocean') {
      for (let i = 0; i < 420; i++) {
        const x = rand() * 1024,
          y = 318 + rand() * 322;
        oval(x, y, rand() * 14 + 2, rand() * 1.5, night ? '#adccf564' : '#fff9e885');
      }
      shape(fg, 0, 284, 95, 262, 198, 309, 300, 325, 0, 331);
      shape(fg, 1024, 320, 803, 324, 914, 285, 1024, 247);
    }
    if (sceneId === 'city') {
      for (let i = 0; i < 10; i++) {
        const x = i * 109 - 37,
          y = 365 + rand() * 92;
        c.fillStyle = night ? '#151b35' : sunset ? '#bd8c7e' : '#d5dbe2';
        c.fillRect(x, y, 108, 325);
        shape(night ? '#191e33' : sunset ? '#744a56' : '#6b89a5', x - 6, y, x + 54, y - 37, x + 115, y);
        for (let j = 0; j < 4; j++)
          for (let k = 0; k < 3; k++) {
            c.fillStyle = night && rand() < 0.45 ? '#ffd194' : '#586884';
            c.fillRect(x + 13 + j * 22, y + 10 + k * 44, 14, 26);
            c.fillStyle = '#fff5e44d';
            c.fillRect(x + 13 + j * 22, y + 10 + k * 44, 5, 26);
          }
      }
      for (let n = 0; n < 3; n++) {
        c.strokeStyle = night ? '#1e2335' : '#555162ab';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(0, 186 + n * 17);
        c.quadraticCurveTo(510, 323 + n * 14, 1024, 152 + n * 19);
        c.stroke();
      }
      c.fillStyle = night ? '#141d34' : '#676d80';
      c.fillRect(193, 152, 9, 380);
      c.fillRect(161, 185, 77, 6);
    }
    if (sceneId === 'snow') {
      for (const [x, y, w] of [
        [108, 237, 211],
        [860, 209, 270],
        [566, 252, 264],
        [340, 303, 201],
      ]) {
        shape(night ? '#425a8a' : sunset ? '#ba8d94' : '#728eae', x - w, 461, x, y, x + w, 461);
        shape(
          night ? '#a2b6da' : sunset ? '#ffe1c6' : '#f9fdff',
          x - w * 0.52,
          y + (461 - y) * 0.52,
          x,
          y,
          x + w * 0.57,
          y + (461 - y) * 0.57,
          x + 29,
          y + 62,
          x - 4,
          y + 90,
          x - 21,
          y + 56,
        );
      }
    }
    if (sceneId === 'desert' || sceneId === 'plains') {
      const sand = sceneId === 'desert';
      for (let i = 0; i < 3; i++) {
        c.fillStyle = night
          ? ['#4a465f', '#33354f', '#232739'][i]
          : sand
            ? ['#f3c184', '#d99356', '#b2694d'][i]
            : ['#a8c27c', '#80af65', '#618c53'][i];
        c.beginPath();
        c.moveTo(0, 640);
        for (let x = 0; x <= 1024; x += 8) c.lineTo(x, 330 + i * 63 + Math.sin(x * 0.01 + i * 2) * 34);
        c.lineTo(1024, 640);
        c.fill();
      }
      if (!sand)
        for (let i = 0; i < 320; i++)
          oval(
            rand() * 1024,
            430 + rand() * 210,
            2 + rand() * 3,
            2,
            night ? '#526860' : i % 2 ? '#ffe493' : '#ffebe1',
          );
    }
    if (sceneId === 'city' || sceneId === 'forest' || sceneId === 'snow') {
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 44; i++) {
          const x = rand() * 1024,
            y = (sceneId === 'forest' ? 293 : 452) + j * 60 + Math.sin(x / 97) * 45 + rand() * 60;
          const shades = night
            ? ['#1a243a', '#162339', '#0e1a2e']
            : sunset
              ? ['#a17564', '#92605a', '#684953']
              : ['#9db878', '#719874', '#466f62'];
          if (sceneId === 'snow') {
            shape(shades[j], x - 35, y + 113, x, y - 36, x + 35, y + 113);
            shape(night ? '#98add1' : '#f3fbff', x - 17, y + 28, x, y - 36, x + 13, y + 17);
          } else {
            oval(x, y, 68, 56, shades[j]);
            for (let k = 0; k < 18; k++)
              oval(x + rand() * 108 - 54, y - 45 + rand() * 29, 14, 13, shades[j]);
          }
        }
      if (sceneId !== 'snow') {
        c.strokeStyle = fg;
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(1024, 0);
        c.quadraticCurveTo(896, 200, 652, 148);
        c.stroke();
        for (let i = 0; i < 185; i++) {
          const x = 690 + rand() * 343,
            y = 134 - ((x - 690) / 33) ** 2;
          oval(
            x,
            y + rand() * 90 - 51,
            5 + rand() * 9,
            5 + rand() * 7,
            night
              ? '#343452'
              : sceneId === 'city'
                ? ['#eda6b6', '#ffcfdb', '#fff3ef'][i % 3]
                : ['#659264', '#9bbf82', '#698855'][i % 3],
            rand() * 3,
          );
        }
      }
    }
  });
}

export function OutdoorScenery3D({ sceneId, atmosphere }: Props) {
  const far = useMemo(() => getSceneryBackdropTexture(sceneId, atmosphere), [sceneId, atmosphere]);
  const near = useMemo(() => landscape({ sceneId, atmosphere }), [sceneId, atmosphere]);
  useEffect(() => () => near.dispose(), [near]);
  const wind = useRef<T.Group>(null),
    boat = useRef<T.Group>(null);
  const view = useRef<T.Mesh>(null),
    front = useRef<T.Mesh>(null);
  useFrame(({ camera, clock }) => {
    // Limit parallax so the entire view stays within the window even at oblique angles.
    const dx = Math.max(0.3, camera.position.x + 2.435);
    const shift = T.MathUtils.clamp((camera.position.z - 1.35) / dx, -2, 2);
    const rise = T.MathUtils.clamp((camera.position.y - 1.64) / dx, -2, 2);
    if (view.current) view.current.position.set(-2.85, 1.62 - 0.42 * rise, 1.35 - 0.42 * shift);
    if (front.current) front.current.position.set(-2.61, 1.62 - 0.1 * rise, 1.35 - 0.1 * shift);
    if (wind.current) wind.current.rotation.x = clock.elapsedTime * 0.64;
    if (boat.current) boat.current.position.y = 1.43 + Math.sin(clock.elapsedTime * 1.5) * 0.009;
  });
  return (
    <group>
      <mesh position={[-2.435, 1.64, 1.35]} rotation={angle} renderOrder={1}>
        <planeGeometry args={[1.2, 1.16]} />
        <meshBasicMaterial
          colorWrite={false}
          depthWrite={false}
          stencilWrite
          stencilRef={1}
          stencilZPass={T.ReplaceStencilOp}
        />
      </mesh>
      <mesh ref={view} rotation={angle} renderOrder={2}>
        <planeGeometry args={[2.78, 1.81]} />
        <meshBasicMaterial map={far} {...mask} toneMapped={false} />
      </mesh>
      <mesh ref={front} rotation={angle} renderOrder={3}>
        <planeGeometry args={[2.35, 1.61]} />
        <meshBasicMaterial map={near} alphaTest={0.3} {...mask} toneMapped={false} />
      </mesh>
      {sceneId === 'plains' && (
        <group position={[-2.52, 1.52, 1.09]} renderOrder={4}>
          <mesh>
            <cylinderGeometry args={[0.042, 0.076, 0.39, 12]} />
            <meshStandardMaterial color="#ffeed0" {...mask} />
          </mesh>
          <group ref={wind} position={[0.052, 0.185, 0]}>
            {[0, Math.PI / 2].map((r) => (
              <mesh key={r} rotation={[r, 0, 0]}>
                <boxGeometry args={[0.014, 0.45, 0.036]} />
                <meshStandardMaterial color="#fffbe6" {...mask} />
              </mesh>
            ))}
          </group>
        </group>
      )}
      {sceneId === 'ocean' && (
        <group ref={boat} position={[-2.54, 1.43, 1.05]} renderOrder={4}>
          <mesh>
            <boxGeometry args={[0.055, 0.038, 0.23]} />
            <meshStandardMaterial color="#a65845" {...mask} />
          </mesh>
          <mesh position={[0, 0.136, 0]}>
            <coneGeometry args={[0.087, 0.215, 3]} />
            <meshStandardMaterial color="#fffbe6" {...mask} />
          </mesh>
        </group>
      )}
    </group>
  );
}
