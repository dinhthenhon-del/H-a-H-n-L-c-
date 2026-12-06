import { ElementType, RarityType, RoleClass } from '../types/game';

export type VietnameseMotionStyle =
  | 'nguyen-du-muse'
  | 'nguyen-trai-dragon-scroll'
  | 'dinh-bo-linh-reed-moon'
  | 'bui-thi-xuan-twin-swords'
  | 'tran-nhan-tong-lotus-halo';

export const VIETNAMESE_MOTION_STYLE_LABELS: Record<
  VietnameseMotionStyle,
  { title: string; subtitle: string; badge: string }
> = {
  'nguyen-du-muse': {
    title: 'Kiểu Nguyễn Du: Thi Nhân, Hư Ảnh Giai Nhân & Hoa Đào Rơi',
    subtitle: 'Nhân vật lật sách/ngâm thơ, phía sau có hư ảnh giai nhân gảy đàn & cành đào rơi cánh hoa',
    badge: '🌸 Chuẩn Hiệu Ứng Nguyễn Du',
  },
  'nguyen-trai-dragon-scroll': {
    title: 'Kiểu Nguyễn Trãi / Lý Công Uẩn: Mở Chiếu Thư & Rồng Vàng Thời Lý Uốn Lượn',
    subtitle: 'Nhân vật mở cuộn thiên thư phát sáng, phía sau có Rồng Vàng thời Lý 2D uốn lượn bay lên',
    badge: '🐉 Chuẩn Hiệu Ứng Nguyễn Trãi / Lý Công Uẩn',
  },
  'dinh-bo-linh-reed-moon': {
    title: 'Kiểu Đinh Bộ Lĩnh: Vầng Trăng Giấy Dó, Cờ Lau Phất Phơ & Áo Choàng Bay',
    subtitle: 'Chiến tướng đứng oai phong trước vầng trăng tròn cổ điển, bông cờ lau trắng và áo choàng bay mạnh',
    badge: '🌾 Chuẩn Hiệu Ứng Đinh Bộ Lĩnh',
  },
  'bui-thi-xuan-twin-swords': {
    title: 'Kiểu Bùi Thị Xuân: Dải Khăn Vấn Đỏ Tung Bay, Ánh Kiếm & Bình Phong Cổ Đồ',
    subtitle: 'Võ tướng vung vũ khí lấp lánh ánh kim, dải khăn đỏ bay phần phật trước bình phong bản đồ cổ',
    badge: '⚔️ Chuẩn Hiệu Ứng Bùi Thị Xuân',
  },
  'tran-nhan-tong-lotus-halo': {
    title: 'Kiểu Trần Nhân Tông: Vầng Hào Quang Trăng Tròn, Hạc Trắng & Hoa Sen Vàng',
    subtitle: 'Phong thái thoát tục trước vầng hào quang giấy dó ấm áp, hạc trắng và hoa sen tỏa sáng',
    badge: '🪷 Chuẩn Hiệu Ứng Trần Nhân Tông',
  },
};

export interface GeminiCharacterPromptPack {
  retainerId: string;
  fictionalName: string;
  fictionalTitle: string;
  element: ElementType;
  roleClass: RoleClass;
  motionStyle: VietnameseMotionStyle;
  weaponAndSpirit: string;
  costumePaletteNote: string;
  imagePromptVi: string;
  videoPromptVi: string;
  combinedPromptEn: string;
}

/**
 * Generates pure 2D Hand-Drawn Vietnamese Graphic Novel style prompts
 * with authentic Vietnamese facial features, Việt Phục (Áo Tấc, Giao Lĩnh, Viên Lĩnh, Khăn Đóng, Giáp Đại Việt),
 * and multi-layered storytelling animations like Nguyễn Du & Nguyễn Trãi.
 * Strictly forbids 3D/CGI rendering and Chinese Xianxia/Hanfu aesthetics.
 */
