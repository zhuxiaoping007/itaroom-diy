import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AtmosphereMode, OutdoorSceneId } from '../../types/room';
import { getSceneryBackdropTexture } from '../../three/proceduralTextures';

interface OutdoorScenery3DProps {
  sceneId: OutdoorSceneId;
  atmosphere: AtmosphereMode;
}

const STENCIL_PROPS = {
  stencilWrite: true,
  stencilRef: 1,
  stencilFunc: THREE.EqualStencilFunc,
  stencilFail: THREE.KeepStencilOp,
  stencilZFail: THREE.KeepStencilOp,
  stencilZPass: THREE.KeepStencilOp,
};

/**
 * Renders 6 3D parallax outdoor scenes behind the Left-Back Wall window (X = -2.44, Z = +1.35, Y = 1.64)
 * using a Stencil Window Portal so exterior geometry has true depth parallax without bleeding outside walls.
 */
export const OutdoorScenery3D: React.FC<OutdoorScenery3DProps> = ({
  sceneId,
  atmosphere,
}) => {
  const windmillRef = useRef<THREE.Group | null>(null);
  const waveRef = useRef<THREE.Mesh | null>(null);

  const backdropTex = useMemo(
    () => getSceneryBackdropTexture(sceneId, atmosphere),
    [sceneId, atmosphere]
  );

  useFrame((_, delta) => {
    if (windmillRef.current) {
      windmillRef.current.rotation.x += delta * 0.65;
    }
    if (waveRef.current) {
      waveRef.current.position.y = 0.78 + Math.sin(Date.now() * 0.002) * 0.02;
    }
  });

  const isNight = atmosphere === 'night';
  const isSunset = atmosphere === 'sunset';

  return (
    <group>
      {/* Window Aperture Stencil Portal Mask on Left-Back Wall */}
      <mesh
        position={[-2.435, 1.64, 1.35]}
        rotation={[0, Math.PI / 2, 0]}
        renderOrder={1}
      >
        <planeGeometry args={[1.18, 1.12]} />
        <meshBasicMaterial
          colorWrite={false}
          depthWrite={false}
          stencilWrite
          stencilRef={1}
          stencilFunc={THREE.AlwaysStencilFunc}
          stencilZPass={THREE.ReplaceStencilOp}
        />
      </mesh>

      {/* Far Panoramic Backdrop */}
      <mesh
        position={[-5.4, 1.75, 1.35]}
        rotation={[0, Math.PI / 2, 0]}
        renderOrder={2}
      >
        <planeGeometry args={[5.8, 3.8]} />
        <meshBasicMaterial map={backdropTex} {...STENCIL_PROPS} />
      </mesh>

      {/* 3D Mid-ground Parallax Props per Scene */}
      {sceneId === 'forest' && (
        <group renderOrder={2}>
          {[
            [-3.2, 1.25, 0.55, 0.42],
            [-3.6, 1.55, 1.25, 0.55],
            [-3.15, 1.3, 1.95, 0.45],
            [-4.1, 1.8, 0.85, 0.65],
            [-4.2, 1.85, 1.75, 0.62],
          ].map(([x, y, z, r], idx) => (
            <group key={idx} position={[x, y, z]}>
              <mesh position={[0, -0.65, 0]} renderOrder={2}>
                <cylinderGeometry args={[0.05, 0.08, 1.1, 8]} />
                <meshStandardMaterial
                  color={isNight ? '#2C241E' : '#6A4E3B'}
                  roughness={0.9}
                  {...STENCIL_PROPS}
                />
              </mesh>
              <mesh position={[0, 0.1, 0]} renderOrder={2}>
                <icosahedronGeometry args={[r, 1]} />
                <meshStandardMaterial
                  color={
                    isNight
                      ? '#1D3A2D'
                      : isSunset
                        ? idx % 2 === 0
                          ? '#5E8A48'
                          : '#789E52'
                        : idx % 2 === 0
                          ? '#4D8B55'
                          : '#6AA868'
                  }
                  roughness={0.85}
                  {...STENCIL_PROPS}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {sceneId === 'city' && (
        <group renderOrder={2}>
          {[
            [-3.7, 1.2, 0.45, 0.55, 2.0, '#CFD7DF'],
            [-4.1, 1.55, 1.15, 0.62, 2.6, '#DCE2E8'],
            [-3.5, 1.3, 1.85, 0.52, 1.9, '#C7D0DA'],
            [-4.4, 1.7, 2.4, 0.65, 2.9, '#BEC8D4'],
          ].map(([x, y, z, w, h, col], i) => (
            <group key={i} position={[x as number, y as number, z as number]}>
              <mesh renderOrder={2}>
                <boxGeometry args={[w as number, h as number, w as number]} />
                <meshStandardMaterial
                  color={isNight ? '#1A2340' : (col as string)}
                  roughness={0.7}
                  {...STENCIL_PROPS}
                />
              </mesh>
              {isNight && (
                <mesh position={[(w as number) / 2 + 0.01, 0.2, 0]} renderOrder={2}>
                  <planeGeometry args={[0.02, (h as number) * 0.65]} />
                  <meshBasicMaterial color="#FFE394" {...STENCIL_PROPS} />
                </mesh>
              )}
            </group>
          ))}
        </group>
      )}

      {sceneId === 'ocean' && (
        <group renderOrder={2}>
          <mesh
            ref={waveRef}
            position={[-3.9, 0.78, 1.35]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={2}
          >
            <planeGeometry args={[3.2, 5.2]} />
            <meshStandardMaterial
              color={isNight ? '#163058' : isSunset ? '#4973A8' : '#3593C8'}
              roughness={0.18}
              metalness={0.35}
              {...STENCIL_PROPS}
            />
          </mesh>
          <group position={[-3.6, 0.96, 1.65]}>
            <mesh renderOrder={2}>
              <boxGeometry args={[0.14, 0.07, 0.32]} />
              <meshStandardMaterial color="#FFFFFF" {...STENCIL_PROPS} />
            </mesh>
            <mesh position={[0, 0.2, 0]} renderOrder={2}>
              <coneGeometry args={[0.14, 0.32, 3]} />
              <meshStandardMaterial color="#FFF5EB" {...STENCIL_PROPS} />
            </mesh>
          </group>
        </group>
      )}

      {sceneId === 'plains' && (
        <group renderOrder={2}>
          <mesh position={[-3.8, 0.7, 1.35]} renderOrder={2}>
            <sphereGeometry args={[1.5, 20, 14]} />
            <meshStandardMaterial
              color={isNight ? '#213B2B' : '#7CB866'}
              roughness={0.9}
              {...STENCIL_PROPS}
            />
          </mesh>
          <group position={[-4.0, 1.65, 1.85]}>
            <mesh renderOrder={2}>
              <cylinderGeometry args={[0.06, 0.11, 0.76, 10]} />
              <meshStandardMaterial color="#F5EFE6" roughness={0.7} {...STENCIL_PROPS} />
            </mesh>
            <group ref={windmillRef} position={[0.1, 0.28, 0]}>
              <mesh renderOrder={2}>
                <boxGeometry args={[0.025, 0.6, 0.05]} />
                <meshStandardMaterial color="#FFFFFF" {...STENCIL_PROPS} />
              </mesh>
              <mesh renderOrder={2}>
                <boxGeometry args={[0.025, 0.05, 0.6]} />
                <meshStandardMaterial color="#FFFFFF" {...STENCIL_PROPS} />
              </mesh>
            </group>
          </group>
        </group>
      )}

      {sceneId === 'snow' && (
        <group renderOrder={2}>
          {[
            [-3.9, 1.45, 0.65, 0.8, 1.9],
            [-4.3, 1.75, 1.45, 1.0, 2.4],
            [-3.8, 1.4, 2.15, 0.75, 1.75],
          ].map(([x, y, z, r, h], idx) => (
            <group key={idx} position={[x, y, z]}>
              <mesh renderOrder={2}>
                <coneGeometry args={[r, h, 5]} />
                <meshStandardMaterial
                  color={isNight ? '#445882' : '#96B2D8'}
                  roughness={0.75}
                  {...STENCIL_PROPS}
                />
              </mesh>
              <mesh position={[0, h * 0.28, 0]} renderOrder={2}>
                <coneGeometry args={[r * 0.46, h * 0.45, 5]} />
                <meshStandardMaterial
                  color={isNight ? '#B2C6EB' : '#FFFFFF'}
                  roughness={0.6}
                  {...STENCIL_PROPS}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {sceneId === 'desert' && (
        <group renderOrder={2}>
          <mesh position={[-3.8, 0.65, 0.85]} scale={[1.1, 0.65, 1.4]} renderOrder={2}>
            <sphereGeometry args={[1.05, 20, 14]} />
            <meshStandardMaterial
              color={isNight ? '#5C4842' : '#E39F59'}
              roughness={0.92}
              {...STENCIL_PROPS}
            />
          </mesh>
          <mesh position={[-4.2, 0.78, 2.05]} scale={[1.1, 0.75, 1.5]} renderOrder={2}>
            <sphereGeometry args={[1.15, 20, 14]} />
            <meshStandardMaterial
              color={isNight ? '#4E3D38' : '#D48A45'}
              roughness={0.92}
              {...STENCIL_PROPS}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};
