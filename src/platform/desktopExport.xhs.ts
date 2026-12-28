import { InteractiveWallpaperPayload } from '../types/room';

export async function exportInteractiveWallpaperHtml(
  _payload: InteractiveWallpaperPayload
): Promise<void> {
  // Disabled in Xiaohongshu minitool container (§2.6 / §4.2)
}

export function downloadPngDataUrl(_dataUrl: string, _filename: string): void {
  // Disabled in Xiaohongshu minitool container (§4.2)
}
