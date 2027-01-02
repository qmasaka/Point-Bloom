export const MAX_COLONY_SIZE = 2.4;
export const range = (key, label, min = 0, max = 1, step = 0.01, unit = '', when) => ({
	key, label, min, max, step, ...(unit && { unit, noNorm: true, int: step === 1, digits: step === 1 ? 0 : step < 0.1 ? 2 : 1 }), ...(when && { when }),
});
export const seg = (key, label, options) => ({ type: 'seg', key, label, options });
export const action = (label, act) => ({ type: 'button', label, act, icon: 'arrow-counter-clockwise' });
const experiment = (id, name, icon, hint, def, extras) => ({
	id, name, icon, hint, group: 'Эксперименты', max: 1, def: { on: false, amount: 1, band: 'none', react: 0.65, ...def }, extras,
});

export const EXPERIMENT_LAYERS = [
	experiment('autophagy', 'Поглощение', 'aperture', 'Складки сцепляются и разъедают соседние участки. Поворот камеры меняет ход роста.', {
		style: 'fold', pull: 0.6, erosion: 0.6, speed: 1, memory: 2.5, ink: 0.3, hue: 1,
	}, [
		seg('style', 'Вид', [['fold', 'Складки'], ['vortex', 'Воронка'], ['erode', 'Эрозия']]),
		{ type: 'title', label: 'Движение', open: true },
		range('speed', 'Скорость роста', 0.25, 2.5, 0.05, ' ×'), range('pull', 'Сцепление'), range('erosion', 'Разъедание'), range('memory', 'Память кадра', 0.2, 8, 0.1, ' с'),
		{ type: 'title', label: 'Цвет', open: true },
		range('ink', 'Свечение'), range('hue', 'Цвет свечения'),
		action('Очистить обратную связь', 'resetAutophagy'),
	]),
	experiment('reactionSkin', 'Узор', 'atom', 'Колонии узора растут по поверхности. Щёлкните по модели, чтобы посеять новую.', {
		style: 'spots', growth: 0.6, colony: 1.8, scale: 1, speed: 1, ink: 0.85, trigger: 'manual', cover: 0.5, warp: 1, soft: 0.25, rim: 0.8, dots: 0.12, hue: 0, dye: 'model',
	}, [
		seg('style', 'Вид', [['spots', 'Пятна'], ['maze', 'Лабиринт'], ['branches', 'Жилки']]),
		{ type: 'title', label: 'Рост', open: true },
		range('speed', 'Скорость роста', 0.25, 2.5, 0.05, ' ×'), range('colony', 'Размер колонии', 0.2, MAX_COLONY_SIZE, 0.01, ' м'),
		seg('trigger', 'Новая колония', [['manual', 'По щелчку'], ['beat', 'По биту']]),
		{ type: 'title', label: 'Рисунок', open: true },
		range('scale', 'Размер узора', 0.5, 2, 0.01, ' ×'), range('cover', 'Покрытие'), range('warp', 'Извилистость', 0.2, 2.5, 0.01, ' ×'), range('soft', 'Мягкость края'),
		{ type: 'title', label: 'Рельеф и свет', open: true },
		range('growth', 'Рельеф'), range('dots', 'Размер точек'), range('rim', 'Свечение кромки', 0, 2, 0.05, ' ×'),
		{ type: 'title', label: 'Цвет', open: true },
		seg('dye', 'Цвет узора', [['palette', 'Палитра'], ['model', 'Как модель']]),
		range('ink', 'Насыщенность'), range('hue', 'Сдвиг цвета', 0, 1, 0.01, '', ['dye', ['palette']]),
		action('Начать заново', 'resetReactionSkin'),
	]),
	{ ...experiment('causalWounds', 'Шрамы', 'spiral', '', { radius: 0.28, depth: 0.75, healing: 7, memory: 1.8, layers: 4, spacing: 0.15, roughness: 0.55, ink: 0.85, spread: 0.7 }, []), hidden: true },
	{ ...experiment('phaseInterference', 'Фаза', 'waves', '', {}, []), hidden: true },
	{ ...experiment('recursiveAnatomy', 'Фрактал', 'circles-four', '', { layout: 'surface', levels: 3, scale: 0.31, density: 0.82, copies: 10, spread: 1.12, rotation: 28, detail: 0.45, ink: 0.35, revealAt: 4.5 }, []), hidden: true },
];

export const EXPERIMENT_IDS = EXPERIMENT_LAYERS.filter((layer) => !layer.hidden).map((layer) => layer.id);
