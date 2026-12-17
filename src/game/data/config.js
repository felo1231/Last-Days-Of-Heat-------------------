// ── ScorchQuest tuning + content data ────────────────────────────────────────

export const WORLD = { w: 3600, h: 3600 }
export const DAY_LENGTH = 320 // seconds for a full day/night cycle

export const HEROES = [
  {
    id: 'hero1',
    name: 'رامي',
    role: 'التائه',
    idle: 'hero1_idle',
    run: 'hero1_run',
    accent: '#F2A03D',
    desc: 'ناجي متوازن. يقرأ الكثبان ويجمع أكثر من كل مخبأ.',
    perk: '+35% غنائم الجمع',
    gather: 1.35,
    waterMul: 1,
    heatMul: 1,
    speed: 1,
    craftMul: 1,
    bars: { endurance: 0.6, speed: 0.6, scavenge: 0.95, build: 0.5 },
  },
  {
    id: 'hero2',
    name: 'نور',
    role: 'المهندسة',
    idle: 'hero2_idle',
    run: 'hero2_run',
    accent: '#3FB6B0',
    desc: 'حقيبة تبريد تخفّض الحرارة — لكن المراوح تشرب الماء.',
    perk: '−32% حرارة، عطش أعلى',
    gather: 1,
    waterMul: 1.2,
    heatMul: 0.68,
    speed: 1,
    craftMul: 1,
    bars: { endurance: 0.5, speed: 0.6, scavenge: 0.5, build: 0.95 },
  },
  {
    id: 'hero3',
    name: 'سحر',
    role: 'الراصدة',
    idle: 'hero3_idle',
    run: 'hero3_run',
    accent: '#7FB05A',
    desc: 'سريعة فوق الرمال المفتوحة، وتشرب ببطء أكثر من الجميع.',
    perk: '+14% سرعة، −18% عطش',
    gather: 1,
    waterMul: 0.82,
    heatMul: 1.05,
    speed: 1.14,
    craftMul: 1,
    bars: { endurance: 0.7, speed: 0.95, scavenge: 0.55, build: 0.4 },
  },
  {
    id: 'hero4',
    name: 'فريد',
    role: 'الميكانيكي',
    idle: 'hero4_idle',
    run: 'hero4_run',
    accent: '#C0793C',
    desc: 'لوحة شمسية وجلد سميك. يبني ويصلح بأقل خردة.',
    perk: '−30% تكلفة البناء، أصلب',
    gather: 1.15,
    waterMul: 1.05,
    heatMul: 0.92,
    speed: 0.94,
    craftMul: 0.7,
    bars: { endurance: 0.95, speed: 0.45, scavenge: 0.6, build: 0.85 },
  },
]


