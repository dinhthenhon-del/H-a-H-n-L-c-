import React, { useEffect, useRef, useState } from 'react';
import { ElementType } from '../types/game';
import savedLayoutsData from '../data/savedLayouts.json';

interface CharacterSpriteProps {
  id: string;
  name: string;
  element: ElementType;
  themeColor: string;
  accentColor: string;
  weaponLabel?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'stage';
  isDead?: boolean;
  facingLeft?: boolean;
  showFrameLabel?: boolean;
  variant?: 'portrait' | 'card' | 'stage' | 'head' | 'cutout';
  className?: string;
  disableCardFrame?: boolean;
  disableVideo?: boolean;
}

export const ELEMENT_BADGE_CONFIG: Record<
  ElementType,
  { bg: string; border: string; text: string; icon: string; color: string }
> = {
  Kim: {
    bg: 'bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700',
    border: 'border-yellow-200',
    text: 'text-amber-950',
    icon: '⚔️',
    color: '#f59e0b',
  },
  Mộc: {
    bg: 'bg-gradient-to-br from-emerald-400 via-green-600 to-teal-900',
    border: 'border-emerald-200',
    text: 'text-emerald-50',
    icon: '🌿',
    color: '#10b981',
  },
  Thủy: {
    bg: 'bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-900',
    border: 'border-sky-200',
    text: 'text-sky-50',
    icon: '🌊',
    color: '#0ea5e9',
  },
  Hỏa: {
    bg: 'bg-gradient-to-br from-orange-400 via-red-600 to-rose-950',
    border: 'border-orange-200',
    text: 'text-orange-50',
    icon: '🔥',
    color: '#ef4444',
  },
  Thổ: {
    bg: 'bg-gradient-to-br from-amber-600 via-yellow-800 to-stone-900',
    border: 'border-amber-300',
    text: 'text-amber-100',
    icon: '⛰️',
    color: '#b45309',
  },
};

export type VideoKeyMode = 'white' | 'black' | 'green' | 'none';

export interface CustomVideoConfig {
  retainerId: string;
  videoUrl: string;
  fileName: string;
  keyMode: VideoKeyMode;
  skipStartSeconds: number;
}

// IndexedDB + In-Memory Reactive Store for User-Uploaded Character Videos
const IDB_NAME = 'cung_dinh_custom_videos_db_v1';
const IDB_STORE = 'character_videos';
const customVideoCache: Record<string, CustomVideoConfig> = {};
const videoFirstFrameCache: Record<string, ImageData> = {};
let idbInitialized = false;

function openVideoDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'retainerId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function initCustomVideosFromDB(): Promise<void> {
  if (idbInitialized) return;
  idbInitialized = true;
  try {
    const db = await openVideoDB();
    const tx = db.transaction(IDB_STORE, 'readonly');
    const store = tx.objectStore(IDB_STORE);
    const req = store.getAll();
    req.onsuccess = () => {
      const rows = req.result || [];
      rows.forEach((row: {
        retainerId: string;
        blob: Blob;
        fileName: string;
        keyMode: VideoKeyMode;
        skipStartSeconds?: number;
      }) => {
        if (row && row.retainerId && row.blob) {
          customVideoCache[row.retainerId] = {
            retainerId: row.retainerId,
            videoUrl: URL.createObjectURL(row.blob),
            fileName: row.fileName || 'custom-video.mp4',
            keyMode: row.keyMode || 'white',
            skipStartSeconds: typeof row.skipStartSeconds === 'number' ? row.skipStartSeconds : 0.2,
          };
        }
      });
      window.dispatchEvent(new CustomEvent('cung-dinh-custom-video-change'));
    };
  } catch {
    // ignore IDB errors in restricted environments
  }
}

// Start loading any previously uploaded videos immediately
if (typeof window !== 'undefined') {
  initCustomVideosFromDB();
}

export function getCustomVideoConfig(retainerId: string): CustomVideoConfig | null {
  return customVideoCache[retainerId] || null;
}

export async function saveCustomCharacterVideo(
  retainerId: string,
  file: File,
  keyMode: VideoKeyMode = 'white',
  skipStartSeconds = 0.2
): Promise<CustomVideoConfig> {
  if (customVideoCache[retainerId]?.videoUrl) {
    URL.revokeObjectURL(customVideoCache[retainerId].videoUrl);
  }
  const videoUrl = URL.createObjectURL(file);
  const config: CustomVideoConfig = {
    retainerId,
    videoUrl,
    fileName: file.name,
    keyMode,
    skipStartSeconds,
  };
  customVideoCache[retainerId] = config;
  window.dispatchEvent(new CustomEvent('cung-dinh-custom-video-change'));

  try {
    const db = await openVideoDB();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put({
      retainerId,
      blob: file,
      fileName: file.name,
      keyMode,
      skipStartSeconds,
    });
  } catch {
    // ignore
  }
  return config;
}

export async function updateCustomVideoMetadata(
  retainerId: string,
  patch: Partial<Pick<CustomVideoConfig, 'keyMode' | 'skipStartSeconds'>>
): Promise<void> {
  const existing = customVideoCache[retainerId];
  if (!existing) return;
  customVideoCache[retainerId] = { ...existing, ...patch };
  window.dispatchEvent(new CustomEvent('cung-dinh-custom-video-change'));

  try {
    const db = await openVideoDB();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const getReq = store.get(retainerId);
    getReq.onsuccess = () => {
      if (getReq.result) {
        store.put({
          ...getReq.result,
          ...patch,
        });
      }
    };
  } catch {
    // ignore
  }
}

export async function removeCustomCharacterVideo(retainerId: string): Promise<void> {
  if (customVideoCache[retainerId]?.videoUrl) {
    URL.revokeObjectURL(customVideoCache[retainerId].videoUrl);
  }
  delete customVideoCache[retainerId];
  window.dispatchEvent(new CustomEvent('cung-dinh-custom-video-change'));

  try {
    const db = await openVideoDB();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(retainerId);
  } catch {
    // ignore
  }
}

export interface CharacterAssetEntry {
  card: string;
  stage: string;
  portrait: string;
  cutout: string;
  head: string;
  fullRef: string;
  cleanStageBg: string;
  videoLoop?: string;
  squadVideoLoop?: string;
  videoKeyMode?: VideoKeyMode;
  skipStartSeconds?: number;
}

