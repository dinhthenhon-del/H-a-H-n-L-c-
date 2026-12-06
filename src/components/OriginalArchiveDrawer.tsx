import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  FolderOpen,
  Music,
  Film,
  X,
  Play,
  Volume2,
  Eye,
  Database,
} from 'lucide-react';
import { soundManager } from '../utils/soundManager';

interface OriginalArchiveDrawerProps {
  onClose: () => void;
  onPlayCgVideo: () => void;
}

const REFERENCE_SCREENS = [
  {
    title: 'Đồ Giám Tùy Tùng Gốc (Bùi Thị Xuân, Đinh Bộ Lĩnh, Trần Nhân Tông)',
    file: '/assets/0b9263f0-83cf-40c7-8b14-8e0159b873c2.png',
    module: 'Module 1: Retainer Codex Modal',
  },
  {
    title: 'Đồ Giám Tùy Tùng Gốc (Dương Tam Kha, Triệu Thị Trinh, Lý Công Uẩn)',
    file: '/assets/95ca0889-0d60-4ea5-b27a-62a1a704c979.png',
    module: 'Module 1: Retainer Codex Modal',
  },
  {
    title: 'Chi Tiết Bồi Dưỡng & Đan Kinh Nghiệm (Nguyễn Du)',
    file: '/assets/14e1d5f2-6677-413b-b6c5-1cecc6115423.png',
    module: 'Module 2: Character Upgrade View',
  },
  {
    title: 'Chi Tiết Kỹ Năng & Chỉ Số Đồ Giám (Đinh Bộ Lĩnh)',
    file: '/assets/0f516b3b-7e6b-47f1-a705-f1d23784d6e8.png',
    module: 'Module 2: Character Detail View',
  },
  {
    title: 'Màn Hình Đội Hình 6 Vị Trí & Bóng Đen Tím TRỐNG',
    file: '/assets/28b929f3-edd3-4a5c-874b-386248badaf2.png',
    module: 'Module 3: Squad & Formation View',
  },
  {
    title: 'Chiến Đấu Theo Lượt Bán Tự Động (Quạt Giấy KHAI CHIẾN)',
    file: '/assets/Gemini_Generated_Image_qw1fe8qw1fe8qw1f.png',
    module: 'Module 4: Semi-Manual Turn-Based Combat',
  },
  {
    title: 'Khởi Tạo Vận Mệnh Ngũ Hành (Hệ Kim, Mộc, Thủy, Hỏa, Thổ)',
    file: '/assets/9303ffed-6d8e-4929-bb73-3daf2194d702.png',
    module: 'Module 6: Destiny Creation Modal',
  },
];

const EXTRACTED_AUDIO_LIST = [
  { name: 'Music_1bieyuan.mp3', path: 'res\\jp\\sound\\bg_music\\Music_1bieyuan.mp3', desc: 'Nhạc nền Sảnh Khám Phá Hoàng Thành (257 KB)' },
  { name: 'Music_1huiyi.mp3', path: 'res\\jp\\sound\\bg_music\\Music_1huiyi.mp3', desc: 'Nhạc nền Đồ Giám & Bồi Dưỡng Danh Tướng (305 KB)' },
  { name: 'Music_1xianjing.mp3', path: 'res\\jp\\sound\\bg_music\\Music_1xianjing.mp3', desc: 'Nhạc nền Chiến Đấu Theo Lượt Điện Thái Hòa (203 KB)' },
  { name: 'Sound_baoshihecheng.mp3', path: 'res\\jp\\sound\\view_sound\\Sound_baoshihecheng.mp3', desc: 'SFX Cường Hóa / Thăng Cấp / Hợp Thành (7 KB)' },
  { name: 'Sound_cdzb.mp3', path: 'res\\jp\\sound\\view_sound\\Sound_cdzb.mp3', desc: 'SFX Bố Trận / Đổi Trang Bị (6 KB)' },
  { name: 'Sound_nantanqi2.mp3', path: 'res\\jp\\sound\\view_sound\\Sound_nantanqi2.mp3', desc: 'SFX Đàn Cổ Cầm Cung Đình (26 KB)' },
  { name: '1006.mp3', path: 'res\\jp\\sound\\skill_sound\\1006.mp3', desc: 'SFX Thi Triển Kỹ Năng Chiến Đấu (5 KB)' },
  { name: '10033.mp3', path: 'res\\jp\\sound\\npc_sound\\10033.mp3', desc: 'Giọng Lồng Tiếng Đế Vương / Đại Thần (73 KB)' },
  { name: '20039.mp3', path: 'res\\jp\\sound\\npc_sound\\20039.mp3', desc: 'Giọng Lồng Tiếng Nữ Tướng / Quý Phi (24 KB)' },
  { name: 'fshilian_msg_1.mp3', path: 'res\\jp\\sound\\drama_sound\\fshilian_msg_1.mp3', desc: 'Lồng Tiếng Cắt Cảnh Tin Đồn Thị Trường (67 KB)' },
];

