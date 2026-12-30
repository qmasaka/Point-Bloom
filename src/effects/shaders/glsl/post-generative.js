const GLYPHS = [
	['     ', '     ', '     ', '     ', '     ', '     ', '     '],
	['     ', '     ', '     ', '     ', '     ', '  #  ', '     '],
	['     ', '     ', '  #  ', '     ', '     ', '  #  ', '     '],
	['     ', '     ', '     ', ' ### ', '     ', '     ', '     '],
	['     ', '  #  ', '  #  ', '#####', '  #  ', '  #  ', '     '],
	['     ', '#   #', ' # # ', '  #  ', ' # # ', '#   #', '     '],
	['     ', '# # #', ' ### ', '#####', ' ### ', '# # #', '     '],
	['##  #', '## # ', '  #  ', '  #  ', ' #   ', ' # ##', '#  ##'],
	[' # # ', '#####', ' # # ', ' # # ', '#####', ' # # ', ' # # '],
	[' ### ', '#   #', '# ###', '# # #', '# ###', '#    ', ' ####'],
	['    #', '    #', '   # ', '  #  ', ' #   ', '#    ', '#    '],
	['#    ', '#    ', ' #   ', '  #  ', '   # ', '    #', '    #'],
	['  #  ', '  #  ', '  #  ', '  #  ', '  #  ', '  #  ', '  #  '],
	['     ', '     ', '     ', '#####', '     ', '     ', '     '],
	[' ### ', '#   #', '#  ##', '# # #', '##  #', '#   #', ' ### '],
	['  #  ', ' ##  ', '  #  ', '  #  ', '  #  ', '  #  ', ' ### '],
	['#####', '    #', '   # ', ' ####', '  #  ', ' #   ', '#    '],
	['  #  ', '#####', '#   #', '    #', '   # ', '  #  ', ' #   '],
	[' ### ', '     ', '#####', '    #', '   # ', '  #  ', ' #   '],
	['# # #', '# # #', '    #', '    #', '   # ', '  #  ', ' #   '],
	['  #  ', '#####', '  #  ', ' ### ', '# # #', '  #  ', '  #  '],
	['#####', '#   #', '#   #', '    #', '   # ', '  #  ', ' #   '],
];

const packed = (rows) => rows.join('').split('').reduce((sum, ch, i) => sum + (ch === '#' ? 2 ** i : 0), 0);
const glyphTable = GLYPHS.slice(0, -1).map((rows, i) => `	if (id < ${i}.5) return vec2(${packed(rows.slice(0, 4))}.0, ${packed(rows.slice(4))}.0);`).join('\n');
const lastGlyph = GLYPHS[GLYPHS.length - 1];

export const cellsFrag = `
precision highp float;
uniform sampler2D uCur;
uniform vec2 uRes;
uniform vec2 uCell;
varying vec2 vUv;
void main() {
	vec2 corner = floor(gl_FragCoord.xy) * uCell;
	vec4 sum = vec4(0.0);
	vec3 top = vec3(0.0);
	for (int j = 0; j < 5; j++) {
		for (int i = 0; i < 5; i++) {
			vec2 at = corner + (vec2(float(i), float(j)) + 0.5) * 0.2 * uCell;
			vec4 s = min(texture2D(uCur, at / uRes), vec4(4.0));
			sum += s;
			top = max(top, s.rgb);
		}
	}
	sum *= 0.04;
	gl_FragColor = vec4(mix(sum.rgb, top, 0.45), min(sum.a * 1.8, 1.0));
}
`;

