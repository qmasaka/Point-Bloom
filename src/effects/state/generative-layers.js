import { action, range, seg } from './experiments.js';

const title = (label) => ({ type: 'title', label, open: true });
const select = (key, label, options, when) => ({ type: 'select', key, label, options, ...(when && { when }) });
const generative = (id, name, icon, hint, def, extras) => ({
	id, name, icon, hint, group: 'Генеративные', max: 1, def: { on: false, amount: 1, band: 'none', react: 0.65, ...def }, extras,
});
const colour = (glow = 'Свечение') => [title('Цвет'), range('ink', 'Палитра'), range('hue', 'Сдвиг цвета'), range('glow', glow, 0, 2, 0.05, ' ×')];

export const GENERATIVE_LAYERS = [
	generative('attractor', 'Аттрактор', 'intersect', 'Точки срываются с формы и текут по орбитам хаоса, а потом возвращаются обратно.', {
		kind: 'aizawa', count: 6, length: 1, threads: 0.9, size: 1.2, speed: 1, drift: 0.5, ink: 0.85, hue: 0, glow: 0.8,
	}, [
		select('kind', 'Вид', [['lorenz', 'Лоренц', 'Два крыла бабочки'], ['aizawa', 'Аидзава', 'Шар с воронкой внутри'], ['thomas', 'Томас', 'Переплетённые петли'], ['halvorsen', 'Халворсен', 'Три лепестка'], ['rossler', 'Рёсслер', 'Диск с выбросом']]),
		title('Нити'),
		range('count', 'Густота нитей', 1, 16, 1, ' ур.'), range('length', 'Длина нитей', 0.2, 1.8, 0.05, ' ×'), range('threads', 'Сборка в нити'), range('size', 'Размер', 0.6, 2.4, 0.05, ' ×'),
		title('Движение'),
		range('speed', 'Скорость', 0, 3, 0.05, ' ×'), range('drift', 'Дрейф формы', 0, 1.5, 0.05, ' ×'),
		...colour('Искры'),
	]),
	generative('ferro', 'Феррожидкость', 'magnet', 'Поверхность вытягивается в острые шипы там, где проходит магнит.', {
		magnet: 'orbit', reach: 0.75, cell: 0.14, height: 1, sharp: 0.55, chaos: 0.45, speed: 0.8, kick: 0.6, gloss: 0.9, ink: 0.35, hue: 0, glow: 0.35,
	}, [
		seg('magnet', 'Магнит', [['orbit', 'Кружит'], ['cursor', 'Курсор'], ['all', 'Везде']]),
		range('reach', 'Радиус магнита', 0.2, 1.6, 0.05, ' м', ['magnet', ['orbit', 'cursor']]),
		title('Шипы'),
		range('cell', 'Размер', 0.06, 0.35, 0.01, ' м'), range('height', 'Высота', 0.1, 2, 0.05, ' ×'), range('sharp', 'Острота'), range('chaos', 'Разброс'),
		title('Движение'),
		range('speed', 'Скорость', 0, 3, 0.05, ' ×'), range('kick', 'Удар по биту', 0, 1, 0.01, '', ['magnet', ['orbit', 'cursor']]),
		title('Поверхность'),
		range('gloss', 'Блеск'),
		...colour('Свет на концах'),
	]),
	generative('slime', 'Слизевик', 'graph', 'Тысячи клеток ищут следы друг друга и прокладывают по форме живую сеть жил.', {
		style: 'net', food: 'cursor', growth: 0.55, wander: 0.35, width: 0.45, lift: 0.35, swell: 0.4, dark: 0.7, pulse: 0.8, ink: 0.9, hue: 0, glow: 0.7,
	}, [
		seg('style', 'Рисунок', [['net', 'Сеть'], ['veins', 'Жилы'], ['lace', 'Кружево']]),
		seg('food', 'Приманка', [['none', 'Нет'], ['cursor', 'Курсор'], ['beat', 'Бит']]),
		title('Рост'),
		range('growth', 'Скорость'), range('wander', 'Блуждание'), range('width', 'Толщина жил'),
		title('Рельеф'),
		range('lift', 'Высота', 0, 2, 0.05, ' ×'), range('swell', 'Размер точек', 0, 2, 0.05, ' ×'), range('dark', 'Тень между жилами'), range('pulse', 'Скорость импульсов', 0, 3, 0.05, ' ×'),
		...colour('Импульсы'),
		action('Начать заново', 'resetSlime'),
	]),
	generative('octree', 'Октодерево', 'grid-four', 'Объём делится на кубы, кубы делятся дальше: рёбра светятся, блоки ездят по осям.', {
		depth: 5, split: 0.55, speed: 0.8, gap: 0.08, wire: 0.6, apart: 0.12, kick: 0.6, dark: 0.65, ink: 0.75, hue: 0, glow: 0.7,
	}, [
		title('Деление'),
		range('depth', 'Глубина', 1, 6, 1, ' ур.'), range('split', 'Дробление'), range('kick', 'Удар по биту'),
		title('Блоки'),
		range('gap', 'Зазор', 0, 0.6), range('wire', 'Доля рёбер'), range('dark', 'Тень на гранях'),
		title('Движение'),
		range('speed', 'Скорость', 0, 3, 0.05, ' ×'), range('apart', 'Разъезд блоков'),
		...colour('Вспышки'),
	]),
	generative('foam', 'Пена', 'polygon', 'Форма закипает ячейками: стенки сот, отдельные пузыри или пустой каркас.', {
		kind: 'walls', cell: 0.26, chaos: 0.9, speed: 0.6, fill: 0.35, thick: 0.35, ink: 0.7, hue: 0, glow: 0.6,
	}, [
		seg('kind', 'Вид', [['walls', 'Соты'], ['bubbles', 'Пузыри'], ['struts', 'Каркас']]),
		title('Ячейки'),
		range('cell', 'Размер', 0.1, 0.7, 0.01, ' м'), range('chaos', 'Неровность'), range('fill', 'Заполнение', 0, 1, 0.01, '', ['kind', ['walls', 'struts']]), range('thick', 'Толщина стенок', 0, 1, 0.01, '', ['kind', ['walls', 'struts']]),
		title('Движение'),
		range('speed', 'Кипение', 0, 3, 0.05, ' ×'),
		...colour(),
	]),
	generative('peel', 'Серпантин', 'dna', 'Форма срезается одной лентой, как кожура, и разматывается в воздухе.', {
		kind: 'unwind', motion: 'cycle', open: 0.85, turns: 12, gap: 0.25, roll: 0.45, spread: 0.5, spin: 0.35, speed: 0.8, ink: 0.55, hue: 0, glow: 0.6,
	}, [
		seg('kind', 'Вид', [['unwind', 'Кожура'], ['spring', 'Пружина'], ['tornado', 'Смерч']]),
		seg('motion', 'Запуск', [['hand', 'Вручную'], ['cycle', 'Само по кругу'], ['beat', 'По биту']]),
		range('open', 'Размах раскрытия'),
		title('Лента'),
		range('turns', 'Витки', 3, 30, 1, ' об.'), range('gap', 'Просвет', 0, 0.9), range('roll', 'Завиток краёв'),
		title('Движение'),
		range('spread', 'Растяжение', 0, 2, 0.05, ' ×'), range('spin', 'Закрутка', -2, 2, 0.05, ' ×'), range('speed', 'Скорость', 0, 3, 0.05, ' ×'),
		...colour('Бегущий свет'),
	]),
	generative('rutt', 'Рутт-Этра', 'wave-sine', 'Картинка собирается из строк развёртки, а яркость выталкивает их в рельеф, как на видеосинтезаторе 70-х.', {
		scan: 'rows', signal: 'light', push: 'out', lines: 72, height: 0.4, contrast: 0.7, tear: 0.15, beam: 1, ink: 0.5, hue: 0, glow: 0.7,
	}, [
		seg('scan', 'Развёртка', [['rows', 'Строки'], ['columns', 'Вертикали'], ['rings', 'Кольца'], ['mesh', 'Сетка']]),
		seg('signal', 'Сигнал', [['light', 'Яркость'], ['sound', 'Спектр'], ['hills', 'Хребты']]),
		seg('push', 'Сдвиг', [['out', 'Наружу'], ['up', 'Вверх']]),
		title('Линии'),
		range('lines', 'Количество', 12, 200, 1, ' шт.'), range('height', 'Рельеф', 0, 2, 0.05, ' ×'), range('contrast', 'Контраст'),
		title('Помехи'),
		range('tear', 'Срыв строк'), range('beam', 'Скорость луча', 0, 4, 0.05, ' ×'),
		...colour('Свечение луча'),
	]),
	generative('arcs', 'Разряды', 'line-segments', 'Между точками формы бьют ветвистые молнии, а места ударов накаляются.', {
		from: 'surface', trigger: 'always', count: 7, share: 0.3, reach: 0.7, life: 0.7, rough: 0.8, branches: 0.3, lift: 0.35, speed: 1, halo: 0.6, ink: 0.7, hue: 0.4, glow: 1,
	}, [
		seg('from', 'Откуда', [['surface', 'Поверхность'], ['cursor', 'Курсор'], ['core', 'Центр']]),
		seg('trigger', 'Удары молний', [['always', 'Всегда'], ['beat', 'По биту']]),
		title('Молнии'),
		range('count', 'Количество', 1, 12, 1, ' шт.'), range('share', 'Доля точек', 0.05, 0.7), range('reach', 'Длина', 0.2, 1.5, 0.05, ' ×'), range('life', 'Время жизни', 0.1, 2, 0.05, ' с'),
		title('Форма'),
		range('rough', 'Изломы', 0, 2, 0.05, ' ×'), range('branches', 'Ветви', 0, 0.7), range('lift', 'Выгиб', 0, 1.2, 0.05, ' ×'), range('speed', 'Дрожь', 0, 3, 0.05, ' ×'), range('halo', 'Ореол', 0, 2, 0.05, ' ×'),
		...colour(),
	]),
	generative('raster', 'Растр', 'text-aa', 'Кадр целиком перерисовывается символами, печатными точками, пикселями, гравюрой или светодиодами.', {
		kind: 'text', glyphs: 'ramp', sheet: 'dark', cell: 14, gain: 1.4, edge: 0.55, live: 0.3, levels: 3, relief: 0.6, angle: 20, ink: 0.35,
	}, [
		select('kind', 'Вид', [['text', 'Символы', 'Буквы и знаки по яркости и контурам'], ['print', 'Полутон', 'Цветные точки, как в печати'], ['dither', 'Дизеринг', 'Пиксели с сеткой Байера'], ['engrave', 'Гравюра', 'Штрихи обтекают свет'], ['led', 'Светодиоды', 'Красные, зелёные и синие ячейки']]),
		select('glyphs', 'Набор', [['ramp', 'Знаки', 'От точки до плотных знаков'], ['binary', 'Нули и единицы', 'Меняются на ходу'], ['matrix', 'Дождь', 'Знаки бегут сверху вниз'], ['contour', 'Контур', 'Чертёж из косых черт']], ['kind', ['text']]),
		seg('sheet', 'Фон', [['dark', 'Тёмный'], ['paper', 'Бумага']]),
		title('Сетка'),
		range('cell', 'Размер ячейки', 4, 48, 1, ' px'), range('gain', 'Яркость', 0.3, 4, 0.05, ' ×'),
		range('edge', 'Контуры', 0, 1, 0.01, '', ['kind', ['text']]), range('levels', 'Уровни цвета', 2, 8, 1, ' шт.', ['kind', ['dither']]), range('relief', 'Изгиб штрихов', 0, 1.5, 0.05, ' ×', ['kind', ['engrave']]), range('angle', 'Угол', -90, 90, 1, '°', ['kind', ['print', 'engrave']]),
		title('Жизнь и цвет'),
		range('live', 'Мерцание', 0, 1, 0.01, '', ['kind', ['text', 'dither', 'engrave', 'led']]), range('ink', 'Палитра'),
	]),
	generative('liquid', 'Жидкий след', 'drop', 'Каждый кадр подмешивается в прошлый и утекает дымом, чернилами или кристаллами.', {
		kind: 'smoke', life: 5, flow: 1.6, scale: 1.4, speed: 1, zoom: 0.6, twist: 0, drift: 0, angle: 90, sharp: 0.45, relief: 0.4, hue: 0.25, ink: 0.5,
	}, [
		select('kind', 'Вид', [['smoke', 'Дым', 'Мягкие завитки'], ['ink', 'Чернила', 'Цвет растекается от светлого к тёмному'], ['crystal', 'Кристалл', 'След растёт гранями'], ['funnel', 'Воронка', 'Всё закручивается к центру']]),
		title('След'),
		range('life', 'Длина следа', 0.1, 12, 0.1, ' с'), range('flow', 'Течение', 0, 3, 0.05, ' ×'), range('scale', 'Размер завитков', 0.3, 4, 0.05, ' ×'), range('speed', 'Скорость узора', 0, 3, 0.05, ' ×'),
		title('Камера следа'),
		range('zoom', 'Наезд', -2, 2, 0.05, ' ×'), range('twist', 'Поворот следа', -2, 2, 0.05, ' ×'), range('drift', 'Снос', 0, 3, 0.05, ' ×'), range('angle', 'Куда сносит', -180, 180, 1, '°'),
		title('Вид и цвет'),
		range('sharp', 'Чёткость', -1, 1), range('relief', 'Объём'), range('hue', 'Смена цвета', 0, 2, 0.05, ' ×'), range('ink', 'Палитра'),
		action('Очистить след', 'resetLiquid'),
	]),
];

export const GENERATIVE_IDS = GENERATIVE_LAYERS.map((layer) => layer.id);