// Regions. The desert is the whole map; the rest are hotspots laid on top.
export const ZONES = [
  {
    id: 'desert', name: 'الصحراء المحترقة', x: 1800, y: 1800, r: 0,
    tint: 0x000000, alpha: 0, heat: 1, label: false,
    loot: ['wood', 'metal', 'fabric'], enemies: 0,
    blurb: 'صحراء مصر الغربية: رمل مفتوح بلا ظل، والشمس فوق الرأس. اقطعه بسرعة.',
  },
  {
    id: 'village', name: 'القرية المهجورة', x: 880, y: 900, r: 430,
    tint: 0xB98A56, alpha: 0.34, heat: 0.92,
    loot: ['fabric', 'wood', 'metal'], enemies: 2,
    blurb: 'أكواخ نصف مدفونة. قماش وخشب وعقبان أحياناً.',
  },
  {
    id: 'canyon', name: 'الوادي الصخري', x: 2860, y: 880, r: 440,
    tint: 0xC4763F, alpha: 0.36, heat: 1.18,
    loot: ['metal', 'wood', 'metal'], enemies: 2,
    blurb: 'جدران صخر تحتفظ بالحر. خردة كثيرة، ظهيرة قاسية.',
  },
  {
    id: 'solar', name: 'محطة الطاقة الشمسية', x: 1800, y: 700, r: 380,
    tint: 0xE0C96B, alpha: 0.3, heat: 1.24,
    loot: ['tech', 'metal'], enemies: 1,
    blurb: 'طاقة شمسية — مستقبل مصر النظيف. ألواح ودوائر: المصدر الوحيد للتقنية.',
  },
  {
    id: 'oasis', name: 'الواحة المنسية', x: 2820, y: 2760, r: 360,
    tint: 0x3E9AA8, alpha: 0.36, heat: 0.55,
    loot: ['water', 'water', 'food'], enemies: 0, water: true,
    blurb: 'رمز نهر النيل والواحات المصرية: ماء نادر، بارد… وبعيد عن الغطاء.',
  },
  {
    id: 'bunker', name: 'الملجأ تحت الأرض', x: 830, y: 2800, r: 350,
    tint: 0x7A6650, alpha: 0.4, heat: 0.36,
    loot: ['tech', 'metal', 'fabric'], enemies: 0, cool: true,
    blurb: 'بارد طبيعياً. أفضل أرض لمعسكر دائم.',
  },
]

export const RESOURCES = {
  water: { label: 'ماء', emoji: '💧', color: 0x49C6E5 },
  wood: { label: 'خشب', emoji: '🪵', color: 0xB07A3E },
  metal: { label: 'خردة', emoji: '🔩', color: 0x9FB3C8 },
  fabric: { label: 'قماش', emoji: '🧵', color: 0xE0C36B },
  food: { label: 'مؤن', emoji: '🍖', color: 0xD9735A },
  tech: { label: 'دوائر', emoji: '⚙️', color: 0x7FE0C8 },
  cache: { label: 'مخبأ', emoji: '📦', color: 0x8FF0D8 },
}

// Crafting. cost values are scaled by the hero's craftMul (rounded, min 1).
export const RECIPES = [
  {
    id: 'drink', kind: 'instant', name: 'اشرب ماء', icon: '💧',
    cost: {}, desc: 'جرعة من زجاجة مخزّنة. +38 ترطيب.',
    effect: '+38 ترطيب',
  },
  {
    id: 'ration', kind: 'instant', name: 'كل مؤن', icon: '🍖',
    cost: {}, desc: 'كل طعاماً مخزّناً. +45 طاقة، +6 ترطيب.',
    effect: '+45 طاقة',
  },
  {
    id: 'repair', kind: 'instant', name: 'أصلح معدات', icon: '🔧',
    cost: { metal: 2 }, desc: 'رقّع قطعة تبريد مكسورة. تستعيدها فوراً.',
    effect: 'يصلح قطعة واحدة',
  },
  {
    id: 'tent', kind: 'shelter', tier: 1, name: 'خيمة صحراوية', icon: '⛺',
    cost: { wood: 3, fabric: 2 },
    desc: 'ظل شمس حيث تقف. يصد الحرارة والعواصف.',
    effect: 'ظل · يصد ضرر العاصفة',
  },
  {
    id: 'hut', kind: 'shelter', tier: 2, name: 'مأوى خشبي', icon: '🏚️',
    cost: { wood: 6, metal: 4 },
    desc: 'طوّر معسكرك. ظل أوسع وتبريد أسرع.',
    effect: 'ظل أوسع · تبريد أسرع',
  },
  {
    id: 'bunker', kind: 'shelter', tier: 3, name: 'ملجأ مبرّد', icon: '🏗️',
    cost: { metal: 8, tech: 4, wood: 4 },
    desc: 'محكم ومعزول. الصحراء لا تصلك هنا.',
    effect: 'حرارة شبه معدومة',
  },
  {
    id: 'vest', kind: 'gear', name: 'سترة تبريد', icon: '🦺',
    cost: { fabric: 3, tech: 2 },
    desc: 'خلايا تبريد منسوجة. الحرارة أبطأ 30% دائماً.',
    effect: '−30% اكتساب حرارة',
  },
  {
    id: 'fan', kind: 'gear', name: 'مروحة شمسية', icon: '🌀',
    cost: { metal: 3, tech: 2 },
    desc: 'تعمل بالشمس. تسحب حرارتك ببطء.',
    effect: 'تبريد مع الوقت',
  },
  {
    id: 'pack', kind: 'gear', name: 'حقيبة ترطيب', icon: '🎒',
    cost: { fabric: 3, metal: 2 },
    desc: '+30 أقصى ترطيب. املأها من أي مصدر ماء.',
    effect: '+30 أقصى ترطيب',
  },
  {
    id: 'collector', kind: 'gear', name: 'مكثّف', icon: '🧊',
    cost: { wood: 4, metal: 3, tech: 1 },
    desc: 'يستخرج زجاجة ماء من هواء الليل كل 22ث.',
    effect: '+1 ماء / 22ث',
  },
]

