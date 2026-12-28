import { useState } from 'react';
import { MoonStar, House, LayoutGrid, Trash2 } from 'lucide-react';
import { Dialog } from '../Studio/Dialog';

interface ConfirmResetModalProps {
  isOpen: boolean;
  onRestoreDemoRoom?: (harbor?: boolean) => Promise<void>;
  onResetRoomOnly: () => Promise<void>;
  onResetAll: () => Promise<void>;
  onClose: () => void;
}

export function ConfirmResetModal({
  isOpen,
  onRestoreDemoRoom,
  onResetRoomOnly,
  onResetAll,
  onClose,
}: ConfirmResetModalProps) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!isOpen) return null;
  const close = () => {
    setConfirm(false);
    setError('');
    onClose();
  };
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
      close();
    } catch {
      setError('重置失败，请重试。');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog title={confirm ? '确定清空全部数据？' : '重新布置房间'} onClose={close} busy={busy}>
      {confirm ? (
        <>
          <p>当前房间、谷子盒、三个存档和撤销记录都会被清空。此操作无法撤销。</p>
          <div className="studio-dialog-actions">
            <button disabled={busy} onClick={() => setConfirm(false)}>
              返回
            </button>
            <button disabled={busy} className="studio-danger" onClick={() => run(onResetAll)}>
              确认清空全部数据
            </button>
          </div>
        </>
      ) : (
        <div className="studio-reset-options">
          <button aria-label="从空房开始" disabled={busy} onClick={() => run(onResetRoomOnly)}>
            <House />
            <span>
              从空房开始<small>清除摆件并恢复默认装修，保留谷子盒和存档。</small>
            </span>
          </button>
          {onRestoreDemoRoom && (
            <button
              aria-label="月湾猫舍"
              disabled={busy}
              onClick={() => run(() => onRestoreDemoRoom(true))}
            >
              <MoonStar />
              <span>
                月湾猫舍<small>海边的原木房，换上整套星月小猫收藏。</small>
              </span>
            </button>
          )}
          {onRestoreDemoRoom && (
            <button aria-label="恢复示例房间" disabled={busy} onClick={() => run(onRestoreDemoRoom)}>
              <LayoutGrid />
              <span>
                日漫混搭<small>换回原版示例陈列，保留自制谷子和存档。</small>
              </span>
            </button>
          )}
          <button
            aria-label="清空全部数据"
            className="text-red-700"
            disabled={busy}
            onClick={() => setConfirm(true)}
          >
            <Trash2 />
            <span>
              清空全部数据<small>包括房间、谷子盒、三个存档和撤销记录。</small>
            </span>
          </button>
        </div>
      )}
      {busy && <p role="status">正在重置…</p>}
      {error && <p role="alert">{error}</p>}
    </Dialog>
  );
}
