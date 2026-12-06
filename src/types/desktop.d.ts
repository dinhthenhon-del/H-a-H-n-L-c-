export interface DesktopSaveResponse {
  ok: boolean;
  file?: string;
  error?: string;
}

export interface HoaHonLucDesktopBridge {
  isDesktop: boolean;
  platform: string;
  toggleFullscreen: () => Promise<boolean>;
  getFullscreen: () => Promise<boolean>;
  quitGame: () => Promise<void>;
  openSavesFolder: () => Promise<string>;
  saveProgress: (payload: unknown) => Promise<DesktopSaveResponse>;
  loadProgress: () => Promise<Record<string, unknown> | null>;
}

declare global {
  interface Window {
    hoaHonLucDesktop?: HoaHonLucDesktopBridge;
  }
}

export {};