export const CHARACTER_ASSET_MAP: Record<string, CharacterAssetEntry> = {
  'main-char': {
    card: '/assets/cropped/card_main_char.png',
    stage: '/assets/cropped/stage_main_char.png',
    portrait: '/assets/cropped/char_main_char.png',
    cutout: '/assets/cropped/cutout_main_char.png',
    head: '/assets/cropped/head_main_char.png',
    fullRef: '/assets/6c551d0a-7e11-4cec-8a1d-ba5d30c40070.png',
    cleanStageBg: '/assets/bg_palace.webp',
  },
  'bui-thi-xuan': {
    card: '/assets/cropped/card_bui_thi_xuan.png',
    stage: '/assets/cropped/stage_bui_thi_xuan.png',
    portrait: '/assets/cropped/char_bui_thi_xuan.png',
    cutout: '/assets/cropped/cutout_bui_thi_xuan.png',
    head: '/assets/cropped/head_bui_thi_xuan.png',
    fullRef: '/assets/60ea2136-278c-47bf-ae60-64fe32c1107f.png',
    cleanStageBg: '/assets/bg_camp.webp',
    videoLoop: '/video/warrior-idle-loop.mp4',
    videoKeyMode: 'white',
  },
  'dinh-bo-linh': {
    card: '/assets/cropped/card_dinh_bo_linh.png',
    stage: '/assets/cropped/stage_dinh_bo_linh.png',
    portrait: '/assets/cropped/char_dinh_bo_linh.png',
    cutout: '/assets/cropped/cutout_dinh_bo_linh.png',
    head: '/assets/cropped/head_dinh_bo_linh.png',
    fullRef: '/assets/0f516b3b-7e6b-47f1-a705-f1d23784d6e8.png',
    cleanStageBg: '/assets/bg_camp.webp',
    videoLoop: '/video/idle-loop.mp4',
    videoKeyMode: 'black',
  },
  'tran-nhan-tong': {
    card: '/assets/cropped/card_tran_nhan_tong.png',
    stage: '/assets/cropped/stage_tran_nhan_tong.png',
    portrait: '/assets/cropped/char_tran_nhan_tong.png',
    cutout: '/assets/cropped/cutout_tran_nhan_tong.png',
    head: '/assets/cropped/head_tran_nhan_tong.png',
    fullRef: '/assets/9821b997-8a68-4085-8dab-f3cb37166192.png',
    cleanStageBg: '/assets/bg_temple.webp',
    videoLoop: '/video/monk-idle-loop.mp4',
    videoKeyMode: 'white',
  },
  'nguyen-du': {
    card: '/assets/cropped/card_nguyen_du.png',
    stage: '/assets/cropped/stage_nguyen_du.png',
    portrait: '/assets/cropped/char_nguyen_du.png',
    cutout: '/assets/cropped/cutout_nguyen_du.png',
    head: '/assets/cropped/head_nguyen_du.png',
    fullRef: '/assets/14e1d5f2-6677-413b-b6c5-1cecc6115423.png',
    cleanStageBg: '/assets/bg_scholar.webp',
    videoLoop: '/video/falling-blossoms.mp4',
    squadVideoLoop: '/video/nguyen-du-squad.mp4',
    videoKeyMode: 'white',
  },
  'ly-cong-uan': {
    card: '/assets/cropped/card_ly_cong_uan.png',
    stage: '/assets/cropped/stage_ly_cong_uan.png',
    portrait: '/assets/cropped/char_ly_cong_uan.png',
    cutout: '/assets/cropped/cutout_ly_cong_uan.png',
    head: '/assets/cropped/head_ly_cong_uan.png',
    fullRef: '/assets/7fe77fc5-1bd0-4a4b-8dd3-fa1035c65efc.png',
    cleanStageBg: '/assets/bg_palace.webp',
    videoLoop: '/video/emperor-dragon-loop.mp4',
    squadVideoLoop: '/video/ly-cong-uan-squad.mp4',
    videoKeyMode: 'green',
  },
  // 6 Tùy Tùng Giả Tưởng Độc Quyền (Chuẩn Phông Xanh Gemini #00FF00)
  'van-da-hanh': {
    card: '/assets/cropped/destiny_kim_nam.png',
    stage: '/assets/cropped/destiny_kim_nam.png',
    portrait: '/assets/cropped/destiny_kim_nam.png',
    cutout: '/assets/cropped/cutout_destiny_kim_nam.png',
    head: '/assets/cropped/head_duong_tam_kha.png',
    fullRef: '/assets/9303ffed-6d8e-4929-bb73-3daf2194d702.png',
    cleanStageBg: '/assets/bg_camp.webp',
    videoKeyMode: 'green',
  },
  'linh-lung-quan-chua': {
    card: '/assets/cropped/destiny_hoa_nu.png',
    stage: '/assets/cropped/destiny_hoa_nu.png',
    portrait: '/assets/cropped/destiny_hoa_nu.png',
    cutout: '/assets/cropped/cutout_destiny_hoa_nu.png',
    head: '/assets/cropped/head_ho_xuan_huong.png',
    fullRef: '/assets/13c08138-ee1a-4aaa-b4e6-1e6c8fdd93c9.png',
    cleanStageBg: '/assets/bg_palace.webp',
    videoKeyMode: 'green',
  },
  'mac-huyen-tu': {
    card: '/assets/cropped/destiny_thuy_nam.png',
    stage: '/assets/cropped/destiny_thuy_nam.png',
    portrait: '/assets/cropped/destiny_thuy_nam.png',
    cutout: '/assets/cropped/cutout_destiny_thuy_nam.png',
    head: '/assets/cropped/head_nguyen_du.png',
    fullRef: '/assets/fa99dbc7-37c4-4ba4-9363-68f5610d541c.png',
    cleanStageBg: '/assets/bg_scholar.webp',
    videoKeyMode: 'green',
  },
  'thanh-moc-tien-quan': {
    card: '/assets/cropped/destiny_moc_nam.png',
    stage: '/assets/cropped/destiny_moc_nam.png',
    portrait: '/assets/cropped/destiny_moc_nam.png',
    cutout: '/assets/cropped/cutout_destiny_moc_nam.png',
    head: '/assets/cropped/head_lan_ong.png',
    fullRef: '/assets/6373b91f-fd60-4e0e-ab5c-e4c93e28f5c8.png',
    cleanStageBg: '/assets/bg_temple.webp',
    videoKeyMode: 'green',
  },
  'viem-lan-chien-tuong': {
    card: '/assets/cropped/destiny_hoa_nam.png',
    stage: '/assets/cropped/destiny_hoa_nam.png',
    portrait: '/assets/cropped/destiny_hoa_nam.png',
    cutout: '/assets/cropped/cutout_destiny_hoa_nam.png',
    head: '/assets/cropped/head_dinh_bo_linh.png',
    fullRef: '/assets/d238cb21-6638-40ae-82bf-63fa2fe850d9.png',
    cleanStageBg: '/assets/bg_camp.webp',
    videoKeyMode: 'green',
  },
  'hoang-thach-quoc-su': {
    card: '/assets/cropped/destiny_tho_nam.png',
    stage: '/assets/cropped/destiny_tho_nam.png',
    portrait: '/assets/cropped/destiny_tho_nam.png',
    cutout: '/assets/cropped/cutout_destiny_tho_nam.png',
    head: '/assets/cropped/head_ly_cong_uan.png',
    fullRef: '/assets/7cab58b2-5c2d-4726-a345-3b356dd357c5.png',
    cleanStageBg: '/assets/bg_palace.webp',
    videoKeyMode: 'green',
  },
  'ba-trieu': {
    card: '/assets/cropped/card_ba_trieu.png',
    stage: '/assets/cropped/stage_ba_trieu.png',
    portrait: '/assets/cropped/char_ba_trieu.png',
    cutout: '/assets/cropped/cutout_ba_trieu.png',
    head: '/assets/cropped/head_ba_trieu.png',
    fullRef: '/assets/Gemini_Generated_Image_mev0kdmev0kdmev0.png',
    cleanStageBg: '/assets/bg_camp.webp',
  },
  'duong-tam-kha': {
    card: '/assets/cropped/card_duong_tam_kha.png',
    stage: '/assets/cropped/stage_duong_tam_kha.png',
    portrait: '/assets/cropped/char_duong_tam_kha.png',
    cutout: '/assets/cropped/cutout_duong_tam_kha.png',
    head: '/assets/cropped/head_duong_tam_kha.png',
    fullRef: '/assets/83435fcd-1b65-4c76-95f1-d55ab8bfa019.png',
    cleanStageBg: '/assets/bg_camp.webp',
  },
  'ho-xuan-huong': {
    card: '/assets/cropped/destiny_hoa_nu.png',
    stage: '/assets/cropped/destiny_hoa_nu.png',
    portrait: '/assets/cropped/destiny_hoa_nu.png',
    cutout: '/assets/cropped/cutout_destiny_hoa_nu.png',
    head: '/assets/cropped/head_ho_xuan_huong.png',
    fullRef: '/assets/13c08138-ee1a-4aaa-b4e6-1e6c8fdd93c9.png',
    cleanStageBg: '/assets/bg_scholar.webp',
  },
  'lan-ong': {
    card: '/assets/cropped/destiny_moc_nam.png',
    stage: '/assets/cropped/destiny_moc_nam.png',
    portrait: '/assets/cropped/destiny_moc_nam.png',
    cutout: '/assets/cropped/cutout_destiny_moc_nam.png',
    head: '/assets/cropped/head_lan_ong.png',
    fullRef: '/assets/6373b91f-fd60-4e0e-ab5c-e4c93e28f5c8.png',
    cleanStageBg: '/assets/bg_scholar.webp',
  },
  'enemy-ky-anh': {
    card: '/assets/cropped/destiny_hoa_nam.png',
    stage: '/assets/cropped/destiny_hoa_nam.png',
    portrait: '/assets/cropped/destiny_hoa_nam.png',
    cutout: '/assets/cropped/cutout_destiny_hoa_nam.png',
    head: '/assets/cropped/head_duong_tam_kha.png',
    fullRef: '/assets/d238cb21-6638-40ae-82bf-63fa2fe850d9.png',
    cleanStageBg: '/assets/bg_camp.webp',
  },
  'enemy-nha-phuong': {
    card: '/assets/cropped/destiny_kim_nam.png',
    stage: '/assets/cropped/destiny_kim_nam.png',
    portrait: '/assets/cropped/destiny_kim_nam.png',
    cutout: '/assets/cropped/cutout_destiny_kim_nam.png',
    head: '/assets/cropped/head_dinh_bo_linh.png',
    fullRef: '/assets/9303ffed-6d8e-4929-bb73-3daf2194d702.png',
    cleanStageBg: '/assets/bg_camp.webp',
    videoLoop: '/video/enemy-dragon-battle.mp4',
    videoKeyMode: 'green',
  },
  'enemy-khanh-ngoc': {
    card: '/assets/cropped/destiny_hoa_nu.png',
    stage: '/assets/cropped/destiny_hoa_nu.png',
    portrait: '/assets/cropped/destiny_hoa_nu.png',
    cutout: '/assets/cropped/cutout_destiny_hoa_nu.png',
    head: '/assets/cropped/head_ho_xuan_huong.png',
    fullRef: '/assets/13c08138-ee1a-4aaa-b4e6-1e6c8fdd93c9.png',
    cleanStageBg: '/assets/bg_scholar.webp',
  },
  'npc-thai-hoa': {
    card: '/assets/cropped/destiny_tho_nam.png',
    stage: '/assets/cropped/destiny_tho_nam.png',
    portrait: '/assets/cropped/destiny_tho_nam.png',
    cutout: '/assets/cropped/cutout_destiny_tho_nam.png',
    head: '/assets/cropped/head_ly_cong_uan.png',
    fullRef: '/assets/7cab58b2-5c2d-4726-a345-3b356dd357c5.png',
    cleanStageBg: '/assets/bg_palace.webp',
  },
  'npc-quoc-tu-giam': {
    card: '/assets/cropped/destiny_thuy_nam.png',
    stage: '/assets/cropped/destiny_thuy_nam.png',
    portrait: '/assets/cropped/destiny_thuy_nam.png',
    cutout: '/assets/cropped/cutout_destiny_thuy_nam.png',
    head: '/assets/cropped/head_nguyen_du.png',
    fullRef: '/assets/fa99dbc7-37c4-4ba4-9363-68f5610d541c.png',
    cleanStageBg: '/assets/bg_scholar.webp',
  },
  'npc-quy-phi': {
    card: '/assets/cropped/destiny_hoa_nu.png',
    stage: '/assets/cropped/destiny_hoa_nu.png',
    portrait: '/assets/cropped/destiny_hoa_nu.png',
    cutout: '/assets/cropped/cutout_destiny_hoa_nu.png',
    head: '/assets/cropped/head_ho_xuan_huong.png',
    fullRef: '/assets/13c08138-ee1a-4aaa-b4e6-1e6c8fdd93c9.png',
    cleanStageBg: '/assets/bg_palace.webp',
  },
};

