import React from 'react';
import { ContactShadows } from '@react-three/drei';
import { AtmosphereMode, OutdoorSceneId } from '../../types/room';
import { OUTDOOR_SCENES, RoomStyleTheme } from '../../constants/roomStyles';

interface RoomLighting3DProps {
  atmosphere: AtmosphereMode;
  theme: RoomStyleTheme;
  outdoorScene: OutdoorSceneId;
}

/**
 * Dual-zone lighting matching Reference Image 1 (warm illuminated showcase cubbies & monitor bar)
 * + Reference Image 2 (natural diagonal window sunlight across the L-shaped diorama).
 */
export const RoomLighting3D: React.FC<RoomLighting3DProps> = ({
  atmosphere,
  theme,
  outdoorScene,
}) => {
  const windowTint = OUTDOOR_SCENES[outdoorScene].sunTint;
  const isAfternoon = atmosphere === 'afternoon';
  const isSunset = atmosphere === 'sunset';
  const isNight = atmosphere === 'night';

  const sunColor = isAfternoon
    ? windowTint
    : isSunset
      ? '#FFB674'
      : '#5B7AC8';
  const sunIntensity = isAfternoon ? 1.85 : isSunset ? 2.05 : 0.48;

  return (
    <group>
      <hemisphereLight
        args={[
          isNight ? '#2B3B78' : isSunset ? '#FFE0C2' : '#FFFDF8',
          isNight ? '#151828' : '#AD9D89',
          isNight ? 0.36 : isSunset ? 0.72 : 0.85,
        ]}
      />

      {/* Gentle Front-Diagonal Fill */}
      <directionalLight
        position={[5.5, 5.2, 5.5]}
        intensity={isNight ? 0.22 : 0.42}
        color={isNight ? '#6E82BD' : '#FFF9F0'}
      />

      {/* Main Window Sunlight casting diagonal mullion shadows */}
      <directionalLight
        castShadow
        position={[-7.2, 5.8, 2.2]}
        intensity={sunIntensity}
        color={sunColor}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.018}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-camera-left={-4.5}
        shadow-camera-right={4.5}
        shadow-camera-top={4.5}
        shadow-camera-bottom={-4.5}
      />

      {/* Warm Corner Display Showcase Downlights (Left Tall Cubbies + Right Showcase) */}
      <pointLight
        castShadow
        position={[-1.42, 2.15, -1.94]}
        intensity={isNight ? 2.1 : 1.35}
        distance={2.8}
        decay={2}
        color="#FFD699"
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight
        position={[-0.38, 2.18, -1.94]}
        intensity={isNight ? 2.2 : 1.35}
        distance={3.1}
        decay={2}
        color="#FFD89E"
      />

      {/* Cyber Neon Accent */}
      {theme.hasNeonStrip && (
        <pointLight
          position={[0, 2.2, -1.2]}
          intensity={1.0}
          distance={4.8}
          decay={2}
          color="#56D8FF"
        />
      )}

      <ContactShadows
        position={[-0.08, -0.225, -0.08]}
        opacity={isNight ? 0.36 : 0.45}
        scale={10}
        blur={2.1}
        far={2.2}
        color="#362C24"
      />
    </group>
  );
};