export const rasterFrag = `
precision highp float;
uniform sampler2D uCur;
uniform sampler2D uCells;
uniform vec2 uRes;
uniform vec2 uGrid;
uniform vec2 uCell;
uniform float uMode, uSet, uMix, uInk, uGain, uEdge, uPaper, uTime, uAngle, uLevels, uLive, uRelief;
uniform vec3 uP0;
uniform vec3 uP1;
uniform vec3 uP2;
varying vec2 vUv;

float rnd(vec2 p) {
	vec3 q = fract(vec3(p.x, p.y, p.x) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

vec2 glyphBits(float id) {
${glyphTable}
	return vec2(${packed(lastGlyph.slice(0, 4))}.0, ${packed(lastGlyph.slice(4))}.0);
}

float glyph(float id, vec2 p) {
	if (p.x < 0.0 || p.x > 4.5 || p.y < 0.0 || p.y > 6.5) return 0.0;
	vec2 bits = glyphBits(id);
	float v = p.y < 3.5 ? bits.x : bits.y;
	float k = p.x + 5.0 * (p.y < 3.5 ? p.y : p.y - 4.0);
	for (int i = 0; i < 20; i++) {
		if (float(i) >= k) break;
		v = floor(v * 0.5);
	}
	return mod(v, 2.0);
}

float luma(vec3 c) {
	return dot(c, vec3(0.299, 0.587, 0.114));
}

float tone(float v) {
	return clamp(pow(clamp(v * uGain, 0.0, 1.0), 0.6), 0.0, 1.0);
}

vec4 cellAt(vec2 id) {
	return texture2D(uCells, (clamp(id, vec2(0.0), uGrid - 1.0) + 0.5) / uGrid);
}

vec4 cellSoft(vec2 px) {
	return texture2D(uCells, px / (uGrid * uCell));
}

vec3 ramp(float v) {
	return v < 0.5 ? mix(uP0, uP1, v * 2.0) : mix(uP1, uP2, v * 2.0 - 1.0);
}

vec3 inkOf(vec3 c, float v) {
	float peak = max(max(c.r, c.g), max(c.b, 1e-3));
	return mix(c / peak, ramp(v), uInk);
}

float bayer2(vec2 a) {
	vec2 b = floor(a);
	return fract(b.x * 0.5 + b.y * b.y * 0.75);
}

float bayer8(vec2 a) {
	return ((bayer2(a * 0.25) * 0.25 + bayer2(a * 0.5)) * 0.25 + bayer2(a)) + 0.0078;
}

vec2 turn(vec2 p, float a) {
	return vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a));
}

float dotLayer(vec2 px, float angle, vec4 pick) {
	float step_ = uCell.x;
	vec2 q = turn(px, angle) / step_;
	vec2 c = floor(q) + 0.5;
	vec4 s = cellSoft(turn(c * step_, -angle));
	vec3 n = mix(s.rgb, inkOf(s.rgb, tone(luma(s.rgb))) * luma(s.rgb) * 1.4, uInk);
	float v = tone(dot(vec4(n, 1.0), pick));
	float r = sqrt(clamp(v, 0.0, 1.0)) * 0.72;
	return (1.0 - smoothstep(r - 0.9 / step_, r + 0.9 / step_, length(q - c))) * step(0.03, v);
}

void main() {
	vec4 scene = texture2D(uCur, vUv);
	vec2 px = gl_FragCoord.xy;
	vec2 id = floor(px / uCell);
	vec2 f = px / uCell - id;
	vec4 cell = cellAt(id);
	float level = tone(luma(cell.rgb));
	vec3 paper = vec3(0.86, 0.83, 0.76);
	vec3 col = vec3(0.0);
	float mask_ = 0.0;
	if (uMode < 0.5) {
		level = pow(level, 0.78);
		float l = luma(cellAt(id + vec2(-1.0, 0.0)).rgb);
		float r = luma(cellAt(id + vec2(1.0, 0.0)).rgb);
		float d = luma(cellAt(id + vec2(0.0, -1.0)).rgb);
		float hi = luma(cellAt(id + vec2(0.0, 1.0)).rgb);
		float ld = luma(cellAt(id + vec2(-1.0, -1.0)).rgb);
		float rd = luma(cellAt(id + vec2(1.0, -1.0)).rgb);
		float lu = luma(cellAt(id + vec2(-1.0, 1.0)).rgb);
		float ru = luma(cellAt(id + vec2(1.0, 1.0)).rgb);
		vec2 grad = vec2(r * 2.0 + ru + rd - l * 2.0 - lu - ld, (hi * 2.0 + ru + lu - d * 2.0 - rd - ld) * 0.75) * uGain;
		float strength = length(grad);
		float rate = floor(uTime * (1.0 + uLive * 9.0) + rnd(id) * 13.0);
		float jump = step(1.0 - uLive * 0.35, rnd(id + rate * 1.7));
		float shade = clamp(level + (rnd(id * 1.3 + rate) - 0.5) * 0.3 * jump * smoothstep(0.02, 0.12, level), 0.0, 1.0);
		float pick = floor(shade * 9.99);
		if (uSet > 0.5 && uSet < 1.5) pick = level < 0.06 ? 0.0 : 14.0 + step(0.5, rnd(id + floor(uTime * uLive * 6.0 + rnd(id * 2.1) * 9.0)));
		if (uSet > 1.5 && uSet < 2.5) pick = level < 0.06 ? 0.0 : 16.0 + floor(rnd(id * 1.9 + floor(uTime * uLive * 7.0 + rnd(id * 2.7) * 9.0)) * 5.99);
		if (uSet > 2.5) pick = level < 0.05 ? 0.0 : level < 0.5 ? 1.0 : 2.0;
		if (strength > mix(2.6, 0.16, uSet > 2.5 ? 0.5 + uEdge * 0.5 : uEdge) && level > 0.03) {
			float way = atan(grad.y, grad.x + 1e-5) + 1.5707963;
			float turnId = mod(floor(way / 0.7853982 + 0.5), 4.0);
			pick = turnId < 0.5 ? 13.0 : turnId < 1.5 ? 10.0 : turnId < 2.5 ? 12.0 : 11.0;
			level = max(level, 0.75);
		}
		float drop = 1.0;
		if (uSet > 1.5 && uSet < 2.5) {
			float head = fract(rnd(vec2(id.x, 3.0)) + uTime * (0.08 + 0.16 * rnd(vec2(id.x, 7.0))) * (0.25 + uLive));
			float lag = fract(id.y / uGrid.y + head);
			drop = 0.35 + 1.5 * pow(lag, 5.0);
		}
		mask_ = glyph(pick, vec2(floor(f.x * 6.0), 7.0 - floor(f.y * 8.0)));
		col = inkOf(cell.rgb, level) * (0.5 + 0.75 * level) * drop;
	} else if (uMode < 1.5) {
		if (uPaper > 0.5) {
			vec3 sheet = vec3(1.0);
			sheet *= mix(vec3(1.0), vec3(0.03, 0.62, 0.86), dotLayer(px, uAngle + 0.2617994, vec4(-0.55, 0.62, 0.55, 0.0)));
			sheet *= mix(vec3(1.0), vec3(0.86, 0.08, 0.42), dotLayer(px, uAngle + 1.3089969, vec4(0.55, -0.55, 0.62, 0.0)));
			sheet *= mix(vec3(1.0), vec3(0.98, 0.82, 0.05), dotLayer(px, uAngle, vec4(0.62, 0.55, -0.55, 0.0)));
			sheet *= mix(vec3(1.0), vec3(0.09, 0.08, 0.1), dotLayer(px, uAngle + 0.7853982, vec4(0.16, 0.3, 0.06, -0.05)));
			col = sheet * paper;
			mask_ = 1.0;
		} else {
			float a = dotLayer(px, uAngle + 0.2617994, vec4(1.0, 0.0, 0.0, 0.0));
			float b = dotLayer(px, uAngle + 1.3089969, vec4(0.0, 1.0, 0.0, 0.0));
			float c = dotLayer(px, uAngle, vec4(0.0, 0.0, 1.0, 0.0));
			col = vec3(a, b, c);
			mask_ = max(a, max(b, c));
		}
	} else if (uMode < 2.5) {
		float limit = bayer8(id);
		float grain = rnd(id + floor(uTime * 12.0)) - 0.5;
		limit = clamp(limit + grain * uLive * 0.5, 0.004, 0.996);
		float n = max(uLevels - 1.0, 1.0);
		float shade = floor(level * n + limit) / n;
		vec3 stepped = floor(clamp(pow(clamp(cell.rgb * uGain, 0.0, 1.0), vec3(0.6)), 0.0, 1.0) * n + limit) / n;
		col = mix(stepped, ramp(shade) * step(0.001, shade) * (0.35 + 0.65 * shade), uInk);
		float gap = step(0.08, f.x) * step(0.08, f.y);
		mask_ = step(0.001, max(shade * uInk, max(stepped.r, max(stepped.g, stepped.b)) * (1.0 - uInk))) * mix(1.0, gap, step(5.0, uCell.x));
	} else if (uMode < 3.5) {
		vec4 soft_ = (cellSoft(px) * 2.0 + cellSoft(px + uCell) + cellSoft(px - uCell) + cellSoft(px + uCell * vec2(1.0, -1.0)) + cellSoft(px + uCell * vec2(-1.0, 1.0))) / 6.0;
		float v = tone(luma(soft_.rgb));
		float pitch = uCell.x * 1.6;
		vec2 q = turn(px, uAngle);
		float wobble = sin(q.x / pitch * 0.35 + uTime * 1.3) * uLive * 0.35;
		float line1 = abs(fract(q.y / pitch + v * uRelief * 3.0 + wobble) - 0.5) * 2.0;
		vec2 q2 = turn(px, uAngle + 1.15);
		float line2 = abs(fract(q2.y / pitch + v * uRelief * 1.5) - 0.5) * 2.0;
		float soft2 = 2.2 / pitch;
		float cut1 = (1.0 - smoothstep(v * 0.95 - soft2, v * 0.95 + soft2, line1)) * step(0.03, v);
		float over = clamp((v - 0.55) * 2.0, 0.0, 1.0);
		float cut2 = (1.0 - smoothstep(over * 0.7 - soft2, over * 0.7 + soft2, line2)) * step(0.03, over);
		mask_ = max(cut1, cut2 * 0.85);
		col = inkOf(soft_.rgb, v) * (0.45 + 0.75 * v);
	} else {
		vec3 lamp = clamp(pow(clamp(cell.rgb * uGain, 0.0, 1.0), vec3(0.7)), 0.0, 1.0);
		lamp = mix(lamp, ramp(level) * level, uInk);
		float lane = f.x * 3.0;
		vec3 glow = vec3(0.0);
		for (int k = 0; k < 3; k++) {
			vec2 at = vec2(lane - float(k) - 0.5, (f.y - 0.5) * 2.4);
			float body = max(abs(at.x) - 0.12, 0.0) + max(abs(at.y) - 0.72, 0.0);
			float lit = exp(-body * body * 34.0) + exp(-dot(at, at) * 1.1) * 0.14;
			glow += (k == 0 ? vec3(lamp.r, 0.0, 0.0) : k == 1 ? vec3(0.0, lamp.g, 0.0) : vec3(0.0, 0.0, lamp.b)) * lit;
		}
		float roll = 1.0 + 0.3 * uLive * exp(-pow((fract(vUv.y + uTime * 0.12) - 0.5) * 9.0, 2.0)) - uLive * 0.12 * rnd(vec2(id.y, floor(uTime * 20.0)));
		col = glow * 2.1 * roll;
		mask_ = clamp(max(col.r, max(col.g, col.b)) * 1.6, 0.0, 1.0);
	}
	vec4 styled;
	if (uPaper > 0.5) {
		vec3 sheet = paper * (0.97 + 0.03 * rnd(floor(px * 0.5)));
		vec3 deep = mix(vec3(0.06, 0.055, 0.075), col * 0.5, 0.35 + 0.5 * uInk);
		styled = vec4(uMode > 0.5 && uMode < 1.5 ? col * (0.97 + 0.03 * rnd(floor(px * 0.5))) : mix(sheet, deep, mask_), 1.0);
	} else {
		styled = vec4(col * mask_, max(mask_, 0.0));
	}
	gl_FragColor = mix(scene, styled, uMix);
}
`;