export function getCharacterAsset(id: string): CharacterAssetEntry {
  let fallbackEntry: CharacterAssetEntry = {
    card: '/assets/cropped/destiny_kim_nam.png',
    stage: '/assets/cropped/destiny_kim_nam.png',
    portrait: '/assets/cropped/destiny_kim_nam.png',
    cutout: '/assets/cropped/cutout_destiny_kim_nam.png',
    head: '/assets/cropped/head_duong_tam_kha.png',
    fullRef: '/assets/9303ffed-6d8e-4929-bb73-3daf2194d702.png',
    cleanStageBg: '/assets/bg_camp.webp',
    videoKeyMode: 'green',
    skipStartSeconds: 0.2,
  };

  if (id.includes('moc')) {
    fallbackEntry = CHARACTER_ASSET_MAP['thanh-moc-tien-quan'];
  } else if (id.includes('thuy')) {
    fallbackEntry = CHARACTER_ASSET_MAP['mac-huyen-tu'];
  } else if (id.includes('hoa-nu') || id.includes('nu')) {
    fallbackEntry = CHARACTER_ASSET_MAP['linh-lung-quan-chua'];
  } else if (id.includes('hoa')) {
    fallbackEntry = CHARACTER_ASSET_MAP['viem-lan-chien-tuong'];
  } else if (id.includes('tho')) {
    fallbackEntry = CHARACTER_ASSET_MAP['hoang-thach-quoc-su'];
  }

  const base: CharacterAssetEntry = CHARACTER_ASSET_MAP[id] || fallbackEntry;
  const savedVideoEntry = (savedLayoutsData as {
    videos?: Record<string, { videoLoop: string; videoKeyMode: VideoKeyMode; skipStartSeconds?: number }>;
  }).videos?.[id];

  const mergedBase: CharacterAssetEntry = savedVideoEntry
    ? {
        ...base,
        videoLoop: savedVideoEntry.videoLoop,
        videoKeyMode: savedVideoEntry.videoKeyMode,
        skipStartSeconds: savedVideoEntry.skipStartSeconds ?? 0.2,
      }
    : base;

  const custom = customVideoCache[id];
  if (custom) {
    return {
      ...mergedBase,
      videoLoop: custom.videoUrl,
      videoKeyMode: custom.keyMode,
      skipStartSeconds: custom.skipStartSeconds,
    };
  }
  return mergedBase;
}

/**
 * Reads all custom video blobs currently stored in IndexedDB so they can be
 * synced permanently to disk (`public/video/custom/` + `src/data/savedLayouts.json`).
 */
export async function getAllCustomVideoBlobsFromDB(): Promise<
  { retainerId: string; blob: Blob; fileName: string; keyMode: VideoKeyMode; skipStartSeconds: number }[]
