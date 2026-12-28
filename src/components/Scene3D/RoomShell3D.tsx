import { RoundedBox } from '@react-three/drei';
import type { Decor, AtmosphereMode } from '../../types/room';
import { WindowDress } from './WindowDress';
import { floorFinish } from '../../three/floor';
import React, { useEffect, useMemo } from 'react';
import { FLOOR_THICK, ROOM_HALF, ROOM_SIZE, WALL_HEIGHT, WALL_THICK } from '../../constants/roomConfig';
import { RoomStyleTheme } from '../../constants/roomStyles';
import { getWallTextures, getWoodTextures } from '../../three/proceduralTextures';

interface RoomShell3DProps {
  theme: RoomStyleTheme;
  decor: Decor;
  atmosphere: AtmosphereMode;
}

/**
 * Classic L-Shaped 2-Wall 45° Isometric Cutaway Diorama (matching Reference Image 2):
 * - Thick wooden cutaway floor base slab (4.5m x 4.5m interior, X: -2.25..+2.25, Z: -2.25..+2.25)
 * - Left-Back Wall (X = -2.25, facing +X) with front-left sunlit Window Cutout (Z: +0.75..+2.00, Y: 1.05..2.22)
 * - Right-Back Wall (Z = -2.25, facing +Z)
 * - Open front-right side so the 45° isometric camera sees every zone clearly without obstruction!
 */
