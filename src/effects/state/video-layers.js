import { range, seg } from './experiments.js';

const title = (label) => ({ type: 'title', label, open: true });
const note = (text) => ({ type: 'note', text });
const video = (id, name, icon, hint, def, extras) => ({
	id, name, icon, hint, max: 1.5, def: { on: false, amount: 1, band: 'none', react: 0.5, ...def }, extras,
});

export const VIDEO_LAYERS = [
	video('stream', 'Течение кадра', 'wind', 'Движение в ролике увлекает точки за собой: они срываются с мест, тянутся шлейфом и возвращаются.', {
		mode: 'along', force: 1.4, hold: 0.9, lift: 0.15, tint: 0.3, glow: 0.4,
	}, [
		seg('mode', 'Куда несёт точки', [['along', 'По движению'], ['against', 'Навстречу'], ['swirl', 'Закручивает']]),
		title('Поток'),
		range('force', 'Сила потока', 0.2, 4, 0.05, ' ×'), range('hold', 'Возврат на место', 0.1, 4, 0.05, ' с'), range('lift', 'Подъём', 0, 2, 0.05, ' ×'),
		title('Цвет'),
		range('tint', 'Палитра'), range('glow', 'Свечение', 0, 2, 0.05, ' ×'),
		note('Чем быстрее движение в кадре, тем дальше летят точки. Неподвижная картинка остаётся на месте.'),
	]),
	video('sculpt', 'Скульптура времени', 'stack', 'Всё, что движется, оставляет за собой объёмный слепок: прошлое уходит вглубь лентой из точек.', {
		frames: 48, depth: 1.1, share: 0.4, dir: 'back', fade: 0.5, tint: 0.5, size: 0.3, dim: 0.35,
	}, [
		seg('dir', 'Куда уходит прошлое', [['back', 'Вглубь'], ['front', 'К зрителю'], ['side', 'В сторону']]),
		title('Слепок'),
		range('frames', 'Память', 12, 120, 1, ' к.'), range('depth', 'Длина', 0.2, 4, 0.05, ' м'), range('share', 'Доля точек', 0.1, 0.9), range('fade', 'Редеет к концу'),
		title('Вид и цвет'),
		range('tint', 'Палитра'), range('size', 'Размер точек', 0, 2, 0.05, ' ×'), range('dim', 'Приглушить фон'),
		note('Поверните сцену: слепок виден сбоку. Лучше всего работает, когда камера в ролике стоит.'),
	]),
	video('wall', 'Видеостена', 'grid-four', 'Кадр собирается из плиток, и каждая показывает свой момент времени. Плитки качаются волной и выпрыгивают на удар.', {
		mode: 'parts', order: 'wave', tiles: 5, delay: 3, gap: 0.08, tilt: 0.5, lift: 0.3, speed: 1, kick: 0.5,
	}, [
		seg('mode', 'Что на плитках', [['parts', 'Части кадра'], ['copies', 'Весь кадр']]),
		seg('order', 'Задержка', [['wave', 'Волной'], ['center', 'От центра'], ['random', 'Вразнобой']]),
		title('Плитки'),
		range('tiles', 'Плиток в ряду', 2, 14, 1, ' шт.'), range('delay', 'Шаг задержки', 0, 12, 1, ' к.'), range('gap', 'Зазор', 0, 0.6),
		title('Движение'),
		range('tilt', 'Наклон', 0, 2, 0.05, ' ×'), range('lift', 'Подъём', 0, 2, 0.05, ' ×'), range('speed', 'Скорость', 0, 3, 0.05, ' ×'), range('kick', 'Удар по биту'),
		note('На фото задержки нет, плитки только двигаются.'),
	]),
];

export const VIDEO_IDS = ['tsplit', 'mrelief', ...VIDEO_LAYERS.map((layer) => layer.id)];
