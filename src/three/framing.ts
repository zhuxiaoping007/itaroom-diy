import { PerspectiveCamera, Vector3 } from 'three';
import { GOLDEN_CAM_POS, GOLDEN_CAM_TARGET } from '../constants/roomConfig';
import { clamp, transformPoint, units } from './layout';
import type { CameraShot, Decor } from '../types/room';

const corners: Vector3[] = [];
for (const x of [-2.48, 2.3])
  for (const z of [-2.48, 2.3]) {
    corners.push(new Vector3(x, -0.235, z));
    if (x < 0 || z < 0) corners.push(new Vector3(x, 2.68, z));
  }
export function frameRoom(cam: PerspectiveCamera, aspect: number, right = 0) {
  cam.aspect = aspect;
  cam.clearViewOffset();
  cam.zoom = 1;
  cam.position.set(...GOLDEN_CAM_POS);
  const target = new Vector3(...GOLDEN_CAM_TARGET);
  cam.lookAt(target);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  const points = corners.map((p) => p.clone().project(cam));
  // Recenter vertically by moving both target and camera, retaining orbit geometry.
  const range = points.map((p) => p.y);
  const shift =
    (Math.max(...range) + Math.min(...range)) *
    0.5 *
    cam.position.distanceTo(target) *
    Math.tan((cam.fov * Math.PI) / 360);
  const by = new Vector3(0, shift, 0).applyQuaternion(cam.quaternion);
  target.add(by);
  cam.position.add(by);
  cam.updateMatrixWorld();
  const bounds = corners.map((p) => p.clone().project(cam));
  const rx = Math.max(...bounds.map((p) => Math.abs(p.x)));
  const ry = Math.max(...bounds.map((p) => Math.abs(p.y)));
  const offset = clamp(right, 0, 0.28);
  cam.zoom = Math.min((0.92 - 2 * offset) / rx, 0.88 / ry);
  if (offset)
    cam.setViewOffset(aspect * 10000, 10000, -offset * aspect * 10000, 0, aspect * 10000, 10000);
  cam.updateProjectionMatrix();
  return target;
}

export function frameZone(
  cam: PerspectiveCamera,
  shot: Exclude<CameraShot, 'home'>,
  decor: Decor,
  point?: Vector3,
) {
  const u = units[shot];
  const angle = decor.furniture?.[shot]?.angle ?? 0;
  const target =
    point ??
    new Vector3(
      ...transformPoint([u.x, shot === 'bed' ? 0.9 : shot === 'desk' ? 1.26 : 1.42, u.z], shot, decor),
    );
  const dir =
    shot === 'desk' ? new Vector3(1, 0.33, 0.32) : new Vector3(0.23, shot === 'bed' ? 0.58 : 0.22, 1);
  dir.applyAxisAngle(new Vector3(0, 1, 0), angle);
  const distance = point ? 2.45 : 5.8;
  cam.position.copy(target).addScaledVector(dir.normalize(), distance);
  cam.zoom = point ? Math.min(1.55, cam.aspect * 1.65) : Math.min(1.09, cam.aspect * 1.1);
  cam.lookAt(target);
  cam.updateProjectionMatrix();
  return target;
}
