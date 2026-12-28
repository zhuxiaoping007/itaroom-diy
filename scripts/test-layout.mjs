import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    contents: `
    export { PerspectiveCamera, Vector3, Vector2, BoxGeometry, Mesh, Group } from 'three';
    export * from './src/three/framing';
    export * from './src/three/layout';
    export * from './src/three/placement';
    export { CAM_FOV } from './src/constants/roomConfig';
  `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'esm',
});
const {
  PerspectiveCamera,
  Vector3,
  Vector2,
  BoxGeometry,
  Mesh,
  Group,
  frameRoom,
  units,
  moveFurniture,
  transformPoint,
  shelfId,
  identifyAnchor,
  renderedItem,
  pickSurface,
  CAM_FOV,
} = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

test('all seven rotated furniture units stay inside walls and invert to the original item coordinates', () => {
  for (const [id, u] of Object.entries(units))
    for (const angle of [0, Math.PI / 12, Math.PI / 2, -Math.PI * 0.75, Math.PI]) {
      const decor = moveFurniture({}, id, { x: 12, z: -12, angle });
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          const p = [u.x + (x * u.w) / 2, 0.7, u.z + (z * u.d) / 2];
          const pos = transformPoint(p, id, decor);
          assert.ok(Math.max(Math.abs(pos[0]), Math.abs(pos[2])) <= 2.250001);
          transformPoint(pos, id, decor, true).forEach((v, i) => close(v, p[i]));
        }
    }
});
test('legacy placements distinguish walls, pegboard, shelves, bed and free-standing goods', () => {
  const item = (position, surface = 'horizontal') => ({ position, surface, rotation: 0.2 });
  assert.equal(identifyAnchor(item([-1.94, 0.923, -1.6])), 'desk');
  assert.equal(identifyAnchor(item([1.14, 0.51, -1.34])), 'bed');
  assert.equal(shelfId(item([-2.2, 1.9, -1.3], 'wall-left')), 'pegboard');
  assert.equal(shelfId(item([-2.235, 2.38, -0.82], 'wall-left')), 'wall-left');
  assert.equal(shelfId(item([-1.45, 0.757, -2.1])), 'cabinet:76:left');
  assert.equal(shelfId(item([-0.9, 0.756, -2.1])), 'cabinet:76:right');
  const old = item([-0.6, 0.5, 1.55]);
  assert.equal(renderedItem(old, moveFurniture({}, 'bed', { x: -1 })), old);
  const moved = renderedItem(
    item([-1.25, 2.076, -2]),
    moveFurniture({}, 'cabinet', { z: 1, angle: Math.PI / 2 }),
  );
  close(moved.rotation, 0.2 + Math.PI / 2);
  close(moved.position[2], -0.55);
});
test('all corners fit landscape, portrait, sidebar and phone wallpaper views', () => {
  const camera = new PerspectiveCamera(CAM_FOV, 1, 0.08, 60);
  for (const aspect of [16 / 9, 3 / 4, 9 / 16, 390 / 745, 1084 / 844, 2.2])
    for (const right of [0, 0.18, 0.28]) {
      frameRoom(camera, aspect, right);
      for (const x of [-2.48, 2.3])
        for (const z of [-2.48, 2.3])
          for (const y of [-0.235, 2.68]) {
            if (x > 0 && z > 0 && y > 0) continue;
            const p = new Vector3(x, y, z).project(camera);
            assert.ok(Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.91, `clipped ${aspect}, ${right}`);
          }
    }
});
test('raycast snaps to shelf bounds, avoids occupied spots and follows a rotated cabinet', () => {
  const decor = moveFurniture({}, 'cabinet', { z: 1, angle: Math.PI / 2 });
  const scene = new Group(),
    unit = new Group(),
    u = units.cabinet;
  unit.userData.unit = 'cabinet';
  unit.position.set(u.x, 0, u.z + 1);
  unit.rotation.y = Math.PI / 2;
  scene.add(unit);
  const shelf = new Mesh(new BoxGeometry(0.7, 0.028, 0.39));
  shelf.position.set(-0.65, 1.18, 0);
  shelf.userData.surfaceType = 'horizontal';
  unit.add(shelf);
  scene.updateMatrixWorld(true);
  const asset = { id: 'a', type: 'badge', width: 100, height: 100 },
    assets = new Map([['a', asset]]);
  function ray(x, items = []) {
    const p = new Vector3(...transformPoint([x, 1.194, u.z], 'cabinet', decor));
    const cam = new PerspectiveCamera(29, 1, 0.08, 60);
    cam.position.copy(p).add(new Vector3(0.1, 2, 0));
    cam.lookAt(p);
    cam.updateMatrixWorld();
    return pickSurface(scene, cam, new Vector2(), decor, asset, items, assets);
  }
  const a = ray(-1.756);
  assert.equal(a.shelf, 'cabinet:120:left');
  close(a.position[0], -1.678);
  const b = ray(-1.756, [{ ...a, id: '1', assetId: 'a', scale: 1, rotation: 0 }]);
  assert.ok(
    Math.abs(a.position[2] - b.position[2]) > 0.05 || Math.abs(a.position[0] - b.position[0]) > 0.15,
  );
});
