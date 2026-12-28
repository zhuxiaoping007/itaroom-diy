import { useState } from 'react';
import { FolderOpen, Save, Trash2 } from 'lucide-react';
import type { useRoomStore } from '../../hooks/useRoomStore';
import { Dialog } from './Dialog';

type SlotAction = 'save' | 'load' | 'delete';

export function RoomSlots({
  store,
  onClose,
  onLoaded,
  onToast,
}: {
  store: ReturnType<typeof useRoomStore>;
  onClose: () => void;
  onLoaded: () => void;
  onToast: (message: string) => void;
}) {
  const [request, setRequest] = useState<{ index: number; action: SlotAction } | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const name = request && store.slotNames[request.index];
  const cancel = () => {
    setRequest(null);
    setError('');
  };
  const submit = async () => {
    if (!request || busy) return;
    const { index, action } = request;
    setBusy(true);
    setError('');
    try {
      const ok = await (action === 'save'
        ? store.saveSlot(index, draft.trim())
        : action === 'load'
          ? store.loadSlot(index)
          : store.deleteSlot(index));
      if (!ok) {
        setError('操作失败，请检查本机存储空间后重试。');
        return;
      }
      if (action === 'load') onLoaded();
      onToast(
        action === 'load'
          ? '已载入「' + name + '」'
          : action === 'save'
            ? '已保存「' + draft.trim() + '」'
            : '已删除「' + name + '」'
      );
      onClose();
    } catch {
      setError('操作失败，请重试。');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog title={request ? '存档 ' + (request.index + 1) : '房间存档'} onClose={onClose} busy={busy}>
      {!request ? (
        <>
          <p>每份存档都包含房间和谷子盒，保存在当前设备。</p>
          {store.slotNames.map((slot, index) => (
            <div key={index} className="studio-slot">
              <small>{index + 1}</small>
              <strong className="min-w-0 flex-1 truncate" title={slot}>
                {slot || '空存档'}
              </strong>
              <button
                onClick={() => {
                  setDraft(slot || '我的房间 ' + (index + 1));
                  setRequest({ index, action: 'save' });
                }}
              >
                <Save />
                {slot ? '覆盖' : '保存'}
              </button>
              {slot && (
                <>
                  <button onClick={() => setRequest({ index, action: 'load' })}>
                    <FolderOpen />
                    载入
                  </button>
                  <button
                    className="text-red-700"
                    aria-label={'删除存档 ' + (index + 1)}
                    onClick={() => setRequest({ index, action: 'delete' })}
                  >
                    <Trash2 />
                  </button>
                </>
              )}
            </div>
          ))}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          {request.action === 'save' ? (
            <>
              <label>
                存档名称
                <input
                  autoFocus
                  maxLength={24}
                  value={draft}
                  disabled={busy}
                  onChange={(e) => setDraft(e.target.value)}
                />
              </label>
              <p>
                {name
                  ? '将用当前房间和谷子盒覆盖「' + name + '」，原存档无法找回。'
                  : '保存当前房间和谷子盒。'}
              </p>
            </>
          ) : request.action === 'load' ? (
            <p>载入「{name}」将替换当前房间和谷子盒。可以撤销。</p>
          ) : (
            <p>删除「{name}」后无法找回。当前房间和谷子盒会保留。</p>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="studio-dialog-actions">
            <button type="button" disabled={busy} onClick={cancel}>
              返回
            </button>
            <button
              type="submit"
              className={request.action === 'delete' ? 'studio-danger' : 'studio-primary'}
              disabled={busy || (request.action === 'save' && !draft.trim())}
            >
              {busy
                ? '处理中…'
                : request.action === 'save'
                  ? name
                    ? '确认覆盖'
                    : '确认保存'
                  : request.action === 'load'
                    ? '确认载入'
                    : '确认删除'}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