export const liquidFrag = `
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uPrev;
uniform vec2 uRes;
uniform vec2 uDrift;
uniform float uHasPrev, uMode, uKeep, uFlow, uScale, uZoom, uTwist, uHue, uSharp, uTime, uGain, uShade, uInk, uStep;
uniform vec3 uP0;
uniform vec3 uP1;
uniform vec3 uP2;
varying vec2 vUv;

float cellNoise(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = 0.0;
	for (int k = 0; k < 8; k++) {
		vec3 o = vec3(mod(float(k), 2.0), mod(floor(float(k) * 0.5), 2.0), floor(float(k) * 0.25));
		vec3 q = fract((i + o) * 0.1031);
		q += dot(q, q.zyx + 31.32);
		vec3 w = mix(1.0 - f, f, o);
		a += fract((q.x + q.y) * q.z) * w.x * w.y * w.z;
	}
	return a;
}

float height_(vec2 p) {
	return cellNoise(vec3(p, uTime * 0.35)) * 0.62 + cellNoise(vec3(p * 2.17 + 7.3, uTime * 0.52)) * 0.27 + cellNoise(vec3(p * 4.6 + 2.9, uTime * 0.8)) * 0.11;
}

vec2 turnBack(vec2 p, float a) {
	return vec2(p.x * cos(a) + p.y * sin(a), p.y * cos(a) - p.x * sin(a));
}

float lumOf(vec4 c) {
	return dot(c.rgb, vec3(0.299, 0.587, 0.114));
}

vec3 turnHue(vec3 c, float a) {
	vec3 k = vec3(0.57735027);
	return c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - cos(a));
}

void main() {
	vec4 curr = min(texture2D(uScene, vUv), vec4(6.0));
	if (uHasPrev < 0.5) {
		gl_FragColor = curr;
	} else {
		vec2 aspect = vec2(uRes.x / uRes.y, 1.0);
		vec2 texel = 1.0 / uRes;
		vec2 p = (vUv - 0.5) * aspect;
		vec2 np = p * uScale;
		float e = 0.06;
		float h0 = height_(np);
		vec2 slope = vec2(height_(np + vec2(e, 0.0)) - h0, height_(np + vec2(0.0, e)) - h0) / e;
		vec2 curl = vec2(slope.y, -slope.x);
		vec2 move = curl;
		if (uMode > 0.5 && uMode < 1.5) {
			vec2 wide = texel * 5.0;
			float gx = lumOf(texture2D(uPrev, vUv + vec2(wide.x, 0.0))) - lumOf(texture2D(uPrev, vUv - vec2(wide.x, 0.0)));
			float gy = lumOf(texture2D(uPrev, vUv + vec2(0.0, wide.y))) - lumOf(texture2D(uPrev, vUv - vec2(0.0, wide.y)));
			vec2 g = vec2(gx, gy);
			move = curl * 0.35 - g / (0.12 + length(g)) * 0.95 + vec2(g.y, -g.x) / (0.12 + length(g)) * 0.75;
		} else if (uMode > 1.5 && uMode < 2.5) {
			float sector = 1.0471976;
			float dirA = floor((h0 * 14.0) + 0.5) * sector;
			move = vec2(cos(dirA), sin(dirA)) * 0.9;
		} else if (uMode > 2.5) {
			float r = length(p);
			vec2 round_ = vec2(-p.y, p.x) / max(r, 0.05);
			move = round_ * (0.5 + 0.9 * exp(-r * 3.0)) - p / max(r, 0.05) * 0.35 + curl * 0.3;
		}
		vec2 q = turnBack(p, uTwist) / max(uZoom, 0.2);
		q -= (move * uFlow + uDrift) * uStep;
		vec2 from_ = q / aspect + 0.5;
		vec4 mid = texture2D(uPrev, from_);
		vec4 blur = (texture2D(uPrev, from_ + vec2(texel.x, 0.0) * 1.6) + texture2D(uPrev, from_ - vec2(texel.x, 0.0) * 1.6) + texture2D(uPrev, from_ + vec2(0.0, texel.y) * 1.6) + texture2D(uPrev, from_ - vec2(0.0, texel.y) * 1.6)) * 0.25;
		vec4 prev = uSharp > 0.0 ? mid + (mid - blur) * uSharp : mix(mid, blur, -uSharp);
		prev = clamp(prev, vec4(0.0), vec4(3.0));
		float inside = step(0.0, from_.x) * step(from_.x, 1.0) * step(0.0, from_.y) * step(from_.y, 1.0);
		prev *= uKeep * inside;
		prev.rgb = max(turnHue(prev.rgb, uHue), vec3(0.0));
		float pl = lumOf(prev);
		vec3 dye = pl < 0.35 ? mix(uP2, uP1, pl / 0.35) : mix(uP1, uP0, min((pl - 0.35) / 0.65, 1.0));
		prev.rgb = mix(prev.rgb, dye * pl * 1.5, uInk * 0.12);
		float right_ = lumOf(texture2D(uPrev, from_ + vec2(texel.x * 2.0, 0.0)));
		float up_ = lumOf(texture2D(uPrev, from_ + vec2(0.0, texel.y * 2.0)));
		float relief = clamp((lumOf(mid) - right_) * 1.2 + (up_ - lumOf(mid)) * 1.2, -1.0, 1.0);
		prev.rgb *= 1.0 + relief * uShade * 0.14;
		float cover = clamp(max(curr.a, lumOf(curr) * 2.0), 0.0, 1.0);
		vec3 add_ = curr.rgb * uGain;
		vec3 screen_ = max(add_, prev.rgb * (1.0 - cover * 0.35));
		gl_FragColor = vec4(screen_, max(curr.a, min(prev.a, 1.0)));
	}
}
`;