export const RoomShell3D: React.FC<RoomShell3DProps> = ({ theme, decor, atmosphere }) => {
  const surface =
    decor.floorPattern ??
    (['minimal', 'modern', 'cyber'].includes(theme.id)
      ? 'tile'
      : theme.id === 'cozy'
        ? 'herringbone'
        : 'planks');
  const floorTex = useMemo(
    () => floorFinish(decor.floor ?? theme.floorBase, theme.floorGrain, surface),
    [decor.floor, surface, theme],
  );
  useEffect(() => () => floorTex.dispose(), [floorTex]);
  const wallMainTex = useMemo(
    () =>
      getWallTextures(
        decor.wall ?? theme.wallMain,
        decor.wallPattern ?? theme.wallKind,
        theme.ledAccent,
      ),
    [decor.wall, decor.wallPattern, theme],
  );
  const wallAccentTex = useMemo(
    () =>
      getWallTextures(
        decor.wall ?? theme.wallAccent,
        decor.wallPattern ?? theme.wallKind,
        theme.ledAccent,
      ),
    [decor.wall, decor.wallPattern, theme],
  );

  const woodFrameTex = useMemo(
    () => getWoodTextures(theme.woodPrimary, theme.woodGrain, false, 1),
    [theme.woodPrimary, theme.woodGrain],
  );

  const leftWallX = -ROOM_HALF - WALL_THICK / 2; // -2.34, inner face at -2.25
  const rightWallZ = -ROOM_HALF - WALL_THICK / 2; // -2.34, inner face at -2.25

  // Window cutout on Left-Back Wall: Z from +0.75 to +1.95 (w = 1.20), Y from 1.06 to 2.22 (h = 1.16)
  const winZCenter = 1.35;
  const winYCenter = 1.64;
  const winW = 1.2;
  const winH = 1.16;

  return (
    <group>
      {/* 1. Cutaway Wood Floor Base Slab */}
      <group position={[-WALL_THICK / 2, -FLOOR_THICK / 2, -WALL_THICK / 2]}>
        <RoundedBox
          args={[4.76, 0.144, 4.76]}
          radius={0.027}
          smoothness={2}
          position={[0, 0.034, 0]}
          receiveShadow
        >
          <meshStandardMaterial color={theme.floorRim} roughness={0.62} />
        </RoundedBox>
        <RoundedBox args={[4.72, 0.019, 4.72]} radius={0.006} position={[0, -0.044, 0]}>
          <meshStandardMaterial
            color={theme.ledAccent}
            emissive={theme.ledAccent}
            emissiveIntensity={theme.hasNeonStrip ? 1.25 : 0.08}
          />
        </RoundedBox>
        <RoundedBox args={[4.68, 0.074, 4.68]} radius={0.022} smoothness={2} position={[0, -0.087, 0]}>
          <meshStandardMaterial color={theme.woodGrain} roughness={0.66} />
        </RoundedBox>

        {/* Top Planked Wood Floor (placeable horizontal surface) */}
        <mesh
          receiveShadow
          position={[WALL_THICK / 2, FLOOR_THICK / 2 + 0.002, WALL_THICK / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          userData={{ surfaceType: 'horizontal' }}
        >
          <planeGeometry args={[ROOM_SIZE, ROOM_SIZE]} />
          <meshStandardMaterial map={floorTex} roughness={0.72} metalness={0.03} />
        </mesh>
      </group>

      <WindowDress theme={theme} decor={decor} atmosphere={atmosphere} />
      {/* 2. Left-Back Wall (X = -2.25, behind Pegboard, Desk & Front Window) */}
      <group>
        {/* Main rear section behind desk & pegboard (Z: -2.43 to +0.75, len = 3.18) */}
        <mesh
          castShadow
          receiveShadow
          position={[leftWallX, WALL_HEIGHT / 2, -0.84]}
          userData={{ surfaceType: 'wall', wallSide: 'left' }}
        >
          <boxGeometry args={[WALL_THICK, WALL_HEIGHT, 3.18]} />
          <meshStandardMaterial
            map={wallMainTex.map}
            bumpMap={wallMainTex.bumpMap}
            bumpScale={0.008}
            roughnessMap={wallMainTex.roughnessMap}
            roughness={0.9}
          />
        </mesh>

        {/* Front column beside window (Z: +1.95 to +2.25, len = 0.30) */}
        <mesh
          castShadow
          receiveShadow
          position={[leftWallX, WALL_HEIGHT / 2, 2.1]}
          userData={{ surfaceType: 'wall', wallSide: 'left' }}
        >
          <boxGeometry args={[WALL_THICK, WALL_HEIGHT, 0.3]} />
          <meshStandardMaterial
            map={wallMainTex.map}
            bumpMap={wallMainTex.bumpMap}
            bumpScale={0.008}
            roughnessMap={wallMainTex.roughnessMap}
            roughness={0.9}
          />
        </mesh>

        {/* Below window (Z: +0.75 to +1.95, Y: 0..1.06) */}
        <mesh
          castShadow
          receiveShadow
          position={[leftWallX, 0.53, winZCenter]}
          userData={{ surfaceType: 'wall', wallSide: 'left' }}
        >
          <boxGeometry args={[WALL_THICK, 1.06, winW]} />
          <meshStandardMaterial
            map={wallMainTex.map}
            bumpMap={wallMainTex.bumpMap}
            bumpScale={0.008}
            roughnessMap={wallMainTex.roughnessMap}
            roughness={0.9}
          />
        </mesh>

        {/* Header above window (Z: +0.75 to +1.95, Y: 2.22..2.65) */}
        <mesh
          castShadow
          receiveShadow
          position={[leftWallX, 2.435, winZCenter]}
          userData={{ surfaceType: 'wall', wallSide: 'left' }}
        >
          <boxGeometry args={[WALL_THICK, 0.43, winW]} />
          <meshStandardMaterial
            map={wallMainTex.map}
            bumpMap={wallMainTex.bumpMap}
            bumpScale={0.008}
            roughnessMap={wallMainTex.roughnessMap}
            roughness={0.9}
          />
        </mesh>

        {/* Cutaway top & front caps */}
        <mesh position={[leftWallX, WALL_HEIGHT + 0.003, -WALL_THICK / 2]}>
          <boxGeometry args={[WALL_THICK + 0.004, 0.008, ROOM_SIZE + WALL_THICK]} />
          <meshStandardMaterial color={theme.wallCutaway} roughness={0.9} />
        </mesh>
        <mesh position={[leftWallX, WALL_HEIGHT / 2, ROOM_HALF + 0.003]}>
          <boxGeometry args={[WALL_THICK + 0.004, WALL_HEIGHT, 0.008]} />
          <meshStandardMaterial color={theme.wallCutaway} roughness={0.9} />
        </mesh>

        {/* Wooden Baseboard */}
        <mesh receiveShadow position={[-ROOM_HALF + 0.01, 0.04, 0]}>
          <boxGeometry args={[0.02, 0.08, ROOM_SIZE]} />
          <meshStandardMaterial color={theme.woodSecondary} roughness={0.58} />
        </mesh>

        {/* Front-Left Oak Window Frame, Sill, Mullions & Clear Glass */}
        <group position={[leftWallX, winYCenter, winZCenter]}>
          <mesh castShadow receiveShadow position={[0.01, winH / 2 - 0.02, 0]}>
            <boxGeometry args={[WALL_THICK + 0.04, 0.045, winW + 0.06]} />
            <meshStandardMaterial map={woodFrameTex.map} roughness={0.55} />
          </mesh>
          <mesh
            castShadow
            receiveShadow
            position={[0.03, -winH / 2 - 0.01, 0]}
            userData={{ surfaceType: 'horizontal' }}
          >
            <boxGeometry args={[WALL_THICK + 0.09, 0.045, winW + 0.09]} />
            <meshStandardMaterial map={woodFrameTex.map} roughness={0.52} />
          </mesh>
          <mesh castShadow receiveShadow position={[0.01, 0, -winW / 2 + 0.02]}>
            <boxGeometry args={[WALL_THICK + 0.03, winH, 0.045]} />
            <meshStandardMaterial map={woodFrameTex.map} roughness={0.55} />
          </mesh>
          <mesh castShadow receiveShadow position={[0.01, 0, winW / 2 - 0.02]}>
            <boxGeometry args={[WALL_THICK + 0.03, winH, 0.045]} />
            <meshStandardMaterial map={woodFrameTex.map} roughness={0.55} />
          </mesh>
          {/* White Inner Mullions (cast crisp sunlit shadows!) */}
          <mesh castShadow position={[0, 0, 0]}>
            <boxGeometry args={[0.035, winH - 0.06, 0.035]} />
            <meshStandardMaterial color="#FAF7F2" roughness={0.5} />
          </mesh>
          <mesh castShadow position={[0, 0.04, 0]}>
            <boxGeometry args={[0.035, 0.035, winW - 0.06]} />
            <meshStandardMaterial color="#FAF7F2" roughness={0.5} />
          </mesh>
          {/* Glass Pane */}
          <mesh position={[0, 0, 0]} renderOrder={3}>
            <boxGeometry args={[0.012, winH - 0.05, winW - 0.05]} />
            <meshPhysicalMaterial
              color="#EAF6FF"
              transparent
              opacity={0.14}
              depthWrite={false}
              roughness={0.08}
              clearcoat={1}
            />
          </mesh>
        </group>
      </group>

      {/* 3. Right-Back Wall (Z = -2.25, behind Corner Showcase & Single Bed) */}
      <group>
        <mesh
          castShadow
          receiveShadow
          position={[0, WALL_HEIGHT / 2, rightWallZ]}
          userData={{ surfaceType: 'wall', wallSide: 'right' }}
        >
          <boxGeometry args={[ROOM_SIZE, WALL_HEIGHT, WALL_THICK]} />
          <meshStandardMaterial
            map={wallAccentTex.map}
            bumpMap={wallAccentTex.bumpMap}
            bumpScale={0.008}
            roughnessMap={wallAccentTex.roughnessMap}
            roughness={0.9}
          />
        </mesh>

        {/* Cutaway top & right caps */}
        <mesh position={[0, WALL_HEIGHT + 0.003, rightWallZ]}>
          <boxGeometry args={[ROOM_SIZE, 0.008, WALL_THICK + 0.004]} />
          <meshStandardMaterial color={theme.wallCutaway} roughness={0.9} />
        </mesh>
        <mesh position={[ROOM_HALF + 0.003, WALL_HEIGHT / 2, rightWallZ]}>
          <boxGeometry args={[0.008, WALL_HEIGHT, WALL_THICK + 0.004]} />
          <meshStandardMaterial color={theme.wallCutaway} roughness={0.9} />
        </mesh>

        <mesh receiveShadow position={[0, 0.04, -ROOM_HALF + 0.01]}>
          <boxGeometry args={[ROOM_SIZE, 0.08, 0.02]} />
          <meshStandardMaterial color={theme.woodSecondary} roughness={0.58} />
        </mesh>
      </group>

      {/* Cyber Style Neon Trim */}
      {theme.hasNeonStrip && (
        <group>
          <mesh position={[-ROOM_HALF + 0.015, WALL_HEIGHT - 0.08, 0]}>
            <boxGeometry args={[0.02, 0.025, ROOM_SIZE - 0.1]} />
            <meshStandardMaterial
              color={theme.ledAccent}
              emissive={theme.ledAccent}
              emissiveIntensity={2.2}
            />
          </mesh>
          <mesh position={[0, WALL_HEIGHT - 0.08, -ROOM_HALF + 0.015]}>
            <boxGeometry args={[ROOM_SIZE - 0.1, 0.025, 0.02]} />
            <meshStandardMaterial color="#A855F7" emissive="#A855F7" emissiveIntensity={2.2} />
          </mesh>
        </group>
      )}
    </group>
  );
};
