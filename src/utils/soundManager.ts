// Authentic Audio Engine powered by extracted BPK audio assets from 宮ノ計 (Palace Trick) 1.0.7 XAPK
export type BgmTrack = 'explore' | 'codex' | 'combat';

const BGM_FILES: Record<BgmTrack, string> = {
  explore: '/audio/Music_1bieyuan.mp3',
  codex: '/audio/Music_1huiyi.mp3',
  combat: '/audio/Music_1xianjing.mp3',
};

export type SfxType =
  | 'upgrade'
  | 'equip'
  | 'skill'
  | 'guqin'
  | 'cg'
  | 'voice_male_1'
  | 'voice_male_2'
  | 'voice_female_1'
  | 'voice_female_2'
  | 'voice_emperor'
  | 'drama_gossip';

const SFX_FILES: Record<SfxType, string> = {
  upgrade: '/audio/Sound_baoshihecheng.mp3',
  equip: '/audio/Sound_cdzb.mp3',
  skill: '/audio/1006.mp3',
  guqin: '/audio/Sound_nantanqi2.mp3',
  cg: '/audio/con20.mp3',
  voice_male_1: '/audio/10005.mp3',
  voice_male_2: '/audio/10017.mp3',
  voice_female_1: '/audio/20039.mp3',
  voice_female_2: '/audio/20049.mp3',
  voice_emperor: '/audio/10033.mp3',
  drama_gossip: '/audio/fshilian_msg_1.mp3',
};

class GameAudioManager {
  private bgmAudio: HTMLAudioElement | null = null;
  private currentTrack: BgmTrack | null = null;
  private isMuted: boolean = false;
  private bgmVolume: number = 0.45;
  private sfxVolume: number = 0.75;

  public playBgm(track: BgmTrack) {
    if (this.isMuted) {
      this.currentTrack = track;
      return;
    }
    if (this.currentTrack === track && this.bgmAudio && !this.bgmAudio.paused) {
      return;
    }
    this.currentTrack = track;
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio = null;
    }
    const audio = new Audio(BGM_FILES[track]);
    audio.loop = true;
    audio.volume = this.bgmVolume;
    audio.play().catch(() => {
      // Autoplay blocked until first user click
    });
    this.bgmAudio = audio;
  }

  public resumeBgmIfNeeded() {
    if (this.isMuted) return;
    if (this.bgmAudio && this.bgmAudio.paused) {
      this.bgmAudio.play().catch(() => {});
    } else if (!this.bgmAudio && this.currentTrack) {
      this.playBgm(this.currentTrack);
    }
  }

  public playSfx(type: SfxType) {
    if (this.isMuted) return;
    const src = SFX_FILES[type];
    if (!src) return;
    const sfx = new Audio(src);
    sfx.volume = this.sfxVolume;
    sfx.play().catch(() => {});
  }

  public playCharacterVoice(characterId: string) {
    if (this.isMuted) return;
    const voiceMap: Record<string, SfxType> = {
      'main-char': 'voice_male_1',
      'bui-thi-xuan': 'voice_female_1',
      'ba-trieu': 'voice_female_2',
      'ho-xuan-huong': 'voice_female_1',
      'dinh-bo-linh': 'voice_emperor',
      'ly-cong-uan': 'voice_emperor',
      'tran-nhan-tong': 'voice_male_2',
      'nguyen-du': 'voice_male_1',
      'duong-tam-kha': 'voice_male_2',
      'lan-ong': 'voice_male_2',
    };
    const sfxType = voiceMap[characterId] || 'voice_male_1';
    this.playSfx(sfxType);
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      if (this.bgmAudio) {
        this.bgmAudio.pause();
      }
    } else if (this.currentTrack) {
      this.playBgm(this.currentTrack);
    }
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }
}

export const soundManager = new GameAudioManager();

