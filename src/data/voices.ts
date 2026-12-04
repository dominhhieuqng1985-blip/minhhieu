import { VoiceItem } from '../types/tts';

export const VIETNAMESE_VOICES: VoiceItem[] = [
  {
    code: 'Giảng Đạo',
    name: 'Giảng Đạo (Mặc định)',
    gender: 'Nam',
    region: 'Miền Nam · Giảng Đạo & Lễ Chùa',
    language: 'Việt Nam',
    langCode: 'vi-VN',
    description:
      'Giọng Giảng Đạo chính thức từ Giọng Nói AI — trầm ấm, trang nghiêm dùng cho giảng đạo, tụng kinh, Chú Tiểu và thuyết minh.',
    creditCost: 0,
    sampleText:
      'Nam mô A Di Đà Phật. Tâm bình thế giới bình, giữ lòng thanh tịnh giữa dòng đời vạn biến chính là cội nguồn của an lạc.',
    tags: ['Giảng Đạo', 'Mặc định', 'Lễ Chùa'],
  },
  {
    code: 'Minh Hiếu',
    name: 'Minh Hiếu',
    gender: 'Nam',
    region: 'Miền Trung · Giọng Cộng Đồng',
    language: 'Việt Nam',
    langCode: 'vi-VN',
    description:
      'Giọng đọc truyền cảm, sâu sắc, nhấn nhá cuốn hút phù hợp đọc kinh kệ, đạo lý cuộc sống và review phim.',
    creditCost: 0,
    sampleText:
      'Cuộc đời mỗi con người giống như một cuốn phim dài, điều quý giá nhất chính là giữ được tâm sáng giữa muôn vàn biến động.',
    tags: ['Review phim', 'Đạo lý', 'Đặc biệt'],
  },
  {
    code: 'Thùy Dung',
    name: 'Thùy Dung',
    gender: 'Nữ',
    region: 'Miền Nam · Tin Tức',
    language: 'Việt Nam',
    langCode: 'vi-VN',
    description:
      'Giọng nữ miền Nam chuẩn mực, dịu dàng, truyền cảm cho bản tin 9:16 và đời sống.',
    creditCost: 0,
    sampleText:
      'Chào mừng quý vị đến với bản tin tổng hợp mới nhất hôm nay.',
    tags: ['Miền Nam', 'Tin tức', 'Đời sống'],
  },
  {
    code: 'Mai Anh',
    name: 'Mai Anh',
    gender: 'Nữ',
    region: 'Miền Bắc · Tin Tức',
    language: 'Việt Nam',
    langCode: 'vi-VN',
    description:
      'Giọng nữ phát thanh viên miền Bắc sắc nét, chuẩn chính tả phù hợp bản tin thời sự và podcast.',
    creditCost: 0,
    sampleText:
      'Mỗi ngày học thêm một điều hay là một viên gạch hồng xây dựng tương lai tươi sáng.',
    tags: ['Miền Bắc', 'Tin tức', 'Phát thanh viên'],
  },
  {
    code: 'Minh Đức',
    name: 'Minh Đức',
    gender: 'Nam',
    region: 'Miền Bắc · Tin Tức',
    language: 'Việt Nam',
    langCode: 'vi-VN',
    description:
      'Giọng nam phát thanh viên tin tức thời sự uy tín, đĩnh đạc và rõ chữ.',
    creditCost: 0,
    sampleText:
      'Xin chào các em! Hôm nay chúng ta cùng khám phá bài học mới thật vui và bổ ích nhé!',
    tags: ['Miền Bắc', 'Tin tức', 'Giảng bài'],
  },
  {
    code: 'Thiền Tâm Đức',
    name: 'Thiền Tâm Đức',
    gender: 'Nam',
    region: 'Miền Bắc · Kể Chuyện',
    language: 'Việt Nam',
    description:
      'Giọng nam trầm lắng, điềm đạm, thích hợp sách nói triết lý, kinh kệ và thiền định.',
    langCode: 'vi-VN',
    creditCost: 0,
    sampleText:
      'Tri thức là ngọn hải đăng soi sáng hành trình trưởng thành của mỗi thế hệ.',
    tags: ['Kể chuyện', 'Thiền tĩnh', 'Trầm ấm'],
  },
  {
    code: 'Thiện Minh',
    name: 'Thiện Minh',
    gender: 'Nam',
    region: 'Miền Bắc · Kể Chuyện',
    language: 'Việt Nam',
    langCode: 'vi-VN',
    description:
      'Giọng nam kể chuyện truyền cảm, tự nhiên, giàu cảm xúc.',
    creditCost: 0,
    sampleText:
      'Giữa cơn mưa tầm tã nơi con hẻm nhỏ, nhân vật chính bất ngờ nhận ra manh mối cuối cùng.',
    tags: ['Kể chuyện', 'Review phim'],
  },
];

export const INTERNATIONAL_VOICES: VoiceItem[] = [
  {
    code: 'Adam',
    name: 'Adam (Tự Nhiên)',
    gender: 'Nam',
    region: 'Miền Nam · Tự Nhiên',
    language: 'Việt Nam',
    langCode: 'vi-VN',
    description:
      'Giọng đọc mặc định tự nhiên từ API Giọng Nói AI.',
    creditCost: 0,
    sampleText: 'Xin chào, đây là nội dung cần đọc trên Giọng Nói AI.',
    tags: ['Tự nhiên', 'Mặc định API'],
  },
];

export const ALL_VOICES: VoiceItem[] = [...VIETNAMESE_VOICES, ...INTERNATIONAL_VOICES];

export const SAMPLE_TEXT_PRESETS: {
  title: string;
  text: string;
  recommendedVoice: string;
}[] = [
  {
    title: 'Giảng Đạo & Phật pháp',
    text: 'Nam mô A Di Đà Phật. Tâm bình thế giới bình, giữ lòng thanh tịnh giữa dòng đời vạn biến chính là cội nguồn của an lạc.',
    recommendedVoice: 'Giảng Đạo',
  },
  {
    title: 'Review Phim Kịch Tính',
    text: 'Giữa cơn mưa tầm tã nơi con hẻm nhỏ, nhân vật chính bất ngờ nhận ra manh mối cuối cùng đã nằm ngay trước mắt mình suốt mười năm qua.',
    recommendedVoice: 'Thiện Minh',
  },
  {
    title: 'Bản Tin Thời Sự 9:16',
    text: 'Thưa quý vị, những đổi mới trong công nghệ năng lượng sạch đang tạo nên bước chuyển mình mạnh mẽ cho đời sống đô thị.',
    recommendedVoice: 'Mai Anh',
  },
  {
    title: 'Đạo Lý An Nhiên',
    text: 'Trong cuộc sống bộn bề, một lời nói hòa ái và tấm lòng bao dung luôn là điểm tựa bình yên nhất cho tâm hồn.',
    recommendedVoice: 'Minh Hiếu',
  },
];
