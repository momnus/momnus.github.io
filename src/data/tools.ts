import type { Lang } from './site';

type T = Record<Lang, string>;
// Archives live in the releases of the site repository: they do not count towards the 1 GB limit of the site itself.
const RELEASES = 'https://github.com/momnus/momnus.github.io/releases/download';
export interface File { href: string; bytes: number; label?: T }
const file = (tag: string, name: string, bytes: number, label?: T): File => ({ href: `${RELEASES}/${tag}/${name}`, bytes, label });

export interface Tool {
  slug: string;
  name: string;
  group: 'plugin' | 'engine';
  accent: string;
  version?: string;
  /** One line for lists. */
  line: T;
  /** Two or three sentences for the tool page. */
  lead: T;
  facts: Record<Lang, string[]>;
  specs: Record<Lang, [string, string][]>;
  clip?: T;
  clipNote?: T;
  /** More clips for the tool page, each with its caption. */
  clips?: { name: T; note: T }[];
  image?: string;
  article?: string;
  files: File[];
  /** Open source repository. */
  repo?: string;
}

const vst = (formats: string, latency?: T): Tool['specs'] => ({
  en: [['Formats', formats], ['System', 'Windows, 64-bit'], ...(latency ? [['Latency', latency.en] as [string, string]] : []), ['Price', 'Free']],
  ru: [['Форматы', formats], ['Система', 'Windows, 64 бита'], ...(latency ? [['Задержка', latency.ru] as [string, string]] : []), ['Цена', 'Бесплатно']],
});
const beforeAfter: T = {
  en: 'Before and after at matched loudness, with the plugin window on a live signal.',
  ru: 'До и после на одинаковой громкости, окно плагина снято на живом сигнале.',
};

