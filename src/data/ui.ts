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
      "Hi, I'm Pavel, a technical sound designer and game audio integrator. I work along the whole chain: REAPER and Lua, FMOD, Wwise, Unreal Engine and Unity. Lately I bring AI tools into it where they really save hours, and I show where they break.",
      'Half of a game audio day goes into routine: renaming a hundred assets, getting wind around level geometry without a dozen trigger boxes, cutting a resonance out of a batch of one-shots, building a bridge between the engine and the middleware.',
      'Silent Corner is where I put ready tools for these jobs and explain how they work inside.',
    ],
    find: 'Where to find it',
    boosty: 'Downloads and posts in English and Russian', patreon: 'The same articles in English', github: 'Open source examples for FMOD',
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
      'Всем привет! Меня зовут Павел, я занимаюсь техническим саунд-дизайном и аудио-интеграцией в играх. Работаю на стыке всего пайплайна: REAPER и Lua, FMOD, Wwise, Unreal Engine и Unity. Последнее время тащу в эту связку ИИ-инструменты - там, где они реально экономят часы, а где ломаются, показываю грабли.',
      'Когда пилишь звук для игр, половина рабочего дня уходит на рутину: переименовать сотню ассетов, прокинуть ветер по геометрии уровня без десятка триггер-боксов, вырезать резонанс в пачке ваншотов, собрать мост между движком и middleware.',
      'В Silent Corner я выкладываю готовые инструменты для этих задач и разбираю, как они устроены под капотом.',
    ],
    find: 'Где найти',
    boosty: 'Скачивание и посты на русском и английском', patreon: 'Те же статьи на английском', github: 'Открытые примеры для FMOD',
  },
  footer: 'Инструменты и статьи про технический звук в играх.',
  lost: { title: 'Здесь тишина', text: 'Такой страницы нет, или она переехала.', home: 'На главную' },
};

export const ui: Record<Lang, typeof en> = { en, ru };