const EXTRACTED_OBB_PATHS = [
  'res\\jp\\dataconfig\\dict_fight_skill_level.json',
  'res\\jp\\dataconfig\\dict_task_dialog.json',
  'res\\jp\\script\\module\\battle\\report\\ReportParse_Version2.lua',
  'res\\jp\\gaf\\attendant\\attr_light.band (Hiệu ứng vòng sáng vàng Cường hóa)',
  'res\\jp\\gaf\\attendant\\fly_many_stars.band (Hiệu ứng bay sao tăng cấp)',
  'res\\jp\\gaf\\battle\\bufff_159.band (Hiệu ứng Khiên chắn / Buff trên đầu nhân vật)',
  'res\\jp\\gaf\\battle\\fenghuojinghong_flight_left.band (VFX Phượng Hoàng Lửa)',
  'res\\jp\\gaf\\battle\\shangyao301_begin.band (VFX Thượng Dược / Y Sư Hồi Phục)',
  'res\\jp\\gaf\\battle\\shiwei159_bottom.band (Vòng sáng dưới chân Thị Vệ / Hộ Vệ)',
  'res\\jp\\animation\\skill\\xueshi_xuli002.band (Kỹ năng Học Sĩ Tụ Lực)',
  'res\\jp\\image\\MainButton\\ButtonStyle1\\ButtonStyle1_TJ.band (Nút Đồ Giám - 圖鑑)',
  'res\\jp\\image\\MainButton\\ButtonStyle1\\ButtonStyle1_ZM.band (Nút Chiêu Mộ - 招募)',
  'res\\jp\\script\\data\\static\\team_tower_drama\\1_1_1.lua (Kịch bản Phó bản Tháp)',
  'res\\jp\\uiconfig\\GhostFestival\\GhostFestivalRewardView.layout (UI Phúc Lợi)',
];