> {
  try {
    const db = await openVideoDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

/**
 * Real-time HTML5 Canvas Chroma-Key Video Renderer
 * By default skips the first 0.2s of any uploaded/looped video (`skipStartSeconds = 0.2`)
 * and removes white, black, or green backgrounds while preserving interior details.
 */
export const TransparentVideoLoop: React.FC<{
  retainerId?: string;
  videoSrc: string;
  keyMode: VideoKeyMode;
  skipStartSeconds?: number;
  edgeBlendStrength?: number;
  fallbackImg?: string;
  className?: string;
}> = ({
  retainerId = '',
  videoSrc,
  keyMode,
  skipStartSeconds = 0.2,
  edgeBlendStrength = 1.0,
  fallbackImg,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoReady, setVideoReady] = useState<boolean>(() => Boolean(videoFirstFrameCache[videoSrc]));
  const [videoError, setVideoError] = useState<boolean>(false);

  useEffect(() => {
    setVideoError(false);
    const cachedFrame = videoFirstFrameCache[videoSrc];
    let readyFlag = Boolean(cachedFrame);
    setVideoReady(readyFlag);

    // Instantly paint cached chroma-keyed first frame on frame 0 so switching back has 0ms flash
    if (cachedFrame && canvasRef.current) {
      canvasRef.current.width = cachedFrame.width;
      canvasRef.current.height = cachedFrame.height;
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.putImageData(cachedFrame, 0, 0);
      }
    }

    const video = videoRef.current;
    if (!video) return;

    const handleError = () => {
      if (isMounted) setVideoError(true);
    };

    video.src = videoSrc;
    video.muted = true;
    video.loop = false; // Manual loop so the first `skipStartSeconds` (default 0.2s) is always skipped
    video.playsInline = true;
    video.preload = 'auto';
    if (!videoSrc.startsWith('blob:') && !videoSrc.startsWith('data:')) {
      video.crossOrigin = 'anonymous';
    } else {
      video.removeAttribute('crossorigin');
    }
    video.load();

    const isCustomOrBlob =
      videoSrc.startsWith('blob:') ||
      videoSrc.startsWith('data:') ||
      videoSrc.includes('/video/custom/');

    const isWarriorVideo =
      !isCustomOrBlob && videoSrc.includes('warrior-idle-loop');
    const isMonkVideo =
      !isCustomOrBlob && videoSrc.includes('monk-idle-loop');
    const isBlossomsVideo =
      !isCustomOrBlob && videoSrc.includes('falling-blossoms');
    const isEmperorVideo =
      !isCustomOrBlob && videoSrc.includes('emperor-dragon-loop');
    const isDinhVideo =
      !isCustomOrBlob &&
      videoSrc.includes('idle-loop') &&
      !isWarriorVideo &&
      !isMonkVideo;

    // Auto-force 'black' keyMode for Đinh Bộ Lĩnh's default black-background video unless user explicitly selected 'green' or 'none'
    const effectiveKeyMode: VideoKeyMode =
      keyMode === 'green' || keyMode === 'none'
        ? keyMode
        : isDinhVideo
        ? 'black'
        : keyMode;

    // Default 0.2s cut at the start of every video (or 0.65s for Đinh Bộ Lĩnh's fade video)
    const LOOP_START_TIME = isDinhVideo
      ? Math.max(0.65, typeof skipStartSeconds === 'number' ? skipStartSeconds : 0.65)
      : typeof skipStartSeconds === 'number'
      ? skipStartSeconds
      : 0.2;

    let animId = 0;
    let isMounted = true;

    // Exact vertical head-to-feet crop ratios for built-in videos; custom uploaded videos use full [0.0, 1.0]
    const [cropTopRatio, cropBottomRatio] = isWarriorVideo
      ? [0.06, 0.92]
      : isMonkVideo
      ? [0.13, 0.955]
      : isDinhVideo
      ? [0.04, 0.775]
      : isBlossomsVideo
      ? [0.06, 0.91]
      : isEmperorVideo
      ? [0.0, 1.0]
      : [0.0, 1.0];

    let procW = 540;
    let procH = 820;
    let visited = new Uint8Array(procW * procH);
    let queue = new Int32Array(procW * procH);

    const handleLoadedMetadata = () => {
      if (!isMounted) return;
      if (video.duration > LOOP_START_TIME + 0.35) {
        video.currentTime = LOOP_START_TIME;
      }
      video.play().catch(() => {});
    };

    const handleCanPlay = () => {
      if (!isMounted) return;
      if (video.paused) {
        video.play().catch(() => {});
      }
    };

    const handleTimeUpdate = () => {
      if (!isMounted) return;
      if (video.duration && video.currentTime >= video.duration - 0.18) {
        video.currentTime = LOOP_START_TIME;
        video.play().catch(() => {});
      }
    };

    const handleEnded = () => {
      if (!isMounted) return;
      video.currentTime = LOOP_START_TIME;
      video.play().catch(() => {});
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('canplay', handleCanPlay);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('error', handleError);

    const renderFrame = () => {
      if (!isMounted) return;
      const canvas = canvasRef.current;

      // Ensure video keeps playing if browser paused it during tab/character switch
      if (video.readyState >= 2 && video.paused && !video.seeking) {
        video.play().catch(() => {});
      }

      // Keep looping smoothly past the 0.0s - 0.65s transition window
      if (video.duration > 1.2 && video.currentTime >= video.duration - 0.15 && !video.seeking) {
        video.currentTime = LOOP_START_TIME;
      }

      if (canvas && video.readyState >= 2) {
        const vw = video.videoWidth || 540;
        const vh = video.videoHeight || 960;
        const sy = Math.floor(vh * cropTopRatio);
        const sh = Math.max(1, Math.floor(vh * (cropBottomRatio - cropTopRatio)));

        if (vw !== procW || sh !== procH) {
          procW = vw;
          procH = sh;
          visited = new Uint8Array(procW * procH);
          queue = new Int32Array(procW * procH);
        }
        if (canvas.width !== procW || canvas.height !== procH) {
          canvas.width = procW;
          canvas.height = procH;
        }
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.clearRect(0, 0, procW, procH);
          // Draw cropped vertical region so boots/feet align with bottom of canvas
          ctx.drawImage(video, 0, sy, vw, sh, 0, 0, procW, procH);
          const frame = ctx.getImageData(0, 0, procW, procH);
          const d = frame.data;

          visited.fill(0);
          let qHead = 0;
          let qTail = 0;

          // Auto-detect Green Screen / Black Screen / White Screen from the 4 outer corners of the video
          // so even if the user didn't click a mode button, green-screen videos automatically key out green!
          let activeKeyMode: VideoKeyMode = effectiveKeyMode;
          if (effectiveKeyMode !== 'none') {
            const cCoords = [
              4,
              Math.max(0, procW - 5),
              Math.max(0, (procH - 5) * procW + 4),
              Math.max(0, (procH - 5) * procW + (procW - 5)),
            ];
            let greenVotes = 0;
            let blackVotes = 0;
            let whiteVotes = 0;
            for (const cp of cCoords) {
              const cIdx = cp * 4;
              const cr = d[cIdx];
              const cg = d[cIdx + 1];
              const cb = d[cIdx + 2];
              if (cg > 95 && cg - Math.max(cr, cb) > 30) {
                greenVotes++;
              } else if (cr < 42 && cg < 42 && cb < 42) {
                blackVotes++;
              } else if (cr > 205 && cg > 200 && cb > 195) {
                whiteVotes++;
              }
            }
            if (greenVotes >= 2) {
              activeKeyMode = 'green';
            } else if (effectiveKeyMode !== 'green') {
              if (blackVotes >= 3) activeKeyMode = 'black';
              else if (whiteVotes >= 3) activeKeyMode = 'white';
            }
          }

          // Pre-clean the baked upper landscape rectangle ONLY in monk-idle-loop.mp4 (Trần Nhân Tông) when not green-screen
          if (isMonkVideo && activeKeyMode !== 'green') {
            for (let y = 0; y < procH; y++) {
              const vy = cropTopRatio + (y / procH) * (cropBottomRatio - cropTopRatio);
              if (vy > 0.432) break;
              for (let x = 0; x < procW; x++) {
                const vx = x / procW;
                const p = y * procW + x;
                const idx = p * 4;
                const r = d[idx];
                const g = d[idx + 1];
                const b = d[idx + 2];

                const isHeadOrHand =
                  ((vx >= 0.28 && vx <= 0.46 && vy >= 0.14 && vy <= 0.33) ||
                    (vx >= 0.45 && vx <= 0.74 && vy >= 0.30 && vy <= 0.432)) &&
                  r > 110 &&
                  r - b > 20;
                const isYellowRobe =
                  vx >= 0.33 && vx <= 0.69 && vy >= 0.25 && r - b > 26 && r > 90;
                const isWhiteCollar =
                  vx >= 0.215 &&
                  vx <= 0.51 &&
                  vy >= 0.245 &&
                  (vy - 0.245) * 1.45 + (vx - 0.215) > 0.08 &&
                  r > 135 &&
                  g > 135 &&
                  b > 135;
                const isBambooStaff =
                  vx >= 0.65 &&
                  vx <= 0.79 &&
                  vy >= 0.17 &&
                  g >= r - 10 &&
                  g > b + 8 &&
                  r < 175 &&
                  g > 55;

                if (!isHeadOrHand && !isYellowRobe && !isWhiteCollar && !isBambooStaff) {
                  d[idx + 3] = 0;
                  visited[p] = 1;
                }
              }
            }
          }

          const isBgPixel = (p: number): boolean => {
            if (activeKeyMode === 'none') return false;
            const idx = p * 4;
            if (d[idx + 3] === 0) return true;
            const r = d[idx];
            const g = d[idx + 1];
            const b = d[idx + 2];
            if (activeKeyMode === 'white') {
              const maxC = Math.max(r, g, b);
              const minC = Math.min(r, g, b);
              const sat = maxC - minC;
              // Pure/off-white background (#ebebe6..#ffffff), never matching grey rock or clothing shadows
              return r > 205 && g > 202 && b > 196 && sat < 26;
            } else if (activeKeyMode === 'green') {
              // Chroma-key green screen (#00ff00 / bright green / neon green / studio green)
              const maxRB = Math.max(r, b);
              const greenExcess = g - maxRB;
              return (g > 95 && greenExcess > 28) || (g > 140 && g > r * 1.22 && g > b * 1.22);
            } else {
              // Matches black background AND any grey/white border fade
              const isDarkBg = r < 42 && g < 42 && b < 42;
              const isNeutralFadeBg =
                r > 180 && g > 180 && b > 180 && Math.abs(r - g) < 16 && Math.abs(g - b) < 16;
              return isDarkBg || isNeutralFadeBg;
            }
          };

          // Default Global White Background Removal for ALL white-keyed videos (including user-uploaded videos)
          // Eliminates trapped white pockets inside frames, branches, weapons, hair, and calligraphy without leaving remnants
          if (activeKeyMode === 'white' && !isMonkVideo) {
            const globalWhiteCut = Math.round(220 - (Math.max(0.5, edgeBlendStrength) - 1.0) * 18);
            for (let y = 0; y < procH; y++) {
              const vyOrig = cropTopRatio + (y / procH) * (cropBottomRatio - cropTopRatio);
              for (let x = 0; x < procW; x++) {
                const vx = x / procW;
                const p = y * procW + x;
                const idx = p * 4;
                const r = d[idx];
                const g = d[idx + 1];
                const b = d[idx + 2];
                const maxC = Math.max(r, g, b);
                const minC = Math.min(r, g, b);
                const sat = maxC - minC;

                // Protect interior white garments so characters' white clothes/sleeves/swords never turn transparent:
                if (isBlossomsVideo) {
                  // Protect lady's white sleeve ribbon (vx: 0.115..0.385, vyOrig: 0.315..0.525) & Nguyễn Du's trousers/book
                  const inLadyRibbon =
                    vx >= 0.115 && vx <= 0.385 && vyOrig >= 0.315 && vyOrig <= 0.525;
                  const inTrousersOrBook =
                    (vx >= 0.38 && vx <= 0.68 && vyOrig >= 0.54 && vyOrig <= 0.91) ||
                    (vx >= 0.58 && vx <= 0.73 && vyOrig >= 0.31 && vyOrig <= 0.45);
                  if (inLadyRibbon || inTrousersOrBook) continue;
                } else if (isWarriorVideo) {
                  // Protect Bùi Thị Xuân's twin swords & inner white armor skirt
                  if (vx >= 0.27 && vx <= 0.61 && vyOrig >= 0.25 && vyOrig <= 0.88) continue;
                } else if (isEmperorVideo) {
                  // Protect Lý Công Uẩn's inner white collar & robe highlights
                  if (vx >= 0.28 && vx <= 0.72 && vyOrig >= 0.17 && vyOrig <= 0.86) continue;
                } else {
                  // For any custom uploaded video: protect the central character body core (vx: 0.30..0.70, vy: 0.22..0.85)
                  // unless the pixel is pure studio background white (r > 240, g > 240, b > 238, sat < 10)
                  const inBodyCore = vx >= 0.30 && vx <= 0.70 && vyOrig >= 0.22 && vyOrig <= 0.85;
                  if (inBodyCore && !(r > 240 && g > 240 && b > 238 && sat < 10)) {
                    continue;
                  }
                }

                if (r > globalWhiteCut && g > globalWhiteCut - 3 && b > globalWhiteCut - 6 && sat < 22) {
                  d[idx + 3] = 0;
                  visited[p] = 1;
                  queue[qTail++] = p;
                }
              }
            }
          } else if (activeKeyMode === 'green') {
            // Global Chroma-Key Green Screen Removal across the entire frame (including interior pockets between hair/branches/weapons)
            const greenDiffCut = Math.max(18, Math.round(32 - (Math.max(0.5, edgeBlendStrength) - 1.0) * 14));
            for (let y = 0; y < procH; y++) {
              for (let x = 0; x < procW; x++) {
                const p = y * procW + x;
                const idx = p * 4;
                const r = d[idx];
                const g = d[idx + 1];
                const b = d[idx + 2];
                const maxRB = Math.max(r, b);
                const greenExcess = g - maxRB;
                if (
                  (g > 85 && greenExcess > greenDiffCut) ||
                  (g > 130 && g > r * 1.18 && g > b * 1.18)
                ) {
                  d[idx + 3] = 0;
                  visited[p] = 1;
                  queue[qTail++] = p;
                }
              }
            }
          }

          // Seed outer border pixels (top, bottom, left, right)
          for (let x = 0; x < procW; x++) {
            const topP = x;
            if (isBgPixel(topP)) {
              visited[topP] = 1;
              queue[qTail++] = topP;
            }
            const botP = (procH - 1) * procW + x;
            if (isBgPixel(botP)) {
              visited[botP] = 1;
              queue[qTail++] = botP;
            }
          }
          for (let y = 1; y < procH - 1; y++) {
            const leftP = y * procW;
            if (isBgPixel(leftP)) {
              visited[leftP] = 1;
              queue[qTail++] = leftP;
            }
            const rightP = y * procW + (procW - 1);
            if (isBgPixel(rightP)) {
              visited[rightP] = 1;
              queue[qTail++] = rightP;
            }
          }

          // Targeted interior flood-fill seed points for pockets enclosed by frames/branches/ribbons
          const trySeedPoint = (vx: number, vyOrig: number) => {
            if (vyOrig < cropTopRatio || vyOrig > cropBottomRatio) return;
            const x = Math.min(procW - 1, Math.max(0, Math.round(vx * procW)));
            const y = Math.min(
              procH - 1,
              Math.max(
                0,
                Math.round(((vyOrig - cropTopRatio) / (cropBottomRatio - cropTopRatio)) * procH)
              )
            );
            const p = y * procW + x;
            if (!visited[p] && isBgPixel(p)) {
              visited[p] = 1;
              queue[qTail++] = p;
            }
          };

          if (isBlossomsVideo) {
            // Seed inside the black rectangular frame & between plum branches in falling-blossoms.mp4
            // (Never seeds inside the lady's white sleeve ribbon or Nguyễn Du's trousers/book)
            const blossomSeeds: [number, number][] = [
              [0.2, 0.16],
              [0.25, 0.19],
              [0.35, 0.16],
              [0.41, 0.19],
              [0.45, 0.16],
              [0.31, 0.18],
              [0.28, 0.22],
              [0.19, 0.24],
              [0.18, 0.65],
              [0.17, 0.56],
              [0.42, 0.26],
              [0.5, 0.2],
            ];
            for (const [sx, sy] of blossomSeeds) {
              trySeedPoint(sx, sy);
            }
            // Clean white pixels inside the loops of the "Nguyễn Du" calligraphy on the top-right
            for (let y = 0; y < Math.floor(procH * 0.36); y++) {
              for (let x = Math.floor(procW * 0.72); x < procW; x++) {
                const p = y * procW + x;
                if (!visited[p] && isBgPixel(p)) {
                  visited[p] = 1;
                  queue[qTail++] = p;
                }
              }
            }
          } else if (isEmperorVideo) {
            // Clean white pockets inside "Lý Công Uẩn" calligraphy & dragon claws/whiskers
            for (let y = 0; y < Math.floor(procH * 0.35); y++) {
              for (let x = Math.floor(procW * 0.65); x < procW; x++) {
                const p = y * procW + x;
                if (!visited[p] && isBgPixel(p)) {
                  visited[p] = 1;
                  queue[qTail++] = p;
                }
              }
            }
          } else if (isWarriorVideo) {
            // Seed trapped pockets between Bùi Thị Xuân's red ribbons & twin swords
            trySeedPoint(0.38, 0.31);
            trySeedPoint(0.32, 0.36);
            trySeedPoint(0.28, 0.56);
            trySeedPoint(0.55, 0.28);
          }

          // Flood fill connected background from border & interior seeds
          // Uses 8-connectivity so flood-fill slips cleanly through diagonal corners of branches & frames
          while (qHead < qTail) {
            const p = queue[qHead++];
            const idx = p * 4;
            d[idx + 3] = 0;

            const x = p % procW;
            const y = (p / procW) | 0;

            // Protect the lady's white sleeve ribbon (vx: 0.11..0.38, vyOrig: 0.31..0.52) and Nguyễn Du's trousers/book
            // from any interior flood-fill leak
            if (isBlossomsVideo) {
              const vx = x / procW;
              const vyOrig = cropTopRatio + (y / procH) * (cropBottomRatio - cropTopRatio);
              if (
                (vx >= 0.11 && vx <= 0.39 && vyOrig >= 0.31 && vyOrig <= 0.52) ||
                (vx >= 0.38 && vx <= 0.68 && vyOrig >= 0.54 && vyOrig <= 0.91) ||
                (vx >= 0.58 && vx <= 0.73 && vyOrig >= 0.31 && vyOrig <= 0.45)
              ) {
                // Only allow flood fill on the very outside left of the ribbon (vx < 0.125)
                if (vx >= 0.125) continue;
              }
            } else if (isDinhVideo) {
              // Protect Đinh Bộ Lĩnh's dark boots & lower legs (vyOrig >= 0.71, vx: 0.21..0.56) from black flood-fill
              const vx = x / procW;
              const vyOrig = cropTopRatio + (y / procH) * (cropBottomRatio - cropTopRatio);
              if (vyOrig >= 0.71 && vx >= 0.21 && vx <= 0.56) {
                continue;
              }
            } else if (isMonkVideo) {
              // Protect Trần Nhân Tông's white collar & lower skirt from 8-connectivity diagonal leak
              const vx = x / procW;
              const vyOrig = cropTopRatio + (y / procH) * (cropBottomRatio - cropTopRatio);
              if (
                (vx >= 0.22 && vx <= 0.56 && vyOrig >= 0.24 && vyOrig <= 0.72) ||
                (vx >= 0.20 && vx <= 0.56 && vyOrig >= 0.78 && vyOrig <= 0.945)
              ) {
                continue;
              }
            }

            for (let dy = -1; dy <= 1; dy++) {
              const ny = y + dy;
              if (ny < 0 || ny >= procH) continue;
              for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;
                // Use 4-connectivity for monk-idle-loop & idle-loop so flood-fill never slips through 1px black outlines
                if ((isMonkVideo || isDinhVideo) && dx !== 0 && dy !== 0) continue;
                const nx = x + dx;
                if (nx < 0 || nx >= procW) continue;
                const np = ny * procW + nx;
                if (!visited[np] && isBgPixel(np)) {
                  visited[np] = 1;
                  queue[qTail++] = np;
                }
              }
            }
          }

          // Multi-ring Unpremultiply Color Decontamination & Soft Alpha Matting
          // Eliminates leftover white/black/green edge halos so the character melts seamlessly into the background behind them
          if (activeKeyMode !== 'none' && edgeBlendStrength > 0) {
            const strength = Math.max(0.2, Math.min(2.0, edgeBlendStrength));

            // Extra pass: erode bright neutral-grey/white fringe pixels directly touching transparent background (`visited == 1`)
            if (activeKeyMode === 'white') {
              const fringeCutoff = Math.round(186 - (strength - 1.0) * 28);
              for (let pass = 0; pass < 3; pass++) {
                for (let y = 1; y < procH - 1; y++) {
                  const vyOrig = cropTopRatio + (y / procH) * (cropBottomRatio - cropTopRatio);
                  for (let x = 1; x < procW - 1; x++) {
                    const p = y * procW + x;
                    if (visited[p]) continue;
                    // Skip protected white clothing/ribbon interior in falling-blossoms & monk-idle-loop
                    if (isBlossomsVideo) {
                      const vx = x / procW;
                      if (
                        (vx >= 0.125 && vx <= 0.39 && vyOrig >= 0.31 && vyOrig <= 0.52) ||
                        (vx >= 0.38 && vx <= 0.68 && vyOrig >= 0.54 && vyOrig <= 0.91) ||
                        (vx >= 0.58 && vx <= 0.73 && vyOrig >= 0.31 && vyOrig <= 0.45)
                      ) {
                        continue;
                      }
                    } else if (isMonkVideo) {
                      const vx = x / procW;
                      if (vx >= 0.20 && vx <= 0.58 && vyOrig >= 0.24 && vyOrig <= 0.945) {
                        continue;
                      }
                    }
                    const touchesBg =
                      visited[p - 1] === 1 ||
                      visited[p + 1] === 1 ||
                      visited[p - procW] === 1 ||
                      visited[p + procW] === 1 ||
                      visited[p - procW - 1] === 1 ||
                      visited[p - procW + 1] === 1 ||
                      visited[p + procW - 1] === 1 ||
                      visited[p + procW + 1] === 1;
                    if (!touchesBg) continue;
                    const idx = p * 4;
                    const r = d[idx];
                    const g = d[idx + 1];
                    const b = d[idx + 2];
                    const sat = Math.max(r, g, b) - Math.min(r, g, b);
                    if (r > fringeCutoff && g > fringeCutoff - 5 && b > fringeCutoff - 9 && sat < 26) {
                      d[idx + 3] = 0;
                      visited[p] = 2; // mark eroded so next pass can reach next pixel ring
                    }
                  }
                }
                // Promote visited==2 to visited==1 for next pass
                for (let i = 0; i < procW * procH; i++) {
                  if (visited[i] === 2) visited[i] = 1;
                }
              }
            } else if (activeKeyMode === 'green') {
              // Extra 3-pass green fringe erosion for green-screen videos
              const erodeGreenDiff = Math.max(10, Math.round(22 - (strength - 1.0) * 10));
              for (let pass = 0; pass < 3; pass++) {
                for (let y = 1; y < procH - 1; y++) {
                  for (let x = 1; x < procW - 1; x++) {
                    const p = y * procW + x;
                    if (visited[p]) continue;
                    const touchesBg =
                      visited[p - 1] === 1 ||
                      visited[p + 1] === 1 ||
                      visited[p - procW] === 1 ||
                      visited[p + procW] === 1 ||
                      visited[p - procW - 1] === 1 ||
                      visited[p - procW + 1] === 1 ||
                      visited[p + procW - 1] === 1 ||
                      visited[p + procW + 1] === 1;
                    if (!touchesBg) continue;
                    const idx = p * 4;
                    const r = d[idx];
                    const g = d[idx + 1];
                    const b = d[idx + 2];
                    if (g > 70 && g - Math.max(r, b) > erodeGreenDiff) {
                      d[idx + 3] = 0;
                      visited[p] = 2;
                    }
                  }
                }
                for (let i = 0; i < procW * procH; i++) {
                  if (visited[i] === 2) visited[i] = 1;
                }
              }
            }

            for (let y = 3; y < procH - 3; y++) {
              for (let x = 3; x < procW - 3; x++) {
                const p = y * procW + x;
                if (visited[p]) continue;

                // Check 1-pixel, 2-pixel, and 3-pixel neighborhood for transparent background
                const n1 =
                  visited[p - 1] + visited[p + 1] + visited[p - procW] + visited[p + procW];
                const n2 =
                  n1 > 0
                    ? n1
                    : visited[p - 2] +
                      visited[p + 2] +
                      visited[p - procW * 2] +
                      visited[p + procW * 2] +
                      visited[p - procW - 1] +
                      visited[p - procW + 1] +
                      visited[p + procW - 1] +
                      visited[p + procW + 1];
                const n3 =
                  n2 > 0
                    ? 0
                    : visited[p - 3] +
                      visited[p + 3] +
                      visited[p - procW * 3] +
                      visited[p + procW * 3];

                if (n1 === 0 && n2 === 0 && n3 === 0) continue;

                const idx = p * 4;
                const r = d[idx];
                const g = d[idx + 1];
                const b = d[idx + 2];

                if (activeKeyMode === 'white') {
                  const maxC = Math.max(r, g, b);
                  const minC = Math.min(r, g, b);
                  const sat = maxC - minC;
                  const lum = 0.299 * r + 0.587 * g + 0.114 * b;

                  // White threshold decreases with edgeBlendStrength so stronger setting eats deeper into white fringes
                  const whiteCutoff = 228 - (strength - 1.0) * 28;
                  const softRange = 95 * strength;

                  // Estimate true opacity (0..1) of the foreground pixel mixed with white (#f5f5f2)
                  let alphaRatio = (whiteCutoff - lum + sat * 0.95) / softRange;
                  alphaRatio = Math.max(0, Math.min(1, alphaRatio));

                  if (n1 > 0) {
                    // Direct 1px border touching transparent background
                    alphaRatio = Math.min(alphaRatio, n1 >= 2 ? 0.35 : 0.62);
                  } else if (n2 > 0) {
                    alphaRatio = Math.min(alphaRatio, 0.85);
                  }

                  if (alphaRatio < 0.12) {
                    d[idx + 3] = 0;
                  } else {
                    // Unpremultiply: subtract the white background spill (1 - a) * 242 from R, G, B
                    // so light-grey anti-aliased fringes become dark/natural foreground colors
                    const invA = 1 - alphaRatio;
                    const bgWhite = 242;
                    d[idx] = Math.max(0, Math.round((r - invA * bgWhite) / alphaRatio));
                    d[idx + 1] = Math.max(0, Math.round((g - invA * bgWhite) / alphaRatio));
                    d[idx + 2] = Math.max(0, Math.round((b - invA * bgWhite) / alphaRatio));
                    d[idx + 3] = Math.round(alphaRatio * alphaRatio * 255);
                  }
                } else if (activeKeyMode === 'black') {
                  // Protect Đinh Bộ Lĩnh's dark boots & lower legs (vyOrig >= 0.72, vx: 0.20..0.58) so boots never get eroded
                  if (isDinhVideo) {
                    const vx = x / procW;
                    const vyOrig = cropTopRatio + (y / procH) * (cropBottomRatio - cropTopRatio);
                    if (vyOrig >= 0.72 && vx >= 0.20 && vx <= 0.58) {
                      continue;
                    }
                  }
                  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                  let alphaRatio = (lum - 18 * strength) / (75 * strength);
                  alphaRatio = Math.max(0, Math.min(1, alphaRatio));
                  if (n1 > 0) {
                    alphaRatio = Math.min(alphaRatio, n1 >= 2 ? 0.45 : 0.72);
                  }
                  if (alphaRatio < 0.1) {
                    d[idx + 3] = 0;
                  } else {
                    // Unpremultiply black spill
                    d[idx] = Math.min(255, Math.round(r / alphaRatio));
                    d[idx + 1] = Math.min(255, Math.round(g / alphaRatio));
                    d[idx + 2] = Math.min(255, Math.round(b / alphaRatio));
                    d[idx + 3] = Math.round(alphaRatio * 255);
                  }
                } else if (activeKeyMode === 'green') {
                  // Advanced Green Spill Suppression & Unpremultiply on 3-pixel boundary
                  const maxRB = Math.max(r, b);
                  const avgRB = Math.round((r + b) * 0.5);
                  const greenExcess = g - maxRB;

                  let alphaRatio = 1.0 - Math.max(0, greenExcess) / (68 / strength);
                  alphaRatio = Math.max(0, Math.min(1, alphaRatio));
                  if (n1 > 0) {
                    alphaRatio = Math.min(alphaRatio, n1 >= 2 ? 0.38 : 0.65);
                  } else if (n2 > 0) {
                    alphaRatio = Math.min(alphaRatio, 0.85);
                  }

                  if (alphaRatio < 0.12) {
                    d[idx + 3] = 0;
                  } else {
                    // Neutralize green color cast on hair/clothes edges so no neon green halo remains
                    if (greenExcess > 4) {
                      d[idx + 1] = Math.min(maxRB, Math.round(avgRB * 0.65 + maxRB * 0.35));
                    }
                    d[idx] = Math.min(255, Math.round(r / Math.max(0.35, alphaRatio)));
                    d[idx + 2] = Math.min(255, Math.round(b / Math.max(0.35, alphaRatio)));
                    d[idx + 3] = Math.round(alphaRatio * alphaRatio * 255);
                  }
                }
              }
            }
          }

          ctx.putImageData(frame, 0, 0);
          if (!videoFirstFrameCache[videoSrc]) {
            videoFirstFrameCache[videoSrc] = frame;
          }
          if (!readyFlag) {
            readyFlag = true;
            setVideoReady(true);
          }
        }
      }
      animId = requestAnimationFrame(renderFrame);
    };

    video
      .play()
      .then(() => {
        animId = requestAnimationFrame(renderFrame);
      })
      .catch(() => {
        // Fallback if autoplay blocked until interaction
        animId = requestAnimationFrame(renderFrame);
      });

    return () => {
      isMounted = false;
      cancelAnimationFrame(animId);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('canplay', handleCanPlay);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('error', handleError);
      video.pause();
    };
  }, [retainerId, videoSrc, keyMode, skipStartSeconds, edgeBlendStrength]);

  return (
    <div className={`relative w-full h-full flex items-end justify-center ${className}`}>
      {/* Mounted hidden video element so Chrome/Edge never throttles or stalls playback */}
      <video
        ref={videoRef}
        muted
        playsInline
        autoPlay
        preload="auto"
        className="absolute w-0 h-0 opacity-0 pointer-events-none"
      />
      {/* Only show fallback static image if the video file itself fails to load */}
      {videoError && fallbackImg && (
        <img
          src={fallbackImg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-contain object-bottom pointer-events-none select-none drop-shadow-[0_12px_20px_rgba(0,0,0,0.75)]"
          draggable={false}
        />
      )}
      <canvas
        ref={canvasRef}
        className={`w-full h-full object-contain object-bottom pointer-events-none select-none drop-shadow-[0_12px_20px_rgba(0,0,0,0.75)] transition-opacity duration-150 ${
          videoReady ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};

export const CharacterSprite: React.FC<CharacterSpriteProps> = ({
  id,
  name,
  themeColor,
  accentColor,
  weaponLabel,
  size = 'md',
  isDead = false,
  facingLeft = false,
  showFrameLabel = false,
  variant = 'cutout',
  className = '',
  disableCardFrame = true,
  disableVideo = false,
}) => {
  const dimensions = {
    sm: 'w-24 h-36',
    md: 'w-36 h-52',
    lg: 'w-52 h-80',
    xl: 'w-72 h-[420px]',
    stage: 'w-[420px] h-[620px]',
  }[size];

  const [, setCustomVideoTick] = useState(0);
  useEffect(() => {
    const onUpdate = () => setCustomVideoTick((t) => t + 1);
    window.addEventListener('cung-dinh-custom-video-change', onUpdate);
    return () => window.removeEventListener('cung-dinh-custom-video-change', onUpdate);
  }, []);

  const asset = getCharacterAsset(id);
  const animDelay = `${((id.charCodeAt(0) + (id.charCodeAt(id.length - 1) || 0)) % 7) * 0.45}s`;

  const imgSrc =
    variant === 'card'
      ? asset.card
      : variant === 'stage'
      ? asset.stage
      : variant === 'head'
      ? asset.head
      : variant === 'portrait'
      ? asset.portrait
      : asset.cutout;

  const hasVideo = Boolean(
    !disableVideo && asset.videoLoop && asset.videoKeyMode && !isDead && variant === 'cutout'
  );

  return (
    <div
      className={`relative flex flex-col items-center justify-end select-none transition-transform duration-300 ${dimensions} ${
        isDead ? '-rotate-90 opacity-60 grayscale translate-y-8' : ''
      } ${className}`}
      style={{ transform: facingLeft && !isDead ? 'scaleX(-1)' : undefined }}
    >
      {/* Subtle Elemental Aura Glow Behind Character (No opaque box) */}
      <div
        className="absolute inset-x-4 bottom-3 top-8 rounded-full blur-2xl opacity-45 pointer-events-none transition-opacity"
        style={{
          background: `radial-gradient(circle, ${accentColor} 0%, ${themeColor} 60%, transparent 100%)`,
        }}
      />

      {/* Floating Elemental Spirit Orbs */}
      {!isDead && (
        <div className="absolute inset-0 pointer-events-none z-20 overflow-visible">
          <span
            className="absolute left-3 bottom-8 w-2 h-2 rounded-full blur-[0.5px]"
            style={{
              backgroundColor: accentColor,
              boxShadow: `0 0 8px ${accentColor}`,
              animation: `spiritOrbFloat 3.4s ease-in-out ${animDelay} infinite`,
            }}
          />
          <span
            className="absolute right-3 bottom-14 w-1.5 h-1.5 rounded-full blur-[0.5px]"
            style={{
              backgroundColor: '#fef08a',
              boxShadow: `0 0 8px ${accentColor}`,
              animation: `spiritOrbFloat 4.1s ease-in-out calc(${animDelay} + 1.2s) infinite`,
            }}
          />
        </div>
      )}

      {/* Character Visual Container: Transparent Cutout or Chroma-Keyed Video Loop */}
      <div
        className={`relative w-full h-full flex items-end justify-center z-10 ${
          disableCardFrame
            ? 'overflow-visible'
            : 'rounded-xl overflow-hidden border border-amber-300/60 shadow-[0_10px_24px_rgba(0,0,0,0.85)] bg-stone-950/80'
        } ${!isDead && !hasVideo ? 'animate-spine-breathe' : ''}`}
        style={{ animationDelay: animDelay }}
      >
        {hasVideo ? (
          <TransparentVideoLoop
            retainerId={id}
            videoSrc={asset.videoLoop!}
            keyMode={asset.videoKeyMode!}
            skipStartSeconds={asset.skipStartSeconds ?? 0.2}
            fallbackImg={asset.cutout}
          />
        ) : (
          <>
            {/* Base Transparent Cutout Layer */}
            <img
              src={imgSrc}
              alt={name}
              className="w-full h-full object-contain object-bottom select-none pointer-events-none hd-crisp-art drop-shadow-[0_10px_18px_rgba(0,0,0,0.8)]"
              draggable={false}
            />

            {/* Secondary 2.5D Upper-Torso & Silk Sleeve Wind Micro-Sway Layer */}
            {!isDead && (
              <img
                src={imgSrc}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-contain object-bottom select-none pointer-events-none hd-crisp-art animate-spine-cloth opacity-90"
                style={{
                  clipPath: 'polygon(0% 14%, 100% 14%, 100% 86%, 0% 86%)',
                  animationDelay: animDelay,
                }}
                draggable={false}
              />
            )}
          </>
        )}
      </div>

      {/* Optional developer frame label */}
      {showFrameLabel && weaponLabel && (
        <div className="absolute bottom-1 inset-x-1 flex justify-center pointer-events-none z-20">
          <span className="text-[9px] text-amber-100/90 bg-black/75 border border-amber-400/40 px-1.5 py-0.5 rounded truncate max-w-full shadow">
            {weaponLabel}
          </span>
        </div>
      )}
    </div>
  );
};