export const SHELTER = [
  { radius: 0, name: 'بدون مأوى' },
  { radius: 150, name: 'خيمة صحراوية' },
  { radius: 215, name: 'مأوى خشبي' },
  { radius: 290, name: 'ملجأ مبرّد' },
]

export const WEATHER = {
  clear: { label: 'سماء صافية', icon: '☀️', tone: 'good' },
  heatwave: { label: 'موجة حر', icon: '🔥', tone: 'bad' },
  sandstorm: { label: 'عاصفة رملية', icon: '🌪️', tone: 'bad' },
  dryspell: { label: 'جفاف', icon: '🥵', tone: 'bad' },
}

// Ordered objective chain — one live goal at a time keeps the run readable.
export const OBJECTIVES = [
  {
    id: 'scavenge5', label: 'اجمع 5 مؤن', hint: 'امشِ فوق المخابئ والمخلفات', icon: '🎒',
    field: 'gathered', target: 5,
    reward: { items: { water: 1 }, score: 80 },
  },
  {
    id: 'water3', label: 'اجمع 3 ماء', hint: 'الواحة جنوباً شرقاً أو صناديق ماء', icon: '💧',
    field: 'resWater', target: 3,
    reward: { items: { food: 1 }, score: 100 },
  },
  {
    id: 'scavenge10', label: 'اجمع 10 مؤن', hint: 'واصل المشي في الكثبان', icon: '🎒',
    field: 'gathered', target: 10,
    reward: { items: { water: 1 }, score: 120 },
  },
  {
    id: 'shade', label: 'ابنِ أول مأوى', hint: 'الورشة ← خيمة صحراوية', icon: '⛺',
    field: 'tier', target: 1,
    reward: { items: { fabric: 2, metal: 1 }, score: 160 },
  },
  {
    id: 'wood5', label: 'خزّن 5 خشب', hint: 'مخلفات القرية والوادي', icon: '🪵',
    field: 'resWood', target: 5,
    reward: { items: { metal: 1 }, score: 140 },
  },
  {
    id: 'village', label: 'صل للقرية المهجورة', hint: 'شمال غرب الرمل المفتوح', icon: '🏚️',
    field: 'villageSeen', target: 1,
    reward: { items: { fabric: 1, wood: 1 }, score: 180 },
  },
  {
    id: 'metal5', label: 'خزّن 5 خردة', hint: 'الوادي والمحطة الشمسية', icon: '🔩',
    field: 'resMetal', target: 5,
    reward: { items: { water: 1 }, score: 150 },
  },
  {
    id: 'oasis', label: 'صل للواحة المنسية', hint: 'جنوب شرق — الماء المفتوح الوحيد', icon: '💧',
    field: 'oasisSeen', target: 1,
    reward: { items: { water: 2 }, score: 220 },
  },
  {
    id: 'fabric4', label: 'اجمع 4 قماش', hint: 'أكواخ القرية وقماش الملجأ', icon: '🧵',
    field: 'resFabric', target: 4,
    reward: { items: { food: 1 }, score: 160 },
  },
  {
    id: 'gear', label: 'اصنع قطعة تبريد', hint: 'سترة، مروحة، حقيبة أو مكثف', icon: '🦺',
    field: 'gearCount', target: 1,
    reward: { items: { water: 1, food: 1 }, score: 240 },
  },
  {
    id: 'canyon', label: 'ادخل الوادي الصخري', hint: 'شمال شرق — حار وغني بالخردة', icon: '🪨',
    field: 'canyonSeen', target: 1,
    reward: { items: { metal: 2 }, score: 200 },
  },
  {
    id: 'scavenge20', label: 'اجمع 20 مؤن', hint: 'كل صندوق يحسب', icon: '🎒',
    field: 'gathered', target: 20,
    reward: { items: { water: 1, metal: 1 }, score: 260 },
  },
  {
    id: 'weather', label: 'اصمد في عاصفة رملية', hint: 'ابقَ في الظل حتى تمر', icon: '🌪️',
    field: 'storms', target: 1,
    reward: { items: { metal: 2 }, score: 280 },
  },
  {
    id: 'solar', label: 'صل لمحطة الطاقة الشمسية', hint: 'شمالاً — مصدر الدوائر الوحيد', icon: '☀️',
    field: 'solarSeen', target: 1,
    reward: { items: { tech: 1 }, score: 260 },
  },
  {
    id: 'tech2', label: 'أنقذ دائرتين', hint: 'المحطة الشمسية والملجأ', icon: '⚙️',
    field: 'resTech', target: 2,
    reward: { items: { water: 1 }, score: 240 },
  },
  {
    id: 'explore4', label: 'استكشف 4 مناطق', hint: 'ادخل أعمق في الخراب', icon: '🗺️',
    field: 'zones', target: 4,
    reward: { items: { tech: 1, metal: 2 }, score: 320 },
  },
  {
    id: 'food4', label: 'خزّن 4 مؤن', hint: 'صناديق الواحة ومخازن القرية', icon: '🍖',
    field: 'resFood', target: 4,
    reward: { items: { water: 1 }, score: 180 },
  },
  {
    id: 'drop1', label: 'افتح إسقاط إمداد', hint: 'تسقط الصناديق عند ذروة الحر', icon: '📦',
    field: 'drops', target: 1,
    reward: { items: { fabric: 1 }, score: 200 },
  },
  {
    id: 'craft3', label: 'اصنع 3 مرات', hint: 'الورشة — معدات أو طعام أو مأوى', icon: '🔧',
    field: 'crafted', target: 3,
    reward: { items: { metal: 1, wood: 1 }, score: 220 },
  },
  {
    id: 'hut', label: 'طوّر لمأوى خشبي', hint: 'ظل أوسع وتبريد أسرع', icon: '🏚️',
    field: 'tier', target: 2,
    reward: { items: { wood: 3 }, score: 380 },
  },
  {
    id: 'heatwave', label: 'انجُ من موجة حر', hint: 'ظل وماء حتى تهدأ السماء', icon: '🔥',
    field: 'heatwaves', target: 1,
    reward: { items: { water: 2 }, score: 300 },
  },
  {
    id: 'scavenge30', label: 'اجمع 30 مؤن', hint: 'ملتقط حقيقي للخراب', icon: '🎒',
    field: 'gathered', target: 30,
    reward: { items: { tech: 1, water: 1 }, score: 360 },
  },
  {
    id: 'bunkerZone', label: 'اعثر على الملجأ تحت الأرض', hint: 'جنوب غرب — بارد طبيعياً', icon: '🕳️',
    field: 'bunkerSeen', target: 1,
    reward: { items: { tech: 1, fabric: 1 }, score: 280 },
  },
  {
    id: 'drops3', label: 'افتح 3 إسقاطات', hint: 'راقب السماء عند ذروة الحر', icon: '📦',
    field: 'drops', target: 3,
    reward: { items: { tech: 2 }, score: 420 },
  },
  {
    id: 'explore6', label: 'استكشف الـ 6 مناطق', hint: 'ارسم كل بقعة على الخراب', icon: '🗺️',
    field: 'zones', target: 6,
    reward: { items: { water: 2, tech: 1 }, score: 500 },
  },
  {
    id: 'day2', label: 'عِش حتى اليوم 2', hint: 'الليل يريحك — استغله', icon: '🌙',
    field: 'day', target: 2,
    reward: { items: { water: 2, food: 2 }, score: 520 },
  },
  {
    id: 'gear2', label: 'ارتدِ قطعتي تبريد', hint: 'اجمع سترة ومروحة وحقيبة ومكثف', icon: '🦺',
    field: 'gearCount', target: 2,
    reward: { items: { water: 2 }, score: 400 },
  },
  {
    id: 'scavenge45', label: 'اجمع 45 مؤن', hint: 'لا تترك شيئاً في الرمل', icon: '🎒',
    field: 'gathered', target: 45,
    reward: { items: { metal: 2, food: 1 }, score: 480 },
  },
  {
    id: 'craft8', label: 'اصنع 8 مرات', hint: 'ابنِ، أصلح، اشرب، كل', icon: '🔧',
    field: 'crafted', target: 8,
    reward: { items: { tech: 1 }, score: 360 },
  },
  {
    id: 'drops6', label: 'افتح 6 إسقاطات', hint: 'السماء مستودع ثانٍ', icon: '📦',
    field: 'drops', target: 6,
    reward: { items: { water: 2, tech: 1 }, score: 550 },
  },
  {
    id: 'day3', label: 'عِش حتى اليوم 3', hint: 'قليل من يصمد هكذا في العراء', icon: '🌙',
    field: 'day', target: 3,
    reward: { items: { water: 3, food: 2 }, score: 700 },
  },
  {
    id: 'gearAll', label: 'أكمل طقم التبريد', hint: 'القطع الأربع كلها', icon: '🛠️',
    field: 'gearCount', target: 4,
    reward: { items: { water: 2, food: 2 }, score: 650 },
  },
  {
    id: 'scavenge60', label: 'اجمع 60 مؤن', hint: 'سيد ملتقطي الكثبان', icon: '🏆',
    field: 'gathered', target: 60,
    reward: { items: { tech: 2, water: 2 }, score: 720 },
  },
  {
    id: 'bunker', label: 'أغلق ملجأً مبرّداً', hint: 'الصحراء لا تصلك هناك', icon: '🏗️',
    field: 'tier', target: 3,
    reward: { items: { water: 2 }, score: 900 },
  },
  {
    id: 'day4', label: 'عِش حتى اليوم 4', hint: 'أسطورة الخراب المحترق', icon: '☀️',
    field: 'day', target: 4,
    reward: { items: { water: 3, tech: 2 }, score: 1000 },
  },
]

export const RANKS = [
  { min: 0, name: 'مبتدئ', color: '#C9A271' },
  { min: 500, name: 'ملتقط الرمال', color: '#E0B070' },
  { min: 1100, name: 'سائر الشمس', color: '#FFB15C' },
  { min: 1900, name: 'عداء الغبار', color: '#FF9B3D' },
  { min: 3000, name: 'كاسر الحر', color: '#FF7A1A' },
  { min: 4500, name: 'قديس الميراج', color: '#FFE6B0' },
]

export function rankFor(score) {
  let out = RANKS[0]
  for (const r of RANKS) if (score >= r.min) out = r
  return out
}

export const DROP = { first: 55, gap: 78, life: 78 }
