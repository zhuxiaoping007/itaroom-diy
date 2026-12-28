import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GoodsAsset, PlacedGoodsItem, PlacementSurface } from '../../types/room';
import { PHYSICAL_GOODS_HEIGHT_M } from '../../constants/roomConfig';
import { loadDataUrlTexture } from '../../three/proceduralTextures';
import { createSquarePillowGeometries, getOpaqueCushionTextureSet } from '../../three/pillowBuilder';
import { createHoloOverlayMaterial } from '../../three/holoShader';
import { QuicksandBlock3D } from '../../three/quicksandPhysics';
import { TinBadge3D } from '../../three/TinBadge3D';
import { pickSurface } from '../../three/placement';
import { Layout } from './FurnitureUnit';
import { renderedItem } from '../../three/layout';
import { Figure3D } from '../../three/Figure3D';

interface PlacedGoods3DProps {
  item: PlacedGoodsItem;
  asset: GoodsAsset;
  isSelected: boolean;
  isPlayMode?: boolean;
  onSelect: (id: string | null) => void;
  onInspect?: (item: PlacedGoodsItem) => void;
  onUpdate: (id: string, patch: Partial<PlacedGoodsItem>) => void;
  onDragStateChange: (dragging: boolean) => void;
}

function getSurfaceRotation(surface: PlacementSurface): [number, number, number] {
  switch (surface) {
    case 'wall-left':
      return [0, Math.PI / 2, 0];
    case 'wall-right':
      return [0, -Math.PI / 2, 0];
    case 'wall-back':
    case 'horizontal':
    default:
      return [0, 0, 0];
  }
}

