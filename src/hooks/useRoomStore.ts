import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AtmosphereMode,
  BeddingConfig,
  GoodsAsset,
  OutdoorSceneId,
  PlacedGoodsItem,
  PlacementSurface,
  RoomStyleId,
} from '../types/room';
import { DEFAULT_BEDDING } from '../constants/roomConfig';
import { getDefaultMonitorWallpaper } from '../constants/defaultSamples';
import { ANIME_ART } from '../constants/animeAssets';
import { buildDefaultAnimeRoom } from '../constants/defaultAnimeRoom';
import {
  clearAllStorageSafe,
  clearRoomOnlySafe,
  loadGoodsBoxSafe,
  loadRoomStateSafe,
  saveGoodsBoxSafe,
  saveRoomStateSafe,
} from '../utils/storage';

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function getDefaultLightboxImages(): [string, string] {
  return [
    ANIME_ART.frierenKv.dataUrl,
    ANIME_ART.oshinokoKv.dataUrl,
  ];
}

/**
 * Computes a guaranteed-visible, physically grounded safe spawn point inside the 4.5m x 4.5m L-shaped diorama:
 * - badge / keychain: on the left-wall wooden pegboard (X = -2.21, Y ~ 1.48..1.64, Z ~ -0.82)
 * - poster: above the pegboard on the left wall or on the right bed wall
 * - stand: inside the illuminated corner display showcase cubbies or on the desk
 * - cushion: propped on top of the right-half single bed (X ~ 1.34, Y = 0.54, Z ~ -1.32)
 */
function getDefaultPlacement(
  asset: GoodsAsset,
  indexOffset: number,
  existingItems: PlacedGoodsItem[] = []
): {
  position: [number, number, number];
  surface: PlacementSurface;
  rotation?: number;
  tilt?: number;
} {
  const jitter = ((indexOffset % 5) - 2) * 0.1;

  switch (asset.type) {
    case 'figure': {
      // Prime illuminated corner showcase shelves & desk right spots (horizontal ground)
      const figureSpots: Array<{ pos: [number, number, number]; rot: number }> = [
        { pos: [-1.41, 1.196, -2.02], rot: 0.18 },
        { pos: [-1.41, 1.636, -2.02], rot: -0.15 },
        { pos: [-0.39, 2.036, -2.02], rot: 0.12 },
        { pos: [-1.58, 1.196, -2.02], rot: 0.28 },
        { pos: [-1.24, 1.636, -2.02], rot: -0.22 },
        { pos: [-1.8, 0.742, 0.12], rot: 0.82 },
        { pos: [-1.41, 2.076, -2.02], rot: 0.1 },
        { pos: [-0.58, 2.036, -2.02], rot: 0.24 },
        { pos: [-0.18, 2.036, -2.02], rot: -0.18 },
        { pos: [-1.76, 0.742, -1.42], rot: 0.68 },
      ];
      for (const spot of figureSpots) {
        const occupied = existingItems.some(
          (it) =>
            Math.hypot(it.position[0] - spot.pos[0], it.position[2] - spot.pos[2]) < 0.16 &&
            Math.abs(it.position[1] - spot.pos[1]) < 0.16
        );
        if (!occupied) {
          return {
            position: spot.pos,
            surface: 'horizontal',
            rotation: spot.rot,
          };
        }
      }
      const fallback = figureSpots[indexOffset % figureSpots.length];
      return {
        position: [fallback.pos[0] + jitter * 0.4, fallback.pos[1], fallback.pos[2]],
        surface: 'horizontal',
        rotation: fallback.rot,
      };
    }
    case 'cushion':
      return {
        position: [1.34 + jitter * 0.45, 0.54, -1.32 + jitter * 0.55],
        surface: 'horizontal',
        rotation: 0.16,
        tilt: 0.34,
      };
    case 'stand':
      // Alternates between illuminated left corner showcase shelf (Y=1.20) & desk display shelf
      if (indexOffset % 2 === 0) {
        return {
          position: [-1.4 + jitter * 0.6, 1.19, -2.01],
          surface: 'horizontal',
        };
      }
      return {
        position: [-1.84, 0.745, -0.3 + jitter * 0.8],
        surface: 'horizontal',
      };
    case 'poster': {
      const onLeft = Boolean(asset.defaultSkewY && asset.defaultSkewY !== 0);
      if (onLeft) {
        return {
          position: [-2.23, 2.34, -0.82 + jitter * 1.4],
          surface: 'wall-left',
        };
      }
      return {
        position: [1.34 + jitter * 1.2, 1.16, -2.235],
        surface: 'wall-back',
      };
    }
    case 'badge':
      return {
        position: [-2.21, 1.56 + jitter * 0.4, -0.82 + jitter * 1.1],
        surface: 'wall-left',
      };
    case 'keychain':
      return {
        position: [-2.21, 1.45 + jitter * 0.3, -0.52 + jitter * 1.0],
        surface: 'wall-left',
      };
    case 'quicksand':
      return {
        position: [-1.74 + jitter * 0.35, 0.745, -0.34 + jitter * 0.75],
        surface: 'horizontal',
        rotation: 0.25,
      };
    case 'card':
      return {
        position: [-2.21, 1.62 + jitter * 0.35, -0.45 + jitter * 0.9],
        surface: 'wall-left',
      };
  }
}

