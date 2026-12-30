import type { Lang } from './site';

const en = {
  site: 'Silent Corner - technical game audio',
  nav: { work: 'Work', tools: 'Tools', articles: 'Articles', about: 'About' },
  skip: 'Skip to content', menu: 'Main menu', switch: 'Русский', switchLabel: 'Читать на русском',
  hero: {
    title: 'Technical sound for games',
    lead: 'Plugins, engine components and write-ups with measurements. REAPER, FMOD, Wwise, Unreal Engine and Unity in one chain.',
    tools: 'See the tools', articles: 'Read the articles',
  },
  meta: {
    home: 'Free audio plugins, Unreal and Unity audio tools, and technical articles about FMOD, Wwise and REAPER.',
    tools: 'Free VST3 and CLAP plugins, a wind system for Unreal Engine 5, and examples for Wwise and FMOD.',
    articles: 'Technical game audio articles: Wwise, FMOD, Unreal Engine, Unity and plugin DSP, with measurements.',
    work: 'Game audio reel and selected work.',
    about: 'Who makes Silent Corner and where to find it.',
  },
  hear: { title: 'Hear before and after', text: 'Pick a plugin and press play. Both halves are matched in loudness.', more: 'About this plugin' },
  engine: { title: 'Sound inside the engine', text: 'Components and examples you can drop into a project.' },
  latest: { title: 'Articles', all: 'All articles' },
  tools: { title: 'Tools', plugins: 'Plugins', pluginsText: 'For any DAW on Windows. All free.', engine: 'Engines and middleware', engineText: 'For Unreal Engine, Unity, Wwise and FMOD.',
    jsfx: '13 small JSFX for REAPER', jsfxText: 'The scripts the plugins grew out of: ducking, de-ringing, bass harmonics, air, mono lows and more.', jsfxGet: 'All free tools on Boosty' },
  tool: { does: 'What it does', specs: 'Details', article: 'How it works inside', other: 'Other tools', version: 'Version' },
  articles: { title: 'Articles', text: 'How the tools work, where they break and what the measurements say.', updated: 'Updated', tool: 'The tool from this article', back: 'All articles' },
  topics: { plugins: 'Plugins', unreal: 'Unreal Engine', unity: 'Unity', wwise: 'Wwise', fmod: 'FMOD', reaper: 'REAPER' },
  work: { title: 'Work', text: 'Reel and selected projects.' },
  about: {
    title: 'About',
    body: [
      "Hi, I'm Pavel, a technical sound designer and game audio integrator. I work across the whole chain: native VST3 and CLAP plugins in C++20 and JUCE, REAPER and Lua, FMOD, Wwise, Unreal Engine and Unity. I use AI tools where they really save hours, and I show where they break.",
      'Half of a game audio day goes into routine: renaming a hundred assets, getting wind around level geometry without a dozen trigger boxes, cutting a resonance out of a batch of one-shots, building a bridge between the engine and the middleware.',
      'Silent Corner is where I put ready tools for these jobs and explain how they work inside.',
    ],
    have: 'What is already here',
    list: [
      ['Mixing and sound design plugins', 'Seven plugins for any DAW: low end, vocal and resonances, stage depth, transients, endless risers, live MIDI and a tonal clash analyzer', 'tools'],
      ['Wind for Unreal Engine 5', 'WindField: one wind for sound, foliage and particles that knows about walls, windows and rooms', 'tools/windfield'],
      ['Wwise in Unity and Unreal', 'Music from the speakers of a moving car: multi-position, channel masks and random picks that stay together', 'tools/car-music'],
      ['FMOD in Unity and Unreal', 'User Properties: event data that the game reads by itself', 'tools/fmod-user-properties'],
      ['REAPER', 'Thirteen small JSFX with a clear interface', 'tools'],
      ['Articles', 'How all of this works, with code, measurements and the places where it breaks', 'articles'],
    ],
    write: 'Email', find: 'Where to find me',
    boosty: 'All downloads and posts, in English and Russian', patreon: 'The same articles in English', github: 'WindField and the FMOD examples as open source',
  },
  footer: 'Tools and articles about technical game audio.',
  lost: { title: 'Nothing sounds here', text: 'This page does not exist or has moved.', home: 'To the main page' },
};

