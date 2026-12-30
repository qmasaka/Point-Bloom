import { common } from '../../shaders/glsl/common.js';
import { lineVert } from '../../shaders/glsl/line-vert.js';
import { scopeVert } from '../../shaders/glsl/scope-vert.js';
import { vert } from '../../shaders/glsl/vert.js';

export const FX_GUARD_RE = /^\s*if \((u[A-Za-z0-9]+)\.([xyzw]) > (\d+(?:\.\d+)?)( && [^{;]*?)?\) (\{\s*(?:\/\/.*)?|[^{]*;)\s*(?:\/\/.*)?$/;

export const FX_GUARD_SKIP = new Set(['uHero', 'uScopeP', 'uCurlP', 'uPulseP', 'uDepthP', 'uDisP', 'uLinkP', 'uSlitP', 'uShootD', 'uGlitchP', 'uSliceM', 'uFr3', 'uFr6']);
export const FX_GUARD_SKIP_KEYS = new Set(['uCh.y>0.999', 'uMask.w>0.5', 'uContact.z>6.5', 'uCursor.z>1.5']);

function guardBlockEnd(lines, i, m) {
	if (m[5][0] !== '{') return /^\s*else\b/.test(lines[i + 1] || '') ? -1 : i;
	let depth = 1;
	let j = i;
	let ok = true;
	let pp = 0;
	while (depth > 0 && ++j < lines.length) {
		const code = lines[j].replace(/\/\/.*$/, '');
		if (/^\s*#\s*if/.test(code)) pp++;
		else if (/^\s*#\s*endif/.test(code)) pp--;
		for (let k = 0; k < code.length; k++) {
			const ch = code[k];
			if (ch === '{') depth++;
			else if (ch === '}') {
				depth--;
				if (depth === 0 && /\belse\b/.test(code.slice(k + 1))) ok = false;
			}
		}
	}
	if (depth !== 0 || pp !== 0 || !ok || /^\s*else\b/.test(lines[j + 1] || '')) return -1;
	return j;
}

export function specializeFx(src, isOn) {
	const lines = src.split('\n');
	const out = [];
	for (let i = 0; i < lines.length; i++) {
		const m = FX_GUARD_RE.exec(lines[i]);
		const key = m ? m[1] + '.' + m[2] + '>' + m[3] : '';
		if (!m || FX_GUARD_SKIP.has(m[1]) || FX_GUARD_SKIP_KEYS.has(key) || isOn(m[1], m[2], m[3]) !== false) {
			out.push(lines[i]);
			continue;
		}
		const end = guardBlockEnd(lines, i, m);
		if (end < 0) {
			out.push(lines[i]);
			continue;
		}
		i = end;
	}
	return out.join('\n');
}

export function fxGuardKeys(...srcs) {
	const keys = new Map();
	for (const src of srcs) {
		const lines = src.split('\n');
		for (let i = 0; i < lines.length; i++) {
			const m = FX_GUARD_RE.exec(lines[i]);
			if (!m || FX_GUARD_SKIP.has(m[1])) continue;
			const key = m[1] + '.' + m[2] + '>' + m[3];
			if (FX_GUARD_SKIP_KEYS.has(key)) continue;
			if (guardBlockEnd(lines, i, m) < 0) continue;
			keys.set(key, [m[1], m[2], parseFloat(m[3])]);
		}
	}
	return keys;
}

export const FX_GUARDS = fxGuardKeys(vert, lineVert, scopeVert, common);
