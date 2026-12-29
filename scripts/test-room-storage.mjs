// node --test scripts/test-room-storage.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    contents: `
    export { createRoomEditor } from './src/hooks/useRoomStore';
    export * from './src/platform/storage.xhs';
  `,
    resolveDir: process.cwd(),
  },
  alias: { '@platform/storage': './src/platform/storage.xhs.ts' },
  bundle: true,
  write: false,
  format: 'esm',
  loader: { '.jpg': 'dataurl', '.png': 'dataurl' },
  plugins: [
    {
      name: 'demo-without-canvas',
      setup(ctx) {
        ctx.onLoad({ filter: /defaultAnimeRoom\.ts$/ }, () => ({
          contents: `export async function buildDefaultAnimeRoom() {
          return { goodsBox: [{ id: 'demo-badge', type: 'badge', width: 50, height: 50,
            imageDataUrl: 'bundled', createdAt: 1 }], roomState: { placedItems: [] } };
        }`,
        }));
      },
    },
  ],
});
const { createRoomEditor, loadArchiveSafe, saveArchiveSafe } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);
const root = 'itaroom_archive_v1';
const badge = { type: 'badge', imageDataUrl: 'custom', width: 50, height: 50, name: '手作' };
function bridge() {
  const db = new Map();
  const api = {
    async getStorage({ key }) {
      return { data: db.get(key) ?? null };
    },
    async setStorage({ key, data }) {
      assert.ok(Buffer.byteLength(data) < 1000000);
      if (api.reject?.(key)) throw Error('quota');
      db.set(key, data);
      return { errMsg: 'setStorage:ok' };
    },
    async removeStorage({ key }) {
      db.delete(key);
      return {};
    },
  };
  globalThis.window = {
    xhs: { launchOptions: { miniToolEnv: { buildVersion: 9460000 } }, miniTool: api },
  };
  return { db, api };
}
async function room() {
  const editor = createRoomEditor(() => {});
  await editor.hydrate(() => true);
  return editor;
}

test('multi-part bedding and GLB survive initial save, overwrite failure, and reload', async () => {
  const { db, api } = bridge();
  assert.equal((await loadArchiveSafe()).status, 'empty');
  const image = 'data:image/webp;base64,' + 'x'.repeat(1600000);
  const current = {
    goodsBox: [{ ...badge, id: 'custom', imageDataUrl: image, figureGlbDataUrl: 'A'.repeat(1100000) }],
    room: { bedding: { duvetImageUrl: image, pillowImageUrl: image }, lightboxImages: [image, image] },
  };
  const archive = { current, slots: [{ ...current, name: '房间' }, null, null] };
  assert.equal((await saveArchiveSafe(archive)).ok, true);
  assert.equal(JSON.parse(db.get(root)).media.length, 2);
  const before = new Map(db);
  for (const fail of [(key) => key !== root, (key) => key === root]) {
    api.reject = fail;
    const changed = { ...current, room: { monitorWallpaper: 'B'.repeat(1200000) } };
    assert.equal((await saveArchiveSafe({ ...archive, current: changed })).ok, false);
    assert.deepEqual([...db.keys()], [...before.keys()]);
    assert.equal(db.get(root), before.get(root));
    assert.deepEqual((await loadArchiveSafe()).data, archive);
  }
  api.reject = undefined;
  await Promise.all(
    ['pink', 'blue'].map((wall) =>
      saveArchiveSafe({
        ...archive,
        current: { ...current, room: { decor: { wall } } },
      }),
    ),
  );
  assert.equal((await loadArchiveSafe()).data.current.room.decor.wall, 'blue');
  db.delete(JSON.parse(db.get(root)).media[0][0]);
  assert.equal((await loadArchiveSafe()).status, 'error');
});

test('legacy migration, snapshot isolation, reset and demo restoration', async () => {
  const { db } = bridge();
  db.set('itaroom_goods_index_v1', '["asset-1"]');
  db.set('itaroom_goods_item_asset-1', JSON.stringify({ ...badge, id: 'asset-1' }));
  db.set('itaroom_room_state_v1', JSON.stringify({ atmosphere: 'night' }));
  const model = await room();
  const actions = model.view();
  assert.equal(actions.atmosphere, 'night');
  actions.setDecor({ wall: '#aabbcc' });
  actions.placeGoodsInRoom(actions.goodsBox[0]);
  const first = actions.saveSlot(0, '初始');
  actions.deleteGoodsAsset('asset-1');
  assert.deepEqual(await Promise.all([first, actions.saveSlot(1, '空房')]), [true, true]);
  await model.flush();
  const reloaded = await room();
  const view = reloaded.view;
  assert.deepEqual(view().slotNames, ['初始', '空房', '']);
  assert.equal(view().goodsBox.length, 0);
  assert.equal(await view().loadSlot(0), true);
  assert.equal(view().goodsBox[0].imageDataUrl, 'custom');
  assert.equal(view().placedItems.length, 1);
  assert.equal(view().decor.wall, '#aabbcc');
  view().undo();
  assert.equal(view().goodsBox.length, 0);
  view().redo();
  await view().restoreAnimeDemoRoom();
  assert.deepEqual(
    view().goodsBox.map((a) => a.id),
    ['asset-1', 'demo-badge'],
  );
  await view().resetRoomOnly();
  assert.equal(view().goodsBox.length, 2);
  assert.equal(await view().deleteSlot(1), true);
  const final = await room();
  assert.deepEqual(final.view().slotNames, ['初始', '', '']);
  assert.equal(final.view().goodsBox[1].imageDataUrl, 'bundled');
  await final.view().resetAll();
  assert.equal(final.view().canUndo, false);
  assert.deepEqual((await room()).view().slotNames, ['', '', '']);
  assert.deepEqual((await room()).view().goodsBox, []);
});

test('edit grouping, new selection, shelf changes, batch capacity and spacing', async () => {
  bridge();
  const model = await room();
  const view = model.view;
  assert.deepEqual(view().goodsBox, []);
  assert.deepEqual(view().placedItems, []);
  const asset = view().addGoodsAsset(badge);
  view().placeGoodsInRoom(asset);
  const id = view().selectedItemId;
  assert.ok(id);
  const old = view().placedItems[0];
  view().beginEdit();
  view().updatePlacedItem(id, { position: [-2.2, 1.67, -0.34] });
  view().updatePlacedItem(id, { position: [-2.2, 1.7, -0.42] });
  view().endEdit();
  view().undo();
  assert.deepEqual(view().placedItems, [old]);
  view().redo();
  assert.equal(view().placedItems[0].position[1], 1.7);
  view().duplicatePlacedItem(id);
  assert.notEqual(view().selectedItemId, id);
  assert.equal(view().cyclePlacedSurface(id), true);
  assert.equal(view().placedItems[0].surface, 'wall-back');
  assert.equal(view().placedItems[0].position[2], -2.235);
  assert.equal(view().clearShelf(id), 1);
  view().undo();
  assert.equal(view().placedItems.length, 2);
  await view().resetRoomOnly();
  assert.equal(view().placeBatch(Array(4).fill(asset)), 4);
  const ids = view().placedItems.map((item) => item.id);
  for (const mode of ['row', 'column', 'grid']) {
    assert.equal(view().arrangeItems(ids, mode), true);
    const positions = view().placedItems.map((i) => i.position);
    assert.equal(
      new Set(positions.map((p) => p[1])).size,
      mode === 'row' ? 1 : mode === 'column' ? 4 : 2,
    );
    assert.equal(
      new Set(positions.map((p) => p[2])).size,
      mode === 'row' ? 4 : mode === 'column' ? 1 : 2,
    );
  }
  const count = view().placeBatch(Array(120).fill(asset));
  assert.ok(count > 0 && count < 120);
  for (const [index, a] of view().placedItems.entries()) {
    for (const b of view().placedItems.slice(index + 1)) {
      if (a.surface === b.surface)
        assert.ok(Math.hypot(...a.position.map((x, i) => x - b.position[i])) > 0.15);
    }
  }
  await model.flush();
  await view().resetRoomOnly();
  for (const x of [1, 1.4])
    view().placeGoodsInRoom(asset, { position: [x, 0.005, 1], surface: 'horizontal' });
  assert.equal(
    view().arrangeItems(
      view().placedItems.map((i) => i.id),
      'row',
    ),
    true,
  );
  assert.ok(view().placedItems.every((i) => i.shelf === 'floor'));
  await model.flush();
});

test('missing legacy asset or unreadable metadata suspends autosave', async () => {
  for (const [key, text] of [
    ['itaroom_goods_index_v1', '["missing"]'],
    [root, '{'],
  ]) {
    const { db } = bridge();
    db.set(key, text);
    const editor = await room();
    assert.ok(editor.view().storageNotice);
    editor.view().setRoomStyle('modern');
    await editor.flush();
    assert.equal(await editor.view().saveSlot(0, '试存'), false);
    assert.equal(await editor.view().resetAll(), false);
    assert.deepEqual([...db], [[key, text]]);
  }
});

test('failed reset keeps all slots, silent truncation does not publish a broken snapshot', async () => {
  const { api, db } = bridge();
  const editor = await room();
  const view = editor.view;
  view().setDecor({ furniture: { desk: { x: 0.3, z: 1, angle: 0.4 } }, floor: '#123456' });
  await Promise.all([0, 1, 2].map((i) => view().saveSlot(i, '槽' + i)));
  await editor.flush();
  api.reject = (key) => key === root;
  assert.equal(await view().resetAll(), false);
  assert.deepEqual(view().slotNames, ['槽0', '槽1', '槽2']);
  const before = db.get(root);
  api.reject = undefined;
  const write = api.setStorage;
  api.setStorage = ({ key, data }) => write({ key, data: key !== root ? data.slice(0, -1) : data });
  view().setBedding({ duvetImageUrl: 'a'.repeat(1100000) });
  assert.equal(await editor.flush(), false);
  assert.equal(db.get(root), before);
  const reloaded = await room();
  assert.deepEqual(reloaded.view().decor, view().decor);
  assert.deepEqual(reloaded.view().slotNames, ['槽0', '槽1', '槽2']);
});

test('a silently truncated manifest can recover the previous room and accept another save', async () => {
  const { api } = bridge();
  const editor = await room();
  editor.view().setDecor({ wall: '#486874' });
  assert.equal(await editor.flush(), true);
  const write = api.setStorage;
  api.setStorage = ({ key, data }) => write({ key, data: key === root ? data.slice(0, -1) : data });
  editor.view().setDecor({ wall: '#559966' });
  assert.equal(await editor.flush(), false);
  const recovered = await room();
  assert.equal(recovered.view().decor.wall, '#486874');
  api.setStorage = write;
  recovered.view().setDecor({ wall: '#337777' });
  assert.equal(await recovered.flush(), true);
  assert.equal((await room()).view().decor.wall, '#337777');
});
