import carvedNardiWood from '../assets/images/carved_nardi_wood_1793715846130.jpg';

export type ThemeId =
  | 'classic_wood'
  | 'senya_worn'
  | 'vasya_classic'
  | 'grisha_parkan'
  | 'rusik_oak'
  | 'did_mahorka'
  | 'kum_cabinet'
  | 'lyonchik_masterpiece'
  | 'royal_green'
  | 'neon'
  | 'royal'
  | 'ivory';

export type DiceSkinId =
  | 'classic_bone'
  | 'mahorka_ivory'
  | 'kum_blatni'
  | 'lyonchik_zon'
  | 'ebonite_gold'
  | 'emerald_luck'
  | 'ruby_katran'
  | 'carved_wood';

export interface DiceSkin {
  id: DiceSkinId;
  name: string;
  subtitle: string;
  faceBg: string;
  border: string;
  dotColor: string;
  oneDotColor: string;
  shadow: string;
  unlockedByDefault: boolean;
  costInTea?: number;
  storyLevelUnlock?: number;
}

export interface BoardTheme {
  id: ThemeId;
  name: string;
  subtitle: string;
  accentColor: string;
  boardBg: string;
  frameBg: string;
  feltBg: string;
  darkTriangleGrad: [string, string, string];
  lightTriangleGrad: [string, string, string];
  darkTriangleStroke: string;
  lightTriangleStroke: string;
  whiteCheckerGrad: string;
  whiteCheckerInner: string;
  whiteCheckerBorder: string;
  whiteCheckerShadow: string;
  blackCheckerGrad: string;
  blackCheckerInner: string;
  blackCheckerBorder: string;
  blackCheckerShadow: string;
  pointNumberDark: string;
  pointNumberLight: string;
  centerBarGrad: string;
  unlockedByDefault?: boolean;
  costInTea?: number;
  storyLevelUnlock?: number;
}

