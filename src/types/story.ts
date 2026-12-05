import { AIDifficulty } from './nardi';
import { ThemeId, DiceSkinId } from './themes';

export interface StoryBoss {
  id: string;
  name: string;
  nickname: string;
  location: string;
  level: number;
  status: string;
  stakes: string;
  rewardText: string;
  avatarEmoji: string;
  avatarUrl?: string;
  accentColor: string;
  difficulty: AIDifficulty;
  specialTrait: 'nervous' | 'talkative' | 'wall_builder' | 'loaded_dice' | 'academic' | 'corrupt_warden' | 'grandmaster';
  mechanicTitle: string;
  mechanicDesc: string;
  mechanicBadge: string;
  boardThemeId: ThemeId;
  diceSkinId: DiceSkinId;
  quoteIntro: string;
  quoteTaunts: string[];
  quoteDoubles: string[];
  quoteLosing: string[];
  quoteDefeated: string;
  itemReward: {
    tea: number;
    cigarettes: number;
    condensedMilk: number;
    reputation: number;
    specialItem?: string;
  };
}

export interface PlayerInventory {
  tea: number; // Пачки чаю
  cigarettes: number; // Цигарки
  condensedMilk: number; // Банки згущенки
  reputation: number; // Авторитет
  hasPhone: boolean;
  hasFreedomLetter: boolean;
  hasVipPass: boolean;
  hasBoneDice: boolean;
  activePerks: {
    chifirFocus: boolean; // підсвітка ходів
    luckyRerollUsed: boolean;
    eboniteBeads: boolean; // більше авторитету
  };
}

export interface StoryProgress {
  currentLevel: number; // 1..7
  unlockedLevels: number[];
  completedLevels: number[];
  debtTotal: number; // Початковий борг (наприклад 100,000 грн або 500 пачок)
  debtPaid: number;
  inventory: PlayerInventory;
}