export function useRoomStore() {
  const [isHydrated, setIsHydrated] = useState(false);
  const [atmosphere, setAtmosphere] = useState<AtmosphereMode>('afternoon');
  const [roomStyle, setRoomStyle] = useState<RoomStyleId>('wood');
  const [outdoorScene, setOutdoorScene] = useState<OutdoorSceneId>('city');
  const [allow360Orbit, setAllow360Orbit] = useState(false);
  const [monitorWallpaper, setMonitorWallpaper] = useState<string>(() =>
    getDefaultMonitorWallpaper()
  );
  const [bedding, setBeddingState] = useState<BeddingConfig>(() => ({ ...DEFAULT_BEDDING }));
  const [lightboxImages, setLightboxImages] = useState<[string, string]>(() =>
    getDefaultLightboxImages()
  );
  const [goodsBox, setGoodsBox] = useState<GoodsAsset[]>([]);
  const [placedItems, setPlacedItems] = useState<PlacedGoodsItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const canPersistRef = useRef(false);

  useEffect(() => {
    let active = true;
    const applyDemoRoom = async (persistAllowed: boolean) => {
      try {
        const demo = await buildDefaultAnimeRoom();
        if (!active) return;
        setGoodsBox(demo.goodsBox);
        setPlacedItems(demo.roomState.placedItems);
        setAtmosphere(demo.roomState.atmosphere);
        setRoomStyle(demo.roomState.roomStyle);
        setOutdoorScene(demo.roomState.outdoorScene);
        setMonitorWallpaper(demo.roomState.monitorWallpaper);
        setBeddingState(demo.roomState.bedding);
        setLightboxImages(demo.roomState.lightboxImages);
        setSelectedItemId(null);
      } catch (err) {
        console.warn('Failed to build default anime room:', err);
      } finally {
        if (active) {
          canPersistRef.current = persistAllowed;
          setIsHydrated(true);
        }
      }
    };

    Promise.all([loadGoodsBoxSafe(), loadRoomStateSafe()]).then(
      ([boxRes, roomRes]) => {
        if (!active) return;

        if (boxRes.status === 'error' || roomRes.status === 'error') {
          // Do not overwrite unread/corrupt storage automatically (§3.7)
          canPersistRef.current = false;
          setStorageNotice(
            boxRes.message || roomRes.message || '读取历史存档失败，已保留当前状态'
          );
          void applyDemoRoom(false);
          return;
        }

        const isUnavailable =
          boxRes.status === 'unavailable' ||
          boxRes.status === 'version_too_low' ||
          roomRes.status === 'unavailable' ||
          roomRes.status === 'version_too_low';

        if (isUnavailable) {
          canPersistRef.current = false;
          setStorageNotice(boxRes.message || roomRes.message || null);
          void applyDemoRoom(false);
          return;
        }

        const hasSavedBox = Boolean(boxRes.data && boxRes.data.length > 0);
        const savedRoom = roomRes.data;
        const hasSavedPlaced = Boolean(
          savedRoom &&
            Array.isArray(savedRoom.placedItems) &&
            savedRoom.placedItems.length > 0
        );

        // Fresh visit or empty room -> seed curated Japanese anime ita-room!
        if (!hasSavedBox && !hasSavedPlaced && !savedRoom) {
          void applyDemoRoom(true);
          return;
        }

        canPersistRef.current = true;
        if (hasSavedBox) {
          setGoodsBox(boxRes.data!);
        }
        if (savedRoom) {
          if (savedRoom.atmosphere) setAtmosphere(savedRoom.atmosphere);
          if (savedRoom.roomStyle) setRoomStyle(savedRoom.roomStyle);
          if (savedRoom.outdoorScene) setOutdoorScene(savedRoom.outdoorScene);
          if (savedRoom.monitorWallpaper)
            setMonitorWallpaper(savedRoom.monitorWallpaper);
          if (savedRoom.bedding)
            setBeddingState({ ...DEFAULT_BEDDING, ...savedRoom.bedding });
          if (
            Array.isArray(savedRoom.lightboxImages) &&
            savedRoom.lightboxImages.length === 2
          ) {
            setLightboxImages([
              savedRoom.lightboxImages[0],
              savedRoom.lightboxImages[1],
            ]);
          }
          if (Array.isArray(savedRoom.placedItems)) {
            setPlacedItems(savedRoom.placedItems);
          }
        }
        setIsHydrated(true);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const boxSaveTimer = useRef<number | null>(null);
  useEffect(() => {
    if (!isHydrated || !canPersistRef.current) return;
    if (boxSaveTimer.current) window.clearTimeout(boxSaveTimer.current);
    boxSaveTimer.current = window.setTimeout(() => {
      saveGoodsBoxSafe(goodsBox).then((res) => {
        if (!res.ok && res.message) {
          setStorageNotice(res.message);
        }
      });
    }, 320);
    return () => {
      if (boxSaveTimer.current) window.clearTimeout(boxSaveTimer.current);
    };
  }, [goodsBox, isHydrated]);

  const roomSaveTimer = useRef<number | null>(null);
  useEffect(() => {
    if (!isHydrated || !canPersistRef.current) return;
    if (roomSaveTimer.current) window.clearTimeout(roomSaveTimer.current);
    roomSaveTimer.current = window.setTimeout(() => {
      saveRoomStateSafe({
        placedItems,
        atmosphere,
        roomStyle,
        outdoorScene,
        monitorWallpaper,
        bedding,
        lightboxImages,
      }).then((res) => {
        if (!res.ok && res.message) {
          setStorageNotice(res.message);
        }
      });
    }, 320);
    return () => {
      if (roomSaveTimer.current) window.clearTimeout(roomSaveTimer.current);
    };
  }, [
    placedItems,
    atmosphere,
    roomStyle,
    outdoorScene,
    monitorWallpaper,
    bedding,
    lightboxImages,
    isHydrated,
  ]);

  const assetMap = useMemo(() => {
    return new Map(goodsBox.map((a) => [a.id, a]));
  }, [goodsBox]);

  const setBedding = useCallback((patch: Partial<BeddingConfig>) => {
    setBeddingState((prev) => ({ ...prev, ...patch }));
  }, []);

  const setLightboxImage = useCallback((index: 0 | 1, url: string) => {
    setLightboxImages((prev) => {
      const next: [string, string] = [prev[0], prev[1]];
      next[index] = url;
      return next;
    });
  }, []);

  const addGoodsAsset = useCallback((asset: Omit<GoodsAsset, 'id' | 'createdAt'>) => {
    const newAsset: GoodsAsset = {
      ...asset,
      id: createId('asset'),
      createdAt: Date.now(),
    };
    setGoodsBox((prev) => [newAsset, ...prev]);
    return newAsset;
  }, []);

  const deleteGoodsAsset = useCallback((assetId: string) => {
    setGoodsBox((prev) => prev.filter((a) => a.id !== assetId));
    setPlacedItems((prev) => prev.filter((item) => item.assetId !== assetId));
    setSelectedItemId(null);
  }, []);

  const placeGoodsInRoom = useCallback(
    (
      asset: GoodsAsset,
      placement?: {
        position: [number, number, number];
        surface: PlacementSurface;
        rotation?: number;
        tilt?: number;
      }
    ) => {
      let createdId = '';
      setPlacedItems((prev) => {
        const target = placement ?? getDefaultPlacement(asset, prev.length, prev);
        const newItem: PlacedGoodsItem = {
          id: createId('item3d'),
          assetId: asset.id,
          position: target.position,
          surface: target.surface,
          scale: 1,
          rotation: target.rotation ?? 0,
          flipX: false,
          tilt: target.tilt ?? (asset.type === 'cushion' ? 0.34 : undefined),
        };
        createdId = newItem.id;
        return [...prev, newItem];
      });
      if (createdId) {
        setSelectedItemId(createdId);
      }
    },
    []
  );

  const updatePlacedItem = useCallback(
    (id: string, patch: Partial<PlacedGoodsItem>) => {
      setPlacedItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
    },
    []
  );

  const removePlacedItem = useCallback((id: string) => {
    setPlacedItems((prev) => prev.filter((item) => item.id !== id));
    setSelectedItemId((cur) => (cur === id ? null : cur));
  }, []);

  const duplicatePlacedItem = useCallback((id: string) => {
    let nextId = '';
    setPlacedItems((prev) => {
      const target = prev.find((it) => it.id === id);
      if (!target) return prev;
      const offset: [number, number, number] =
        target.surface === 'wall-left'
          ? [0, -0.06, 0.14]
          : target.surface === 'wall-right' || target.surface === 'wall-back'
            ? [0.14, -0.06, 0]
            : [0.14, 0, 0.14];
      const copy: PlacedGoodsItem = {
        ...target,
        id: createId('item3d'),
        position: [
          target.position[0] + offset[0],
          target.position[1] + offset[1],
          target.position[2] + offset[2],
        ],
      };
      nextId = copy.id;
      return [...prev, copy];
    });
    if (nextId) {
      setSelectedItemId(nextId);
    }
  }, []);

  const scalePlacedItem = useCallback((id: string, delta: number) => {
    setPlacedItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? {
              ...it,
              scale: Math.max(0.3, Math.min(3.0, +(it.scale + delta).toFixed(2))),
            }
          : it
      )
    );
  }, []);

  const rotatePlacedItem = useCallback((id: string, deltaRad: number) => {
    setPlacedItems((prev) =>
      prev.map((it) =>
        it.id === id ? { ...it, rotation: it.rotation + deltaRad } : it
      )
    );
  }, []);

  const cyclePlacedSurface = useCallback((id: string) => {
    const order: PlacementSurface[] = ['horizontal', 'wall-left', 'wall-right'];
    setPlacedItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const nextSurface = order[(order.indexOf(it.surface) + 1) % order.length];
        return { ...it, surface: nextSurface };
      })
    );
  }, []);

  const toggleFlipX = useCallback((id: string) => {
    setPlacedItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, flipX: !it.flipX } : it))
    );
  }, []);

  const toggleCushionTilt = useCallback((id: string) => {
    setPlacedItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const cur = it.tilt ?? 0.34;
        return { ...it, tilt: cur > 0.05 ? 0 : 0.34 };
      })
    );
  }, []);

  const resetRoomOnly = useCallback(async () => {
    if (canPersistRef.current) {
      await clearRoomOnlySafe();
    }
    setPlacedItems([]);
    setAtmosphere('afternoon');
    setRoomStyle('wood');
    setOutdoorScene('city');
    setMonitorWallpaper(getDefaultMonitorWallpaper());
    setBeddingState({ ...DEFAULT_BEDDING });
    setLightboxImages(getDefaultLightboxImages());
    setSelectedItemId(null);
  }, []);

  const resetAll = useCallback(async () => {
    if (canPersistRef.current) {
      await clearAllStorageSafe();
    }
    setGoodsBox([]);
    setPlacedItems([]);
    setAtmosphere('afternoon');
    setRoomStyle('wood');
    setOutdoorScene('city');
    setMonitorWallpaper(getDefaultMonitorWallpaper());
    setBeddingState({ ...DEFAULT_BEDDING });
    setLightboxImages(getDefaultLightboxImages());
    setSelectedItemId(null);
  }, []);

  const restoreAnimeDemoRoom = useCallback(async () => {
    const demo = await buildDefaultAnimeRoom();
    setGoodsBox(demo.goodsBox);
    setPlacedItems(demo.roomState.placedItems);
    setAtmosphere(demo.roomState.atmosphere);
    setRoomStyle(demo.roomState.roomStyle);
    setOutdoorScene(demo.roomState.outdoorScene);
    setMonitorWallpaper(demo.roomState.monitorWallpaper);
    setBeddingState(demo.roomState.bedding);
    setLightboxImages(demo.roomState.lightboxImages);
    setSelectedItemId(null);
  }, []);

  return {
    isHydrated,
    storageNotice,
    dismissStorageNotice: () => setStorageNotice(null),
    atmosphere,
    setAtmosphere,
    roomStyle,
    setRoomStyle,
    outdoorScene,
    setOutdoorScene,
    allow360Orbit,
    setAllow360Orbit,
    monitorWallpaper,
    setMonitorWallpaper,
    bedding,
    setBedding,
    lightboxImages,
    setLightboxImage,
    goodsBox,
    assetMap,
    placedItems,
    selectedItemId,
    setSelectedItemId,
    addGoodsAsset,
    deleteGoodsAsset,
    placeGoodsInRoom,
    updatePlacedItem,
    removePlacedItem,
    duplicatePlacedItem,
    scalePlacedItem,
    rotatePlacedItem,
    cyclePlacedSurface,
    toggleFlipX,
    toggleCushionTilt,
    resetRoomOnly,
    resetAll,
    restoreAnimeDemoRoom,
  };
}
