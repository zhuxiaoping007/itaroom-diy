import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();
const glbTemplateCache = new Map<string, THREE.Group>();

function decodeBase64DataUrl(dataUrl: string): ArrayBuffer {
  const commaIdx = dataUrl.indexOf(',');
  const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binStr = atob(b64);
  const len = binStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function loadGlbTemplate(dataUrl: string): Promise<THREE.Group | null> {
  const cached = glbTemplateCache.get(dataUrl);
  if (cached) {
    glbTemplateCache.delete(dataUrl);
    glbTemplateCache.set(dataUrl, cached);
    return cached;
  }

  const buffer = decodeBase64DataUrl(dataUrl);
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    gltfLoader.parse(buffer, '', resolve, reject);
  });

  const wrapper = new THREE.Group();
  const model = gltf.scene;
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const normScale = 1.0 / Math.max(size.y, 1e-4);
  model.scale.multiplyScalar(normScale);
  model.position.set(-center.x * normScale, -box.min.y * normScale, -center.z * normScale);
  model.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  wrapper.add(model);

  if (glbTemplateCache.size >= 12) {
    const oldestKey = glbTemplateCache.keys().next().value;
    if (oldestKey) glbTemplateCache.delete(oldestKey);
  }
  glbTemplateCache.set(dataUrl, wrapper);
  return wrapper;
}