export const THEMES: Record<ThemeId, BoardTheme> = {
  // --- БАЗОВА ТА СЮЖЕТНІ ДОШКИ БОСІВ ---
  classic_wood: {
    id: 'classic_wood',
    name: 'Зонські різьблені (Горіх & Лак)',
    subtitle: 'Каповий горіх з дзеркальним лаком та латунною інкрустацією',
    accentColor: '#f59e0b',
    boardBg: `radial-gradient(ellipse at 50% 50%, rgba(55, 22, 8, 0.45) 0%, rgba(20, 8, 3, 0.85) 100%), url(${carvedNardiWood}) center/cover no-repeat`,
    frameBg: `linear-gradient(135deg, rgba(110, 45, 15, 0.9) 0%, rgba(45, 18, 6, 0.98) 100%), url(${carvedNardiWood}) center/cover no-repeat`,
    feltBg: 'radial-gradient(ellipse at 50% 50%, #231208 0%, #150904 60%, #0a0401 100%)',
    darkTriangleGrad: ['#361507', '#200b03', '#0e0401'],
    lightTriangleGrad: ['#ebd2a9', '#cfb07d', '#a9824a'],
    darkTriangleStroke: 'rgba(245, 158, 11, 0.72)',
    lightTriangleStroke: 'rgba(69, 26, 3, 0.85)',
    whiteCheckerGrad: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #f7efe1 35%, #e2ceb1 70%, #b89c72 100%)',
    whiteCheckerInner: 'bg-gradient-to-tr from-amber-100 to-white text-amber-950',
    whiteCheckerBorder: 'border-amber-700/30',
    whiteCheckerShadow: 'inset 0 2px 3px rgba(255,255,255,0.95), inset 0 -3px 5px rgba(80,40,10,0.5), 0 5px 10px rgba(0,0,0,0.7)',
    blackCheckerGrad: 'radial-gradient(circle at 35% 30%, #423c38 0%, #221d1b 45%, #100d0c 80%, #040303 100%)',
    blackCheckerInner: 'bg-gradient-to-tr from-stone-900 to-black text-amber-300',
    blackCheckerBorder: 'border-amber-400/25',
    blackCheckerShadow: 'inset 0 1px 2px rgba(255,255,255,0.4), inset 0 -3px 5px rgba(0,0,0,0.95), 0 5px 10px rgba(0,0,0,0.85)',
    pointNumberDark: 'text-amber-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]',
    pointNumberLight: 'text-amber-100 font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]',
    centerBarGrad: 'linear-gradient(to right, #240d04, #0a0301, #240d04)',
    unlockedByDefault: true,
  },

  // Бос 1: Сєня Шпрот
  senya_worn: {
    id: 'senya_worn',
    name: 'Затерта барачна (Сєні Шпрота)',
    subtitle: 'Старе закоцане дерево з карантину з подряпинами від цвяхів. Багато пережила',
    accentColor: '#a8a29e',
    boardBg: 'radial-gradient(ellipse at 50% 50%, #292524 0%, #1c1917 65%, #0c0a09 100%)',
    frameBg: 'linear-gradient(135deg, #44403c 0%, #292524 50%, #171513 100%)',
    feltBg: 'radial-gradient(ellipse at 50% 50%, #1c1917 0%, #0c0a09 100%)',
    darkTriangleGrad: ['#292524', '#1c1917', '#0c0a09'],
    lightTriangleGrad: ['#78716c', '#57534e', '#44403c'],
    darkTriangleStroke: 'rgba(120, 113, 108, 0.45)',
    lightTriangleStroke: 'rgba(214, 211, 209, 0.35)',
    whiteCheckerGrad: 'radial-gradient(circle at 35% 30%, #f5f5f4 0%, #d6d3d1 45%, #a8a29e 100%)',
    whiteCheckerInner: 'bg-gradient-to-tr from-stone-200 to-white text-stone-900',
    whiteCheckerBorder: 'border-stone-500/40',
    whiteCheckerShadow: 'inset 0 1px 2px rgba(255,255,255,0.9), inset 0 -2px 4px rgba(0,0,0,0.6), 0 4px 8px rgba(0,0,0,0.7)',
    blackCheckerGrad: 'radial-gradient(circle at 35% 30%, #292524 0%, #1c1917 50%, #090807 100%)',
    blackCheckerInner: 'bg-gradient-to-tr from-stone-800 to-black text-stone-300',
    blackCheckerBorder: 'border-stone-600/30',
    blackCheckerShadow: 'inset 0 1px 2px rgba(255,255,255,0.25), inset 0 -3px 5px rgba(0,0,0,0.95), 0 4px 8px rgba(0,0,0,0.85)',
    pointNumberDark: 'text-stone-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
    pointNumberLight: 'text-stone-900 font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.3)]',
    centerBarGrad: 'linear-gradient(to right, #1c1917, #090807, #1c1917)',
    unlockedByDefault: true,
    costInTea: 3,
    storyLevelUnlock: 1,
  },

  // Бос 2: Вася Свісток
  vasya_classic: {
    id: 'vasya_classic',
    name: 'Камерна класика (Васі Свістка)',
    subtitle: 'Барачні класичні нарди, не надто пошкоджені, але без великої розкоші',
    accentColor: '#d97706',
    boardBg: 'radial-gradient(ellipse at 50% 50%, #451a03 0%, #270d01 65%, #0f0500 100%)',
    frameBg: 'linear-gradient(135deg, #78350f 0%, #451a03 50%, #1e0802 100%)',
    feltBg: 'radial-gradient(ellipse at 50% 50%, #270d01 0%, #0f0500 100%)',
    darkTriangleGrad: ['#451a03', '#270d01', '#120400'],
    lightTriangleGrad: ['#d97706', '#b45309', '#78350f'],
    darkTriangleStroke: 'rgba(217, 119, 6, 0.45)',
    lightTriangleStroke: 'rgba(251, 191, 36, 0.55)',
    whiteCheckerGrad: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #fef3c7 40%, #fde68a 80%, #d97706 100%)',
    whiteCheckerInner: 'bg-gradient-to-tr from-amber-100 to-white text-amber-950',
    whiteCheckerBorder: 'border-amber-700/35',
    whiteCheckerShadow: 'inset 0 2px 3px rgba(255,255,255,0.9), inset 0 -3px 5px rgba(120,53,15,0.4), 0 5px 9px rgba(0,0,0,0.7)',
    blackCheckerGrad: 'radial-gradient(circle at 35% 30%, #3f1a08 0%, #240d03 50%, #0f0500 100%)',
    blackCheckerInner: 'bg-gradient-to-tr from-stone-900 to-black text-amber-200',
    blackCheckerBorder: 'border-amber-600/30',
    blackCheckerShadow: 'inset 0 1px 2px rgba(255,255,255,0.3), inset 0 -3px 5px rgba(0,0,0,0.95), 0 5px 9px rgba(0,0,0,0.85)',
    pointNumberDark: 'text-amber-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
    pointNumberLight: 'text-stone-950 font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.3)]',
    centerBarGrad: 'linear-gradient(to right, #270d01, #0f0500, #270d01)',
    unlockedByDefault: false,
    costInTea: 4,
    storyLevelUnlock: 2,
  },

  // Бос 3: Гріша Паркан
  grisha_parkan: {
    id: 'grisha_parkan',
    name: 'Пацанська різьблена (Гріші Паркана)',
    subtitle: 'Чотка авторитетна дошка з пилорами. Добротне лаковане дерево з візерунком',
    accentColor: '#ea580c',
    boardBg: 'radial-gradient(ellipse at 50% 50%, #7c2d12 0%, #431407 65%, #1a0501 100%)',
    frameBg: 'linear-gradient(135deg, #9a3412 0%, #541c0b 50%, #280b03 100%)',
    feltBg: 'radial-gradient(ellipse at 50% 50%, #431407 0%, #1a0501 100%)',
    darkTriangleGrad: ['#7c2d12', '#431407', '#1a0501'],
    lightTriangleGrad: ['#fb923c', '#ea580c', '#9a3412'],
    darkTriangleStroke: 'rgba(234, 88, 12, 0.55)',
    lightTriangleStroke: 'rgba(253, 186, 116, 0.65)',
    whiteCheckerGrad: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #ffedd5 40%, #fed7aa 80%, #ea580c 100%)',
    whiteCheckerInner: 'bg-gradient-to-tr from-orange-100 to-white text-orange-950',
    whiteCheckerBorder: 'border-orange-700/40',
    whiteCheckerShadow: 'inset 0 2px 3px rgba(255,255,255,0.95), inset 0 -3px 5px rgba(154,52,18,0.5), 0 5px 10px rgba(0,0,0,0.7)',
    blackCheckerGrad: 'radial-gradient(circle at 35% 30%, #431407 0%, #270c04 50%, #0d0301 100%)',
    blackCheckerInner: 'bg-gradient-to-tr from-stone-900 to-black text-orange-300',
    blackCheckerBorder: 'border-orange-500/35',
    blackCheckerShadow: 'inset 0 1px 2px rgba(255,255,255,0.35), inset 0 -3px 5px rgba(0,0,0,0.95), 0 5px 10px rgba(0,0,0,0.85)',
    pointNumberDark: 'text-orange-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
    pointNumberLight: 'text-stone-950 font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]',
    centerBarGrad: 'linear-gradient(to right, #431407, #1a0501, #431407)',
    unlockedByDefault: false,
    costInTea: 6,
    storyLevelUnlock: 3,
  },

  // Бос 4: Русік Магніт
  rusik_oak: {
    id: 'rusik_oak',
    name: 'Дубова гравійована (Русіка Магніта)',
    subtitle: 'Морений дуб, різьблена й гравійована лакована дошка. Виглядає дорого й солідно',
    accentColor: '#dc2626',
    boardBg: 'radial-gradient(ellipse at 50% 50%, #3f1a08 0%, #1c0a02 65%, #080200 100%)',
    frameBg: 'linear-gradient(135deg, #57250e 0%, #2c1004 50%, #110501 100%)',
    feltBg: 'radial-gradient(ellipse at 50% 50%, #1c0a02 0%, #080200 100%)',
    darkTriangleGrad: ['#450a0a', '#1c0303', '#080000'],
    lightTriangleGrad: ['#f59e0b', '#d97706', '#92400e'],
    darkTriangleStroke: 'rgba(220, 38, 38, 0.55)',
    lightTriangleStroke: 'rgba(245, 158, 11, 0.65)',
    whiteCheckerGrad: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #fef3c7 35%, #fde68a 70%, #d97706 100%)',
    whiteCheckerInner: 'bg-gradient-to-tr from-amber-50 to-white text-stone-950',
    whiteCheckerBorder: 'border-amber-600/40',
    whiteCheckerShadow: 'inset 0 2px 3px rgba(255,255,255,0.95), inset 0 -3px 5px rgba(180,83,9,0.5), 0 5px 10px rgba(0,0,0,0.7)',
    blackCheckerGrad: 'radial-gradient(circle at 35% 30%, #2e0808 0%, #170303 50%, #050000 100%)',
    blackCheckerInner: 'bg-gradient-to-tr from-red-950 to-black text-amber-300',
    blackCheckerBorder: 'border-red-600/35',
    blackCheckerShadow: 'inset 0 1px 2px rgba(255,255,255,0.35), inset 0 -3px 5px rgba(0,0,0,0.95), 0 5px 10px rgba(0,0,0,0.85)',
    pointNumberDark: 'text-amber-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
    pointNumberLight: 'text-stone-950 font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]',
    centerBarGrad: 'linear-gradient(to right, #2c1004, #080200, #2c1004)',
    unlockedByDefault: false,
    costInTea: 8,
    storyLevelUnlock: 4,
  },

  // Бос 5: Дід Махорка
  did_mahorka: {
    id: 'did_mahorka',
    name: 'Совєтські ГОСТ (Діда Махорки)',
    subtitle: 'Єщьо тєх врємьон. Береже як зіницю ока: якісна карпатська світла деревина',
    accentColor: '#10b981',
    boardBg: 'radial-gradient(ellipse at 50% 50%, #2d2417 0%, #1c150c 60%, #0d0905 100%)',
    frameBg: 'linear-gradient(135deg, #57462e 0%, #3a2e1d 50%, #1d160d 100%)',
    feltBg: 'radial-gradient(ellipse at 50% 50%, #1c150c 0%, #0a0704 100%)',
    darkTriangleGrad: ['#064e3b', '#022c22', '#011510'],
    lightTriangleGrad: ['#d4b886', '#b09462', '#82693e'],
    darkTriangleStroke: 'rgba(16, 185, 129, 0.45)',
    lightTriangleStroke: 'rgba(212, 184, 134, 0.55)',
    whiteCheckerGrad: 'radial-gradient(circle at 35% 30%, #faf8f5 0%, #ede5d8 40%, #dbcbb4 80%, #b8a284 100%)',
    whiteCheckerInner: 'bg-gradient-to-tr from-amber-50 to-white text-stone-900',
    whiteCheckerBorder: 'border-amber-700/30',
    whiteCheckerShadow: 'inset 0 2px 3px rgba(255,255,255,0.95), inset 0 -3px 5px rgba(80,50,20,0.4), 0 5px 10px rgba(0,0,0,0.7)',
    blackCheckerGrad: 'radial-gradient(circle at 35% 30%, #2b332c 0%, #141f17 50%, #060d08 100%)',
    blackCheckerInner: 'bg-gradient-to-tr from-emerald-950 to-black text-emerald-300',
    blackCheckerBorder: 'border-emerald-600/35',
    blackCheckerShadow: 'inset 0 1px 2px rgba(255,255,255,0.35), inset 0 -3px 5px rgba(0,0,0,0.95), 0 5px 10px rgba(0,0,0,0.85)',
    pointNumberDark: 'text-emerald-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
    pointNumberLight: 'text-stone-950 font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.35)]',
    centerBarGrad: 'linear-gradient(to right, #1c150c, #0a0704, #1c150c)',
    unlockedByDefault: false,
    costInTea: 10,
    storyLevelUnlock: 5,
  },

  // Бос 6: Майор Кум
  kum_cabinet: {
    id: 'kum_cabinet',
    name: 'Кабінетна чорно-біла (Майора Кума)',
    subtitle: 'Блатна чорно-біла дошка з кабінету начальника режиму. Суворий офіцерський шик',
    accentColor: '#e11d48',
    boardBg: 'radial-gradient(ellipse at 50% 50%, #1e1b18 0%, #12100e 60%, #050505 100%)',
    frameBg: 'linear-gradient(135deg, #3f3f46 0%, #27272a 50%, #09090b 100%)',
    feltBg: 'radial-gradient(ellipse at 50% 50%, #18181b 0%, #000000 100%)',
    darkTriangleGrad: ['#27272a', '#18181b', '#09090b'],
    lightTriangleGrad: ['#f4f4f5', '#e4e4e7', '#a1a1aa'],
    darkTriangleStroke: 'rgba(255, 255, 255, 0.3)',
    lightTriangleStroke: 'rgba(225, 29, 72, 0.6)',
    whiteCheckerGrad: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #f4f4f5 50%, #d4d4d8 100%)',
    whiteCheckerInner: 'bg-gradient-to-tr from-stone-100 to-white text-stone-950 font-black',
    whiteCheckerBorder: 'border-stone-400',
    whiteCheckerShadow: 'inset 0 2px 3px #ffffff, inset 0 -3px 5px rgba(0,0,0,0.6), 0 5px 10px rgba(0,0,0,0.8)',
    blackCheckerGrad: 'radial-gradient(circle at 35% 30%, #27272a 0%, #18181b 60%, #000000 100%)',
    blackCheckerInner: 'bg-gradient-to-tr from-stone-900 to-black text-rose-400 font-black',
    blackCheckerBorder: 'border-rose-500/50',
    blackCheckerShadow: 'inset 0 1px 2px rgba(255,255,255,0.4), inset 0 -3px 5px rgba(0,0,0,0.95), 0 5px 10px rgba(0,0,0,0.9)',
    pointNumberDark: 'text-stone-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
    pointNumberLight: 'text-stone-950 font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.5)]',
    centerBarGrad: 'linear-gradient(to right, #27272a, #09090b, #27272a)',
    unlockedByDefault: false,
    costInTea: 14,
    storyLevelUnlock: 6,
  },

  // Бос 7: Смотрящий Льончик
  lyonchik_masterpiece: {
    id: 'lyonchik_masterpiece',
    name: 'Зонівський шедевр (Смотрящого Льончика)',
    subtitle: 'Самі топові зонівські нарди. Бездоганний візерунок, каповий горіх з золотом',
    accentColor: '#eab308',
    boardBg: `radial-gradient(ellipse at 50% 50%, rgba(95, 45, 12, 0.5) 0%, rgba(20, 8, 3, 0.95) 100%), url(${carvedNardiWood}) center/cover no-repeat`,
    frameBg: `linear-gradient(135deg, #854d0e 0%, #451a03 50%, #1a0802 100%), url(${carvedNardiWood}) center/cover no-repeat`,
    feltBg: 'radial-gradient(ellipse at 50% 50%, #281408 0%, #0e0502 100%)',
    darkTriangleGrad: ['#451a03', '#240d04', '#0d0401'],
    lightTriangleGrad: ['#f59e0b', '#d97706', '#92400e'],
    darkTriangleStroke: 'rgba(234, 179, 8, 0.7)',
    lightTriangleStroke: 'rgba(253, 224, 71, 0.8)',
    whiteCheckerGrad: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #fffbeb 40%, #fef3c7 75%, #f59e0b 100%)',
    whiteCheckerInner: 'bg-gradient-to-tr from-amber-100 to-white text-amber-950 font-black',
    whiteCheckerBorder: 'border-yellow-400',
    whiteCheckerShadow: '0 0 10px rgba(234, 179, 8, 0.4), inset 0 2px 3px #ffffff, inset 0 -3px 5px rgba(180,83,9,0.6)',
    blackCheckerGrad: 'radial-gradient(circle at 35% 30%, #3a2e22 0%, #1c150c 50%, #050403 100%)',
    blackCheckerInner: 'bg-gradient-to-tr from-stone-900 to-black text-yellow-400 font-black',
    blackCheckerBorder: 'border-yellow-500/50',
    blackCheckerShadow: '0 0 8px rgba(0,0,0,0.8), inset 0 1px 2px rgba(255,255,255,0.4), inset 0 -3px 5px rgba(0,0,0,0.95)',
    pointNumberDark: 'text-yellow-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]',
    pointNumberLight: 'text-stone-950 font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.5)]',
    centerBarGrad: 'linear-gradient(to right, #451a03, #0d0401, #451a03)',
    unlockedByDefault: false,
    costInTea: 20,
    storyLevelUnlock: 7,
  },

  // Додаткові стильні дошки магазину
  royal_green: {
    id: 'royal_green',
    name: 'Royal Green',
    subtitle: 'Смарагдове сукно та малахіт',
    accentColor: '#10b981',
    boardBg: 'radial-gradient(ellipse at 50% 50%, #0d3d25 0%, #082817 50%, #04140b 85%, #020905 100%)',
    frameBg: 'linear-gradient(135deg, #1c4a2f 0%, #0f301d 30%, #081d11 70%, #030d07 100%)',
    feltBg: 'radial-gradient(ellipse at 50% 50%, #0a2d1a 0%, #051a0e 65%, #020b06 100%)',
    darkTriangleGrad: ['#0d3d23', '#062413', '#021008'],
    lightTriangleGrad: ['#c4b080', '#9e8b5a', '#6f5e35'],
    darkTriangleStroke: 'rgba(52, 211, 153, 0.45)',
    lightTriangleStroke: 'rgba(234, 179, 8, 0.55)',
    whiteCheckerGrad: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #effaf2 40%, #cde8d5 75%, #9bc7a8 100%)',
    whiteCheckerInner: 'bg-gradient-to-tr from-emerald-50 to-white text-emerald-950',
    whiteCheckerBorder: 'border-emerald-800/30',
    whiteCheckerShadow: 'inset 0 2px 3px rgba(255,255,255,0.95), inset 0 -3px 5px rgba(6,78,59,0.5), 0 5px 10px rgba(0,0,0,0.7)',
    blackCheckerGrad: 'radial-gradient(circle at 35% 30%, #2f4537 0%, #172b1f 45%, #08160e 80%, #020804 100%)',
    blackCheckerInner: 'bg-gradient-to-tr from-emerald-950 to-neutral-900 text-emerald-200',
    blackCheckerBorder: 'border-emerald-400/30',
    blackCheckerShadow: 'inset 0 1px 2px rgba(255,255,255,0.35), inset 0 -3px 5px rgba(0,0,0,0.95), 0 5px 10px rgba(0,0,0,0.85)',
    pointNumberDark: 'text-emerald-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
    pointNumberLight: 'text-emerald-950 font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]',
    centerBarGrad: 'linear-gradient(to right, #0b2b18, #020d06, #0b2b18)',
    unlockedByDefault: false,
    costInTea: 7,
  },
  neon: {
    id: 'neon',
    name: 'Cyberpunk Neon',
    subtitle: 'Кіберпанк неон та нітро',
    accentColor: '#06b6d4',
    boardBg: 'radial-gradient(ellipse at 50% 50%, #101c38 0%, #0a1124 50%, #040812 85%, #010307 100%)',
    frameBg: 'linear-gradient(135deg, #1e293b 0%, #0f172a 40%, #070d18 75%, #020617 100%)',
    feltBg: 'radial-gradient(ellipse at 50% 50%, #0d172e 0%, #060b17 65%, #020409 100%)',
    darkTriangleGrad: ['#4a044e', '#29022b', '#120013'],
    lightTriangleGrad: ['#0891b2', '#0e7490', '#164e63'],
    darkTriangleStroke: '#d946ef',
    lightTriangleStroke: '#22d3ee',
    whiteCheckerGrad: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #d1fae5 35%, #67e8f9 70%, #06b6d4 100%)',
    whiteCheckerInner: 'bg-gradient-to-tr from-cyan-100 to-white text-cyan-950',
    whiteCheckerBorder: 'border-cyan-300',
    whiteCheckerShadow: '0 0 12px rgba(34, 211, 238, 0.7), inset 0 2px 2px #fff, inset 0 -2px 4px rgba(8,145,178,0.7)',
    blackCheckerGrad: 'radial-gradient(circle at 35% 30%, #581c87 0%, #3b0764 50%, #1e053a 80%, #0a0114 100%)',
    blackCheckerInner: 'bg-gradient-to-tr from-fuchsia-950 to-neutral-900 text-fuchsia-200',
    blackCheckerBorder: 'border-fuchsia-400',
    blackCheckerShadow: '0 0 12px rgba(217, 70, 239, 0.7), inset 0 1px 2px rgba(255,255,255,0.4), inset 0 -3px 5px rgba(0,0,0,0.9)',
    pointNumberDark: 'text-fuchsia-300 drop-shadow-[0_0_6px_rgba(217,70,239,0.8)]',
    pointNumberLight: 'text-cyan-200 font-bold drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]',
    centerBarGrad: 'linear-gradient(to right, #0f172a, #01040a, #0f172a)',
    unlockedByDefault: false,
    costInTea: 10,
  },
  royal: {
    id: 'royal',
    name: 'Royal Ruby',
    subtitle: 'Імператорський рубін та золото',
    accentColor: '#f43f5e',
    boardBg: 'radial-gradient(ellipse at 50% 50%, #4c0519 0%, #2e020d 50%, #170005 85%, #090002 100%)',
    frameBg: 'linear-gradient(135deg, #5c071e 0%, #3b0311 35%, #200108 70%, #0c0003 100%)',
    feltBg: 'radial-gradient(ellipse at 50% 50%, #2c030d 0%, #170106 65%, #080002 100%)',
    darkTriangleGrad: ['#58081f', '#2f020d', '#140005'],
    lightTriangleGrad: ['#eab308', '#ca8a04', '#854d0e'],
    darkTriangleStroke: 'rgba(244, 63, 94, 0.45)',
    lightTriangleStroke: 'rgba(250, 204, 21, 0.65)',
    whiteCheckerGrad: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #fff1f2 35%, #fecdd3 70%, #fda4af 100%)',
    whiteCheckerInner: 'bg-gradient-to-tr from-rose-50 to-white text-rose-950',
    whiteCheckerBorder: 'border-rose-300',
    whiteCheckerShadow: 'inset 0 2px 3px rgba(255,255,255,0.95), inset 0 -3px 5px rgba(159,18,57,0.5), 0 5px 10px rgba(0,0,0,0.7)',
    blackCheckerGrad: 'radial-gradient(circle at 35% 30%, #430a17 0%, #25030b 45%, #130105 80%, #050001 100%)',
    blackCheckerInner: 'bg-gradient-to-tr from-rose-950 to-neutral-900 text-amber-200',
    blackCheckerBorder: 'border-amber-400/35',
    blackCheckerShadow: 'inset 0 1px 2px rgba(255,255,255,0.35), inset 0 -3px 5px rgba(0,0,0,0.95), 0 5px 10px rgba(0,0,0,0.85)',
    pointNumberDark: 'text-rose-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
    pointNumberLight: 'text-stone-950 font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]',
    centerBarGrad: 'linear-gradient(to right, #240209, #080002, #240209)',
    unlockedByDefault: false,
    costInTea: 12,
  },
  ivory: {
    id: 'ivory',
    name: 'Luxury Ivory',
    subtitle: 'Різьблена слонова кістка та онікс',
    accentColor: '#eab308',
    boardBg: 'radial-gradient(ellipse at 50% 50%, #383026 0%, #241e17 50%, #14100b 85%, #080604 100%)',
    frameBg: 'linear-gradient(135deg, #534537 0%, #382d23 35%, #211913 70%, #0d0a07 100%)',
    feltBg: 'radial-gradient(ellipse at 50% 50%, #282119 0%, #16120c 65%, #080604 100%)',
    darkTriangleGrad: ['#3e3325', '#251d14', '#130d07'],
    lightTriangleGrad: ['#ede4d4', '#c9b9a1', '#9a866d'],
    darkTriangleStroke: 'rgba(217, 119, 6, 0.4)',
    lightTriangleStroke: 'rgba(245, 158, 11, 0.5)',
    whiteCheckerGrad: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #faf5ee 35%, #e9decb 70%, #cbbaa1 100%)',
    whiteCheckerInner: 'bg-gradient-to-tr from-amber-50 to-white text-stone-900',
    whiteCheckerBorder: 'border-amber-600/35',
    whiteCheckerShadow: 'inset 0 2px 3px rgba(255,255,255,0.95), inset 0 -3px 5px rgba(120,80,30,0.45), 0 5px 10px rgba(0,0,0,0.7)',
    blackCheckerGrad: 'radial-gradient(circle at 35% 30%, #36312c 0%, #1e1b18 45%, #0e0c0a 80%, #030302 100%)',
    blackCheckerInner: 'bg-gradient-to-tr from-stone-900 to-black text-amber-300',
    blackCheckerBorder: 'border-amber-500/35',
    blackCheckerShadow: 'inset 0 1px 2px rgba(255,255,255,0.35), inset 0 -3px 5px rgba(0,0,0,0.95), 0 5px 10px rgba(0,0,0,0.85)',
    pointNumberDark: 'text-amber-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
    pointNumberLight: 'text-stone-950 font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]',
    centerBarGrad: 'linear-gradient(to right, #241c14, #080604, #241c14)',
    unlockedByDefault: false,
    costInTea: 15,
  },
};

