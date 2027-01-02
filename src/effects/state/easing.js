const spring = (u) => 1 - Math.exp(-6 * u) * Math.cos(10.5 * u) * (1 - u);

const bounce = (u) => {
	const n = 7.5625;
	const d = 2.75;
	if (u < 1 / d) return n * u * u;
	if (u < 2 / d) return n * (u -= 1.5 / d) * u + 0.75;
	if (u < 2.5 / d) return n * (u -= 2.25 / d) * u + 0.9375;
	return n * (u -= 2.625 / d) * u + 0.984375;
};

const CURVES = {
	smooth: (u) => u * u * (3 - 2 * u),
	linear: (u) => u,
	in: (u) => u * u * u,
	out: (u) => 1 - Math.pow(1 - u, 3),
	sharp: (u) => Math.pow(u, 0.35),
	back: (u) => 1 + 2.70158 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2),
	spring,
	bounce,
	hold: (u) => (u >= 1 ? 1 : 0),
};

export const EASES = [
	{ id: 'smooth', name: 'Плавно', hint: 'Мягко трогается и мягко останавливается' },
	{ id: 'linear', name: 'Ровно', hint: 'С одной скоростью от начала до конца' },
	{ id: 'in', name: 'Разгон', hint: 'Начинает медленно и ускоряется' },
	{ id: 'out', name: 'Торможение', hint: 'Начинает быстро и замедляется' },
	{ id: 'sharp', name: 'Рывок', hint: 'Сразу срывается с места и долго доходит' },
	{ id: 'back', name: 'Перелёт', hint: 'Проскакивает цель и возвращается к ней' },
	{ id: 'spring', name: 'Пружина', hint: 'Раскачивается вокруг цели и затихает' },
	{ id: 'bounce', name: 'Отскок', hint: 'Падает на цель и несколько раз отскакивает' },
	{ id: 'hold', name: 'Скачок', hint: 'Держит старое значение и меняет его сразу' },
];

export const CLIP_EASES = EASES.filter((e) => e.id !== 'hold');
export const MORPH_EASE_IDS = ['smooth', 'linear', 'in', 'out', 'sharp', 'bounce'];
export const CLIP_SHAPES = ['plateau', 'ramp', 'fall', 'peak', 'pulse', 'flicker'];

export function isEase(id) {
	return Object.prototype.hasOwnProperty.call(CURVES, id);
}

export function ease(id, u) {
	u = Math.min(1, Math.max(0, u));
	return (CURVES[id] || CURVES.smooth)(u);
}

const noise = (n) => {
	const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
	return s - Math.floor(s);
};

function shapeAt(shape, u, seconds, id) {
	if (shape === 'ramp') return ease(id, u);
	if (shape === 'fall') return ease(id, 1 - u);
	if (shape === 'peak') return ease(id, 1 - Math.abs(2 * u - 1));
	if (shape === 'pulse') return 0.5 - 0.5 * Math.cos(u * Math.PI * 2 * Math.max(1, Math.round(seconds * 1.5)));
	if (shape === 'flicker') return noise(Math.floor(u * Math.max(1, seconds) * 9)) > 0.42 ? 1 : 0.12;
	return 1;
}

function envelopeOnce(c, start, dur, fadeIn, fadeOut, t) {
	const elapsed = t - start;
	const remaining = start + dur - t;
	let env = 1;
	if (fadeIn > 0.001 && elapsed < fadeIn) env = ease(c.ease, elapsed / fadeIn);
	if (fadeOut > 0.001 && remaining < fadeOut) env = Math.min(env, ease(c.ease, remaining / fadeOut));
	const u = dur > 0 ? Math.min(1, Math.max(0, elapsed / dur)) : 0;
	return Math.max(0, env * shapeAt(c.shape, u, dur, c.ease));
}

export function clipEnvelope(c, t) {
	const n = Math.max(1, c.repeat || 1);
	if (c.rev) t = c.start + c.dur - (t - c.start);
	if (n === 1) return envelopeOnce(c, c.start, c.dur, c.fadeIn, c.fadeOut, t);
	const seg = c.dur / n;
	const k = Math.max(0, Math.min(n - 1, Math.floor((t - c.start) / seg)));
	return envelopeOnce(c, c.start + k * seg, seg, Math.min(c.fadeIn, seg * 0.45), Math.min(c.fadeOut, seg * 0.45), t);
}

function slope(keys, i) {
	const a = keys[i - 1];
	const b = keys[i];
	const c = keys[i + 1];
	if (!a || !c) return 0;
	const d0 = (b.v - a.v) / Math.max(1e-6, b.t - a.t);
	const d1 = (c.v - b.v) / Math.max(1e-6, c.t - b.t);
	return d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1);
}

export function keysValue(keys, t) {
	const n = keys.length;
	if (!n) return undefined;
	if (t <= keys[0].t) return keys[0].v;
	if (t >= keys[n - 1].t) return keys[n - 1].v;
	let i = 0;
	while (i < n - 2 && t >= keys[i + 1].t) i++;
	const a = keys[i];
	const b = keys[i + 1];
	const h = Math.max(1e-6, b.t - a.t);
	const u = (t - a.t) / h;
	const kind = b.e || 'smooth';
	if (kind !== 'smooth') return a.v + (b.v - a.v) * ease(kind, u);
	const ma = (a.e || 'smooth') === 'smooth' ? slope(keys, i) : 0;
	const mb = slope(keys, i + 1);
	const s2 = u * u;
	const s3 = s2 * u;
	return (2 * s3 - 3 * s2 + 1) * a.v + (s3 - 2 * s2 + u) * h * ma + (3 * s2 - 2 * s3) * b.v + (s3 - s2) * h * mb;
}