const ru: typeof en = {
  site: 'Silent Corner - технический звук в играх',
  nav: { work: 'Работы', tools: 'Инструменты', articles: 'Статьи', about: 'Обо мне' },
  skip: 'К содержанию', menu: 'Главное меню', switch: 'English', switchLabel: 'Read in English',
  hero: {
    title: 'Технический звук для игр',
    lead: 'Плагины, компоненты для движков и разборы с замерами. REAPER, FMOD, Wwise, Unreal Engine и Unity в одной цепочке.',
    tools: 'Инструменты', articles: 'Статьи',
  },
  meta: {
    home: 'Бесплатные аудиоплагины, инструменты для звука в Unreal и Unity, статьи про FMOD, Wwise и REAPER.',
    tools: 'Бесплатные плагины VST3 и CLAP, ветер для Unreal Engine 5, примеры для Wwise и FMOD.',
    articles: 'Статьи про технический звук в играх: Wwise, FMOD, Unreal Engine, Unity и DSP плагинов, с замерами.',
    work: 'Шоурил и избранные работы по звуку в играх.',
    about: 'Кто делает Silent Corner и где его найти.',
  },
  hear: { title: 'Послушай до и после', text: 'Выбери плагин и нажми воспроизведение. Обе половины выровнены по громкости.', more: 'Подробнее о плагине' },
  engine: { title: 'Звук внутри движка', text: 'Компоненты и примеры, которые можно сразу положить в проект.' },
  latest: { title: 'Статьи', all: 'Все статьи' },
  tools: { title: 'Инструменты', plugins: 'Плагины', pluginsText: 'Для любой DAW на Windows. Все бесплатные.', engine: 'Движки и middleware', engineText: 'Для Unreal Engine, Unity, Wwise и FMOD.',
    jsfx: '13 небольших JSFX для REAPER', jsfxText: 'Скрипты, из которых выросли плагины: дак, подавление звона, гармоники баса, воздух, низ в моно и другие.', jsfxGet: 'Все бесплатные инструменты на Boosty' },
  tool: { does: 'Что умеет', specs: 'Подробности', article: 'Как это устроено внутри', other: 'Другие инструменты', version: 'Версия' },
  articles: { title: 'Статьи', text: 'Как устроены инструменты, где они ломаются и что показывают замеры.', updated: 'Обновлено', tool: 'Инструмент из статьи', back: 'Все статьи' },
  topics: { plugins: 'Плагины', unreal: 'Unreal Engine', unity: 'Unity', wwise: 'Wwise', fmod: 'FMOD', reaper: 'REAPER' },
  work: { title: 'Работы', text: 'Шоурил и избранные проекты.' },
  about: {
    title: 'Обо мне',
    body: [
      'Всем привет! Меня зовут Павел, я занимаюсь техническим саунд-дизайном и аудио-интеграцией в играх. Работаю на стыке всего пайплайна: нативные плагины VST3 и CLAP на C++20 и JUCE, REAPER и Lua, FMOD, Wwise, Unreal Engine и Unity. ИИ-инструменты использую там, где они реально экономят часы, и показываю, где они ломаются.',
      'Когда пилишь звук для игр, половина рабочего дня уходит на рутину: переименовать сотню ассетов, прокинуть ветер по геометрии уровня без десятка триггер-боксов, вырезать резонанс в пачке ваншотов, собрать мост между движком и middleware.',
      'В Silent Corner я выкладываю готовые инструменты для этих задач и разбираю, как они устроены под капотом.',
    ],
    have: 'Что здесь уже есть',
    list: [
      ['Плагины для сведения и саунд-дизайна', 'Семь плагинов для любой DAW: низ, вокал и резонансы, глубина сцены, транзиенты, бесконечные райзеры, живое MIDI и анализатор тональных конфликтов', 'tools'],
      ['Ветер для Unreal Engine 5', 'WindField: один ветер для звука, листвы и частиц, который знает про стены, окна и комнаты', 'tools/windfield'],
      ['Wwise в Unity и Unreal', 'Музыка из колонок едущей машины: мультипозиция, маски каналов и рандом, который не разъезжается', 'tools/car-music'],
      ['FMOD в Unity и Unreal', 'User Properties: данные ивента, которые игра читает сама', 'tools/fmod-user-properties'],
      ['REAPER', 'Тринадцать небольших JSFX с понятным интерфейсом', 'tools'],
      ['Статьи', 'Как всё это устроено: код, замеры и места, где ломается', 'articles'],
    ],
    write: 'Почта', find: 'Где меня найти',
    boosty: 'Все файлы и посты на русском и английском', patreon: 'Те же статьи на английском', github: 'WindField и примеры для FMOD с открытым кодом',
  },
  footer: 'Инструменты и статьи про технический звук в играх.',
  lost: { title: 'Здесь тишина', text: 'Такой страницы нет, или она переехала.', home: 'На главную' },
};

export const ui: Record<Lang, typeof en> = { en, ru };