export const OriginalArchiveDrawer: React.FC<OriginalArchiveDrawerProps> = ({
  onClose,
  onPlayCgVideo,
}) => {
  const [tab, setTab] = useState<'screens' | 'xapk' | 'audio'>('screens');
  const [previewImg, setPreviewImg] = useState<string>(REFERENCE_SCREENS[0].file);

  const playRawMp3 = (fileName: string) => {
    const audio = new Audio(`/audio/${fileName}`);
    audio.volume = 0.85;
    audio.play().catch(() => {});
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[1360px] h-[780px] bg-gradient-to-b from-[#2a140a] to-[#120804] border-4 border-amber-400 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-amber-100"
      >
        {/* Header */}
        <div className="h-16 bg-gradient-to-r from-red-950 via-red-900 to-red-950 px-8 border-b-2 border-amber-400 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Database className="w-6 h-6 text-yellow-300" />
            <div>
              <h2 className="font-serif font-black text-xl text-amber-200">
                Trình Khảo Cứu Dữ Liệu Gốc XAPK (宮ノ計 1.0.7) &amp; Bản Thiết Kế UI
              </h2>
              <p className="text-xs text-amber-300/80">
                Đã giải nén từ gói com.gf.palacem4jajp.hwyad.google.apk + main.1071.obb (BPK Archive)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setTab('screens')}
              className={`px-4 py-1.5 rounded-xl text-xs font-black border transition-all ${
                tab === 'screens'
                  ? 'bg-amber-400 text-amber-950 border-white'
                  : 'bg-black/40 text-amber-200 border-amber-500/40'
              }`}
            >
              🖼️ Đối Chiếu Mockup UI (assets/*.png)
            </button>
            <button
              onClick={() => setTab('audio')}
              className={`px-4 py-1.5 rounded-xl text-xs font-black border transition-all ${
                tab === 'audio'
                  ? 'bg-amber-400 text-amber-950 border-white'
                  : 'bg-black/40 text-amber-200 border-amber-500/40'
              }`}
            >
              🎵 45 File Âm Thanh &amp; CG Trích Xuất Từ XAPK
            </button>
            <button
              onClick={() => setTab('xapk')}
              className={`px-4 py-1.5 rounded-xl text-xs font-black border transition-all ${
                tab === 'xapk'
                  ? 'bg-amber-400 text-amber-950 border-white'
                  : 'bg-black/40 text-amber-200 border-amber-500/40'
              }`}
            >
              📦 Cấu Trúc BPK / Lua / GAF Trong main.obb
            </button>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-red-800 border border-amber-300 flex items-center justify-center ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 p-6 overflow-hidden">
          {tab === 'screens' && (
            <div className="h-full grid grid-cols-12 gap-6">
              <div className="col-span-4 space-y-2.5 overflow-y-auto pr-1">
                {REFERENCE_SCREENS.map((sc) => (
                  <button
                    key={sc.file}
                    onClick={() => setPreviewImg(sc.file)}
                    className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all ${
                      previewImg === sc.file
                        ? 'bg-amber-500/25 border-yellow-300 text-white'
                        : 'bg-black/40 border-amber-600/30 text-amber-200/80 hover:border-amber-400'
                    }`}
                  >
                    <div className="text-[10px] font-black uppercase text-amber-400">
                      {sc.module}
                    </div>
                    <div className="font-bold text-sm mt-0.5">{sc.title}</div>
                  </button>
                ))}
              </div>
              <div className="col-span-8 bg-black/60 rounded-2xl border-2 border-amber-500/50 p-3 flex flex-col items-center justify-center relative overflow-hidden">
                <img
                  src={previewImg}
                  alt="Reference UI"
                  className="max-h-full max-w-full object-contain rounded-xl shadow-2xl"
                />
              </div>
            </div>
          )}

          {tab === 'audio' && (
            <div className="h-full grid grid-cols-12 gap-6">
              <div className="col-span-7 space-y-2.5 overflow-y-auto pr-2">
                <h3 className="font-serif font-black text-lg text-amber-300 mb-2">
                  Danh Sách Âm Thanh Gốc Đã Giải Nén Trực Tiếp Từ main.1071.obb
                </h3>
                {EXTRACTED_AUDIO_LIST.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between bg-black/45 border border-amber-500/40 rounded-2xl px-4 py-3"
                  >
                    <div>
                      <div className="font-bold text-sm text-amber-100">{item.desc}</div>
                      <div className="text-xs font-mono text-amber-400/80">{item.path}</div>
                    </div>
                    <button
                      onClick={() => playRawMp3(item.name)}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-amber-950 font-black text-xs flex items-center gap-1.5 shadow hover:scale-105 transition-transform"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>Nghe Thử</span>
                    </button>
                  </div>
                ))}
              </div>

              <div className="col-span-5 bg-black/50 border-2 border-amber-500/50 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <h3 className="font-serif font-black text-xl text-yellow-300 mb-2">
                    🎬 Phim CG Mở Màn Gốc (assets/cg.mp4 - 24.5 MB)
                  </h3>
                  <p className="text-sm text-amber-100/90 leading-relaxed mb-4">
                    Trích xuất nguyên bản từ gói APK của <strong>宮ノ計 (Palace Trick) 1.0.7</strong>. Bạn có thể phát trực tiếp đoạn phim CG mở đầu cung đình ngay trong trình duyệt.
                  </p>
                  <video
                    src="/video/cg.mp4"
                    controls
                    className="w-full rounded-xl border-2 border-amber-400 shadow-2xl"
                  />
                </div>

                <button
                  onClick={onPlayCgVideo}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-red-700 to-amber-600 text-white font-serif font-black text-base border-2 border-yellow-300 flex items-center justify-center gap-2 shadow-xl"
                >
                  <Film className="w-5 h-5" />
                  <span>Mở Toàn Màn Hình Phim CG Cốt Truyện</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'xapk' && (
            <div className="h-full overflow-y-auto space-y-4 pr-2">
              <div className="bg-amber-950/40 border border-amber-400/50 rounded-2xl p-4 text-sm text-amber-100 leading-relaxed">
                Gói <code>宮ノ計（パレス・トリック）_1.0.7_APKPure.xapk</code> sử dụng <strong>BJMEngine (Cocos2d-x v3 C++ / Lua)</strong> của hãng FriendTimes / HaoWanYou (`libbjmpublish.so`). File <code>main.1071.obb</code> được đóng gói theo chuẩn <strong>BPK Archive (`42 50 4B 1A`)</strong>. Dưới đây là các module và hiệu ứng gốc đã được đối chiếu và chuyển thể vào hệ thống React TypeScript của bạn:
              </div>

              <div className="grid grid-cols-2 gap-3">
                {EXTRACTED_OBB_PATHS.map((p, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl bg-black/50 border border-amber-500/30 font-mono text-xs text-amber-200 flex items-center gap-2.5"
                  >
                    <FolderOpen className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="truncate">{p}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