export function buildFictionalGeminiPrompt(params: {
  name: string;
  title: string;
  element: ElementType;
  roleClass: RoleClass;
  weaponLabel: string;
  visualDesc: string;
  spiritBeast: string;
  motionStyle?: VietnameseMotionStyle;
}): {
  imagePromptVi: string;
  videoPromptVi: string;
  combinedPromptEn: string;
} {
  const style: VietnameseMotionStyle =
    params.motionStyle ||
    (params.roleClass === 'Học Sĩ'
      ? 'nguyen-du-muse'
      : params.roleClass === 'Y Sư'
      ? 'tran-nhan-tong-lotus-halo'
      : params.roleClass === 'Thự Quan'
      ? 'nguyen-trai-dragon-scroll'
      : 'bui-thi-xuan-twin-swords');

  const colorRuleByElement: Record<ElementType, string> = {
    Kim: 'tông trắng ngà, bạc ánh kim, đỏ rượu vang trầm và đen mực tàu (TUYỆT ĐỐI KHÔNG có màu xanh lá #00FF00 trên trang phục)',
    Mộc: 'tông xanh chàm cổ truyền (indigo/deep teal), trắng ngà giấy dó, vàng nghệ và nâu gỗ (TUYỆT ĐỐI KHÔNG dùng xanh lá tươi để không trùng phông nền #00FF00)',
    Thủy: 'tông xanh chàm Đại Việt (traditional Vietnamese indigo blue), trắng lụa, xám đá và bạc (TUYỆT ĐỐI KHÔNG có màu xanh lá)',
    Hỏa: 'tông đỏ son sơn mài, vàng hoàng kim, nâu trầm và trắng ngà (TUYỆT ĐỐI KHÔNG có màu xanh lá)',
    Thổ: 'tông vàng hoàng thổ, nâu đất nung, đồng cổ Đông Sơn và kem giấy dó (TUYỆT ĐỐI KHÔNG có màu xanh lá)',
  };

  const colorRuleEn: Record<ElementType, string> = {
    Kim: 'ivory white, matte silver, deep burgundy, and ink black palette (STRICTLY NO GREEN on clothing)',
    Mộc: 'traditional Vietnamese dark indigo-teal, Mulberry paper cream, ochre gold, and warm wood brown palette (STRICTLY NO bright/lime green so it never clashes with the #00FF00 chroma key background)',
    Thủy: 'traditional Vietnamese indigo blue, silk white, slate grey, and silver palette (STRICTLY NO GREEN on clothing)',
    Hỏa: 'Vietnamese lacquer crimson red, imperial gold, dark bronze, and cream palette (STRICTLY NO GREEN on clothing)',
    Thổ: 'ochre yellow, terracotta brown, Dong Son antique bronze, and parchment cream palette (STRICTLY NO GREEN on clothing)',
  };

  const motionSceneVi: Record<VietnameseMotionStyle, string> = {
    'nguyen-du-muse':
      'Nhân vật chính thực hiện động tác lật trang sách cổ / nâng bút lông đầy chất thơ; ngay phía sau lưng là HƯ ẢNH MỜ ẢO của một giai nhân/nhạc công Việt Nam mặc áo lụa hồng phấn đang uyển chuyển gảy đàn nguyệt (hoặc múa dải lụa mềm), kết hợp với một nhánh hoa đào cổ thụ vươn nhẹ từ sau lưng thả những cánh hoa đào hồng rơi lả tả chậm rãi xuống quanh người (đúng chuẩn hiệu ứng đa lớp của Nguyễn Du).',
    'nguyen-trai-dragon-scroll':
      'Nhân vật chính hai tay nâng cuộn Chiếu Thư / Thiên Thư bằng lụa vàng đang từ từ mở ra phát những hạt sáng chữ cổ; ngay phía sau lưng là một con RỒNG VÀNG THỜI LÝ - LÊ (nét vẽ 2D truyền thống Việt Nam, thân rồng mảnh mai uốn lượn mềm mại hình chữ S, bờm bay như mây) đang chuyển động uốn lượn sống động quanh người và ngẩng đầu phun châu nhả ngọc.',
    'dinh-bo-linh-reed-moon':
      'Phía sau lưng nhân vật có một VẦNG TRĂNG TRÒN cổ điển màu vàng giấy dó cùng những bông CỜ LAU TRẮNG đang phất phơ mạnh mẽ theo từng đợt gió; nhân vật đứng thế trụ vững chãi, một tay nắm chuôi đao/vũ khí, tay kia nắm quyền uy vũ, chiếc áo choàng chiến bào và dải khăn buộc đầu tung bay phần phật đầy hào khí Đại Việt.',
    'bui-thi-xuan-twin-swords':
      'Phía sau lưng nhân vật là một bức BÌNH PHONG BẢN ĐỒ SƠN HÀ cổ điển vẽ trên giấy dó; nhân vật cầm vũ khí đưa lên thế thủ oai phong, có luồng ánh kim chạy dọc lưỡi vũ khí, trong khi hai dải khăn vấn đầu màu đỏ thẫm và vạt áo chiến bào bay lượn mềm mại liên tục trong gió.',
    'tran-nhan-tong-lotus-halo':
      'Phía sau lưng nhân vật là một VẦNG HÀO QUANG TRĂNG TRÒN bằng giấy dó tỏa ánh sáng vàng ấm áp; nhân vật chắp tay hoặc nâng pháp khí với thần thái từ bi thoát tục, xung quanh có chim Hạc trắng cổ truyền vỗ cánh chậm rãi và những cánh hoa sen vàng lơ lửng bay lên.',
  };

  const motionSceneEn: Record<VietnameseMotionStyle, string> = {
    'nguyen-du-muse':
      'Multi-layered poetic storytelling animation (just like the classic Nguyễn Du scene): the character gently turns a page of an ancient book or raises a calligraphy brush, while closely behind them a semi-transparent ethereal 2D Vietnamese muse in soft pastel-pink silk gently plays a traditional lute with flowing silk ribbons, accompanied by a blooming peach-blossom branch dropping falling pink petals around the character.',
    'nguyen-trai-dragon-scroll':
      'Multi-layered imperial storytelling animation (like Nguyễn Trãi & Lý Công Uẩn): the character holds an unfolding golden imperial scroll glowing with floating golden runes, while closely behind their shoulders a traditional 2D Vietnamese Lý-Dynasty Golden Dragon (slender serpentine S-curve body, flowing mane) undulates and coils smoothly in a continuous loop.',
    'dinh-bo-linh-reed-moon':
      'Multi-layered heroic storytelling animation (like Đinh Bộ Lĩnh): directly behind the character is a warm parchment-gold full moon circle with white wild reed blossoms (cờ lau) swaying dynamically in the wind, while the character’s war cape and red headband ribbons billow powerfully.',
    'bui-thi-xuan-twin-swords':
      'Multi-layered martial storytelling animation (like Bùi Thị Xuân): directly behind the character is a compact antique Vietnamese parchment map screen panel, while the character holds their gleaming weapon with a metallic light sheen gliding along the blade, and long crimson headband ribbons and robe hems flutter fluidly in the breeze.',
    'tran-nhan-tong-lotus-halo':
      'Multi-layered zen storytelling animation (like Trần Nhân Tông): directly behind the character’s upper body is a warm glowing parchment-gold circular moon halo, with a traditional 2D white crane gently flapping its wings and golden lotus petals drifting upward.',
  };

  const imagePromptVi = `Hãy vẽ tranh minh họa nhân vật 2D PHẲNG VẼ TAY THUẦN VIỆT (Pure 2D Flat Hand-Drawn Vietnamese Historical Graphic Novel / Cel-Shaded Illustration, tỉ lệ dọc 9:16, độ phân giải 2K sắc nét):
- YÊU CẦU PHONG CÁCH NGHỆ THUẬT (QUAN TRỌNG NHẤT):
  1. Bắt buộc vẽ theo phong cách **2D phẳng nét mực đen rõ ràng, tô màu mảng phẳng chất liệu giấy dó/màu nước cổ điển Việt Nam** (giống hệt nét vẽ 2D của bộ tranh Nguyễn Du, Lý Công Uẩn, Đinh Bộ Lĩnh, Bùi Thị Xuân).
  2. **TUYỆT ĐỐI KHÔNG vẽ kiểu 3D, KHÔNG đổ bóng 3D CGI bóng bẩy, KHÔNG vẽ mặt V-line nhọn hay phong cách Tiên Hiệp/Cổ Trang Trung Quốc (NO 3D render, NO Chinese Xianxia/Manhua style)**.
- ĐẶC ĐIỂM KHUÔN MẶT & CỔ PHỤC VIỆT NAM:
  - Nhân vật: "${params.name}" (${params.title}) – nhân vật giả tưởng mang đậm hồn cốt Đại Việt, Hệ ${params.element}, Phái ${params.roleClass}.
  - Khuôn mặt: Gương mặt người Việt Nam truyền thống chân thực, sống mũi vừa phải, đôi mắt có hồn, thần thái điềm tĩnh uy nghiêm hoặc thanh tao mộc mạc chất Việt.
  - Trang phục (Việt Phục Cổ Truyền): ${params.visualDesc}. Họa tiết trang trí thuần Việt (hoa sen, trống đồng Đông Sơn, mây xoắn thời Lý-Trần, chim Lạc). Bảng màu: ${colorRuleByElement[params.element]}.
- ĐẠO CỤ & HIỆU ỨNG PHÍA SAU (${VIETNAMESE_MOTION_STYLE_LABELS[style].badge}):
  - Cầm ${params.weaponLabel}, kết hợp bối cảnh đạo cụ gắn liền sau lưng: ${params.spiritBeast}.
  - ${motionSceneVi[style]}
- BỐ CỤC KHUNG HÌNH & PHÔNG XANH (#00FF00):
  - Góc chính diện toàn thân từ đỉnh đầu tới hết mũi hài/giày (Full-body head-to-toe). Chừa khoảng trống phông xanh 15% ở cả 4 cạnh (trên, dưới, trái, phải) để cả nhân vật lẫn đạo cụ/rồng/hư ảnh phía sau nằm trọn vẹn 100% trong khung, KHÔNG BỊ CẮT GÓC.
  - Phông nền: Nền xanh lá cây thuần khiết chuẩn Chroma Key (#00FF00), phẳng tuyệt đối, không có chữ viết, không có mặt đất.`;

  const videoPromptVi = `Hãy tạo video hoạt hình 2D chuyển động lặp (Pure 2D hand-drawn animated idle loop 4-6 giây) cho nhân vật "${params.name}" (${params.title}) trên nền phông xanh lá cây thuần khiết (#00FF00 Chroma Key Green Screen):
- GIỮ NGUYÊN NÉT VẼ 2D THUẦN VIỆT: Giữ nguyên nét vẽ 2D phẳng nét mực đen và gương mặt người Việt Nam truyền thống, tuyệt đối không biến đổi thành 3D hay khuôn mặt Trung Quốc trong quá trình tạo chuyển động.
- GÓC MÁY CỐ ĐỊNH 100%: Camera khóa cứng (Static locked-off camera, NO zoom in, NO pan). Giữ nguyên toàn cảnh nhân vật từ đầu đến chân và toàn bộ hiệu ứng phía sau nằm gọn trong khung hình với lề trống 15%, không phóng to làm cắt mất chân, tà áo hay rồng/hư ảnh.
- KỊCH BẢN CHUYỂN ĐỘNG ĐẶC SẮC (${VIETNAMESE_MOTION_STYLE_LABELS[style].badge}):
  ${motionSceneVi[style]}
- Tà áo Việt phục (Áo Tấc / Giao Lĩnh / Chiến Bào) và dải khăn/tóc đung đưa mềm mại đa lớp, ánh sáng lấp lánh nhẹ trên ${params.weaponLabel}.
- Phông nền xanh lá cây #00FF00 đồng nhất, sạch sẽ, không ám xanh lên trang phục (no green spill).`;

  const combinedPromptEn = `Pure 2D flat hand-drawn Vietnamese historical graphic novel illustration and seamless 2D cel-shaded idle animation loop on a solid pure chroma-key green screen background (#00FF00).
STYLE & ETHNICITY RULES (CRITICAL):
- Pure 2D flat comic/graphic-novel line-art with crisp dark ink outlines and flat matte watercolor/parchment shading (matching classic 2D Vietnamese historical game art).
- STRICTLY NO 3D rendering, NO 2.5D CGI, NO glossy plastic 3D shading, NO Unreal Engine look.
- Authentic Vietnamese facial features (natural Vietnamese bone structure, expressive dark eyes, dignified and grounded Vietnamese demeanor — STRICTLY NO Chinese Xianxia/Wuxia doll face, NO sharp V-line anime chin, NO Chinese Hanfu style).
CHARACTER & TRADITIONAL VIETNAMESE ATTIRE (VIỆT PHỤC):
- Character: "${params.name}" (${params.title}), original fictional Đại Việt character, ${params.element} Element, ${params.roleClass} class.
- Attire: ${params.visualDesc} featuring authentic Vietnamese traditional attire (Áo Tấc, Áo Giao Lĩnh, Áo Viên Lĩnh, Khăn Đóng, or Đại Việt scale armor with Đông Sơn bronze drum & Vietnamese lotus motifs). Color palette: ${colorRuleEn[params.element]}.
- Weapon & Companion Element: Wielding ${params.weaponLabel} with ${params.spiritBeast}.
MULTI-LAYERED STORYTELLING ANIMATION (CRITICAL):
- ${motionSceneEn[style]}
FRAMING & CAMERA:
- Full-body head-to-toe shot (sitting on a compact rock or standing in full posture) with a generous 15% empty #00FF00 green margin around all four edges (top, bottom, left, right) so the character, shoes, weapon, and background storytelling elements are 100% inside the frame with ZERO cropping.
- Static locked-off camera, ZERO zoom, ZERO camera pan. Flat uniform #00FF00 green background, no green spill.`;

  return {
    imagePromptVi,
    videoPromptVi,
    combinedPromptEn,
  };
}