export const PlacedGoods3D: React.FC<PlacedGoods3DProps> = ({
  item,
  asset,
  isSelected,
  isPlayMode = false,
  onSelect,
  onInspect,
  onUpdate,
  onDragStateChange,
}) => {
  const { scene, gl, camera } = useThree();
  const context = useContext(Layout);
  const { decor, editingFurniture } = context;
  const layout = useRef(context);
  layout.current = context;
  const transformed = renderedItem(item, decor);
  const [, setTexTick] = useState(0);
  const [hovered, setHovered] = useState(false);
  const draggingRef = useRef(false);
  const pointerDownInfoRef = useRef<{
    x: number;
    y: number;
    pointer: number;
    moved: boolean;
  } | null>(null);

  const texture = useMemo(() => {
    if (asset.type === 'cushion' || asset.type === 'quicksand' || asset.type === 'figure') {
      return null;
    }
    return loadDataUrlTexture(asset.imageDataUrl, () => setTexTick((n) => n + 1));
  }, [asset.type, asset.imageDataUrl]);

  const cushionTex = useMemo(() => {
    if (asset.type !== 'cushion') return null;
    return getOpaqueCushionTextureSet(asset, () => setTexTick((n) => n + 1));
  }, [asset]);

  useEffect(() => {
    if (texture) texture.needsUpdate = true;
  }, [texture]);

  // Holo / foil live shader for holocard, foilcard, and holo badges
  const holoMat = useMemo(() => {
    if (asset.type === 'card' && asset.cardSubType === 'holocard') {
      return createHoloOverlayMaterial(asset.holoPattern ?? 'rainbow');
    }
    if (asset.type === 'card' && asset.cardSubType === 'foilcard') {
      return createHoloOverlayMaterial('foil', asset.foilTint ?? 'gold');
    }
    if (asset.type === 'badge' && (asset.badgeFinish === 'holo' || asset.badgeFinish === 'glitter')) {
      return createHoloOverlayMaterial(asset.badgeFinish === 'holo' ? 'rainbow' : 'starlight');
    }
    return null;
  }, [asset.type, asset.cardSubType, asset.holoPattern, asset.foilTint, asset.badgeFinish]);

  useEffect(() => {
    return () => {
      holoMat?.dispose();
    };
  }, [holoMat]);

  useFrame((state) => {
    if (holoMat) {
      holoMat.uniforms.uTime.value = state.clock.elapsedTime;
      holoMat.uniforms.uTilt.value.set(
        Math.sin(state.clock.elapsedTime * 0.7) * 0.18,
        Math.cos(state.clock.elapsedTime * 0.5) * 0.14,
      );
      holoMat.uniforms.uIntensity.value = hovered ? 0.95 : 0.58;
    }
  });

  // Strictly normalized physical metric dimensions (1 unit = 1m)
  const baseH = PHYSICAL_GOODS_HEIGHT_M[asset.type] * item.scale;
  const rawAspect = asset.width / Math.max(1, asset.height);
  const aspect = Math.max(0.35, Math.min(2.5, rawAspect));
  const height = baseH;
  const width = asset.type === 'cushion' ? 0.42 * item.scale : baseH * aspect;

  const pillowGeos = useMemo(() => {
    if (asset.type !== 'cushion') return null;
    return createSquarePillowGeometries(0.42 * item.scale, 0.42 * item.scale, 0.19 * item.scale);
  }, [asset.type, item.scale]);

  useEffect(() => {
    return () => {
      if (pillowGeos) {
        pillowGeos.topGeo.dispose();
        pillowGeos.bottomGeo.dispose();
        pillowGeos.seamGeo.dispose();
      }
    };
  }, [pillowGeos]);

  const baseRot = getSurfaceRotation(item.surface);
  const flipScaleX = item.flipX ? -1 : 1;

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0 || editingFurniture || draggingRef.current) return;
    e.stopPropagation();

    if (isPlayMode) {
      onInspect?.(item);
      return;
    }

    pointerDownInfoRef.current = {
      x: e.nativeEvent.clientX,
      y: e.nativeEvent.clientY,
      pointer: e.pointerId,
      moved: false,
    };
    gl.domElement.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    document.body.style.cursor = 'grabbing';
    onDragStateChange(true);
  };

  useEffect(() => {
    if (isPlayMode || editingFurniture) return;
    const handleWindowMove = (ev: PointerEvent) => {
      if (!draggingRef.current || pointerDownInfoRef.current?.pointer !== ev.pointerId) return;
      const down = pointerDownInfoRef.current;
      if (down && !down.moved) {
        const dist = Math.hypot(ev.clientX - down.x, ev.clientY - down.y);
        if (dist <= 4) return;
        down.moved = true;
      }
      const rect = gl.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1,
      );
      const { placedItems, assetMap } = layout.current;
      if (!placedItems || !assetMap) return;
      const hit = pickSurface(scene, camera, ndc, decor, asset, placedItems, assetMap, item);
      if (hit) onUpdate(item.id, hit);
    };

    const handleWindowUp = (ev: PointerEvent) => {
      if (!draggingRef.current || pointerDownInfoRef.current?.pointer !== ev.pointerId) return;
      draggingRef.current = false;
      pointerDownInfoRef.current = null;
      document.body.style.cursor = '';
      onDragStateChange(false);

      onSelect(item.id);
    };

    const handleWindowCancel = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      pointerDownInfoRef.current = null;
      document.body.style.cursor = '';
      onDragStateChange(false);
    };

    window.addEventListener('pointermove', handleWindowMove);
    window.addEventListener('pointerup', handleWindowUp);
    window.addEventListener('pointercancel', handleWindowCancel);
    window.addEventListener('blur', handleWindowCancel);
    return () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
      window.removeEventListener('pointercancel', handleWindowCancel);
      window.removeEventListener('blur', handleWindowCancel);
      handleWindowCancel();
    };
  }, [
    gl,
    camera,
    asset,
    decor,
    editingFurniture,
    item.rotation,
    item.tilt,
    isPlayMode,
    scene,
    item.id,
    item.scale,
    asset.type,
    onSelect,
    onUpdate,
    onDragStateChange,
  ]);

  const renderMeshByType = () => {
    if (asset.type === 'poster' && texture) {
      const yLift = item.surface === 'horizontal' ? height / 2 : 0;
      return (
        <group position={[0, yLift, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[width, height, 0.008]} />
            <meshStandardMaterial color="#F7F4EE" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0, 0.005]}>
            <planeGeometry args={[width, height]} />
            <meshStandardMaterial
              map={texture}
              transparent
              alphaTest={0.05}
              side={THREE.DoubleSide}
              roughness={0.62}
            />
          </mesh>
        </group>
      );
    }

    if (asset.type === 'badge' && texture) {
      const radius = height / 2;
      const yLift = item.surface === 'horizontal' ? radius : 0;
      return (
        <group position={[0, yLift, 0]}>
          <TinBadge3D
            radius={radius}
            thickness={Math.max(0.012, radius * 0.16)}
            frontTexture={texture}
            holoMat={holoMat}
            detailed={false}
          />
        </group>
      );
    }

    if (asset.type === 'stand' && texture) {
      const yLift = item.surface === 'horizontal' ? height / 2 : 0;
      return (
        <group position={[0, yLift, 0]}>
          {item.surface === 'horizontal' && (
            <mesh castShadow receiveShadow position={[0, -height / 2 + 0.003, 0]} scale={[1, 1, 0.66]}>
              <cylinderGeometry args={[0.06 * item.scale, 0.064 * item.scale, 0.006 * item.scale, 28]} />
              <meshPhysicalMaterial
                color="#DEF3FF"
                transparent
                opacity={0.76}
                roughness={0.12}
                clearcoat={1}
              />
            </mesh>
          )}
          <mesh castShadow>
            <planeGeometry args={[width, height]} />
            <meshPhysicalMaterial
              map={texture}
              transparent
              alphaTest={0.08}
              side={THREE.DoubleSide}
              roughness={0.14}
              clearcoat={0.9}
            />
          </mesh>
        </group>
      );
    }

    if (asset.type === 'keychain' && texture) {
      const yLift = item.surface === 'horizontal' ? height / 2 : 0;
      return (
        <group position={[0, yLift, 0]}>
          <mesh castShadow position={[0, height * 0.42, 0]}>
            <torusGeometry args={[width * 0.14, 0.004, 10, 24]} />
            <meshStandardMaterial color="#D0D7E2" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh castShadow>
            <planeGeometry args={[width, height]} />
            <meshPhysicalMaterial
              map={texture}
              transparent
              alphaTest={0.08}
              side={THREE.DoubleSide}
              roughness={0.14}
              clearcoat={0.95}
            />
          </mesh>
        </group>
      );
    }

    if (asset.type === 'quicksand') {
      const blockW = 0.105 * item.scale;
      const blockH = 0.15 * item.scale;
      const blockD = 0.0075 * item.scale;
      const yLift = item.surface === 'horizontal' ? blockH / 2 : 0;
      return (
        <group position={[0, yLift, 0]}>
          <QuicksandBlock3D asset={asset} width={blockW} height={blockH} depth={blockD} mode="room" />
        </group>
      );
    }

    if (asset.type === 'card' && texture) {
      const isClear = asset.cardSubType === 'clearcard';
      const isMatte = asset.cardSubType === 'photocard' && asset.cardPaperFinish === 'matte';
      const yLift = item.surface === 'horizontal' ? height / 2 : 0;
      return (
        <group position={[0, yLift, 0]}>
          {/* Mini Clear Acrylic Card Easel when placed on desk/shelf */}
          {item.surface === 'horizontal' && (
            <mesh position={[0, -height / 2 + 0.005, -0.008]}>
              <boxGeometry args={[width * 0.72, 0.01, 0.034 * item.scale]} />
              <meshPhysicalMaterial
                color="#E5F5FF"
                transparent
                opacity={0.72}
                roughness={0.1}
                clearcoat={1}
              />
            </mesh>
          )}
          <group rotation={item.surface === 'horizontal' ? [-0.14, 0, 0] : [0, 0, 0]}>
            {!isClear && (
              <mesh castShadow receiveShadow>
                <boxGeometry args={[width, height, 0.0025]} />
                <meshStandardMaterial color="#FAF8F4" roughness={0.65} />
              </mesh>
            )}
            <mesh position={[0, 0, 0.0018]} castShadow={isClear}>
              <planeGeometry args={[width, height]} />
              <meshPhysicalMaterial
                map={texture}
                transparent
                opacity={1}
                alphaTest={isClear ? 0.02 : 0.05}
                side={THREE.DoubleSide}
                roughness={isMatte ? 0.78 : 0.18}
                clearcoat={isMatte ? 0 : 0.85}
              />
            </mesh>
            {holoMat && (
              <mesh position={[0, 0, 0.0026]} material={holoMat}>
                <planeGeometry args={[width, height]} />
              </mesh>
            )}
          </group>
        </group>
      );
    }

    if (asset.type === 'figure') {
      return <Figure3D asset={asset} targetHeight={height} detailed={false} />;
    }

    // 'cushion' - Watertight 3D Square Pillow
    if (pillowGeos && cushionTex) {
      const d = 0.42 * item.scale;
      const halfThick = 0.095 * item.scale;
      const tilt = item.surface === 'horizontal' ? (item.tilt ?? 0.34) : 0;
      const yLift =
        item.surface === 'horizontal'
          ? (d / 2) * Math.sin(Math.abs(tilt)) + halfThick * Math.cos(Math.abs(tilt)) * 0.61
          : 0;
      const pitchRot = item.surface === 'horizontal' ? tilt : Math.PI / 2;

      return (
        <group position={[0, yLift, 0]} rotation={[pitchRot, 0, 0]}>
          <mesh castShadow receiveShadow geometry={pillowGeos.topGeo}>
            <meshStandardMaterial
              map={cushionTex.frontMap}
              bumpMap={cushionTex.bumpMap}
              bumpScale={0.004}
              roughness={0.88}
              metalness={0}
              transparent={false}
              opacity={1}
              side={THREE.FrontSide}
            />
          </mesh>
          <mesh castShadow receiveShadow geometry={pillowGeos.bottomGeo}>
            <meshStandardMaterial
              color={cushionTex.backColor}
              bumpMap={cushionTex.bumpMap}
              bumpScale={0.004}
              roughness={0.92}
              metalness={0}
              transparent={false}
              opacity={1}
              side={THREE.FrontSide}
            />
          </mesh>
          <mesh castShadow receiveShadow geometry={pillowGeos.seamGeo}>
            <meshStandardMaterial
              color="#EFEAE0"
              roughness={0.9}
              metalness={0}
              transparent={false}
              opacity={1}
            />
          </mesh>
        </group>
      );
    }

    return null;
  };

  return (
    <group
      position={transformed.position}
      rotation={baseRot}
      userData={{ isPlacedGoods: true }}
      onPointerDown={handlePointerDown}
      onClick={(e) => {
        e.stopPropagation();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = isPlayMode ? 'pointer' : 'grab';
      }}
      onPointerOut={() => {
        setHovered(false);
        if (!draggingRef.current) {
          document.body.style.cursor = '';
        }
      }}
    >
      <group
        rotation={item.surface === 'horizontal' ? [0, transformed.rotation, 0] : [0, 0, item.rotation]}
        scale={[flipScaleX, 1, 1]}
      >
        {renderMeshByType()}
      </group>

      {(isSelected || (isPlayMode && hovered)) && (
        <mesh
          userData={{ isEditorUi: true }}
          position={[
            0,
            item.surface === 'horizontal'
              ? asset.type === 'cushion' || asset.type === 'figure'
                ? 0.012
                : height * 0.45
              : 0,
            0.018,
          ]}
          rotation={item.surface === 'horizontal' ? [-Math.PI / 2, 0, 0] : [0, 0, 0]}
        >
          <ringGeometry args={[Math.max(width, height) * 0.56, Math.max(width, height) * 0.62, 32]} />
          <meshBasicMaterial
            color={isPlayMode ? '#FFD4E6' : '#F45D91'}
            transparent
            opacity={isPlayMode ? 0.9 : 1}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
};
