import React from 'react';
import { AlertTriangle, LayoutGrid, RotateCcw, Trash2, X } from 'lucide-react';

interface ConfirmResetModalProps {
  isOpen: boolean;
  onRestoreDemoRoom?: () => void;
  onResetRoomOnly: () => void;
  onResetAll: () => void;
  onClose: () => void;
}

export const ConfirmResetModal: React.FC<ConfirmResetModalProps> = ({
  isOpen,
  onRestoreDemoRoom,
  onResetRoomOnly,
  onResetAll,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#ECECEF] bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#DC2626]">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-semibold text-[#18181B]">清空或重置</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#71717A] transition hover:bg-[#F1F2F6] hover:text-[#18181B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-[#71717A]">
          请选择要重置的范围：
        </p>

        <div className="mt-3.5 space-y-2">
          {onRestoreDemoRoom && (
            <button
              type="button"
              onClick={() => {
                onRestoreDemoRoom();
                onClose();
              }}
              className="flex w-full items-center gap-3 rounded-xl border border-[#ECECEF] bg-[#F8F8FA] p-3 text-left transition hover:border-[#18181B] hover:bg-white"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#18181B] text-white">
                <LayoutGrid className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#18181B]">
                  恢复精选日漫痛房装潢
                </p>
                <p className="text-[11px] text-[#71717A]">
                  重新摆放全套日漫海报、徽章、流麻、立牌、手办与抱枕
                </p>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onResetRoomOnly();
              onClose();
            }}
            className="flex w-full items-center gap-3 rounded-xl border border-[#ECECEF] bg-[#F8F8FA] p-3 text-left transition hover:border-[#A1A1AA] hover:bg-white"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#18181B] border border-[#ECECEF]">
              <RotateCcw className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#18181B]">
                仅重置房间摆放
              </p>
              <p className="text-[11px] text-[#71717A]">
                保留谷子盒中的所有素材
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onResetAll();
              onClose();
            }}
            className="flex w-full items-center gap-3 rounded-xl border border-[#ECECEF] bg-[#F8F8FA] p-3 text-left transition hover:border-[#FCA5A5] hover:bg-[#FEF2F2]"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#DC2626] border border-[#ECECEF]">
              <Trash2 className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#DC2626]">
                彻底清空全部数据
              </p>
              <p className="text-[11px] text-[#71717A]">
                清空房间与谷子盒本地缓存
              </p>
            </div>
          </button>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-1.5 text-xs font-medium text-[#18181B] transition hover:bg-[#F4F4F6]"
          >
            取消
          </button>
        </div>
      </div>
    </div>
  );
};