export const BUILTIN_FICTIONAL_PROMPTS: Record<string, GeminiCharacterPromptPack> = {
  'mac-huyen-tu': {
    retainerId: 'mac-huyen-tu',
    fictionalName: 'Mặc Huyền Tử',
    fictionalTitle: 'Thiên Cơ Các Chủ • Phong Cách Thi Nhân Nguyễn Du & Nguyễn Trãi',
    element: 'Thủy',
    roleClass: 'Học Sĩ',
    motionStyle: 'nguyen-du-muse',
    weaponAndSpirit: 'Sách Cổ Bút Nghiên, Hư Ảnh Giai Nhân Đàn Nguyệt & Hoa Đào Rơi',
    costumePaletteNote:
      'Áo Tấc Ngũ Thân xanh chàm Đại Việt, quần lụa trắng, Khăn Đóng truyền thống (Thuần Việt 2D 100%)',
    ...buildFictionalGeminiPrompt({
      name: 'Mặc Huyền Tử',
      title: 'Thiên Cơ Các Chủ',
      element: 'Thủy',
      roleClass: 'Học Sĩ',
      motionStyle: 'nguyen-du-muse',
      weaponLabel: 'quyển sách cổ mở trên tay trái và bút lông điểm mực',
      visualDesc:
        'Nam học sĩ người Việt Nam thanh lịch ngồi tựa tự nhiên trên một tảng đá xanh rêu phong gọn gàng, mặc Áo Tấc ngũ thân tay rộng màu xanh chàm truyền thống Việt Nam (indigo blue) bên ngoài quần lụa trắng ống rộng, đầu đội Khăn Đóng (khăn xếp) màu xanh chàm đồng bộ, đi hài đen cổ truyền, gương mặt thư sinh thuần Việt điềm đạm sâu sắc giống phong cách tranh vẽ 2D Nguyễn Du',
      spiritBeast:
        'hư ảnh thiếu nữ Việt mặc áo giao lĩnh lụa hồng phấn đang gảy đàn bên cành hoa đào nở rộ thả cánh hoa rơi lả tả',
    }),
  },
  'hoang-thach-quoc-su': {
    retainerId: 'hoang-thach-quoc-su',
    fictionalName: 'Hoàng Thạch Quốc Sư',
    fictionalTitle: 'Kim Cương Hộ Pháp • Phong Cách Quân Sư Nguyễn Trãi & Rồng Thời Lý',
    element: 'Thổ',
    roleClass: 'Học Sĩ',
    motionStyle: 'nguyen-trai-dragon-scroll',
    weaponAndSpirit: 'Cuộn Thiên Thư Bình Ngô & Rồng Vàng Thời Lý 2D Uốn Lượn',
    costumePaletteNote:
      'Áo Giao Lĩnh / Viên Lĩnh Đại Việt thêu hoa văn thời Lý-Lê, mũ Bình Thiên/Cánh Chuồn (Thuần Việt 2D 100%)',
    ...buildFictionalGeminiPrompt({
      name: 'Hoàng Thạch Quốc Sư',
      title: 'Kim Cương Hộ Pháp',
      element: 'Thổ',
      roleClass: 'Học Sĩ',
      motionStyle: 'nguyen-trai-dragon-scroll',
      weaponLabel: 'dải lụa Chiếu Thư vàng kim mở rộng trên hai bàn tay',
      visualDesc:
        'Bậc đại thần / quốc sư người Việt Nam trung niên uy nghiêm với chòm râu đen gọn gàng, gương mặt chữ điền thuần Việt hiền minh chính trực, mặc lễ phục triều đình Đại Việt nhiều lớp (áo Giao Lĩnh kết hợp Viên Lĩnh màu vàng hoàng thổ, đỏ trầm và chàm đen, trước bụng thêu hoa văn chữ Á và trống đồng Đông Sơn), đầu đội mũ triều đình Đại Việt',
      spiritBeast:
        'Rồng Vàng thời Lý nét vẽ 2D truyền thống Việt Nam uốn lượn mềm mại hình chữ S từ sau lưng vươn đầu lên phía trên vai phải',
    }),
  },
  'van-da-hanh': {
    retainerId: 'van-da-hanh',
    fictionalName: 'Vân Dạ Hành',
    fictionalTitle: 'Ảnh Nguyệt Thống Lĩnh • Phong Cách Võ Tướng Khăn Vấn & Song Kiếm',
    element: 'Kim',
    roleClass: 'Hộ Vệ',
    motionStyle: 'bui-thi-xuan-twin-swords',
    weaponAndSpirit: 'Song Kiếm Đại Việt, Dải Khăn Đỏ Bay & Bình Phong Cổ Đồ Sơn Hà',
    costumePaletteNote:
      'Giáp vảy đồng Đại Việt, áo chiến bào đỏ rượu/đen, khăn vấn đầu đỏ truyền thống (Thuần Việt 2D 100%)',
    ...buildFictionalGeminiPrompt({
      name: 'Vân Dạ Hành',
      title: 'Ảnh Nguyệt Thống Lĩnh',
      element: 'Kim',
      roleClass: 'Hộ Vệ',
      motionStyle: 'bui-thi-xuan-twin-swords',
      weaponLabel: 'cặp Song Kiếm thép sáng đưa chéo trước ngực tạo vệt kiếm quang sắc bén',
      visualDesc:
        'Võ tướng trẻ người Việt Nam cương nghị góc cạnh, đầu quấn khăn vấn chiến trận màu đỏ thẫm với hai dải lụa đỏ dài bay ra sau, khoác áo chiến bào Đại Việt màu tím than/đỏ trầm bên ngoài lớp giáp vảy sắt cổ truyền ở cầu vai và vạt trước, thắt đai lưng lụa đỏ, chân đi ủng da chiến trận',
      spiritBeast:
        'bức bình phong cổ đồ sơn hà Đại Việt bằng giấy dó có ấn triện cổ đặt gọn phía sau lưng',
    }),
  },
  'viem-lan-chien-tuong': {
    retainerId: 'viem-lan-chien-tuong',
    fictionalName: 'Viêm Lân Chiến Tướng',
    fictionalTitle: 'Xích Diễm Đô Thống • Phong Cách Vạn Thắng Vương Cờ Lau & Trăng Tròn',
    element: 'Hỏa',
    roleClass: 'Hộ Vệ',
    motionStyle: 'dinh-bo-linh-reed-moon',
    weaponAndSpirit: 'Trường Đao Đông Sơn, Vầng Trăng Giấy Dó & Cờ Lau Trắng Phất Phơ',
    costumePaletteNote:
      'Giáp đồng chạm hoa văn Đông Sơn, áo lót trắng ngà, áo choàng nâu đỏ (Thuần Việt 2D 100%)',
    ...buildFictionalGeminiPrompt({
      name: 'Viêm Lân Chiến Tướng',
      title: 'Xích Diễm Đô Thống',
      element: 'Hỏa',
      roleClass: 'Hộ Vệ',
      motionStyle: 'dinh-bo-linh-reed-moon',
      weaponLabel: 'thanh Trường Đao Đại Việt đeo ngang hông và bàn tay trái nắm quyền uy dũng',
      visualDesc:
        'Đại tướng quân người Việt Nam oai phong lẫm liệt với gương mặt nam tính thuần Việt, râu cằm ngắn gọn gàng, đội mũ giáp đồng Đâu Mâu Việt cổ chạm cánh chim Lạc, mặc giáp ngực bằng đồng thau chạm nổi hoa văn cổ trên nền áo chiến bào trắng và giáp vảy đen, thắt đai lụa đỏ, áo choàng rộng tung bay mạnh mẽ',
      spiritBeast:
        'vầng trăng tròn lớn bằng giấy dó cổ điển và những bông Cờ Lau trắng phất phơ trong gió ngay phía sau lưng',
    }),
  },
  'thanh-moc-tien-quan': {
    retainerId: 'thanh-moc-tien-quan',
    fictionalName: 'Thanh Mộc Tiên Quan',
    fictionalTitle: 'Bách Thảo Linh Y • Phong Cách Trúc Lâm Hào Quang & Hạc Trắng',
    element: 'Mộc',
    roleClass: 'Y Sư',
    motionStyle: 'tran-nhan-tong-lotus-halo',
    weaponAndSpirit: 'Trượng Trúc / Hồ Lô Linh Đan, Vầng Hào Quang Giấy Dó & Bạch Hạc',
    costumePaletteNote:
      'Áo Giao Lĩnh màu vàng nghệ trầm và trắng ngà giấy dó, tránh màu xanh lá tươi (Thuần Việt 2D 100%)',
    ...buildFictionalGeminiPrompt({
      name: 'Thanh Mộc Tiên Quan',
      title: 'Bách Thảo Linh Y',
      element: 'Mộc',
      roleClass: 'Y Sư',
      motionStyle: 'tran-nhan-tong-lotus-halo',
      weaponLabel: 'cây gậy trúc cổ truyền hoặc hồ lô thuốc nam bằng gỗ quý cùng chuỗi tràng hạt gỗ',
      visualDesc:
        'Bậc danh y / thiền sư người Việt Nam có gương mặt hiền từ thanh tịnh thuần Việt, mặc áo Giao Lĩnh / áo cà sa lụa dệt hoa văn chữ Thọ màu vàng nghệ trầm khoác ngoài lớp áo lụa trắng ngà nhiều tầng, phong thái ung dung tự tại đậm chất Thiền phái Trúc Lâm Việt Nam',
      spiritBeast:
        'vầng hào quang trăng tròn màu vàng giấy dó ấm áp tỏa sáng sau lưng cùng chim Hạc trắng và hoa sen vàng bay nhẹ',
    }),
  },
  'linh-lung-quan-chua': {
    retainerId: 'linh-lung-quan-chua',
    fictionalName: 'Linh Lung Quận Chúa',
    fictionalTitle: 'Chu Tước Vũ Cơ • Phong Cách Mỹ Nhân Cung Đình Nhật Bình & Hoa Đào',
    element: 'Hỏa',
    roleClass: 'Thự Quan',
    motionStyle: 'nguyen-du-muse',
    weaponAndSpirit: 'Quạt Giấy Dó Đề Thơ, Đàn Tranh & Cành Đào Phượng Vũ Rơi Cánh Hoa',
    costumePaletteNote:
      'Áo Nhật Bình / Giao Lĩnh cung đình Việt Nam màu đỏ son & vàng kim, khăn vành dây (Thuần Việt 2D 100%)',
    ...buildFictionalGeminiPrompt({
      name: 'Linh Lung Quận Chúa',
      title: 'Chu Tước Vũ Cơ',
      element: 'Hỏa',
      roleClass: 'Thự Quan',
      motionStyle: 'nguyen-du-muse',
      weaponLabel: 'chiếc Quạt Giấy Dó vẽ hoa sen vàng và cuốn thi tập cổ trên tay',
      visualDesc:
        'Nữ quý tộc / quận chúa người Việt Nam có gương mặt trái xoan thanh tú dịu dàng thuần Việt (không phải mặt V-line Trung Quốc), mặc Áo Nhật Bình / Áo Giao Lĩnh cung đình Đại Việt màu đỏ son thêu chim phượng và hoa sen bằng chỉ vàng kim, cổ áo đeo kiềng vàng truyền thống, đầu đội Khăn Vành Dây cung đình Việt Nam đính trâm phượng',
      spiritBeast:
        'khung tranh cành hoa đào nở rộ và hư ảnh chim Phượng Hoàng / Chim Lạc nét vẽ 2D dân gian Việt Nam thả mưa cánh hoa đào rơi lả tả',
    }),
  },
};

