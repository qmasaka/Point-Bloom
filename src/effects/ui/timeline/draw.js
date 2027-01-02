import { clipEnvelope, ease, keysValue } from '../../state/easing.js';

const line = (at, n, x0, x1, y0, y1) => {
	let d = '';
	for (let i = 0; i <= n; i++) {
		const u = i / n;
		d += (i ? 'L' : 'M') + (x0 + u * (x1 - x0)).toFixed(1) + ' ' + (y0 + at(u) * (y1 - y0)).toFixed(1) + ' ';
	}
	return d;
};

const graph = (d, base, w, hgt, stretch, pad = stretch ? 0 : 3) => `<svg viewBox="0 0 ${w} ${hgt}"${stretch ? ' preserveAspectRatio="none"' : ''} aria-hidden="true"><path class="tl-area" d="${d}L${w - pad} ${base} L${pad} ${base} Z"/><path class="tl-curve" d="${d}"/></svg>`;

export function clipLevel(clip) {
	if (clip.layerId === 'morph') return (u) => ease(clip.ease, clip.rev ? 1 - u : u);
	return (u) => clipEnvelope(clip, clip.start + clip.dur * Math.min(0.9999, u));
}

export function envelopeSvg(clip) {
	const level = clipLevel(clip);
	const steps = clip.shape === 'flicker' || clip.shape === 'pulse' || clip.repeat > 1 ? 120 : 40;
	return graph(line((u) => Math.min(1.15, level(u)), steps, 0, 100, 94, 14), 100, 100, 100, true);
}

export function shapeSvg(spec) {
	const clip = { start: 0, dur: 2, fadeIn: 0, fadeOut: 0, shape: 'plateau', ease: 'smooth', repeat: 1, ...spec };
	return graph(line((u) => clipEnvelope(clip, 2 * Math.min(0.9999, u)), 60, 3, 37, 19, 5), 20, 40, 22);
}

export function easeSvg(id) {
	return graph(line((u) => ease(id, u), 44, 3, 37, 18, 6), 20, 40, 22);
}

export function passSvg(id) {
	const d = {
		smooth: 'M3 18 C 12 18, 14 5, 20 5 S 30 5, 37 3',
		stop: 'M3 18 C 12 18, 14 7, 20 7 C 26 7, 28 7, 37 3',
		linear: 'M3 18 L20 7 L37 3',
		hold: 'M3 18 L20 18 L20 4 L37 4',
	}[id];
	return `<svg viewBox="0 0 40 22" aria-hidden="true"><path class="tl-curve" d="${d}"/><circle class="tl-knot" cx="20" cy="${{ smooth: 5, hold: 4 }[id] || 7}" r="2.4"/></svg>`;
}

export function trackSvg(keys, dur, min, max) {
	const span = Math.max(1e-6, max - min);
	const at = (u) => (keysValue(keys, u * dur) - min) / span;
	return `<svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true"><path class="tl-curve" d="${line(at, 200, 0, 400, 88, 12)}"/></svg>`;
}

export function trackRange(keys) {
	const values = keys.map((k) => k.v);
	const lo = Math.min(...values);
	const hi = Math.max(...values);
	return hi - lo < 1e-6 ? [lo - 1, hi + 1] : [lo, hi];
}

export const timecode = (sec) => {
	const tenths = Math.round(Math.max(0, sec || 0) * 10);
	return `${Math.floor(tenths / 600)}:${((tenths % 600) / 10).toFixed(1).padStart(4, '0')}`;
};
