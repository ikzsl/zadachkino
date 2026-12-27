/* Темы и общие данные тренажёра «Задачкино».
   Сами задачи лежат в файлах папки tasks/ и добавляются
   в массив window.ZADACHKINO_TASKS при загрузке страницы. */

window.ZADACHKINO_TASKS = [];

window.ZADACHKINO_SECTIONS = [
  {
    id: 'logic',
    title: 'Учимся рассуждать',
    short: 'Логика',
    icon: '🧠',
    color: '#ef6a4c',
    tint: '#fff0ea',
    description: 'Сравниваем предметы, находим связи и делаем выводы.'
  },
  {
    id: 'numbers',
    title: 'Числа и счёт',
    short: 'Числа',
    icon: '🔢',
    color: '#e9a128',
    tint: '#fff6e3',
    description: 'Считаем, замечаем закономерности и решаем примеры.'
  },
  {
    id: 'time',
    title: 'Время и возраст',
    short: 'Время',
    icon: '⏰',
    color: '#25a98d',
    tint: '#e9fbf6',
    description: 'Разбираемся с минутами, годами и календарём.'
  },
  {
    id: 'comb',
    title: 'Перебираем варианты',
    short: 'Варианты',
    icon: '🎨',
    color: '#8274e8',
    tint: '#f1efff',
    description: 'Учимся перебирать все варианты без пропусков.'
  },
  {
    id: 'space',
    title: 'Фигуры и пространство',
    short: 'Фигуры',
    icon: '📐',
    color: '#4e96e8',
    tint: '#eaf4ff',
    description: 'Считаем части, отрезки, этажи, квадраты и рисуем по клеткам.'
  },
  {
    id: 'weight',
    title: 'Весы и переливания',
    short: 'Весы',
    icon: '⚖️',
    color: '#6577df',
    tint: '#eef0ff',
    description: 'Уравновешиваем чаши, считаем ноги и наливаем нужный объём.'
  },
  {
    id: 'routes',
    title: 'Переправы и маршруты',
    short: 'Маршруты',
    icon: '🗺️',
    color: '#2aa5c4',
    tint: '#e8f8fc',
    description: 'Планируем путь, переправляемся через реку и ориентируемся по компасу.'
  },
  {
    id: 'puzzles',
    title: 'Головоломки и закономерности',
    short: 'Смекалка',
    icon: '🧩',
    color: '#dd6494',
    tint: '#fff0f6',
    description: 'Решаем ребусы, шифровки, задачи-шутки и ищем закономерности.'
  }
];