export function getGeminiPromptForRetainer(retainer: {
  id: string;
  name: string;
  title: string;
  element: ElementType;
  roleClass: RoleClass;
  weaponLabel: string;
}): GeminiCharacterPromptPack {
  if (BUILTIN_FICTIONAL_PROMPTS[retainer.id]) {
    return BUILTIN_FICTIONAL_PROMPTS[retainer.id];
  }

  const defaultStyle: VietnameseMotionStyle =
    retainer.id === 'nguyen-du' || retainer.id === 'ho-xuan-huong'
      ? 'nguyen-du-muse'
      : retainer.id === 'ly-cong-uan' || retainer.id === 'main-char'
      ? 'nguyen-trai-dragon-scroll'
      : retainer.id === 'dinh-bo-linh'
      ? 'dinh-bo-linh-reed-moon'
      : retainer.id === 'tran-nhan-tong' || retainer.id === 'lan-ong'
      ? 'tran-nhan-tong-lotus-halo'
      : 'bui-thi-xuan-twin-swords';

  return {
    retainerId: retainer.id,
    fictionalName: `${retainer.name} (Phong Cách 2D Thuần Việt)`,
    fictionalTitle: retainer.title,
    element: retainer.element,
    roleClass: retainer.roleClass,
    motionStyle: defaultStyle,
    weaponAndSpirit: retainer.weaponLabel,
    costumePaletteNote: `Việt Phục cổ truyền Hệ ${retainer.element}, nét vẽ 2D phẳng nét mực đen (Không 3D, Không Trung Quốc, Không xanh lá #00FF00)`,
    ...buildFictionalGeminiPrompt({
      name: retainer.name,
      title: retainer.title,
      element: retainer.element,
      roleClass: retainer.roleClass,
      motionStyle: defaultStyle,
      weaponLabel: retainer.weaponLabel,
      visualDesc: `Nhân vật người Việt Nam mặc Việt Phục cổ truyền Đại Việt (Áo Tấc / Giao Lĩnh / Viên Lĩnh / Giáp Đại Việt) phái ${retainer.roleClass} Hệ ${retainer.element}, gương mặt thuần Việt chân thực, nét vẽ 2D phẳng mực đen`,
      spiritBeast: `bối cảnh đạo cụ 2D truyền thống Việt Nam (${VIETNAMESE_MOTION_STYLE_LABELS[defaultStyle].title})`,
    }),
  };
}

