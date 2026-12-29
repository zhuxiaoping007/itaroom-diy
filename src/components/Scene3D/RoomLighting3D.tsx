import { useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { OUTDOOR_SCENES, type RoomStyleTheme } from '../../constants/roomStyles';
import type { AtmosphereMode, Decor, OutdoorSceneId, PlacedGoodsItem } from '../../types/room';
import { transformPoint } from '../../three/layout';
import { SoftShade } from './FurnitureUnit';

interface Props {
  atmosphere: AtmosphereMode;
  theme: RoomStyleTheme;
  outdoorScene: OutdoorSceneId;
  decor: Decor;
  items: PlacedGoodsItem[];
  high: boolean;
}

export function RoomLighting3D({ atmosphere, theme, outdoorScene, decor, items, high }: Props) {
  const gl = useThree((s) => s.gl);
  const night = atmosphere === 'night',
    dusk = atmosphere === 'sunset';
  const neon = theme.hasNeonStrip;
  const lampStyle = decor.variants?.bed ?? theme.id;
  const lamp = transformPoint([2.036, lampStyle === 'cozy' ? 1.34 : 1.05, -1.952], 'bed', decor);
  const shelf = transformPoint([-0.72, 1.72, -1.59], 'cabinet', decor);
  const desk = transformPoint([-1.72, 1.08, -0.81], 'desk', decor);
  // Only the sun casts real-time shadows. Refresh on edits and late model loads.
  useLayoutEffect(() => {
    const refresh = () => {
      gl.shadowMap.autoUpdate = false;
      gl.shadowMap.needsUpdate = true;
    };
    refresh();
    const timer = window.setTimeout(refresh, 500);
    gl.domElement.addEventListener('webglcontextrestored', refresh);
    return () => {
      clearTimeout(timer);
      gl.domElement.removeEventListener('webglcontextrestored', refresh);
    };
  }, [gl, items, atmosphere, theme, decor, outdoorScene, high]);
  return (
    <>
      <hemisphereLight
        color={night ? '#b9caff' : dusk ? '#ffe1cd' : '#fffaff'}
        groundColor={night ? '#ad91aa' : dusk ? '#d7a483' : '#e4c9ab'}
        intensity={night ? 0.83 : dusk ? 1.18 : 1.55}
      />
      <directionalLight
        position={[4, 4, 6]}
        intensity={night ? 0.38 : dusk ? 0.52 : 0.75}
        color={night ? '#c8ceff' : '#fff6e8'}
      />
      <directionalLight
        position={[-7.2, dusk ? 3.9 : 6.1, 2.95]}
        castShadow
        intensity={night ? 0.55 : dusk ? 2.8 : 2.05}
        color={night ? '#94baff' : dusk ? '#ffac6c' : OUTDOOR_SCENES[outdoorScene].sunTint}
        shadow-mapSize={[high ? 2048 : 1024, high ? 2048 : 1024]}
        shadow-bias={-0.00024}
        shadow-normalBias={0.009}
        shadow-camera-near={1}
        shadow-camera-far={18}
        shadow-camera-left={-3.6}
        shadow-camera-right={3.6}
        shadow-camera-top={3.6}
        shadow-camera-bottom={-3.6}
      />
      <pointLight
        position={shelf}
        color={neon ? '#95caff' : '#ffdda8'}
        intensity={night ? 0.32 : 0.14}
        distance={2.1}
      />
      <pointLight
        position={lamp}
        color={lampStyle === 'cyber' ? '#bc87ff' : '#ffb662'}
        intensity={night ? 0.68 : dusk ? 0.42 : 0.075}
        distance={2.3}
      />
      <pointLight
        position={desk}
        color={neon ? '#51dfff' : '#aecbff'}
        intensity={night ? 0.21 : 0.045}
        distance={1.6}
      />
      <group position={[-0.09, -0.236, -0.09]}>
        <SoftShade w={7.65} d={7.65} opacity={0.46} />
        <SoftShade w={6.38} d={6.38} opacity={0.61} />
      </group>
    </>
  );
}
