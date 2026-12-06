import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BattleAnimState } from '../types/game';
import { BattlePosition, DIRECTIONAL_BATTLE_SPRITES } from '../data/battleFormation';

type SpriteImage = { src: string; width: number; height: number; foot: number };
const cache = new Map<string, Promise<SpriteImage>>();
/** Crop transparent padding and locate the contact point, leaving source files intact. */
function loadGroundSprite(src: string): Promise<SpriteImage> {
  if (cache.has(src)) return cache.get(src)!;
  const promise = new Promise<SpriteImage>((resolve, reject) => {
    const image = new Image(); image.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = image.naturalWidth; c.height = image.naturalHeight;
        const ctx = c.getContext('2d')!; ctx.drawImage(image, 0, 0);
        const pixels = ctx.getImageData(0, 0, c.width, c.height);
        let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
          const i = (y * c.width + x) * 4;
          // The verified existing rear illustration is on green screen.
          if (src.includes('nguoi_3_mat_sau') && pixels.data[i + 1] > 110 &&
              pixels.data[i + 1] > Math.max(pixels.data[i], pixels.data[i + 2]) * 1.45) pixels.data[i + 3] = 0;
          if (pixels.data[i + 3] > 100) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        }
        if (x1 <= x0 || y1 <= y0) throw new Error('Empty sprite alpha');
        let sx = 0, count = 0;
        for (let y = Math.max(y0, y1 - Math.ceil((y1 - y0) * .025)); y <= y1; y++)
          for (let x = x0; x <= x1; x++) if (pixels.data[(y * c.width + x) * 4 + 3] > 150) { sx += x; count++; }
        ctx.putImageData(pixels, 0, 0);
        const crop = document.createElement('canvas'); crop.width = x1 - x0 + 1; crop.height = y1 - y0 + 1;
        crop.getContext('2d')!.drawImage(c, x0, y0, crop.width, crop.height, 0, 0, crop.width, crop.height);
        resolve({ src: crop.toDataURL(), width: crop.width, height: crop.height,
          foot: count ? (sx / count - x0) / crop.width : .5 });
      } catch (error) { reject(error); }
    }; image.onerror = reject; image.src = src;
  });
  cache.set(src, promise); return promise;
}

export function BattleGroundSprite({ retainerId, name, position, animState }: {
  retainerId: string; name: string; position: BattlePosition; animState: BattleAnimState;
}) {
  const src = DIRECTIONAL_BATTLE_SPRITES[retainerId]?.[position.facing];
  const [sprite, setSprite] = useState<SpriteImage | null>(null);
  useEffect(() => { let live = true; setSprite(null);
    if (src) loadGroundSprite(src).then(v => { if (live) setSprite(v); }).catch(() => {});
    return () => { live = false; };
  }, [src]);
  const direction = position.side === 'player' ? -1 : 1;
  return <motion.div className="relative h-full w-full" data-sprite-facing={position.facing}
    data-sprite-state={sprite ? 'art' : 'placeholder'}
    animate={animState === 'attack' ? { y: [0, direction * 20, 0], x: 0 }
      : animState === 'hit' ? { x: [0, 5, -3, 0], y: 0 } : { x: 0, y: 0 }}
    transition={{ duration: .38 }} style={{ opacity: animState === 'defeat' ? .3 : 1 }}>
    <div data-ground-shadow="true" className="absolute left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2 pointer-events-none"
      style={{ width: '75%', height: '9%', borderRadius: '50%', background: `radial-gradient(ellipse, rgba(36,37,33,${position.shadow.opacity}) 0%, rgba(36,37,33,.10) 45%, transparent 74%)` }} />
    {sprite ? <img src={sprite.src} alt={name} draggable={false}
      className="absolute bottom-0 h-full w-auto max-w-none pointer-events-none"
      style={{ left: '50%', transform: `translateX(-${sprite.foot * 100}%)` }} />
      : <div className="absolute bottom-0 left-1/2 -translate-x-1/2 border border-[#607D77]/65 bg-[#E9E0CC]/90 text-[#242521] text-center rounded-t-sm px-2 py-3"
          style={{ width: '90%', maxWidth: 106 }} title={`Chưa có sprite ${position.facing === 'back' ? 'mặt sau' : 'mặt trước'} đúng nhân vật`}>
          <span className="block text-[9px] tracking-wider text-[#607D77]">{position.id} · {position.facing === 'back' ? 'ẢNH LƯNG' : 'ẢNH TRƯỚC'}</span>
          <span className="block text-[11px] font-serif font-bold mt-1">{name}</span>
          <span className="block text-[8px] opacity-60 mt-1">Chờ tài nguyên</span>
        </div>}
  </motion.div>;
}