export const CREATIVE_FICTIONAL_PRESETS: {
  name: string;
  title: string;
  dynasty: string;
  rarity: RarityType;
  element: ElementType;
  roleClass: RoleClass;
  roleTag: string;
  motionStyle: VietnameseMotionStyle;
  weaponLabel: string;
  spiritBeast: string;
  visualDesc: string;
  lore: string;
  quote: string;
}[] = [
  {
    name: 'Ức Trai Tinh Quân',
    title: 'Bình Ngô Đại Quân Sư',
    dynasty: 'Lam Sơn Các (Giả Tưởng)',
    rarity: 'UR',
    element: 'Thủy',
    roleClass: 'Học Sĩ',
    roleTag: 'Mưu Lược • Khống Chế',
    motionStyle: 'nguyen-trai-dragon-scroll',
    weaponLabel: 'Cuộn Bình Ngô Thiên Thư & Bút Lông Sao Khuê',
    spiritBeast: 'Rồng Vàng Thời Lý-Lê 2D uốn lượn mềm mại & Sao Khuê tỏa sáng',
    visualDesc:
      'Bậc đại quân sư người Việt Nam có gương mặt thông tuệ thanh cao thuần Việt, râu dài ba chòm, mặc Áo Giao Lĩnh / Áo Tấc màu xanh chàm Đại Việt thêu vân mây, đầu đội mũ Cánh Chuồn hoặc Khăn Đóng truyền thống, hai tay mở cuộn chiếu thư phát sáng',
    lore: 'Lấy cảm hứng từ thần thái bậc đại quân sư đất Việt nhưng thuộc thế giới giả tưởng Lam Sơn Các, văn chương của ngài sáng tựa sao Khuê, một cuộn thiên thư định đoạt giang sơn.',
    quote: 'Lấy đại nghĩa để thắng hung tàn, đem chí nhân mà thay cường bạo!',
  },
  {
    name: 'Tố Như Mặc Khách',
    title: 'Đoạn Trường Thi Tiên',
    dynasty: 'Hồng Lĩnh Viện (Giả Tưởng)',
    rarity: 'UR',
    element: 'Thủy',
    roleClass: 'Học Sĩ',
    roleTag: 'Thi Ca • Giảm Nộ',
    motionStyle: 'nguyen-du-muse',
    weaponLabel: 'Thi Tập Cổ & Đàn Nguyệt Tri Âm',
    spiritBeast: 'Hư ảnh giai nhân áo lụa hồng gảy đàn & Cành hoa đào rơi cánh hoa lả tả',
    visualDesc:
      'Nam thi nhân người Việt Nam ngồi trên tảng đá xanh, mặc Áo Tấc ngũ thân màu xanh chàm đậm và quần lụa trắng, đầu đội Khăn Đóng xanh chàm truyền thống Việt Nam, gương mặt trầm tư thanh nhã cầm quyển sách mở',
    lore: 'Thi tiên giả tưởng của Hồng Lĩnh Viện, mỗi vần thơ ngâm lên đều gọi hư ảnh giai nhân gảy khúc đàn đoạn trường cùng mưa hoa đào làm say lòng vạn quân.',
    quote: 'Trăm năm trong cõi người ta, chữ tâm kia mới bằng ba chữ tài!',
  },
  {
    name: 'Lôi Vũ Đại Tướng',
    title: 'Kim Ngô Vệ Thống Soái',
    dynasty: 'Thiên Lôi Điện',
    rarity: 'UR',
    element: 'Kim',
    roleClass: 'Hộ Vệ',
    roleTag: 'Tiên Phong • Bạo Kích',
    motionStyle: 'dinh-bo-linh-reed-moon',
    weaponLabel: 'Trường Đao Đông Sơn & Cờ Lệnh Đại Việt',
    spiritBeast: 'Vầng trăng tròn giấy dó cổ điển & Cờ Lau trắng phất phơ mạnh mẽ',
    visualDesc:
      'Nam chiến tướng người Việt Nam vạm vỡ uy nghiêm, đội mũ giáp đồng Đông Sơn, mặc giáp vảy đồng và áo chiến bào trắng, áo choàng nâu đỏ tung bay mạnh mẽ trong gió',
    lore: 'Thống lĩnh thiết kỵ trấn giữ biên ải giả tưởng, đứng dưới vầng trăng tròn và cờ lau phất phơ, một đao vung lên vạn quân quy phục.',
    quote: 'Cờ lau phất dậy dưới trăng, sơn hà một dải vững bền ngàn thu!',
  },
  {
    name: 'Hồng Liên Nữ Tướng',
    title: 'Tây Đô Đô Đốc',
    dynasty: 'Xích Vân Doanh',
    rarity: 'UR',
    element: 'Hỏa',
    roleClass: 'Hộ Vệ',
    roleTag: 'Tiên Phong • Đánh Lan',
    motionStyle: 'bui-thi-xuan-twin-swords',
    weaponLabel: 'Song Kiếm Trấn Ải & Ấn Sơn Hà',
    spiritBeast: 'Bức bình phong cổ đồ sơn hà giấy dó & Dải khăn vấn đỏ tung bay',
    visualDesc:
      'Nữ tướng người Việt Nam kiên cường sắc sảo, đầu quấn khăn vấn chiến trận màu đỏ thẫm với hai dải lụa đỏ dài bay trong gió, mặc chiến bào đỏ rượu và giáp vảy cổ truyền Đại Việt, hai tay cầm song kiếm',
    lore: 'Nữ đô đốc giả tưởng của Xích Vân Doanh, song kiếm múa lên như ánh chớp trước bức cổ đồ sơn hà.',
    quote: 'Phận má hồng khoác chiến bào, song kiếm vung lên giữ yên bờ cõi!',
  },
  {
    name: 'Trúc Lâm Tiên Y',
    title: 'Vân Sơn Thánh Y',
    dynasty: 'Yên Vân Tự',
    rarity: 'SSR',
    element: 'Mộc',
    roleClass: 'Y Sư',
    roleTag: 'Hồi Phục • Thanh Tẩy',
    motionStyle: 'tran-nhan-tong-lotus-halo',
    weaponLabel: 'Trượng Trúc Cổ & Hồ Lô Linh Được',
    spiritBeast: 'Vầng hào quang trăng tròn giấy dó ấm áp & Chim Hạc trắng hoa sen vàng',
    visualDesc:
      'Bậc danh y / thiền sư người Việt Nam hiền từ mặc áo Giao Lĩnh vàng nghệ trầm khoác ngoài áo lụa trắng ngà nhiều lớp, tay chống gậy trúc cổ truyền',
    lore: 'Ẩn sĩ giả tưởng nơi đỉnh Yên Vân, phía sau luôn tỏa vầng hào quang trăng tròn ấm áp cứu độ bá tánh.',
    quote: 'Trúc xanh in bóng trăng tròn, một bầu linh dược cứu người lầm than!',
  },
];
