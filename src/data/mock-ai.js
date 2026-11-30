/**
 * Mock AI Inspiration Data & Lookup Module (Section 4.4 & Section 8)
 * IMPORTANT: This module intentionally uses curated local mock data for the prototype.
 * Separated cleanly from UI so a real generative AI API can replace it in a future phase.
 */

export const MOCK_AI_THEMES = [
  {
    keyword: 'ocean',
    label: 'Ocean (바다)',
    aliases: ['ocean', 'sea', 'wave', 'water', 'marine', 'aqua', '바다', '파도', '해변', '오션', '물결'],
    relatedKeywords: ['wave', 'breeze', 'coast', 'horizon', 'tide', 'translucent'],
    colors: [
      { name: 'Ocean Sky', hex: '#85B9FA' },
      { name: 'Sea Mint', hex: '#4FE2D7' },
      { name: 'Deep Abyss', hex: '#0F2942' },
      { name: 'Seafoam White', hex: '#EEF9F8' },
    ],
    animals: ['돌고래 (Dolphin)', '바다거북 (Sea Turtle)', '혹등고래 (Humpback Whale)', '해파리 (Jellyfish)'],
    objects: ['조개껍질 (Shell)', '유리병 편지 (Glass Bottle)', '서핑보드 (Surfboard)', '나침반 (Compass)'],
    description: '바다의 차분하고 투명한 물결에서 영감을 얻어보세요. 민트와 스카이 블루의 청량한 그라데이션은 신뢰감 있고 개방적인 디지털 브랜드 인상을 만듭니다.',
  },
  {
    keyword: 'forest',
    label: 'Forest (숲 · 자연)',
    aliases: ['forest', 'nature', 'tree', 'botanical', 'eco', 'green', '숲', '자연', '나무', '보태니컬', '친환경', '식물'],
    relatedKeywords: ['canopy', 'moss', 'sunlight', 'organic', 'breath', 'botanical'],
    colors: [
      { name: 'Canopy Green', hex: '#2D6A4F' },
      { name: 'Fresh Leaf', hex: '#74C69D' },
      { name: 'Warm Bark', hex: '#7F5539' },
      { name: 'Morning Mist', hex: '#F1F7F4' },
    ],
    animals: ['사슴 (Deer)', '부엉이 (Owl)', '다람쥐 (Squirrel)', '여우 (Red Fox)'],
    objects: ['나뭇잎 책갈피 (Leaf Press)', '우드 오브제 (Wooden Tray)', '린넨 패브릭 (Linen Cloth)', '테라리움 (Terrarium)'],
    description: '햇살이 스며드는 숲의 유기적인 결을 담아보세요. 차분한 그린과 우드 뉴트럴 톤은 지속가능성·웰니스·라이프스타일 프로젝트에 설득력을 더합니다.',
  },
  {
    keyword: 'minimal',
    label: 'Minimal (미니멀 · 모던)',
    aliases: ['minimal', 'minimalism', 'clean', 'modern', 'simple', 'grid', '미니멀', '모던', '심플', '깔끔', '여백'],
    relatedKeywords: ['whitespace', 'proportion', 'editorial', 'monochrome', 'clarity', 'structure'],
    colors: [
      { name: 'Pure Ink', hex: '#111827' },
      { name: 'Architectural Gray', hex: '#94A3B8' },
      { name: 'Cool Alabaster', hex: '#F8FAFC' },
      { name: 'Subtle Ice Accent', hex: '#85B9FA' },
    ],
    animals: ['백조 (Swan)', '그레이하운드 (Greyhound)', '학 (Crane)'],
    objects: ['세라믹 화병 (Ceramic Vase)', '스틸 데스크 램프 (Steel Lamp)', '그리드 노트 (Grid Notebook)', '아크릴 블록 (Acrylic Block)'],
    description: '불필요한 장식을 덜어내고 여백과 비례에 집중해보세요. 절제된 무채색 위에 단일 포인트 컬러를 더하면 정보 위계가 또렷하게 살아납니다.',
  },
  {
    keyword: 'sunset',
    label: 'Sunset (노을 · 골든아워)',
    aliases: ['sunset', 'dusk', 'warm', 'golden', 'twilight', '노을', '석양', '일몰', '황혼', '따뜻한'],
    relatedKeywords: ['afterglow', 'horizon', 'amber', 'silhouette', 'warmth', 'nostalgia'],
    colors: [
      { name: 'Sunset Coral', hex: '#F97362' },
      { name: 'Amber Glow', hex: '#FBBF24' },
      { name: 'Twilight Mauve', hex: '#6D597A' },
      { name: 'Evening Navy', hex: '#1D3557' },
    ],
    animals: ['홍학 (Flamingo)', '제비 (Swallow)', '사막여우 (Fennec Fox)'],
    objects: ['필름 카메라 (Film Camera)', '비닐 레코드 (Vinyl Record)', '유리 프리즘 (Glass Prism)', '캔들 홀더 (Candle Holder)'],
    description: '낮과 밤이 교차하는 골든아워의 감성적인 온도감을 표현해보세요. 코랄에서 퍼플·네이비로 이어지는 전환은 음악·전시·문화 포스터에 깊은 여운을 남깁니다.',
  },
  {
    keyword: 'cyber',
    label: 'Future Tech (미래 · 디지털)',
    aliases: ['cyber', 'future', 'tech', 'digital', 'ai', 'sci-fi', '미래', '테크', '디지털', '사이버', '혁신'],
    relatedKeywords: ['kinetic', 'interface', 'precision', 'luminous', 'matrix', 'flow'],
    colors: [
      { name: 'Electric Mint', hex: '#4FE2D7' },
      { name: 'Hyper Sky', hex: '#60A5FA' },
      { name: 'Obsidian Core', hex: '#090D16' },
      { name: 'Violet Pulse', hex: '#818CF8' },
    ],
    animals: ['매 (Peregrine Falcon)', '만타가오리 (Manta Ray)', '반딧불이 (Firefly)'],
    objects: ['홀로그램 카드 (Hologram Pass)', '메탈 키캡 (Anodized Keycap)', '광섬유 오브제 (Optic Fiber)', '스마트 글래스 (Smart Lens)'],
    description: '정교한 그리드와 발광하는 민트·블루 포인트로 혁신적인 테크 아이덴티티를 설계해보세요. 어두운 배경과 고명도 포인트의 대비가 핵심입니다.',
  },
  {
    keyword: 'cafe',
    label: 'Cafe & Craft (카페 · 아날로그)',
    aliases: ['cafe', 'coffee', 'bakery', 'craft', 'cozy', 'vintage', '카페', '커피', '베이커리', '공방', '아늑한', '빈티지'],
    relatedKeywords: ['roast', 'tactile', 'handmade', 'aroma', 'ceramic', 'paper'],
    colors: [
      { name: 'Espresso Roast', hex: '#3E2723' },
      { name: 'Oat Milk', hex: '#EDE0D4' },
      { name: 'Terracotta Clay', hex: '#C97A57' },
      { name: 'Sage Herb', hex: '#84A98C' },
    ],
    animals: ['고양이 (Cat)', '골든 리트리버 (Golden Retriever)', '참새 (Sparrow)'],
    objects: ['드립 서버 (Pour-over Carafe)', '코튼 코스터 (Cotton Coaster)', '크라프트 패키지 (Kraft Box)', '메뉴 보드 (Wooden Menu)'],
    description: '손끝에 닿는 종이와 도자기의 따뜻한 질감을 시각 언어로 옮겨보세요. 크림·오트 톤 배경과 로스팅 브라운 타이포그래피가 편안한 환대감을 전달합니다.',
  },
  {
    keyword: 'bloom',
    label: 'Bloom (봄꽃 · 파스텔)',
    aliases: ['bloom', 'flower', 'spring', 'floral', 'pastel', 'lovely', '꽃', '봄', '플로럴', '파스텔', '화사한'],
    relatedKeywords: ['petal', 'blossom', 'airy', 'softness', 'fragrance', 'botany'],
    colors: [
      { name: 'Blossom Pink', hex: '#F9A8D4' },
      { name: 'Buttercup Cream', hex: '#FDE68A' },
      { name: 'Stem Mint', hex: '#6EE7B7' },
      { name: 'Petal White', hex: '#FFF9FB' },
    ],
    animals: ['나비 (Butterfly)', '벌새 (Hummingbird)', '토끼 (White Rabbit)'],
    objects: ['실크 리본 (Silk Ribbon)', '퍼퓸 보틀 (Perfume Flacon)', '수채화 엽서 (Watercolor Card)', '유리 돔 (Glass Cloche)'],
    description: '가볍게 피어나는 꽃잎의 파스텔 레이어를 활용해보세요. 뷰티·패키지·시즌 캠페인에서 밝고 산뜻한 첫인상을 완성할 수 있습니다.',
  },
  {
    keyword: 'brand',
    label: 'Creative Flow (FLoD 브랜딩)',
    aliases: ['brand', 'branding', 'design', 'flod', 'creative', 'studio', '브랜드', '브랜딩', '디자인', '플로드', '크리에이티브', '워크스페이스'],
    relatedKeywords: ['flow', 'seamless', 'identity', 'system', 'palette', 'workspace'],
    colors: [
      { name: 'FLoD Sky Blue', hex: '#85B9FA' },
      { name: 'FLoD Mint', hex: '#4FE2D7' },
      { name: 'Signature Black', hex: '#000000' },
      { name: 'Studio Mist', hex: '#EFF6FF' },
    ],
    animals: ['물총새 (Kingfisher)', '제비갈매기 (Arctic Tern)', '수달 (Sea Otter)'],
    objects: ['컬러 스와치북 (Color Swatch Deck)', '스타일러스 펜 (Stylus Pen)', '모듈형 데스크 트레이 (Desk Organizer)', '타이포 포스터 (Type Specimen)'],
    description: '아이디어 발상부터 컬러 정의와 결과물 아카이빙까지 끊김 없이 이어지는 FLoD의 시그니처 디자인 무드입니다.',
  },
];