export const DICE_SKINS: Record<DiceSkinId, DiceSkin> = {
  // Базові
  classic_bone: {
    id: 'classic_bone',
    name: 'Кістяні класичні',
    subtitle: 'Виварена кістка з чорними та рубіновими цятками',
    faceBg: 'radial-gradient(circle at 35% 35%, #ffffff 0%, #f7f3ec 60%, #e6ddcf 100%)',
    border: 'border-stone-300/80',
    dotColor: 'bg-stone-950',
    oneDotColor: 'bg-red-600',
    shadow: 'inset 0 1px 1px rgba(255,255,255,0.95), inset 0 -1px 2px rgba(0,0,0,0.3)',
    unlockedByDefault: true,
  },

  // Сюжетні костяшки босів
  mahorka_ivory: {
    id: 'mahorka_ivory',
    name: 'Слонова кістка Діда Махорки',
    subtitle: 'Рідкісні костяшки зі слонової кістки, збережені з 50-х років',
    faceBg: 'radial-gradient(circle at 35% 35%, #faf8f5 0%, #ede6db 60%, #d8ccb8 100%)',
    border: 'border-amber-200/90',
    dotColor: 'bg-stone-900',
    oneDotColor: 'bg-rose-700',
    shadow: 'inset 0 1px 1px rgba(255,255,255,0.95), inset 0 -1px 2px rgba(120,80,30,0.4)',
    unlockedByDefault: false,
    costInTea: 10,
    storyLevelUnlock: 5,
  },

  kum_blatni: {
    id: 'kum_blatni',
    name: 'Генеральські блатні (Кума)',
    subtitle: 'Козирні міліцейські костяшки з золотими та багряними точками',
    faceBg: 'radial-gradient(circle at 35% 35%, #ffffff 0%, #f1f5f9 60%, #cbd5e1 100%)',
    border: 'border-rose-500/70',
    dotColor: 'bg-amber-500',
    oneDotColor: 'bg-rose-600',
    shadow: 'inset 0 1px 1px rgba(255,255,255,0.9), inset 0 -1px 2px rgba(0,0,0,0.5)',
    unlockedByDefault: false,
    costInTea: 14,
    storyLevelUnlock: 6,
  },

  lyonchik_zon: {
    id: 'lyonchik_zon',
    name: 'Козирні зонівські (Льончика)',
    subtitle: 'Чорний полірований ебоніт із золотим тисненням та королівським фасоном',
    faceBg: 'radial-gradient(circle at 35% 35%, #18181b 0%, #09090b 60%, #000000 100%)',
    border: 'border-yellow-400/80',
    dotColor: 'bg-yellow-300',
    oneDotColor: 'bg-red-500',
    shadow: '0 0 6px rgba(234, 179, 8, 0.4), inset 0 1px 1px rgba(255,255,255,0.4), inset 0 -1px 2px rgba(0,0,0,0.9)',
    unlockedByDefault: false,
    costInTea: 20,
    storyLevelUnlock: 7,
  },

  // Додаткові скіни
  ebonite_gold: {
    id: 'ebonite_gold',
    name: 'Блатний ебоніт',
    subtitle: 'Полірований ебоніт із сусальним золотом',
    faceBg: 'radial-gradient(circle at 35% 35%, #2a2826 0%, #171514 60%, #080707 100%)',
    border: 'border-amber-500/50',
    dotColor: 'bg-amber-400',
    oneDotColor: 'bg-yellow-300',
    shadow: 'inset 0 1px 1px rgba(255,255,255,0.3), inset 0 -1px 2px rgba(0,0,0,0.9)',
    unlockedByDefault: false,
    costInTea: 5,
  },
  emerald_luck: {
    id: 'emerald_luck',
    name: 'Смарагдовий фарт',
    subtitle: 'Малахітовий камінь із білими порцеляновими цятками',
    faceBg: 'radial-gradient(circle at 35% 35%, #059669 0%, #065f46 60%, #022c22 100%)',
    border: 'border-emerald-400/60',
    dotColor: 'bg-emerald-50',
    oneDotColor: 'bg-yellow-300',
    shadow: 'inset 0 1px 1px rgba(255,255,255,0.5), inset 0 -1px 2px rgba(0,0,0,0.8)',
    unlockedByDefault: false,
    costInTea: 7,
  },
  ruby_katran: {
    id: 'ruby_katran',
    name: 'Катранський рубін',
    subtitle: 'Благородний рубіновий кристал з золотом',
    faceBg: 'radial-gradient(circle at 35% 35%, #e11d48 0%, #9f1239 60%, #4c0519 100%)',
    border: 'border-rose-400/60',
    dotColor: 'bg-amber-100',
    oneDotColor: 'bg-amber-300',
    shadow: 'inset 0 1px 1px rgba(255,255,255,0.5), inset 0 -1px 2px rgba(0,0,0,0.8)',
    unlockedByDefault: false,
    costInTea: 8,
  },
  carved_wood: {
    id: 'carved_wood',
    name: 'Зонський кап',
    subtitle: 'Темний полірований горіх з випаленими цятками',
    faceBg: 'radial-gradient(circle at 35% 35%, #78350f 0%, #451a03 60%, #1e0802 100%)',
    border: 'border-amber-700/60',
    dotColor: 'bg-amber-200',
    oneDotColor: 'bg-red-500',
    shadow: 'inset 0 1px 1px rgba(255,255,255,0.4), inset 0 -1px 2px rgba(0,0,0,0.9)',
    unlockedByDefault: false,
    costInTea: 6,
  },
};
