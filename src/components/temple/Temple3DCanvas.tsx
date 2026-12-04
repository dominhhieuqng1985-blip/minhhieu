import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Compass,
  Volume2,
  VolumeX,
  ShoppingBag,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Maximize2,
  Minimize2,
  LogOut,
} from 'lucide-react';
import { speakViaStudioVoiceApi, stopSpeaking } from '../../utils/buddhistAudio';
import { MINH_HIEU_LE_CHUA_VOICE_ID } from '../../utils/everai';

export interface TempleHallInfo {
  id: string;
  name: string;
  title: string;
  coord: { x: number; z: number };
  description: string;
  statueName: string;
  icon: string;
  speechText: string;
}

/**
 * Creates dynamic high-resolution calligraphy canvas textures for pagoda signboards (Hoành phi)
 */
function createSignCanvasTexture(title: string, sub?: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#4a0d0d'; // Sơn son gụ đỏ
    ctx.fillRect(0, 0, 512, 140);

    // Khung viền thếp vàng kép
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 128);
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 484, 112);

    // Chữ thư pháp vàng ánh kim
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 44px "Times New Roman", "Palatino Linotype", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 6;
    ctx.fillText(title, 256, sub ? 56 : 70);

    if (sub) {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(sub, 256, 106);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Creates dynamic calligraphy canvas textures for vertical temple couplets (Câu đối sơn son)
 */
function createCoupletCanvasTexture(chars: string[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#3a0808';
    ctx.fillRect(0, 0, 128, 512);

    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 120, 504);

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 28px "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 4;

    const step = 440 / Math.max(chars.length, 1);
    chars.forEach((char, idx) => {
      ctx.fillText(char, 64, 50 + idx * step);
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export const TEMPLE_HALLS: TempleHallInfo[] = [
  {
    id: 'cong-tam-quan',
    name: 'Cổng Tam Quan & Hộ Pháp',
    title: 'Cổng Tam Quan • Đại Bi Cổ Tự',
    coord: { x: 0, z: 24 },
    description: 'Cổng Tam Quan 3 lối đi tượng trưng Tam Giải Thoát Môn (Không Môn, Vô Tướng Môn, Vô Tác Môn). Tôn trí 2 vị Đại Hộ Pháp: Vi Đà Tôn Thiên và Tiêu Diện Đại Sĩ, đôi sư tử đá uy nghi trấn giữ tà khí.',
    statueName: 'Hộ Pháp Vi Đà & Tiêu Diện Đại Sĩ',
    icon: '⛩️',
    speechText: 'Nam Mô A Di Đà Phật. Kính chào quý Phật tử đã bước chân qua Cổng Tam Quan Đại Bi Cổ Tự. Nguyện cầu thân tâm an lạc, trút bỏ mọi muộn phiền nơi cõi trần.',
  },
  {
    id: 'cau-bach-ngoc',
    name: 'Cầu Bạch Ngọc & Tịnh Tâm Hồ',
    title: 'Tịnh Tâm Liên Trì & Cầu Bạch Ngọc',
    coord: { x: 0, z: 16 },
    description: 'Cầu đá vòm Bạch Ngọc bắc ngang hồ sen Tịnh Tâm Liên Trì thanh khiết, ngàn đóa sen hồng nở rộ, soi bóng mây trời thanh tịnh.',
    statueName: 'Hồ Sen Bát Nhã & Cầu Đá Vòm',
    icon: '🌉',
    speechText: 'Bước qua Cầu Bạch Ngọc, quý vị như bước qua cầu Bát Nhã, rửa sạch bụi trần, tâm hoa nở rộ như sen ngát hương trong hồ Tịnh Tâm.',
  },
  {
    id: 'san-chua-dai-lu',
    name: 'Sân Chùa & Đại Lư Đồng',
    title: 'Đại Sân Chùa • Lư Đồng Khổng Lồ',
    coord: { x: 0, z: 9 },
    description: 'Sân chùa lát đá hoa cương cổ kính rợp bóng bồ đề, trung tâm tôn trí Đại Lư Đồng ngàn cân tỏa khói trầm hương nghi ngút nối liền trời đất.',
    statueName: 'Đại Lư Đồng Ngàn Cân & Cây Bồ Đề Cổ Thụ',
    icon: '🔥',
    speechText: 'Nam Mô Bổn Sư Thích Ca Mâu Ni Phật. Trước mặt quý Phật tử là Đại Lư Đồng ngàn cân tỏa khói hương trầm, nguyện khói hương quyện mười phương chư Phật gia hộ bình an.',
  },
  {
    id: 'tien-duong',
    name: 'Tiền Đường (Bái Đường)',
    title: 'Tiền Đường • Sảnh Lễ Bái Tam Bảo',
    coord: { x: 0, z: 4.5 },
    description: 'Tiền sảnh bái đường trước khi bước vào Chánh Điện, nơi phật tử phủ phục chiêm bái, chuông gia trì ngân vang cùng mõ gỗ mít thức tỉnh trần tâm.',
    statueName: 'Đại Hồng Chuông Gia Trì & Bàn Lễ Thập Phương',
    icon: '🙏',
    speechText: 'Nam Mô Bổn Sư Thích Ca Mâu Ni Phật. Mời quý Phật tử dừng chân tại Tiền Đường chỉnh đốn y phục, chí tâm đảnh lễ Tam Bảo trước khi bước vào Đại Hùng Bảo Điện.',
  },
  {
    id: 'chanh-dien',
    name: 'Đại Hùng Bảo Điện (Chánh Điện)',
    title: 'Chánh Điện • Phật Thích Ca Mâu Ni',
    coord: { x: 0, z: 0 },
    description: 'Chánh điện uy nghiêm bậc nhất, thờ Phật Thích Ca Mâu Ni ngự tòa sen vàng rực rỡ, hai bên có Tôn Giả Ca Diếp và Tôn Giả A Nan thị giả, bàn thờ tam bảo ngát hương trầm và ngũ quả.',
    statueName: 'Đức Bổn Sư Thích Ca Mâu Ni Phật',
    icon: '🪷',
    speechText: 'Nam Mô Bổn Sư Thích Ca Mâu Ni Phật. Trước mắt quý Phật tử là Đại Hùng Bảo Điện trang nghiêm, nơi tôn trí kim thân Đức Bổn Sư trên bảo đài sen vàng tỏa sáng muôn phương.',
  },
  {
    id: 'nha-to',
    name: 'Hậu Tổ (Nhà Tổ Trúc Lâm)',
    title: 'Tổ Đường • Tam Tổ Trúc Lâm & Đạt Ma',
    coord: { x: 0, z: -8.5 },
    description: 'Tổ đường tôn kính phụng thờ Tổ Sư Đạt Ma và Tam Tổ Trúc Lâm Yên Tử (Trần Nhân Tông, Pháp Loa, Huyền Quang) cùng chư vị tiền bối Tổ Sư khai sơn lập tự.',
    statueName: 'Tam Tổ Trúc Lâm & Đạt Ma Sư Tổ',
    icon: '🏮',
    speechText: 'Nam Mô Sư Tổ Đạt Ma Tôn Giả, Nam Mô Tam Tổ Trúc Lâm. Nơi đây tôn kính công đức chư vị tiền bối đã truyền trao ngọn đèn chánh pháp lưu truyền vạn thế.',
  },
  {
    id: 'dien-quan-am',
    name: 'Điện Bồ Tát Quán Thế Âm',
    title: 'Quan Âm Các • Bồ Tát Từ Bi',
    coord: { x: -18, z: 2 },
    description: 'Điện Quan Âm lộ thiên ngự giữa đảo sen thanh khiết, tôn tượng Mẹ Từ Bi tạc từ đá cẩm thạch trắng ngà, tay cầm nhành dương liễu và bình tịnh thủy rưới mát cõi lòng.',
    statueName: 'Đại Bi Quán Thế Âm Bồ Tát',
    icon: '🕊️',
    speechText: 'Nam Mô Đại Bi Quán Thế Âm Bồ Tát. Quý vị đang diện kiến tôn tượng Bồ Tát Quán Thế Âm, tay cầm nhành dương liễu và bình tịnh thủy cam lộ rưới tắt mọi khổ đau nhân gian.',
  },
  {
    id: 'dien-dia-tang',
    name: 'Điện Đại Nguyện Địa Tạng Vương',
    title: 'U Minh Điện • Cứu Độ U Minh',
    coord: { x: 18, z: 2 },
    description: 'Nơi thờ Bồ Tát Địa Tạng Vương thủ trì tích trượng 12 khoen vàng và ngọc như ý chiếu soi cõi tối tăm, đại nguyện cứu độ cửu huyền thất tổ vãng sanh.',
    statueName: 'Đại Nguyện Địa Tạng Vương Bồ Tát',
    icon: '⚜️',
    speechText: 'Nam Mô Đại Nguyện Địa Tạng Vương Bồ Tát. Địa ngục vị không, thệ bất thành Phật. Nơi đây quý vị có thể thắp hương cầu siêu cho cửu huyền thất tổ vãng sanh tịnh độ.',
  },
  {
    id: 'phap-duong',
    name: 'Pháp Đường Giảng Kinh',
    title: 'Pháp Đường • Khai Mở Trí Tuệ',
    coord: { x: -18, z: -14 },
    description: 'Nơi thuyết giảng giáo lý Phật đà, bục giảng trang nghiêm, tôn tượng Đức Phật Dược Sư Lưu Ly Quang, các hàng bồ đoàn nâu vàng tĩnh tọa dành cho đại chúng tu tập.',
    statueName: 'Đức Phật Dược Sư Lưu Ly Quang',
    icon: '🧘',
    speechText: 'A Di Đà Phật. Pháp Đường là nơi chư tôn đức thuyết pháp truyền trao tuệ giác. Quý Phật tử có thể tĩnh tọa niệm Phật, nuôi dưỡng chánh niệm an nhiên.',
  },
  {
    id: 'tang-kinh-cac',
    name: 'Tàng Kinh Các Bát Nhã',
    title: 'Tàng Kinh Các • Thư Viện Tam Tạng',
    coord: { x: 18, z: -14 },
    description: 'Lầu tàng kinh 2 tầng mái cổ kính lưu giữ hàng vạn pho kinh điển Phật giáo cổ xưa: Bát Nhã, Pháp Hoa, Hoa Nghiêm, Lăng Nghiêm cuộn chỉ vàng truyền đời.',
    statueName: 'Tam Tạng Kinh Điển Thiêng',
    icon: '📜',
    speechText: 'Chào mừng quý đạo hữu đến Tàng Kinh Các, kho tàng trí tuệ chứa đựng vô lượng pháp bảo vi diệu của mười phương chư Phật.',
  },
  {
    id: 'thien-duong',
    name: 'Thiền Đường Tĩnh Tâm',
    title: 'Thiền Đường • Tham Thiền Chỉ Quán',
    coord: { x: -28, z: -4 },
    description: 'Không gian thiền môn tịch tĩnh, sàn gỗ mộc mạc, các hàng bồ đoàn nâu trầm dành riêng cho chư hành giả tọa thiền, xua tan mọi tán loạn trần gian.',
    statueName: 'Tòa Sen Thiền Định Vô Tướng',
    icon: '🕯️',
    speechText: 'Nam Mô A Di Đà Phật. Thiền Đường là chốn thanh tịnh nhất chốn tùng lâm. Mời quý vị hít vào tâm tĩnh lặng, thở ra miệng mỉm cười, an trú trong giây phút hiện tại.',
  },
  {
    id: 'trai-duong',
    name: 'Trai Đường Thanh Tịnh',
    title: 'Trai Đường • Thọ Trai Chánh Niệm',
    coord: { x: 28, z: -4 },
    description: 'Nơi đại chúng Tăng Ni và Phật tử đồng thọ trai thanh tịnh quá đường, các dãy bàn gỗ mộc mạc, biển hoành phi "TRI TÚC AN LẠC" răn dạy biết ơn bát cơm đàn na tín thí.',
    statueName: 'Bàn Thờ Giám Trai Sứ Giả',
    icon: '🥣',
    speechText: 'A Di Đà Phật. Đây là Trai Đường, nơi quý Phật tử thọ dụng cơm chay thanh tịnh trong sự im lặng chánh niệm và lòng tri ân sâu sắc công ơn trời đất người gieo trồng.',
  },
  {
    id: 'khach-duong',
    name: 'Khách Đường & Phương Trượng',
    title: 'Khách Đường • Trà Đàm Viện Chủ',
    coord: { x: -28, z: 8 },
    description: 'Phòng tiếp đón thập phương thiện tín, các vị tôn túc hòa thượng và chư khách quý, bàn trà ấm áp nơi Thầy Trụ Trì chia sẻ lời khuyên đạo đời gỡ rối tơ lòng.',
    statueName: 'Bàn Trà Đạo & Tranh Thủy Mặc',
    icon: '🍵',
    speechText: 'Chào mừng quý khách quý đến Khách Đường. Xin kính mời một chén trà thơm thanh đạm, trò chuyện Phật pháp để lòng nhẹ nhàng như mây trôi.',
  },
  {
    id: 'tang-xa',
    name: 'Tăng Xá & Ni Liêu',
    title: 'Tăng Xá • Chốn An Cư Tu Học',
    coord: { x: 28, z: 8 },
    description: 'Dãy liêu phòng mộc mạc đơn sơ, nơi chư Tăng Ni an cư kiết hạ, sớm hôm kinh kệ chuông mõ tu tập giới định tuệ nghiêm cẩn.',
    statueName: 'Khu Nhà An Cư Thanh Tịnh',
    icon: '🏡',
    speechText: 'A Di Đà Phật. Đây là Tăng Xá và Ni Liêu, nơi lưu trú của chư Tăng Ni ngày đêm tu học phụng sự Tam Bảo. Xin giữ gìn im lặng trang nghiêm.',
  },
  {
    id: 'nha-tru',
    name: 'Hương Tích Xá (Bếp Chùa)',
    title: 'Nhà Trù • Nấu Cơm Chay Công Quả',
    coord: { x: 28, z: -16 },
    description: 'Bếp chùa ấm cúng ngạt ngào mùi cơm mới và rau củ thanh đạm, những chiếc chảo đại đồng, củi lửa và ấm nước sôi thơm thảo của quý Phật tử phát tâm công quả.',
    statueName: 'Hương Tích Xá Công Đức',
    icon: '🍲',
    speechText: 'A Di Đà Phật. Đây là Hương Tích Xá - Nhà Trù của chùa, nơi ươm mầm công đức qua từng bữa cơm chay nuôi dưỡng thân tâm đại chúng.',
  },
  {
    id: 'thap-chuong',
    name: 'Tháp Đại Hồng Chung & Gác Trống',
    title: 'Tháp Chuông Bát Giác & Trống Bát Nhã',
    coord: { x: -18, z: 14 },
    description: 'Tháp chuông bát giác 3 tầng mái cao vút, treo Đại Hồng Chung bằng đồng thiêng ngàn cân khắc chữ Phạn, bên cạnh là Trống Bát Nhã da trâu cổ truyền.',
    statueName: 'Đại Hồng Chung & Trống Bát Nhã',
    icon: '🔔',
    speechText: 'Văn chung thanh, phiền não khinh, trí tuệ trưởng, bồ đề sanh. Tiếng chuông chùa ngân nga xua tan mọi sầu bi, mang lại bình an cho muôn loài.',
  },
  {
    id: 'vuon-la-han',
    name: 'Hành Lang Thập Bát La Hán',
    title: 'Hành Lang La Hán • 18 Vị Tôn Giả',
    coord: { x: 18, z: 14 },
    description: 'Hành lang cổ kính tôn trí 18 pho tượng Thập Bát La Hán tạc bằng đá hoa cương trắng, mỗi vị một phong thái thần thông giải thoát uy nghi.',
    statueName: 'Thập Bát La Hán Tôn Giả',
    icon: '🗿',
    speechText: 'Nam Mô Thập Bát La Hán Tôn Giả. Mời quý Phật tử tản bộ chiêm bái 18 vị đại đệ tử của Đức Phật, tiêu biểu cho tinh thần đại trí, đại định và giải thoát.',
  },
  {
    id: 'vuon-thap-to',
    name: 'Vườn Tháp Tổ Cổ Tự',
    title: 'Vườn Tháp • Tưởng Niệm Chư Tiền Bối',
    coord: { x: -28, z: -16 },
    description: 'Quần thể bảo tháp đá rêu phong cổ kính lưu giữ xá lợi và tro cốt của chư vị Hòa thượng Viện chủ, Tổ sư qua các triều đại lịch sử của chùa.',
    statueName: 'Quần Thể Tháp Mộ Đá Cổ',
    icon: '🏯',
    speechText: 'Nam Mô Tiếp Dẫn Đạo Sư A Di Đà Phật. Vườn Tháp Tổ là nơi phụng thờ xá lợi chư vị tiền bối đã hiến trọn cuộc đời vì đạo pháp và dân tộc.',
  },
  {
    id: 'hoa-vien-mo',
    name: 'Cổng Sang Hoa Viên Khu Mộ 3D',
    title: 'Cổng Vãng Sanh • An Nghỉ Gia Tộc',
    coord: { x: 0, z: -22 },
    description: 'Cổng vòm đá phong cảnh kết nối từ hậu viên chùa sang thế giới Hoa Viên Khu Mộ 3D trang nghiêm, nơi thăm viếng bia mộ gia tiên và cửu huyền thất tổ.',
    statueName: 'Cổng Vãng Sanh Hoa Viên',
    icon: '🪦',
    speechText: 'A Di Đà Phật. Đây là cổng dẫn sang Hoa Viên Khu Mộ 3D. Nhấn nút để bước vào khu tưởng niệm trang nghiêm, viếng mộ và dâng hoa quả cho gia tiên.',
  },
];

interface Temple3DCanvasProps {
  timeOfDay?: 'day' | 'dusk' | 'night';
  isIncenseLit?: boolean;
  isBellRinging?: boolean;
  selectedHallId?: string;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  onExitToMainPage?: () => void;
  onSelectHall?: (hall: TempleHallInfo) => void;
  onOpenOfferings?: (targetName: string) => void;
  onOpenHoaVien?: () => void;
  onShowToast?: (msg: string) => void;
  className?: string;
}

export const Temple3DCanvas: React.FC<Temple3DCanvasProps> = ({
  timeOfDay = 'dusk',
  isIncenseLit = true,
  isBellRinging = false,
  selectedHallId = 'chanh-dien',
  isExpanded = false,
  onToggleExpand,
  onExitToMainPage,
  onSelectHall,
  onOpenOfferings,
  onOpenHoaVien,
  onShowToast = () => {},
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [currentNearHall, setCurrentNearHall] = useState<TempleHallInfo | null>(TEMPLE_HALLS[4]); // Chanh Dien
  const [isSpeakingGuide, setIsSpeakingGuide] = useState<boolean>(false);
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);
  const [cameraViewMode, setCameraViewMode] = useState<'walk' | 'panoramic' | 'statue'>('walk');
  const [monkSpeechText, setMonkSpeechText] = useState<string>(
    'Nam Mô A Di Đà Phật. Chú tiểu xin kính chào quý Phật tử! Ngôi cổ tự đã được bổ sung đầy đủ tất cả các gian phòng Tùng Lâm: Tiền Đường, Chánh Điện, Hậu Tổ, Thiền Đường, Trai Đường, Khách Đường, Tăng Xá, Nhà Trù, Vườn Tháp Tổ... Quý vị có thể dùng chuột kéo để xoay 360°, lăn chuột zoom, click đất để bước tới hoặc dùng phím WASD để dạo bước khám phá như một tựa game 3D.'
  );

  // Position and navigation refs for continuous smooth walk
  const playerPos = useRef<{ x: number; z: number }>({ x: 0, z: 9 });
  const playerTarget = useRef<{ x: number; z: number }>({ x: 0, z: 9 });
  const keysDown = useRef<Record<string, boolean>>({});
  const monkPos = useRef<{ x: number; z: number }>({ x: 0, z: 7 });

  // 3D Mouse & Touch Orbit State
  const cameraYaw = useRef<number>(0);
  const cameraPitch = useRef<number>(0.28);
  const cameraDistance = useRef<number>(6.5);
  const isPointerDown = useRef<boolean>(false);
  const pointerStartPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerLastPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragDistanceMoved = useRef<number>(0);

  // Click-to-walk ripple animation
  const rippleMeshRef = useRef<THREE.Mesh | null>(null);
  const rippleAnim = useRef<{ active: boolean; scale: number; opacity: number }>({
    active: false,
    scale: 0.1,
    opacity: 1,
  });

  // Quick navigate to hall
  const navigateToHall = useCallback((hall: TempleHallInfo) => {
    playerTarget.current = {
      x: hall.coord.x,
      z: hall.coord.z + (hall.id === 'cong-tam-quan' ? 4 : hall.id === 'chanh-dien' ? 3.5 : 3),
    };
    if (onSelectHall) onSelectHall(hall);
    setCurrentNearHall(hall);
    setMonkSpeechText(hall.speechText);
  }, [onSelectHall]);

  // Synchronize when selectedHallId changes from outside
  useEffect(() => {
    if (selectedHallId) {
      const found = TEMPLE_HALLS.find((h) => h.id === selectedHallId);
      if (found) {
        playerTarget.current = {
          x: found.coord.x,
          z: found.coord.z + (found.id === 'cong-tam-quan' ? 4 : found.id === 'chanh-dien' ? 3.5 : 3),
        };
        setCurrentNearHall(found);
        setMonkSpeechText(found.speechText);
      }
    }
  }, [selectedHallId]);

  // Audio guide from Novice Monk via Studio Voice API
  const playMonkGuideSpeech = async () => {
    if (isSpeakingGuide) {
      stopSpeaking();
      setIsSpeakingGuide(false);
      return;
    }
    const textToSpeak = currentNearHall ? currentNearHall.speechText : monkSpeechText;
    setIsSpeakingGuide(true);
    await speakViaStudioVoiceApi(textToSpeak, {
      voiceId: MINH_HIEU_LE_CHUA_VOICE_ID,
      speedRate: 1.0,
      onEnd: () => setIsSpeakingGuide(false),
      onError: () => setIsSpeakingGuide(false),
    });
  };

  // Keyboard controls listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysDown.current[e.key.toLowerCase()] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysDown.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Main Three.js setup
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 550;

    // 1. Scene & Atmospheric Buddhist Fog
    const scene = new THREE.Scene();
    const fogColor = timeOfDay === 'night' ? 0x080c18 : timeOfDay === 'dusk' ? 0x241428 : 0x182436;
    scene.fog = new THREE.FogExp2(fogColor, 0.013);

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 180);
    camera.position.set(0, 4.0, 15);

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = timeOfDay === 'night' ? 1.0 : timeOfDay === 'dusk' ? 1.3 : 1.4;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 4. Studio Environment Lighting
    const pmremGen = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGen.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGen.dispose();

    const hemiLight = new THREE.HemisphereLight(0xffecd2, 0x1f2430, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffdf99, 1.9);
    sunLight.position.set(20, 32, 24);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 110;
    sunLight.shadow.camera.left = -45;
    sunLight.shadow.camera.right = 45;
    sunLight.shadow.camera.top = 45;
    sunLight.shadow.camera.bottom = -45;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    // 5. Materials
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffcc33,
      metalness: 0.88,
      roughness: 0.22,
    });
    const woodPillarMat = new THREE.MeshStandardMaterial({
      color: 0x5a1810, // Sơn son gụ đỏ
      roughness: 0.35,
      metalness: 0.2,
    });
    const roofTileMat = new THREE.MeshStandardMaterial({
      color: 0xb83d1c, // Ngói vảy cá đỏ gạch cổ truyền
      roughness: 0.55,
      metalness: 0.1,
    });
    const whiteMarbleMat = new THREE.MeshStandardMaterial({
      color: 0xf6f6f6,
      roughness: 0.25,
      metalness: 0.12,
    });
    const stonePavementMat = new THREE.MeshStandardMaterial({
      color: 0x272421,
      roughness: 0.8,
      metalness: 0.1,
    });
    const greenGrassMat = new THREE.MeshStandardMaterial({
      color: 0x1b321a,
      roughness: 0.92,
    });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x144046,
      roughness: 0.08,
      metalness: 0.35,
      transparent: true,
      opacity: 0.88,
    });
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0x523719,
      roughness: 0.42,
      metalness: 0.75,
    });

    // 5b. Photorealistic Authentic Textures
    const texLoader = new THREE.TextureLoader();
    const shakyamuniRealTex = texLoader.load('/assets/aistudio/images_44773acb.jfif');
    shakyamuniRealTex.colorSpace = THREE.SRGBColorSpace;
    const diaTangRealTex = texLoader.load('/assets/aistudio/_aiiatang_4950003d.jfif');
    diaTangRealTex.colorSpace = THREE.SRGBColorSpace;
    const quanAmRealTex = texLoader.load(new URL('../../assets/images/boddhisattva_quan_am_real_1793969741943.jpg', import.meta.url).href);
    quanAmRealTex.colorSpace = THREE.SRGBColorSpace;

    // 6. Vast Sanctuary Ground (110x110)
    const groundGeo = new THREE.PlaneGeometry(110, 110);
    const groundMesh = new THREE.Mesh(groundGeo, greenGrassMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = -0.05;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Distant Misty Mountain Ridges
    for (let m = 0; m < 10; m++) {
      const angle = (m / 10) * Math.PI * 2;
      const mDist = 58 + (m % 3) * 6;
      const mWidth = 28 + (m % 2) * 8;
      const mHeight = 18 + (m % 4) * 4;
      const mGeo = new THREE.ConeGeometry(mWidth / 2, mHeight, 6);
      const mMat = new THREE.MeshStandardMaterial({
        color: 0x101a24,
        roughness: 0.95,
      });
      const mountain = new THREE.Mesh(mGeo, mMat);
      mountain.position.set(Math.cos(angle) * mDist, mHeight / 2 - 1, Math.sin(angle) * mDist);
      scene.add(mountain);
    }

    // Ancient Bodhi Trees & Pine Trees
    const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.85 });
    const treeFoliageMat = new THREE.MeshStandardMaterial({ color: 0x1a401c, roughness: 0.75 });
    const treeCoords = [
      [-36, 26], [36, 26], [-38, 0], [38, 0], [-36, -24], [36, -24],
      [-10, 30], [10, 30], [-38, 12], [38, 12], [-38, -12], [38, -12],
      [-8, 9], [8, 9] // Bodhi trees near giant bronze cauldron
    ];
    treeCoords.forEach(([tx, tz]) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.55, 4.2, 8), treeTrunkMat);
      trunk.position.set(tx, 2.1, tz);
      trunk.castShadow = true;
      scene.add(trunk);

      for (let layer = 0; layer < 3; layer++) {
        const rad = 2.6 - layer * 0.55;
        const foliage = new THREE.Mesh(new THREE.ConeGeometry(rad, 2.2, 8), treeFoliageMat);
        foliage.position.set(tx, 3.5 + layer * 1.4, tz);
        foliage.castShadow = true;
        scene.add(foliage);
      }
    });

    // Central Stone Pathway & Grand Courtyard Plaza
    const pathGeo = new THREE.PlaneGeometry(6.5, 52);
    const pathMesh = new THREE.Mesh(pathGeo, stonePavementMat);
    pathMesh.rotation.x = -Math.PI / 2;
    pathMesh.position.set(0, 0, 2);
    pathMesh.receiveShadow = true;
    scene.add(pathMesh);

    // Cross Pathway connecting east & west wings (Inner courtyard)
    const crossPathGeo = new THREE.PlaneGeometry(68, 5.5);
    const crossPathMesh = new THREE.Mesh(crossPathGeo, stonePavementMat);
    crossPathMesh.rotation.x = -Math.PI / 2;
    crossPathMesh.position.set(0, 0.01, 2);
    crossPathMesh.receiveShadow = true;
    scene.add(crossPathMesh);

    // Back Cross Pathway to Dharma Hall, Meditation Hall, Dining Hall & Sutra Library
    const backCrossGeo = new THREE.PlaneGeometry(68, 5);
    const backCrossMesh = new THREE.Mesh(backCrossGeo, stonePavementMat);
    backCrossMesh.rotation.x = -Math.PI / 2;
    backCrossMesh.position.set(0, 0.01, -14);
    backCrossMesh.receiveShadow = true;
    scene.add(backCrossMesh);

    // Outer Front Cross Pathway to Guest Hall & Monks Quarters
    const frontCrossGeo = new THREE.PlaneGeometry(68, 4.5);
    const frontCrossMesh = new THREE.Mesh(frontCrossGeo, stonePavementMat);
    frontCrossMesh.rotation.x = -Math.PI / 2;
    frontCrossMesh.position.set(0, 0.01, 8);
    frontCrossMesh.receiveShadow = true;
    scene.add(frontCrossMesh);

    // Click-to-Walk Expanding Lotus Ripple Mesh
    const rippleGeo = new THREE.RingGeometry(0.1, 0.5, 32);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const rippleMesh = new THREE.Mesh(rippleGeo, rippleMat);
    rippleMesh.rotation.x = -Math.PI / 2;
    rippleMesh.position.y = 0.06;
    rippleMesh.visible = false;
    scene.add(rippleMesh);
    rippleMeshRef.current = rippleMesh;

    // ==========================================
    // 7. CỔNG TAM QUAN & ĐẠI HỘ PHÁP (AT Z = 24)
    // ==========================================
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, 24);

    const gateBase = new THREE.Mesh(new THREE.BoxGeometry(14, 0.45, 4.2), stonePavementMat);
    gateBase.position.set(0, 0.225, 0);
    gateBase.receiveShadow = true;
    gateGroup.add(gateBase);

    for (let s = 1; s <= 3; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(9.0 - s * 0.4, 0.1, 0.55), stonePavementMat);
      step.position.set(0, 0.225 - s * 0.07, 2.1 + s * 0.5);
      step.receiveShadow = true;
      gateGroup.add(step);
    }

    const pillarPositions = [
      { x: -4.4, h: 4.8, r: 0.28 },
      { x: -1.6, h: 5.8, r: 0.35 },
      { x: 1.6, h: 5.8, r: 0.35 },
      { x: 4.4, h: 4.8, r: 0.28 },
    ];
    pillarPositions.forEach(({ x, h, r }) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, h, 16), woodPillarMat);
      col.position.set(x, 0.45 + h / 2, 0);
      col.castShadow = true;
      gateGroup.add(col);

      const bCol = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.4, r * 1.6, 0.35, 16), goldMat);
      bCol.position.set(x, 0.45 + 0.175, 0);
      gateGroup.add(bCol);
    });

    const lowerRoof = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.55, 3.8), roofTileMat);
    lowerRoof.position.set(0, 5.0, 0);
    lowerRoof.castShadow = true;
    gateGroup.add(lowerRoof);

    const upperRoof = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.55, 3.4), roofTileMat);
    upperRoof.position.set(0, 6.4, 0);
    upperRoof.castShadow = true;
    gateGroup.add(upperRoof);

    const gatePlaqueTex = createSignCanvasTexture('ĐẠI BI CỔ TỰ', 'TAM GIẢI THOÁT MÔN');
    const gatePlaque = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.85, 0.08),
      new THREE.MeshStandardMaterial({ map: gatePlaqueTex })
    );
    gatePlaque.position.set(0, 5.75, 0.25);
    gateGroup.add(gatePlaque);

    // Tượng 2 Vị Đại Hộ Pháp
    const viDaGroup = new THREE.Group();
    viDaGroup.position.set(-2.8, 0.45, 0.3);
    const viDaPedestal = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 1.0), stonePavementMat);
    viDaPedestal.position.y = 0.3;
    viDaGroup.add(viDaPedestal);
    const viDaBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.4, 12), goldMat);
    viDaBody.position.y = 1.3;
    viDaGroup.add(viDaBody);
    gateGroup.add(viDaGroup);

    const tieuDienGroup = new THREE.Group();
    tieuDienGroup.position.set(2.8, 0.45, 0.3);
    const tdPedestal = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 1.0), stonePavementMat);
    tdPedestal.position.y = 0.3;
    tieuDienGroup.add(tdPedestal);
    const tdBody = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 1.4, 12), woodPillarMat);
    tdBody.position.y = 1.3;
    tieuDienGroup.add(tdBody);
    gateGroup.add(tieuDienGroup);

    scene.add(gateGroup);

    // ==========================================
    // 8. TỊNH TÂM LIÊN TRÌ & CẦU BẠCH NGỌC (AT Z = 16)
    // ==========================================
    const pondGroup = new THREE.Group();
    pondGroup.position.set(0, 0, 16);

    const pond = new THREE.Mesh(new THREE.CylinderGeometry(15, 16, 0.35, 32), waterMat);
    pond.position.y = 0.05;
    pondGroup.add(pond);

    const bridgeMesh = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 9.5), whiteMarbleMat);
    bridgeMesh.position.set(0, 0.35, 0);
    pondGroup.add(bridgeMesh);

    scene.add(pondGroup);

    // ==========================================
    // 9. ĐẠI LƯ ĐỒNG KHỔNG LỒ (SÂN CHÙA AT Z = 9)
    // ==========================================
    const plazaUrnGroup = new THREE.Group();
    plazaUrnGroup.position.set(0, 0, 9);

    const pPlat = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.9, 0.4, 24), stonePavementMat);
    pPlat.position.y = 0.2;
    plazaUrnGroup.add(pPlat);

    const urnBody = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.05, 1.5, 24), bronzeMat);
    urnBody.position.y = 1.15;
    urnBody.castShadow = true;
    plazaUrnGroup.add(urnBody);

    [-0.3, 0, 0.3].forEach((sx, idx) => {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0x8b3a0e }));
      stick.position.set(sx, 2.1, idx === 1 ? -0.1 : 0.1);
      plazaUrnGroup.add(stick);
    });

    scene.add(plazaUrnGroup);

    // Smoke Particles
    const smokeCount = 35;
    const smokeGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0xcccccc, transparent: true, opacity: 0.35 });
    const smokeInstanced = new THREE.InstancedMesh(smokeGeo, smokeMat, smokeCount);
    const smokeDummy = new THREE.Object3D();
    const smokeVelocities: { x: number; y: number; z: number; vy: number; vx: number }[] = [];

    for (let s = 0; s < smokeCount; s++) {
      const sy = 2.0 + Math.random() * 2.5;
      const sx = (Math.random() - 0.5) * 0.4;
      const sz = 9.0 + (Math.random() - 0.5) * 0.4;
      smokeVelocities.push({
        x: sx,
        y: sy,
        z: sz,
        vy: 0.015 + Math.random() * 0.015,
        vx: (Math.random() - 0.5) * 0.005,
      });
      smokeDummy.position.set(sx, sy, sz);
      smokeDummy.updateMatrix();
      smokeInstanced.setMatrixAt(s, smokeDummy.matrix);
    }
    smokeInstanced.instanceMatrix.needsUpdate = true;
    scene.add(smokeInstanced);

    // ==========================================
    // 10. TIỀN ĐƯỜNG (BÁI ĐƯỜNG AT Z = 4.5)
    // ==========================================
    const tienDuongGroup = new THREE.Group();
    tienDuongGroup.position.set(0, 0, 4.5);

    const tdBase = new THREE.Mesh(new THREE.BoxGeometry(14, 0.6, 5), stonePavementMat);
    tdBase.position.y = 0.3;
    tienDuongGroup.add(tdBase);

    const tdRoof = new THREE.Mesh(new THREE.BoxGeometry(15, 0.5, 5.8), roofTileMat);
    tdRoof.position.y = 4.6;
    tienDuongGroup.add(tdRoof);

    // Bell & Wooden fish in Tien Duong
    const miniBell = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.35, 0.6, 12), bronzeMat);
    miniBell.position.set(-2.5, 1.8, 0);
    tienDuongGroup.add(miniBell);

    const woodenFish = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), woodPillarMat);
    woodenFish.position.set(2.5, 1.6, 0);
    tienDuongGroup.add(woodenFish);

    const tdPlaqueTex = createSignCanvasTexture('TIỀN ĐƯỜNG', 'CHÍ TÂM ĐẢNH LỄ');
    const tdPlaque = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.7, 0.06), new THREE.MeshStandardMaterial({ map: tdPlaqueTex }));
    tdPlaque.position.set(0, 4.0, 2.4);
    tienDuongGroup.add(tdPlaque);

    scene.add(tienDuongGroup);

    // ==========================================
    // 11. ĐẠI HÙNG BẢO ĐIỆN (CHÁNH ĐIỆN AT Z = 0)
    // ==========================================
    const mainHallGroup = new THREE.Group();
    mainHallGroup.position.set(0, 0, 0);

    const platform = new THREE.Mesh(new THREE.BoxGeometry(16, 0.8, 14), stonePavementMat);
    platform.position.set(0, 0.4, 0);
    mainHallGroup.add(platform);

    const hallColCoords = [
      [-5.5, -4.5], [-2.0, -4.5], [2.0, -4.5], [5.5, -4.5],
      [-5.5, 0],    [-2.0, 0],    [2.0, 0],    [5.5, 0],
      [-5.5, 4.5],  [-2.0, 4.5],  [2.0, 4.5],  [5.5, 4.5],
    ];
    hallColCoords.forEach(([x, z]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 6.2, 16), woodPillarMat);
      col.position.set(x, 3.9, z);
      mainHallGroup.add(col);
    });

    const roof1 = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.65, 15.5), roofTileMat);
    roof1.position.set(0, 6.8, 0);
    mainHallGroup.add(roof1);

    const roof2 = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.75, 11.5), roofTileMat);
    roof2.position.set(0, 8.2, 0);
    mainHallGroup.add(roof2);

    const hallPlaqueTex = createSignCanvasTexture('ĐẠI HÙNG BẢO ĐIỆN', 'VẠN ĐỨC TRANG NGHIÊM');
    const hallPlaque = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.0, 0.08), new THREE.MeshStandardMaterial({ map: hallPlaqueTex }));
    hallPlaque.position.set(0, 5.9, 4.6);
    mainHallGroup.add(hallPlaque);

    // Central Buddha Altar Group
    const buddhaGroup = new THREE.Group();
    buddhaGroup.position.set(0, 1.1, -1.8);

    const lotusTier1 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 0.5, 24), goldMat);
    lotusTier1.position.y = 0.3;
    buddhaGroup.add(lotusTier1);

    // Real Shakyamuni Buddha Statue
    const realBuddhaMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 3.6),
      new THREE.MeshStandardMaterial({ map: shakyamuniRealTex, roughness: 0.25, metalness: 0.25, side: THREE.DoubleSide })
    );
    realBuddhaMesh.position.set(0, 2.8, 0.05);
    buddhaGroup.add(realBuddhaMesh);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.07, 16, 64), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9 }));
    halo.position.set(0, 3.6, -0.18);
    buddhaGroup.add(halo);

    const buddhaAuraLight = new THREE.PointLight(0xffdf80, 2.0, 7.0);
    buddhaAuraLight.position.set(0, 3.0, 0.9);
    buddhaGroup.add(buddhaAuraLight);

    mainHallGroup.add(buddhaGroup);
    scene.add(mainHallGroup);

    // ==========================================
    // 12. HẬU TỔ / NHÀ TỔ TRÚC LÂM (AT Z = -8.5)
    // ==========================================
    const nhaToGroup = new THREE.Group();
    nhaToGroup.position.set(0, 0, -8.5);

    const ntBase = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.6, 7.5), stonePavementMat);
    ntBase.position.y = 0.3;
    nhaToGroup.add(ntBase);

    const ntRoof = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.55, 8.5), roofTileMat);
    ntRoof.position.y = 5.2;
    nhaToGroup.add(ntRoof);

    // Altar for Patriarch Bodhidharma & Truc Lam
    const ntAltar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.0, 1.4), woodPillarMat);
    ntAltar.position.set(0, 0.9, -1.8);
    nhaToGroup.add(ntAltar);

    // Statue Bodhidharma
    const datMaStatue = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.5, 12), bronzeMat);
    datMaStatue.position.set(0, 2.1, -1.8);
    nhaToGroup.add(datMaStatue);

    const ntPlaqueTex = createSignCanvasTexture('TỔ ĐƯỜNG', 'TỔ ẤN TRÙNG QUANG');
    const ntPlaque = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.75, 0.06), new THREE.MeshStandardMaterial({ map: ntPlaqueTex }));
    ntPlaque.position.set(0, 4.4, 3.6);
    nhaToGroup.add(ntPlaque);

    scene.add(nhaToGroup);

    // ==========================================
    // 13. THIỀN ĐƯỜNG TĨNH TÂM (AT X = -28, Z = -4)
    // ==========================================
    const thienDuongGroup = new THREE.Group();
    thienDuongGroup.position.set(-28, 0, -4);

    const thdBase = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.5, 9.5), stonePavementMat);
    thdBase.position.y = 0.25;
    thienDuongGroup.add(thdBase);

    const thdRoof = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.5, 10.5), roofTileMat);
    thdRoof.position.y = 4.8;
    thienDuongGroup.add(thdRoof);

    // Rows of Zen Meditation Mats
    const matMat = new THREE.MeshStandardMaterial({ color: 0x80521e, roughness: 0.85 });
    for (let r = -1; r <= 1; r++) {
      for (let c = -1; c <= 1; c++) {
        const mat = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.12, 16), matMat);
        mat.position.set(c * 1.5, 0.56, r * 1.5);
        thienDuongGroup.add(mat);
      }
    }

    const thdPlaqueTex = createSignCanvasTexture('THIỀN ĐƯỜNG', 'VÔ NIỆM THANH TỊNH');
    const thdPlaque = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.7, 0.06), new THREE.MeshStandardMaterial({ map: thdPlaqueTex }));
    thdPlaque.position.set(0, 4.1, 4.6);
    thienDuongGroup.add(thdPlaque);

    scene.add(thienDuongGroup);

    // ==========================================
    // 14. TRAI ĐƯỜNG THANH TỊNH (AT X = 28, Z = -4)
    // ==========================================
    const traiDuongGroup = new THREE.Group();
    traiDuongGroup.position.set(28, 0, -4);

    const trdBase = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.5, 9.5), stonePavementMat);
    trdBase.position.y = 0.25;
    traiDuongGroup.add(trdBase);

    const trdRoof = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.5, 10.5), roofTileMat);
    trdRoof.position.y = 4.8;
    traiDuongGroup.add(trdRoof);

    // Long dining tables
    [-1.8, 1.8].forEach((tx) => {
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.75, 5.5), woodPillarMat);
      table.position.set(tx, 0.65, 0);
      traiDuongGroup.add(table);
    });

    const trdPlaqueTex = createSignCanvasTexture('TRAI ĐƯỜNG', 'TRI TÚC AN LẠC');
    const trdPlaque = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.7, 0.06), new THREE.MeshStandardMaterial({ map: trdPlaqueTex }));
    trdPlaque.position.set(0, 4.1, 4.6);
    traiDuongGroup.add(trdPlaque);

    scene.add(traiDuongGroup);

    // ==========================================
    // 15. KHÁCH ĐƯỜNG & PHƯƠNG TRƯỢNG (AT X = -28, Z = 8)
    // ==========================================
    const khachDuongGroup = new THREE.Group();
    khachDuongGroup.position.set(-28, 0, 8);

    const kdBase = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.5, 9.5), stonePavementMat);
    kdBase.position.y = 0.25;
    khachDuongGroup.add(kdBase);

    const kdRoof = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.5, 10.5), roofTileMat);
    kdRoof.position.y = 4.8;
    khachDuongGroup.add(kdRoof);

    // Tea table set
    const teaTable = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 0.6, 16), woodPillarMat);
    teaTable.position.set(0, 0.55, 0);
    khachDuongGroup.add(teaTable);

    const kdPlaqueTex = createSignCanvasTexture('KHÁCH ĐƯỜNG', 'TRÀ ĐÀM VIỆN CHỦ');
    const kdPlaque = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.7, 0.06), new THREE.MeshStandardMaterial({ map: kdPlaqueTex }));
    kdPlaque.position.set(0, 4.1, 4.6);
    khachDuongGroup.add(kdPlaque);

    scene.add(khachDuongGroup);

    // ==========================================
    // 16. TĂNG XÁ & NI LIÊU (AT X = 28, Z = 8)
    // ==========================================
    const tangXaGroup = new THREE.Group();
    tangXaGroup.position.set(28, 0, 8);

    const txBase = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.5, 9.5), stonePavementMat);
    txBase.position.y = 0.25;
    tangXaGroup.add(txBase);

    const txRoof = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.5, 10.5), roofTileMat);
    txRoof.position.y = 4.8;
    tangXaGroup.add(txRoof);

    const txPlaqueTex = createSignCanvasTexture('TĂNG XÁ', 'THANH TỊNH TÙNG LÂM');
    const txPlaque = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.7, 0.06), new THREE.MeshStandardMaterial({ map: txPlaqueTex }));
    txPlaque.position.set(0, 4.1, 4.6);
    tangXaGroup.add(txPlaque);

    scene.add(tangXaGroup);

    // ==========================================
    // 17. HƯƠNG TÍCH XÁ - NHÀ TRÙ / BẾP CHÙA (AT X = 28, Z = -16)
    // ==========================================
    const nhaTruGroup = new THREE.Group();
    nhaTruGroup.position.set(28, 0, -16);

    const ntruBase = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.5, 9.0), stonePavementMat);
    ntruBase.position.y = 0.25;
    nhaTruGroup.add(ntruBase);

    const ntruRoof = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.5, 10.0), roofTileMat);
    ntruRoof.position.y = 4.6;
    nhaTruGroup.add(ntruRoof);

    // Brick cooking stove & big pots
    const stove = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.4), new THREE.MeshStandardMaterial({ color: 0x8a3324 }));
    stove.position.set(0, 0.7, -1.8);
    nhaTruGroup.add(stove);

    const ntruPlaqueTex = createSignCanvasTexture('HƯƠNG TÍCH XÁ', 'BẾP CHÙA CÔNG ĐỨC');
    const ntruPlaque = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.7, 0.06), new THREE.MeshStandardMaterial({ map: ntruPlaqueTex }));
    ntruPlaque.position.set(0, 4.0, 4.4);
    nhaTruGroup.add(ntruPlaque);

    scene.add(nhaTruGroup);

    // ==========================================
    // 18. VƯỜN THÁP TỔ CỔ TỰ (AT X = -28, Z = -16)
    // ==========================================
    const vuonThapGroup = new THREE.Group();
    vuonThapGroup.position.set(-28, 0, -16);

    const vtPlat = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.4, 10.5), stonePavementMat);
    vtPlat.position.y = 0.2;
    vuonThapGroup.add(vtPlat);

    // 3 Octagonal Ancient Stone Stupas
    const stupaOffsets = [[-2.5, -2], [2.5, -2], [0, 2]];
    stupaOffsets.forEach(([sx, sz], sidx) => {
      const sGroup = new THREE.Group();
      sGroup.position.set(sx, 0.4, sz);

      const tierCount = sidx === 2 ? 4 : 3;
      for (let t = 0; t < tierCount; t++) {
        const rad = 0.9 - t * 0.18;
        const tier = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.85, rad, 0.7, 8), stonePavementMat);
        tier.position.y = 0.35 + t * 0.7;
        sGroup.add(tier);

        const cornice = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.15, rad * 0.8, 0.15, 8), roofTileMat);
        cornice.position.y = 0.75 + t * 0.7;
        sGroup.add(cornice);
      }

      const spireM = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.8, 8), goldMat);
      spireM.position.y = 0.5 + tierCount * 0.7;
      sGroup.add(spireM);

      vuonThapGroup.add(sGroup);
    });

    const vtPlaqueTex = createSignCanvasTexture('VƯỜN THÁP TỔ', 'XÁ LỢI CHƯ TIỀN BỐI');
    const vtPlaque = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.7, 0.06), new THREE.MeshStandardMaterial({ map: vtPlaqueTex }));
    vtPlaque.position.set(0, 3.8, 4.8);
    vuonThapGroup.add(vtPlaque);

    scene.add(vuonThapGroup);

    // ==========================================
    // 19. ĐIỆN QUÁN THẾ ÂM (X = -18, Z = 2)
    // ==========================================
    const quanAmGroup = new THREE.Group();
    quanAmGroup.position.set(-18, 0, 2);

    const qaPond = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.4, 32), waterMat);
    qaPond.position.y = 0.15;
    quanAmGroup.add(qaPond);

    const qaStatue = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 3.2),
      new THREE.MeshStandardMaterial({ map: quanAmRealTex, roughness: 0.2, metalness: 0.15, side: THREE.DoubleSide })
    );
    qaStatue.position.set(0, 2.8, 0.05);
    quanAmGroup.add(qaStatue);

    const qaPlaqueTex = createSignCanvasTexture('QUAN ÂM CÁC', 'TỪ BI HỶ XẢ');
    const qaPlaque = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 0.06), new THREE.MeshStandardMaterial({ map: qaPlaqueTex }));
    qaPlaque.position.set(0, 4.6, 0);
    quanAmGroup.add(qaPlaque);

    scene.add(quanAmGroup);

    // ==========================================
    // 20. U MINH ĐIỆN ĐỊA TẠNG VƯƠNG (X = 18, Z = 2)
    // ==========================================
    const diaTangGroup = new THREE.Group();
    diaTangGroup.position.set(18, 0, 2);

    const dtPlatform = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.6, 6.5), stonePavementMat);
    dtPlatform.position.y = 0.3;
    diaTangGroup.add(dtPlatform);

    const dtStatue = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 3.4),
      new THREE.MeshStandardMaterial({ map: diaTangRealTex, roughness: 0.25, metalness: 0.2, side: THREE.DoubleSide })
    );
    dtStatue.position.set(0, 2.7, 0.05);
    diaTangGroup.add(dtStatue);

    const dtPlaqueTex = createSignCanvasTexture('U MINH ĐIỆN', 'ĐẠI NGUYỆN ĐỊA TẠNG VƯƠNG');
    const dtPlaque = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.7, 0.06), new THREE.MeshStandardMaterial({ map: dtPlaqueTex }));
    dtPlaque.position.set(0, 4.7, 0);
    diaTangGroup.add(dtPlaque);

    scene.add(diaTangGroup);

    // ==========================================
    // 21. PHÁP ĐƯỜNG GIẢNG KINH (X = -18, Z = -14)
    // ==========================================
    const phapDuongGroup = new THREE.Group();
    phapDuongGroup.position.set(-18, 0, -14);

    const pdBase = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.6, 9.0), stonePavementMat);
    pdBase.position.y = 0.3;
    phapDuongGroup.add(pdBase);

    const pdRoof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.6, 10.2), roofTileMat);
    pdRoof.position.y = 5.2;
    phapDuongGroup.add(pdRoof);

    const pdPlaqueTex = createSignCanvasTexture('PHÁP ĐƯỜNG', 'KHAI MỞ TUỆ GIÁC');
    const pdPlaque = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.7, 0.06), new THREE.MeshStandardMaterial({ map: pdPlaqueTex }));
    pdPlaque.position.set(0, 4.4, 4.2);
    phapDuongGroup.add(pdPlaque);

    scene.add(phapDuongGroup);

    // ==========================================
    // 22. TÀNG KINH CÁC BÁT NHÃ (X = 18, Z = -14)
    // ==========================================
    const tangKinhGroup = new THREE.Group();
    tangKinhGroup.position.set(18, 0, -14);

    const tkBase = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.6, 9.0), stonePavementMat);
    tkBase.position.y = 0.3;
    tangKinhGroup.add(tkBase);

    const tkRoof1 = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.55, 10.2), roofTileMat);
    tkRoof1.position.y = 4.8;
    tangKinhGroup.add(tkRoof1);

    const tkPlaqueTex = createSignCanvasTexture('TÀNG KINH CÁC', 'BÁT NHÃ BA LA MẬT');
    const tkPlaque = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.7, 0.06), new THREE.MeshStandardMaterial({ map: tkPlaqueTex }));
    tkPlaque.position.set(0, 4.2, 4.2);
    tangKinhGroup.add(tkPlaque);

    scene.add(tangKinhGroup);

    // ==========================================
    // 23. THÁP ĐẠI HỒNG CHUNG (X = -18, Z = 14)
    // ==========================================
    const bellTowerGroup = new THREE.Group();
    bellTowerGroup.position.set(-18, 0, 14);

    const btBase = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.5, 6.0), stonePavementMat);
    btBase.position.y = 0.25;
    bellTowerGroup.add(btBase);

    const btRoof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.6, 6.8), roofTileMat);
    btRoof.position.y = 4.8;
    bellTowerGroup.add(btRoof);

    const bellMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 1.4, 16), bronzeMat);
    bellMesh.position.set(0, 3.2, 0);
    bellTowerGroup.add(bellMesh);

    scene.add(bellTowerGroup);

    // ==========================================
    // 24. HÀNH LANG THẬP BÁT LA HÁN (X = 18, Z = 14)
    // ==========================================
    const arhatGroup = new THREE.Group();
    arhatGroup.position.set(18, 0, 14);

    const arhatBase = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.5, 6.0), stonePavementMat);
    arhatBase.position.y = 0.25;
    arhatGroup.add(arhatBase);

    const arhatRoof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.6, 6.8), roofTileMat);
    arhatRoof.position.y = 4.6;
    arhatGroup.add(arhatRoof);

    scene.add(arhatGroup);

    // ==========================================
    // 25. CỔNG VÃNG SANH SANG HOA VIÊN KHU MỘ (Z = -22)
    // ==========================================
    const hoaVienGateGroup = new THREE.Group();
    hoaVienGateGroup.position.set(0, 0, -22);

    const hvBase = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.5, 3.2), stonePavementMat);
    hvBase.position.y = 0.25;
    hoaVienGateGroup.add(hvBase);

    const portalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(2.2, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.4, side: THREE.DoubleSide })
    );
    portalDisc.position.set(0, 2.6, 0);
    hoaVienGateGroup.add(portalDisc);

    const hvPlaqueTex = createSignCanvasTexture('HOA VIÊN KHU MỘ 3D', 'CỔNG VÃNG SANH AN NGHỈ');
    const hvPlaque = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.8, 0.06), new THREE.MeshStandardMaterial({ map: hvPlaqueTex }));
    hvPlaque.position.set(0, 5.3, 0);
    hoaVienGateGroup.add(hvPlaque);

    scene.add(hoaVienGateGroup);

    // ==========================================
    // 26. CHÚ TIỂU THÍCH ĐỒNG AN
    // ==========================================
    const monkGroup = new THREE.Group();
    monkGroup.position.set(monkPos.current.x, 0, monkPos.current.z);

    const monkBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.0, 16), new THREE.MeshStandardMaterial({ color: 0x8a4511 }));
    monkBody.position.y = 0.5;
    monkGroup.add(monkBody);

    const monkHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), new THREE.MeshStandardMaterial({ color: 0xffd1b3 }));
    monkHead.position.y = 1.15;
    monkGroup.add(monkHead);

    scene.add(monkGroup);

    // ==========================================
    // 27. MOUSE & TOUCH CONTROLS
    // ==========================================
    const raycaster = new THREE.Raycaster();
    const mouseNorm = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      isPointerDown.current = true;
      pointerStartPos.current = { x: e.clientX, y: e.clientY };
      pointerLastPos.current = { x: e.clientX, y: e.clientY };
      dragDistanceMoved.current = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isPointerDown.current) return;
      const dx = e.clientX - pointerLastPos.current.x;
      const dy = e.clientY - pointerLastPos.current.y;
      pointerLastPos.current = { x: e.clientX, y: e.clientY };
      dragDistanceMoved.current += Math.abs(dx) + Math.abs(dy);

      cameraYaw.current -= dx * 0.006;
      cameraPitch.current = THREE.MathUtils.clamp(cameraPitch.current + dy * 0.005, 0.05, 1.35);
    };

    const onPointerUp = (e: PointerEvent) => {
      isPointerDown.current = false;
      if (dragDistanceMoved.current < 6) {
        const rect = renderer.domElement.getBoundingClientRect();
        mouseNorm.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouseNorm.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouseNorm, camera);
        const intersects = raycaster.intersectObjects([groundMesh, pathMesh, crossPathMesh, backCrossMesh, frontCrossMesh], false);

        if (intersects.length > 0) {
          const hit = intersects[0].point;
          playerTarget.current.x = THREE.MathUtils.clamp(hit.x, -44, 44);
          playerTarget.current.z = THREE.MathUtils.clamp(hit.z, -32, 34);

          if (rippleMeshRef.current) {
            rippleMeshRef.current.position.set(hit.x, 0.06, hit.z);
            rippleAnim.current = { active: true, scale: 0.1, opacity: 1.0 };
            rippleMeshRef.current.visible = true;
          }
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cameraDistance.current = THREE.MathUtils.clamp(cameraDistance.current + e.deltaY * 0.015, 3.5, 38.0);
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    // ==========================================
    // 28. CONTINUOUS ANIMATION LOOP
    // ==========================================
    let frameId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const time = clock.getElapsedTime();

      // Keyboard Walking relative to camera orientation
      const speed = 7.5 * delta;
      const forwardX = -Math.sin(cameraYaw.current);
      const forwardZ = -Math.cos(cameraYaw.current);
      const rightX = Math.cos(cameraYaw.current);
      const rightZ = -Math.sin(cameraYaw.current);

      if (keysDown.current['arrowup'] || keysDown.current['w']) {
        playerTarget.current.x += forwardX * speed;
        playerTarget.current.z += forwardZ * speed;
      }
      if (keysDown.current['arrowdown'] || keysDown.current['s']) {
        playerTarget.current.x -= forwardX * speed;
        playerTarget.current.z -= forwardZ * speed;
      }
      if (keysDown.current['arrowleft'] || keysDown.current['a']) {
        playerTarget.current.x -= rightX * speed;
        playerTarget.current.z -= rightZ * speed;
      }
      if (keysDown.current['arrowright'] || keysDown.current['d']) {
        playerTarget.current.x += rightX * speed;
        playerTarget.current.z += rightZ * speed;
      }

      playerTarget.current.x = THREE.MathUtils.clamp(playerTarget.current.x, -44, 44);
      playerTarget.current.z = THREE.MathUtils.clamp(playerTarget.current.z, -32, 34);

      playerPos.current.x = THREE.MathUtils.damp(playerPos.current.x, playerTarget.current.x, 6.0, delta);
      playerPos.current.z = THREE.MathUtils.damp(playerPos.current.z, playerTarget.current.z, 6.0, delta);

      monkPos.current.x = THREE.MathUtils.damp(monkPos.current.x, playerPos.current.x, 3.5, delta);
      monkPos.current.z = THREE.MathUtils.damp(monkPos.current.z, playerPos.current.z - 2.2, 3.5, delta);
      monkGroup.position.set(monkPos.current.x, 0.05 * Math.sin(time * 6), monkPos.current.z);
      monkGroup.rotation.y = Math.sin(time * 2) * 0.12;

      let targetCamX = 0;
      let targetCamY = 3.5;
      let targetCamZ = 12;
      let lookX = playerPos.current.x;
      let lookY = 1.6;
      let lookZ = playerPos.current.z;

      if (cameraViewMode === 'panoramic') {
        targetCamX = 0;
        targetCamY = 32;
        targetCamZ = 38;
        lookX = 0;
        lookY = 3.0;
        lookZ = 2.0;
      } else if (cameraViewMode === 'statue') {
        targetCamX = 0;
        targetCamY = 3.2;
        targetCamZ = 4.2;
        lookX = 0;
        lookY = 2.8;
        lookZ = -1.8;
      } else {
        const dist = cameraDistance.current;
        const pitch = cameraPitch.current;
        const yaw = cameraYaw.current;

        targetCamX = playerPos.current.x + Math.sin(yaw) * Math.cos(pitch) * dist;
        targetCamY = 1.6 + Math.sin(pitch) * dist;
        targetCamZ = playerPos.current.z + Math.cos(yaw) * Math.cos(pitch) * dist;
        lookX = playerPos.current.x;
        lookY = 1.6;
        lookZ = playerPos.current.z;
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 4.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 4.5, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 4.5, delta);
      camera.lookAt(lookX, lookY, lookZ);

      halo.rotation.z = time * 0.35;
      portalDisc.rotation.z = time * 0.5;

      if (isBellRinging) {
        bellMesh.rotation.z = Math.sin(time * 8) * 0.25;
      } else {
        bellMesh.rotation.z = 0;
      }

      // Rising Smoke Particles
      for (let s = 0; s < smokeCount; s++) {
        const vel = smokeVelocities[s];
        vel.y += vel.vy;
        vel.x += vel.vx;
        if (vel.y > 6.5) {
          vel.y = 2.0;
          vel.x = (Math.random() - 0.5) * 0.4;
          vel.z = 9.0 + (Math.random() - 0.5) * 0.4;
        }
        smokeDummy.position.set(vel.x, vel.y, vel.z);
        smokeDummy.scale.setScalar(0.5 + (vel.y - 2.0) * 0.35);
        smokeDummy.updateMatrix();
        smokeInstanced.setMatrixAt(s, smokeDummy.matrix);
      }
      smokeInstanced.instanceMatrix.needsUpdate = true;

      // Ripple
      if (rippleAnim.current.active && rippleMeshRef.current) {
        rippleAnim.current.scale += delta * 2.8;
        rippleAnim.current.opacity -= delta * 1.8;
        if (rippleAnim.current.opacity <= 0) {
          rippleAnim.current.active = false;
          rippleMeshRef.current.visible = false;
        } else {
          rippleMeshRef.current.scale.setScalar(rippleAnim.current.scale);
          (rippleMeshRef.current.material as THREE.MeshBasicMaterial).opacity = rippleAnim.current.opacity;
        }
      }

      // Nearest Hall Detection
      let nearestHall: TempleHallInfo | null = null;
      let minDist = 9999;
      TEMPLE_HALLS.forEach((hall) => {
        const dx = playerPos.current.x - hall.coord.x;
        const dz = playerPos.current.z - hall.coord.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < minDist) {
          minDist = dist;
          nearestHall = hall;
        }
      });

      if (minDist < 6.5 && nearestHall) {
        setCurrentNearHall(nearestHall);
      }

      renderer.render(scene, camera);
    };

    frameId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 800;
      const nh = container.clientHeight || 550;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      renderer.dispose();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [timeOfDay, isBellRinging, cameraViewMode]);

  return (
    <div className={`relative w-full h-full bg-slate-950 overflow-hidden select-none ${className}`}>
      {/* 3D Canvas Mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top Left: Novice Monk Voice Guide Speech Bubble */}
      <div className="absolute top-4 left-4 z-20 max-w-xs sm:max-w-md pointer-events-auto space-y-2">
        <div className="bg-slate-950/85 backdrop-blur-md border border-amber-500/50 rounded-2xl p-3 shadow-2xl flex items-start gap-3">
          <button
            type="button"
            onClick={() => setShowExitConfirm(true)}
            className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-yellow-500 hover:scale-105 flex items-center justify-center text-xl shrink-0 shadow-md transition-transform"
            title="Nhấn vào chú tiểu để hỏi ra ngoài hoặc hướng dẫn"
          >
            🧒
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1 mb-0.5">
              <span className="text-[10px] font-black text-amber-400 uppercase tracking-wider">
                Chú Tiểu Thích Đồng An • Đại Bi Cổ Tự
              </span>
              <button
                type="button"
                onClick={playMonkGuideSpeech}
                className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center gap-1 transition-colors"
                title="Nghe chú tiểu đọc thuyết minh bằng giọng Minh Hiếu"
              >
                {isSpeakingGuide ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                <span>{isSpeakingGuide ? 'Dừng đọc' : 'Giọng Minh Hiếu'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-200 font-serif leading-relaxed line-clamp-3">
              {currentNearHall ? currentNearHall.speechText : monkSpeechText}
            </p>
          </div>
        </div>

        {/* Minimal Controls Hint Pill */}
        <div className="bg-slate-950/80 backdrop-blur-md border border-amber-500/30 px-3 py-1 rounded-xl text-[10px] text-amber-300/90 flex items-center gap-2">
          <Compass className="w-3 h-3 text-amber-400" />
          <span>Kéo chuột xoay 360° · Lăn chuột zoom · Click vào đất để bước tới</span>
        </div>
      </div>

      {/* Top Right: Camera View Modes & Fullscreen Toggle */}
      <div className="absolute top-4 right-4 z-20 pointer-events-auto flex items-center gap-2">
        <div className="bg-slate-950/85 backdrop-blur-md border border-amber-500/40 p-1 rounded-2xl flex items-center gap-1 shadow-lg text-xs font-bold">
          <button
            type="button"
            onClick={() => setCameraViewMode('walk')}
            className={`px-2.5 py-1 rounded-xl transition-all ${
              cameraViewMode === 'walk' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            🎮 Đi Dạo
          </button>
          <button
            type="button"
            onClick={() => setCameraViewMode('panoramic')}
            className={`px-2.5 py-1 rounded-xl transition-all ${
              cameraViewMode === 'panoramic' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            🦅 Toàn Cảnh
          </button>
          <button
            type="button"
            onClick={() => setCameraViewMode('statue')}
            className={`px-2.5 py-1 rounded-xl transition-all ${
              cameraViewMode === 'statue' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            👁️ Cận Cảnh Phật
          </button>
        </div>

        {onToggleExpand && (
          <button
            type="button"
            onClick={onToggleExpand}
            className="px-3 py-2 rounded-2xl bg-slate-950/85 hover:bg-slate-900 border border-amber-500/50 text-amber-300 font-bold text-xs flex items-center gap-1.5 shadow-xl transition-all"
            title={isExpanded ? 'Thu nhỏ cửa sổ' : 'Toàn màn hình chỉ có ngôi chùa'}
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{isExpanded ? 'Thu Nhỏ' : 'Toàn Màn Hình'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowExitConfirm(true)}
          className="px-3 py-2 rounded-2xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-rose-200 font-bold text-xs flex items-center gap-1.5 shadow-xl transition-all"
          title="Rời chùa về trang chính"
        >
          <LogOut className="w-4 h-4 text-rose-400" />
          <span className="hidden sm:inline">Ra Trang Chính</span>
        </button>
      </div>

      {/* Confirmation Dialog When Clicking Monk Exit */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-slate-900 border-2 border-amber-500/60 rounded-3xl p-6 text-center shadow-2xl space-y-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-amber-600 to-yellow-500 mx-auto flex items-center justify-center text-3xl shadow-lg">
              🧒
            </div>
            <div>
              <h4 className="text-base font-black text-amber-300">Chú Tiểu Thích Đồng An Xin Hỏi:</h4>
              <p className="text-xs text-slate-300 pt-2 leading-relaxed">
                "Quý Phật tử có muốn rời khỏi cảnh chùa 3D để quay về trang thông tin chính không ạ?"
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-colors"
              >
                Ở Lại Chiêm Bái
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExitConfirm(false);
                  if (onExitToMainPage) onExitToMainPage();
                  else if (onToggleExpand && isExpanded) onToggleExpand();
                }}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg transition-transform active:scale-95"
              >
                Vâng, Trở Về
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Action Prompt when near a Hall */}
      {currentNearHall && (
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-20 pointer-events-auto flex items-center gap-2 bg-slate-950/90 backdrop-blur-md border border-amber-500/60 rounded-2xl px-4 py-2.5 shadow-2xl">
          <span className="text-xl">{currentNearHall.icon}</span>
          <div className="text-left pr-2">
            <span className="text-[10px] text-amber-400 font-bold uppercase block">Đang tại vị trí</span>
            <span className="text-xs font-black text-white">{currentNearHall.title}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              if (currentNearHall.id === 'hoa-vien-mo' && onOpenHoaVien) {
                onOpenHoaVien();
              } else if (onOpenOfferings) {
                onOpenOfferings(currentNearHall.name);
              }
            }}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/30 transition-transform active:scale-95"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{currentNearHall.id === 'hoa-vien-mo' ? 'Vào Hoa Viên Khu Mộ 3D' : 'Dâng Hoa Quả Lễ Vật'}</span>
          </button>
        </div>
      )}

      {/* Touch D-Pad for Mobile (Bottom Left) */}
      <div className="absolute bottom-4 left-4 z-20 pointer-events-auto flex flex-col items-center bg-slate-950/85 backdrop-blur-md p-1.5 rounded-2xl border border-slate-800">
        <button
          type="button"
          onMouseDown={() => { keysDown.current['arrowup'] = true; }}
          onMouseUp={() => { keysDown.current['arrowup'] = false; }}
          onTouchStart={() => { keysDown.current['arrowup'] = true; }}
          onTouchEnd={() => { keysDown.current['arrowup'] = false; }}
          className="w-8 h-8 rounded-lg bg-slate-800 active:bg-amber-500 active:text-slate-950 text-slate-200 flex items-center justify-center font-bold text-xs"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-1 my-1">
          <button
            type="button"
            onMouseDown={() => { keysDown.current['arrowleft'] = true; }}
            onMouseUp={() => { keysDown.current['arrowleft'] = false; }}
            onTouchStart={() => { keysDown.current['arrowleft'] = true; }}
            onTouchEnd={() => { keysDown.current['arrowleft'] = false; }}
            className="w-8 h-8 rounded-lg bg-slate-800 active:bg-amber-500 active:text-slate-950 text-slate-200 flex items-center justify-center font-bold text-xs"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              playerTarget.current = { x: 0, z: 9 };
              cameraYaw.current = 0;
              cameraPitch.current = 0.28;
            }}
            className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center font-bold text-[10px]"
            title="Về trung tâm sân chùa"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={() => { keysDown.current['arrowright'] = true; }}
            onMouseUp={() => { keysDown.current['arrowright'] = false; }}
            onTouchStart={() => { keysDown.current['arrowright'] = true; }}
            onTouchEnd={() => { keysDown.current['arrowright'] = false; }}
            className="w-8 h-8 rounded-lg bg-slate-800 active:bg-amber-500 active:text-slate-950 text-slate-200 flex items-center justify-center font-bold text-xs"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <button
          type="button"
          onMouseDown={() => { keysDown.current['arrowdown'] = true; }}
          onMouseUp={() => { keysDown.current['arrowdown'] = false; }}
          onTouchStart={() => { keysDown.current['arrowdown'] = true; }}
          onTouchEnd={() => { keysDown.current['arrowdown'] = false; }}
          className="w-8 h-8 rounded-lg bg-slate-800 active:bg-amber-500 active:text-slate-950 text-slate-200 flex items-center justify-center font-bold text-xs"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      </div>

      {/* Ergonomic Bottom Dock: 19 Authentic Pagoda Halls Teleport Pills */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 pointer-events-auto max-w-[85vw] overflow-x-auto p-1.5 rounded-2xl bg-slate-950/90 backdrop-blur-md border border-amber-500/40 shadow-2xl flex items-center gap-1.5 scrollbar-none">
        {TEMPLE_HALLS.map((hall) => {
          const isCurrent = currentNearHall?.id === hall.id;
          return (
            <button
              key={hall.id}
              type="button"
              onClick={() => {
                if (hall.id === 'hoa-vien-mo' && onOpenHoaVien) {
                  onOpenHoaVien();
                } else {
                  navigateToHall(hall);
                }
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all ${
                isCurrent
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30 scale-105'
                  : 'bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <span>{hall.icon}</span>
              <span>{hall.name.split(' (')[0]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