export const QUICK_AI_KEYWORDS = [
  { query: 'ocean', label: '바다 · Ocean' },
  { query: 'forest', label: '숲 · Forest' },
  { query: 'minimal', label: '미니멀 · Minimal' },
  { query: 'sunset', label: '노을 · Sunset' },
  { query: 'cyber', label: '미래 · Tech' },
  { query: 'cafe', label: '카페 · Craft' },
  { query: 'bloom', label: '봄꽃 · Bloom' },
  { query: 'brand', label: '브랜딩 · FLoD' },
];

/**
 * Looks up curated mock inspiration data for a keyword.
 * Returns isSupported=false with safe fallback suggestions when unregistered.
 */
export function getMockAiRecommendation(rawInput) {
  const cleaned = String(rawInput || '').trim();
  if (!cleaned) {
    return null;
  }

  const normalized = cleaned.toLowerCase();

  const exactOrAliasMatch = MOCK_AI_THEMES.find(
    (item) =>
      item.keyword === normalized ||
      item.aliases.some((alias) => alias.toLowerCase() === normalized) ||
      item.aliases.some((alias) => normalized.includes(alias.toLowerCase()) || alias.toLowerCase().includes(normalized))
  );

  if (exactOrAliasMatch) {
    return {
      isSupported: true,
      inputKeyword: cleaned,
      ...exactOrAliasMatch,
    };
  }

  // Unregistered keyword fallback (Section 4.4 & Section 8)
  return {
    isSupported: false,
    inputKeyword: cleaned,
    keyword: cleaned,
    label: `"${cleaned}" — 추천 데이터 준비 중`,
    relatedKeywords: [cleaned, 'inspiration', 'moodboard', 'palette', 'concept'],
    colors: [
      { name: 'FLoD Sky Blue', hex: '#85B9FA' },
      { name: 'FLoD Mint', hex: '#4FE2D7' },
      { name: 'Neutral Slate', hex: '#334155' },
      { name: 'Soft Canvas', hex: '#F8FAFC' },
    ],
    animals: ['준비 중 — 기본 크리에이티브 상징: 물총새 (Kingfisher)', '백조 (Swan)'],
    objects: ['컬러칩 보드 (Color Swatch)', '스케치 노트 (Sketchbook)', '무드보드 프레임 (Moodboard)'],
    description: `"${cleaned}" 키워드의 전용 큐레이션 데이터는 현재 준비 중입니다. 아래 기본 FLoD 브랜드 팔레트를 참고하거나 Explore에서 "${cleaned}" 자료를 바로 탐색해보세요.`,
  };
}