export const STORY_BOSSES: StoryBoss[] = [
  {
    id: 'shprot',
    name: 'Сєня',
    nickname: 'Шпрот',
    location: 'Карантин',
    level: 1,
    status: 'Дрібний шнир',
    stakes: '2 пачки чаю та затерта барачна дошка',
    rewardText: '2 пачки чаю, 1 пачка «Прими», 10 авторитету та стара дерев\'яна дошка Сєні',
    avatarEmoji: '🐟',
    avatarUrl: '/assets/bosses/senya_shprot.jpg',
    accentColor: '#38bdf8',
    difficulty: 'easy',
    specialTrait: 'nervous',
    mechanicTitle: 'Паніка на шухері',
    mechanicDesc: 'Боїться вертухаїв: будь-який кашель чи стукіт збиває його фокус одразу на 2 ходи, а твій куш (дубль) лякає його без дій.',
    mechanicBadge: 'Нервовий · збивається на 2 ходи',
    boardThemeId: 'senya_worn',
    diceSkinId: 'classic_bone',
    quoteIntro: 'Чуєш, Студент, ти кидай швидше, зараз вертухаї на шмон прийдуть, а в мене чайник не хований!',
    quoteTaunts: [
      'Ой, щось мені костяшки не лягають...',
      'Ти не дивись так суворо, я просто випадково так походив!',
      'Швидше, бо днювальний свисне!',
    ],
    quoteDoubles: [
      'О, куш! Це мені матуся передачу замовила!',
      'Дюш! Тільки б вертухай не почув!',
    ],
    quoteLosing: [
      "Все, пропав мій чай... мене ж бригадир з'їсть!",
      'Студент, ну пожалій шниря, за що ти так?',
    ],
    quoteDefeated: 'Забирай свій чай і мою стару дошку... Тільки не кажи нікому, що я продув новачку.',
    itemReward: { tea: 2, cigarettes: 1, condensedMilk: 0, reputation: 10, specialItem: 'Затерта барачна дошка' },
  },
  {
    id: 'svistok',
    name: 'Вася',
    nickname: 'Свісток',
    location: 'Загальний барак',
    level: 2,
    status: 'Місцевий балабол і пліткар',
    stakes: 'Банка згущенки та класичні барачні нарди',
    rewardText: 'Банка білого золота (згущенки), 25 авторитету та класична дошка Васі',
    avatarEmoji: '📢',
    avatarUrl: '/assets/bosses/vasya_svistok.jpg',
    accentColor: '#f59e0b',
    difficulty: 'easy',
    specialTrait: 'talkative',
    mechanicTitle: 'Балабол та ривок',
    mechanicDesc: 'Жене шашки вперед без оглядки й заговорює зуби плітками. Кнопка «Цить!» перебиває його балаканину, збиває темп і додає +5 авторитету.',
    mechanicBadge: 'Балабол · кнопка «Цить!» (+5 ⭐)',
    boardThemeId: 'vasya_classic',
    diceSkinId: 'carved_wood',
    quoteIntro: 'Опа-опа, що за дюш ти викинув? Фартовий, чи що? Нічого, зараз мій шеш-беш твою контору спалить!',
    quoteTaunts: [
      'Чув останню маляву з волі? Кажуть, за тебе мажори три шкури здеруть!',
      'Ех, глухі костяшки пішли, нема на вас хреста!',
      'Куди ти пхаєшся в мій дім, там же замок на три оберти!',
    ],
    quoteDoubles: [
      'Шеш-беш на всю тюрягу гримить! Бачив клас?',
      'Держи фасон, Студент, зараз я тебе марсом пригощу!',
    ],
    quoteLosing: [
      'Тю, та в тебе ж костяшки натерті воском, я бачу!',
      'Не трінди мені тут, давай перекинемо!',
    ],
    quoteDefeated: 'Гаразд, тримай згущенку та мою класичну дошку. Але я всьому бараку роздзвоню, що ти фартовий.',
    itemReward: { tea: 3, cigarettes: 2, condensedMilk: 1, reputation: 25, specialItem: 'Камерна класична дошка' },
  },
  {
    id: 'parkan',
    name: 'Гріша',
    nickname: 'Паркан',
    location: 'Промзона (Пилорама)',
    level: 3,
    status: 'Похмурий мужик з пилорами',
    stakes: 'Пацанська різьблена дошка та мобільний Nokia',
    rewardText: 'Підпільна Nokia, 50 авторитету та чотка лакована дошка Гріші з візерунком',
    avatarEmoji: '🧱',
    avatarUrl: '/assets/bosses/grisha_parkan.jpg',
    accentColor: '#a855f7',
    difficulty: 'medium',
    specialTrait: 'wall_builder',
    mechanicTitle: 'Бетонний паркан',
    mechanicDesc: 'ШІ націлений на глухі стіни з 4–5 шашок поспіль, перекриваючи дорогу. Дія «Підпиляти» руйнує його фокус на побудову парканів.',
    mechanicBadge: 'Стінобудівник · «Підпиляти» блок',
    boardThemeId: 'grisha_parkan',
    diceSkinId: 'ebonite_gold',
    quoteIntro: 'Ти куди поліз, фраєр? У мене тут стіна бетонна, відпочивай у голові, поки я додому йду.',
    quoteTaunts: [
      'Тут пилорама, тут ліс рубають — тріски летять.',
      'Твій хід — як цвях у дошку, криво й без толку.',
      'Паркан стоїть. Перелізеш — ноги поламаєш.',
    ],
    quoteDoubles: [
      'Куш на шість. Бетон схопився навічно.',
      'Мої фішки як колоди на складі — не зрушиш.',
    ],
    quoteLosing: [
      'Хтось мені дошку підпиляв...',
      'Непогано лізеш, Студент, але бетон ще витримає.',
    ],
    quoteDefeated: 'Тримай трубку та мою пацанську дошку. Заховай у матрац. Ти вмієш ламати стіни, поважаю.',
    itemReward: { tea: 4, cigarettes: 3, condensedMilk: 1, reputation: 50, specialItem: 'Пацанська дошка Паркана' },
  },
  {
    id: 'magnit',
    name: 'Русік',
    nickname: 'Магніт',
    location: 'Блатний барак (Міні-бос)',
    level: 4,
    status: 'Професійний катала і шулер',
    stakes: 'Дубова різьблена дошка та чотки',
    rewardText: 'Ебонітові чотки, 90 авторитету та коштовна різьблена дубова дошка Русіка',
    avatarEmoji: '🧲',
    avatarUrl: '/assets/bosses/rusik_magnit.jpg',
    accentColor: '#ef4444',
    difficulty: 'medium',
    specialTrait: 'loaded_dice',
    mechanicTitle: 'Краплені костяшки',
    mechanicDesc: 'Часом підкручує костяшки на шістки або дублі. Слідкуй за його кидком і тисни «Фуфло!», щоб спіймати за руку (+40 ⭐ і 3 ходи чесної гри).',
    mechanicBadge: 'Шулер · лови на «Фуфло!»',
    boardThemeId: 'rusik_oak',
    diceSkinId: 'ruby_katran',
    quoteIntro: 'Тут без лоха і жизнь плоха. Не дивись на мої ручки, дивись на дошку, бо зараз марсом тебе накрию.',
    quoteTaunts: [
      'Ручки спритні — кишені повні. Слідкуй за пальцями, фраєрок!',
      'Костяшки самі знають, куди їм лягати.',
      'Шукаєш магніт під сукном? Шукай-шукай, може знайдеш...',
    ],
    quoteDoubles: [
      'Шість-шість! Знову випадковість, пацани підтвердять!',
      "П'ять-п'ять! Чиста магія блатного бараку!",
    ],
    quoteLosing: [
      "Ти що, підглядаєш під зап'ястя?!",
      'Е, не лізь до моїх костяшок, вони освячені!',
    ],
    quoteDefeated: 'Ти мене зловив за руку... тихо, без базару. Забирай мій дубовий шедевр і чотки. Ти готовий до верхів.',
    itemReward: { tea: 6, cigarettes: 5, condensedMilk: 2, reputation: 90, specialItem: 'Дубова дошка каталы' },
  },
  {
    id: 'mahorka',
    name: 'Дід',
    nickname: 'Махорка',
    location: 'Лікарня / Санчастина',
    level: 5,
    status: 'Старий сиділець табору',
    stakes: 'Костяшки зі слонової кістки та радянські нарди',
    rewardText: 'Радянська дошка «ГОСТ», раритетні костяшки зі слонової кістки, лист на волю та 140 авторитету',
    avatarEmoji: '👴',
    avatarUrl: '/assets/bosses/did_mahorka.jpg',
    accentColor: '#10b981',
    difficulty: 'hard',
    specialTrait: 'academic',
    mechanicTitle: 'Твереза наука',
    mechanicDesc: 'Не реагує на кашель — поважає лише впевнений стукіт по столу (✊) та грамотну гру. Глибоко прораховує перекриття й вхід у Дім.',
    mechanicBadge: 'Професор · імунітет до кашлю',
    boardThemeId: 'did_mahorka',
    diceSkinId: 'mahorka_ivory',
    quoteIntro: 'Не метушись, синку. Нарди — це не карти, тут думати треба. Ти свій камінь кинув, а долю не обдуриш.',
    quoteTaunts: [
      "Я в п'ятдесят третьому в таких нардах генерала роззув. А ти ще квапишся.",
      'Ймовірність твого ходу була один до шести. Помилився ти, хлопче.',
      'Терпіння на зоні — дорожче за золото.',
    ],
    quoteDoubles: [
      'Доля посміхнулася старому дідусеві.',
      'Математика, синку. Голий розрахунок.',
    ],
    quoteLosing: [
      'Світла в тебе голова, Студент. Не пропадеш.',
      'Гарний маневр... сам би краще не придумав.',
    ],
    quoteDefeated: 'Я віддаю тобі мою радянську дошку на добру пам\'ять, синку, а ти по праву виграв ці костяшки зі слонової кістки. Бережи їх.',
    itemReward: { tea: 8, cigarettes: 6, condensedMilk: 3, reputation: 140, specialItem: 'Слонова кістка Діда' },
  },
  {
    id: 'kum',
    name: 'Майор',
    nickname: 'Кум',
    location: 'Кабінет начальника режиму',
    level: 6,
    status: 'Корумпований начальник режиму (Секретний бос)',
    stakes: 'Генеральські костяшки та чорно-біла кабінетна дошка',
    rewardText: 'Блатні костяшки Кума, чорно-біла кабінетна дошка, VIP-пропуск та 200 авторитету',
    avatarEmoji: '👮',
    avatarUrl: '/assets/bosses/major_kum.jpg',
    accentColor: '#e11d48',
    difficulty: 'hard',
    specialTrait: 'corrupt_warden',
    mechanicTitle: '«На ребро стало!»',
    mechanicDesc: 'Раз за партію скасовує свій слабкий кидок наказом «На ребро!». Можеш дати хабар (2 🚬), щоб зняти бєспрєдєл і збити його темп на 2 ходи.',
    mechanicBadge: 'Свої правила · «Хабар (2 🚬)»',
    boardThemeId: 'kum_cabinet',
    diceSkinId: 'kum_blatni',
    quoteIntro: 'Ну що, арештант? У мене тут свої правила. Виграєш — підеш до блатних, програєш — поїдеш у ШІЗО на 15 діб на баланду.',
    quoteTaunts: [
      'Костяшка на ребро стала! Перекидаємо, це наказ!',
      'У мене в кабінеті закон один — я!',
      'Ти дивись мені, Студент, ШІЗО тебе вже чекає.',
    ],
    quoteDoubles: [
      'Ось це мій куш! Державна служба знає свою справу!',
      'Шість-шість за наказом начальника!',
    ],
    quoteLosing: [
      'Що ти собі дозволяєш, зечара?!',
      'Та ти знущаєшся з погонів?!',
    ],
    quoteDefeated: 'Чорт з тобою, забирай мої блатні генеральські костяшки та кабінетну дошку! Але якщо Смотрящому хоч слово бовкнеш — згною!',
    itemReward: { tea: 10, cigarettes: 10, condensedMilk: 4, reputation: 200, specialItem: 'Генеральські костяшки' },
  },
  {
    id: 'grosmeister',
    name: 'Льончик',
    nickname: 'Гросмейстер',
    location: 'VIP Катран (Смотрящий — Фінальний бос)',
    level: 7,
    status: 'Смотрящий за зоною',
    stakes: '«Зонівський шедевр», козирні зонівські костяшки + списання всього боргу',
    rewardText: 'Топова дошка «Зонівський шедевр», «Козирні зонівські» костяшки, повне списання боргу',
    avatarEmoji: '👑',
    accentColor: '#eab308',
    difficulty: 'hard',
    specialTrait: 'grandmaster',
    mechanicTitle: 'Кодекс Смотрящого',
    mechanicDesc: 'Чесна гросмейстерська дуель: не реагує на дешеві провокації. Рахує відповідь суперника на хід вперед; кнопка «Чотки» викликає повагу (+15 ⭐).',
    mechanicBadge: 'Гросмейстер · імунітет до провокацій',
    boardThemeId: 'lyonchik_masterpiece',
    diceSkinId: 'lyonchik_zon',
    quoteIntro: 'Кажуть, ти тут півзони роззув на сигарети, Студент. Фарт — це добре. Але фарт без поваги — пил. Кидай костяшки. Подивимось, чого варте твоє слово.',
    quoteTaunts: [
      'Дошка не бреше, Студент. Вона бачить твій страх.',
      'Твій борг на волі — копійки порівняно з тим, чим ти ризикуєш тут.',
      'Ти граєш красиво. Але в Катрані краса поступається волі.',
    ],
    quoteDoubles: [
      'Кістяні костяшки чують хазяїна.',
      'Куш ідеальний. Дорога на вихід закрита.',
    ],
    quoteLosing: [
      'А хлопець не промах... Достойно.',
      'Ти бачиш дошку на три ходи вперед. Рідкісний хист.',
    ],
    quoteDefeated: 'Братва, ша! Студент свій борг змив грою. Забирай мій «Зонівський шедевр» та козирні зонівські костяшки. Вони твої по праву, братуха.',
    itemReward: { tea: 20, cigarettes: 20, condensedMilk: 10, reputation: 500, specialItem: 'Зонівський шедевр' },
  },
];