export const tools: Tool[] = [
  {
    slug: 'windfield', name: 'WindField', group: 'engine', accent: '#6cc2b4', version: '2.4.3',
    line: { en: 'Wind for Unreal Engine 5 that hears walls, windows and rooms', ru: 'Ветер для Unreal Engine 5, который слышит стены, окна и комнаты' },
    lead: {
      en: 'One wind for sound, foliage and Niagara. The listener casts rays around itself, so the wind changes by the wall, in the alley and behind the window without trigger boxes.',
      ru: 'Один ветер для звука, листвы и Niagara. Слушатель пускает лучи вокруг себя, поэтому ветер меняется у стены, в переулке и за окном без триггер-боксов.',
    },
    facts: {
      en: ['C++ and MetaSounds, no Wwise or FMOD needed', 'Gusts travel across the level and reach the grass and the ear together', 'MIT licence'],
      ru: ['C++ и MetaSounds, Wwise и FMOD не нужны', 'Порыв идёт по уровню и доходит до травы и до уха вместе', 'Лицензия MIT'],
    },
    specs: {
      en: [['Engine', 'Unreal Engine 5.5'], ['System', 'Windows, 64-bit'], ['Source', 'Included'], ['Price', 'Free']],
      ru: [['Движок', 'Unreal Engine 5.5'], ['Система', 'Windows, 64 бита'], ['Исходники', 'В комплекте'], ['Цена', 'Бесплатно']],
    },
    clip: { en: 'windfield-gust-en', ru: 'windfield-gust' }, article: 'windfield-ue5-geometry-wind',
    clipNote: {
      en: 'A gust. The front rolls through the bushes to the character, and the wind rises and settles. The panel shows how far away the front is and how strong it is.',
      ru: 'Порыв. Фронт проходит через кусты к персонажу, ветер нарастает и стихает. Панель показывает расстояние до фронта и его силу.',
    },
    clips: [
      { name: { en: 'windfield-wall-en', ru: 'windfield-wall' }, note: {
        en: 'A wall. The same walk twice, first with geometry off, then with WindField. Behind the wall the sound drops by 12 dB.',
        ru: 'Стена. Один и тот же проход, сначала с выключенной геометрией, потом с WindField. За стеной звук становится тише на 12 дБ.' } },
      { name: { en: 'windfield-window-en', ru: 'windfield-window' }, note: {
        en: 'A room with a window. An open window lets the wind into the room. Closed glass lets through mostly the low rumble.',
        ru: 'Комната и окно. Через открытое окно ветер входит в комнату, а через закрытое стекло проходит в основном низкий гул.' } },
      { name: { en: 'windfield-alley-en', ru: 'windfield-alley' }, note: {
        en: 'An alley. At the mouth the air moves faster than in the open field (x1.18). Deeper in, the walls already give shelter (x0.83).',
        ru: 'Переулок. У входа поток быстрее, чем в открытом поле (x1,18), а в глубине стены уже укрывают от ветра (x0,83).' } },
      { name: { en: 'windfield-car-en', ru: 'windfield-car' }, note: {
        en: 'A car at 120 km/h. Closed cabin, windows down, roof open: the air speed at your head goes from 4 to 8 to 23 m/s.',
        ru: 'Машина на 120 км/ч. Закрытый салон, открытые окна, открытая крыша: скорость воздуха у головы растёт с 4 до 8 и до 23 м/с.' } },
    ],
    files: [
      file('windfield-2.4.3', 'WindField-v2.4.3-UE5.5-Win64-Prebuilt.zip', 4465807, { en: 'Plugin for UE 5.5', ru: 'Плагин для UE 5.5' }),
      file('windfield-2.4.3', 'WindField-v2.4.3-Source.zip', 3550538, { en: 'Source code', ru: 'Исходники' }),
    ],
    repo: 'https://github.com/momnus/WindField',
  },
  {
    slug: 'car-music', name: 'Wwise Car Music', group: 'engine', accent: '#f2a541',
    line: { en: 'Music from the speakers of a moving car, one voice', ru: 'Музыка из колонок едущей машины, один голос' },
    lead: {
      en: 'Components for Unity and Unreal that move Wwise multi-position points with the car: one event, one voice, its own channel for each speaker.',
      ru: 'Компоненты для Unity и Unreal, которые возят точки мультипозиции Wwise вместе с машиной: один ивент, один голос, свой канал на каждую колонку.',
    },
    facts: {
      en: ['Random fragments that stay in sync between speakers', 'Bench with measurements for each ear', 'Wwise project included'],
      ru: ['Случайные фрагменты, которые не разъезжаются между колонками', 'Стенд с замерами для каждого уха', 'Проект Wwise в комплекте'],
    },
    specs: {
      en: [['Tested on', 'Wwise 2023.1, Unity 2022.3, UE 5.3'], ['System', 'Windows'], ['Price', 'Free']],
      ru: [['Проверено', 'Wwise 2023.1, Unity 2022.3, UE 5.3'], ['Система', 'Windows'], ['Цена', 'Бесплатно']],
    },
    clip: { en: '03-driver-view-en', ru: '03-driver-view' }, article: 'wwise-multiposition-car-music',
    files: [file('car-music-2026-12-30', 'SC-Wwise-CarMusic.zip', 65470412)],
    repo: 'https://github.com/momnus/WwiseDynamicMultiPosition',
  },
  {
    slug: 'music-state', name: 'Wwise Music State', group: 'engine', accent: '#e8c15a',
    line: { en: 'Ask Wwise what is playing now, in Unity and Unreal', ru: 'Спросить у Wwise, что сейчас играет, в Unity и Unreal' },
    lead: {
      en: 'Insert a short piece of music and return to the right place even if the game has changed meanwhile. Keep one random variation on several events.',
      ru: 'Короткая музыкальная вставка с возвратом в нужное место, даже если игра за это время изменилась. И одна случайная вариация на несколько ивентов.',
    },
    facts: {
      en: ['Three Unreal nodes the integration lacks: Get Wwise State, Is Wwise State Active, Set Wwise State By Id', 'Unity components and a demo scene', 'Wwise project with ready banks and a test without an engine', 'MIT licence'],
      ru: ['Три ноды для Unreal, которых нет в интеграции: Get Wwise State, Is Wwise State Active, Set Wwise State By Id', 'Компоненты для Unity и демо-сцена', 'Проект Wwise с готовыми банками и проверка без движка', 'Лицензия MIT'],
    },
    specs: {
      en: [['Tested on', 'Wwise 2023.1, Unity 2022.3, UE 5.3'], ['System', 'Windows'], ['Price', 'Free']],
      ru: [['Проверено', 'Wwise 2023.1, Unity 2022.3, UE 5.3'], ['Система', 'Windows'], ['Цена', 'Бесплатно']],
    },
    clip: { en: '01-insert-checked-en', ru: '01-insert-checked' },
    clipNote: {
      en: 'The ships collide and the boarding music cuts in. Meanwhile the team takes the lead, and the music returns to "winning", not to the old state.',
      ru: 'Корабли столкнулись, включилась музыка абордажа. Команда тем временем вышла вперёд, и музыка вернулась на «выигрываем», а не на старое состояние.',
    },
    article: 'wwise-get-state-get-rtpc',
    files: [file('music-state-2026-12-30', 'SC-Wwise-MusicState.zip', 10810418)],
  },
  {
    slug: 'fmod-user-properties', name: 'FMOD User Properties', group: 'engine', accent: '#5eb8f0',
    line: { en: 'Reading event data from FMOD in Unity and Unreal', ru: 'Чтение данных ивента FMOD в Unity и Unreal' },
    lead: {
      en: 'User Properties are name-value pairs set on an event in FMOD Studio. These examples read them from the game: helpers, demo scenes and a Studio project.',
      ru: 'User Properties - пары «имя - значение», которые задаются на ивенте в FMOD Studio. Примеры читают их из игры: помощники, демо-сцены и проект Studio.',
    },
    facts: {
      en: ['Helper with a cache by event GUID', 'Works in Edit Mode in Unity', 'MIT licence'],
      ru: ['Помощник с кешем по GUID ивента', 'В Unity работает и в Edit Mode', 'Лицензия MIT'],
    },
    specs: {
      en: [['For', 'Unity, Unreal Engine, FMOD Studio'], ['Price', 'Free, open source']],
      ru: [['Для', 'Unity, Unreal Engine, FMOD Studio'], ['Цена', 'Бесплатно, открытый код']],
    },
    clip: { en: 'fmod-user-properties-occlusion-en', ru: 'fmod-user-properties-occlusion' },
    clipNote: {
      en: 'One wall, two events: the generator with 9 rays fades out step by step, the drip with 2 rays almost at once. Both numbers come from User Properties.',
      ru: 'Одна стена, два ивента: генератор с 9 лучами глохнет постепенно, капли с 2 лучами почти сразу. Оба числа взяты из User Properties.',
    },
    image: 'fmod-user-properties-studio-panel.png', article: 'fmod-user-properties',
    files: [
      file('fmod-user-properties-2026-12-29', 'FMOD-UserProperties-Unity.zip', 272552, { en: 'For Unity', ru: 'Для Unity' }),
      file('fmod-user-properties-2026-12-29', 'FMOD-UserProperties-Unreal.zip', 251807, { en: 'For Unreal', ru: 'Для Unreal' }),
      file('fmod-user-properties-2026-12-29', 'FMOD-UserProperties-StudioProject.zip', 3997759, { en: 'FMOD Studio project', ru: 'Проект FMOD Studio' }),
    ],
    repo: 'https://github.com/momnus/FmodUserProperties',
  },
  {
    slug: 'voxslot', name: 'SC VOXSLOT', group: 'plugin', accent: '#a78bfa', version: '1.1.0',
    line: { en: 'Makes room for the vocal and removes resonant ringing', ru: 'Освобождает место для вокала и убирает резонансный звон' },
    lead: {
      en: 'Four mid-range cleanup jobs in one plugin: a group strip, an automatic resonance suppressor, a dynamic dip under the vocal and a 16-band spectral carver.',
      ru: 'Четыре задачи по очистке середины в одном плагине: шинная полоса, автоматическое подавление звона, динамический вырез под вокал и 16-полосный спектральный карвер.',
    },
    facts: {
      en: ['Finds ringing resonances by itself and holds them down', 'Dips the mix only while the vocal sounds', 'Carves by 16 bands, only where the parts overlap'],
      ru: ['Сам находит звенящие резонансы и придерживает их', 'Прижимает микс только пока звучит вокал', 'Вырезает по 16 полосам и только там, где партии пересекаются'],
    },
    specs: vst('VST3, CLAP'), clip: { en: 'sc-voxslot-1.1.0-en', ru: 'sc-voxslot-1.1.0' }, clipNote: beforeAfter,
    image: 'mix-unmask-dering-ui.png', article: 'sc-voxslot',
    files: [file('voxslot-1.1.0', 'SC-VOXSLOT-v1.1.0-Win64.zip', 9362520)],
  },
  {
    slug: 'lowclamp', name: 'SC LOWCLAMP', group: 'plugin', accent: '#f2a541', version: '1.1.0',
    line: { en: 'The whole low end, kick and bass, in one strip', ru: 'Весь низ, бас и бочка, в одной полосе' },
    lead: {
      en: 'Five low-end tools in one strip: a 24 dB/oct high-pass, mono lows in M/S, parallel bass harmonics, ducking from the kick and a clipper with a true-peak ceiling.',
      ru: 'Пять инструментов для низа в одной полосе: срез инфраниза 24 дБ/окт, низ в моно, параллельные гармоники баса, дак от бочки и клиппер с потолком по true peak.',
    },
    facts: {
      en: ['Bass stays audible on a phone thanks to added harmonics', 'The kick pushes the bass down and lets it back', 'The clipper holds a true-peak ceiling'],
      ru: ['Бас слышно и на телефоне за счёт добавленных гармоник', 'Бочка прижимает бас и отпускает его обратно', 'Клиппер держит потолок по true peak'],
    },
    specs: vst('VST3, CLAP'), clip: { en: 'sc-lowclamp-1.1.0-en', ru: 'sc-lowclamp-1.1.0' }, clipNote: beforeAfter,
    image: 'low-end-punch-strip-ui.png', article: 'sc-lowclamp',
    files: [file('lowclamp-1.1.0', 'SC-LOWCLAMP-v1.1.0-Win64.zip', 9357389)],
  },
  {
    slug: 'aerostage', name: 'SC AEROSTAGE', group: 'plugin', accent: '#5eb8f0', version: '1.1.0',
    line: { en: 'Puts dry close-mic stems on a concert stage', ru: 'Ставит близко записанные партии на концертную сцену' },
    lead: {
      en: 'Takes the boxiness out around 320 Hz, adds air at 10 kHz and places the source in depth with early reflections. A top view of the stage shows where it landed, measured from the output.',
      ru: 'Убирает муть около 320 Гц, добавляет воздух на 10 кГц и отодвигает источник вглубь ранними отражениями. Вид сцены сверху показывает, где он оказался, по замеру выхода.',
    },
    facts: {
      en: ['Depth, pan and width with a mono-safe low end', 'Reflection timing is the same from 44.1 to 192 kHz', 'Glue rounds peaks and never adds level'],
      ru: ['Глубина, панорама и ширина, низ остаётся в моно', 'Времена отражений одинаковы от 44,1 до 192 кГц', 'Склейка скругляет пики и не поднимает уровень'],
    },
    specs: vst('VST3, CLAP, Standalone', { en: '0 samples', ru: '0 сэмплов' }), clip: { en: 'sc-aerostage-1.1.0-en', ru: 'sc-aerostage-1.1.0' }, clipNote: beforeAfter,
    image: 'sc-aerostage-ui.png', article: 'sc-aerostage',
    files: [file('aerostage-1.1.0', 'SC-AEROSTAGE-v1.1.0-Win64.zip', 8414237)],
  },
  {
    slug: 'trisnap', name: 'SC TRISNAP', group: 'plugin', accent: '#f7846b', version: '1.1.0',
    line: { en: 'Three-band transient shaper: snap without harsh cymbals', ru: 'Трёхполосный транзиент-шейпер: атака без резких тарелок' },
    lead: {
      en: 'Attack and sustain separately for lows, mids and highs. The 24 dB/oct crossover sums flat, so the mix knob leaves no notches at the split points.',
      ru: 'Атака и сустейн отдельно для низа, середины и верха. Кроссовер 24 дБ/окт складывается ровно, поэтому ручка Mix не оставляет провалов на частотах раздела.',
    },
    facts: {
      en: ['Solo for each band', 'Gain Match for a fair A/B', 'Safe Clip with a ceiling in dBTP'],
      ru: ['Соло на каждую полосу', 'Gain Match для честного A/B', 'Safe Clip с потолком в dBTP'],
    },
    specs: vst('VST3, CLAP'), clip: { en: 'sc-trisnap-1.1.0-en', ru: 'sc-trisnap-1.1.0' }, clipNote: beforeAfter,
    image: 'sc-trisnap-ui.png', article: 'sc-trisnap',
    files: [file('trisnap-1.1.0', 'SC-TRISNAP-v1.1.0-Win64.zip', 8441701)],
  },
  {
    slug: 'endrise', name: 'SC ENDRISE', group: 'plugin', accent: '#e57cc8', version: '1.1.0',
    line: { en: 'A riser that never stops rising (Shepard-Risset)', ru: 'Райзер, который растёт бесконечно (Шепард-Риссе)' },
    lead: {
      en: 'Ten voices an octave apart climb in a circle, so the pitch seems to rise forever. Locks to bars, starts from the transport or MIDI.',
      ru: 'Десять голосов через октаву поднимаются по кругу, и кажется, что высота растёт без конца. Привязан к тактам, запускается от транспорта или MIDI.',
    },
    facts: {
      en: ['Loudness varies by 0.03 dB per cycle', 'Seamless noise wash on top of the tone', 'Add mode over a bus, 7 presets'],
      ru: ['Громкость на витке гуляет на 0,03 дБ', 'Непрерывный шумовой слой поверх тона', 'Режим Add поверх шины, 7 пресетов'],
    },
    specs: vst('VST3, CLAP'), clip: { en: 'sc-endrise-1.1.0-en', ru: 'sc-endrise-1.1.0' }, clipNote: beforeAfter,
    image: 'sc-endrise-ui.png', article: 'sc-endrise',
    files: [file('endrise-1.1.0', 'SC-ENDRISE-v1.1.0-Win64.zip', 8424947)],
  },
  {
    slug: 'tonal-analyzer', name: 'SC Tonal Analyzer', group: 'plugin', accent: '#4fd1c5', version: '1.1.0',
    line: { en: 'Shows which tracks clash and why', ru: 'Показывает, какие дорожки спорят и почему' },
    lead: {
      en: 'Put it last in the chain on two or more tracks. The copies find each other without sidechain routing and show which pair of partials is beating.',
      ru: 'Ставится последним в цепочке на две дорожки и больше. Копии сами находят друг друга, без сайдчейна, и показывают, какая пара обертонов бьётся.',
    },
    facts: {
      en: ['Track names come from the host', 'Tells a real clash from a clean fifth or octave', 'Leaves the sound untouched'],
      ru: ['Имена дорожек берёт из хоста', 'Отличает настоящий конфликт от чистой квинты или октавы', 'Звук не меняет'],
    },
    specs: vst('VST3', { en: '0 samples', ru: '0 сэмплов' }), clip: { en: 'sc-tonal-analyzer-1.1.0-en', ru: 'sc-tonal-analyzer-1.1.0' }, image: 'sc-tonal-analyzer-ui.png',
    files: [file('tonal-analyzer-1.1.0', 'SC-Tonal-Analyzer-v1.1.0-Win64.zip', 6111407)],
  },
  {
    slug: 'liveness', name: 'SC LIVENESS', group: 'plugin', accent: '#6fd39a', version: '1.1.0',
    line: { en: 'Makes MIDI parts feel played', ru: 'Оживляет MIDI-партии' },
    lead: {
      en: 'Smooth micro-timing linked to dynamics, chord strum and a breathing CC1/CC11. The result is the same on every playback until you ask for a variation.',
      ru: 'Плавный микротайминг, связанный с динамикой, арпеджиато аккордов и живой CC1/CC11. Результат одинаков при каждом воспроизведении, пока не попросишь вариацию.',
    },
    facts: {
      en: ['Works in phrases, not note by note', 'Guard against accidental portamento in SWAM', '11 presets'],
      ru: ['Работает фразами, а не отдельными нотами', 'Защита от случайного портаменто в SWAM', '11 пресетов'],
    },
    specs: vst('VST3, CLAP, Standalone'), image: 'sc-liveness-ui.png', article: 'sc-liveness',
    files: [file('liveness-1.1.0', 'SC-LIVENESS-v1.1.0-Win64.zip', 8531773)],
  },
];

export const byGroup = (g: Tool['group']) => tools.filter((t) => t.group === g);
