export const generativeHead = `
uniform vec4 uGen, uGenT, uGenU;
uniform vec4 uAttr, uAttrP, uAttrQ;
uniform vec4 uFerro, uFerroP, uFerroQ, uFerroM, uFerroN;
uniform vec4 uSlime, uSlimeP, uSlimeQ, uSlimeG, uSlimeD;
uniform highp sampler2D uSlimeTex;
uniform vec4 uOct, uOctP, uOctQ;
uniform vec4 uFoam, uFoamP, uFoamQ;
uniform vec4 uPeel, uPeelP, uPeelQ;
uniform vec4 uRutt, uRuttP, uRuttQ;
uniform vec4 uArc, uArcP, uArcQ;
uniform vec4 uArcA[12];
uniform vec4 uArcB[12];
float gGenInk = 0.0;
float gGenMix = 0.0;
float gGenGlow = 0.0;
float gGenShade = 1.0;
float gGenSize = 1.0;
float gGenHide = 0.0;
float gGenGloss = 0.0;
float gGenHot = 0.0;
vec3 gGenNormal = vec3(0.0);

vec3 genHash3(vec3 p) {
	return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
}

vec3 genBall(float seed) {
	float z = hash11(seed * 1.31 + 0.7) * 2.0 - 1.0;
	float a = hash11(seed * 2.17 + 3.9) * 6.2831853;
	float r = sqrt(max(0.0, 1.0 - z * z));
	return vec3(r * cos(a), z, r * sin(a));
}

void genMark(float ink, float cover, float glow) {
	if (cover >= gGenMix) gGenInk = ink;
	gGenMix = max(gGenMix, cover);
	gGenGlow += glow;
}

vec3 attractorFlow(vec3 q, float kind, float bend) {
	if (kind < 0.5) return vec3(10.0 * (q.y - q.x), q.x * (28.0 + bend * 9.0 - q.z) - q.y, q.x * q.y - 2.6667 * q.z);
	if (kind < 1.5) {
		float lift = q.z - 0.7;
		float turn = 3.5 + bend * 0.9;
		return vec3(lift * q.x - turn * q.y, turn * q.x + lift * q.y, 0.6 + 0.95 * q.z - q.z * q.z * q.z * 0.3333 - (q.x * q.x + q.y * q.y) * (1.0 + 0.25 * q.z) + 0.1 * q.z * q.x * q.x * q.x);
	}
	if (kind < 2.5) {
		float damp = 0.19 + bend * 0.03;
		return vec3(sin(q.y) - damp * q.x, sin(q.z) - damp * q.y, sin(q.x) - damp * q.z);
	}
	if (kind < 3.5) {
		float damp = 1.6 + bend * 0.22;
		return vec3(-damp * q.x - 4.0 * q.y - 4.0 * q.z - q.y * q.y, -damp * q.y - 4.0 * q.z - 4.0 * q.x - q.z * q.z, -damp * q.z - 4.0 * q.x - 4.0 * q.y - q.x * q.x);
	}
	return vec3(-q.y - q.z, q.x + (0.2 + bend * 0.05) * q.y, 0.2 + q.z * (q.x - 5.7));
}

vec4 attractorSpace(float kind) {
	if (kind < 0.5) return vec4(0.0, 0.0, 25.0, 21.0);
	if (kind < 1.5) return vec4(0.0, 0.0, 0.7, 1.35);
	if (kind < 2.5) return vec4(0.0, 0.0, 0.0, 3.3);
	if (kind < 3.5) return vec4(-2.6, -2.6, -2.6, 7.2);
	return vec4(0.0, 0.0, 6.0, 10.0);
}

float attractorSpan(float kind) {
	return kind < 0.5 ? 1.5 : kind < 1.5 ? 5.2 : kind < 2.5 ? 17.0 : kind < 3.5 ? 1.9 : 11.0;
}

void foamCells(vec3 q, float t, float disorder, out vec3 c1, out vec3 c2, out vec3 c3, out vec3 id1) {
	vec3 cell = floor(q);
	float d1 = 1e5;
	float d2 = 1e5;
	float d3 = 1e5;
	c1 = vec3(0.0);
	c2 = vec3(0.0);
	c3 = vec3(0.0);
	id1 = vec3(0.0);
	for (int k = -1; k <= 1; k++) {
		for (int j = -1; j <= 1; j++) {
			for (int i = -1; i <= 1; i++) {
				vec3 id = cell + vec3(float(i), float(j), float(k));
				vec3 h = genHash3(id);
				vec3 c = id + 0.5 + (h - 0.5) * disorder * 0.7 + 0.17 * disorder * sin(vec3(t, t * 0.83, t * 1.13) + h * 6.2831853);
				vec3 r = c - q;
				float d = dot(r, r);
				if (d < d1) {
					d3 = d2;
					c3 = c2;
					d2 = d1;
					c2 = c1;
					d1 = d;
					c1 = c;
					id1 = id;
				} else if (d < d2) {
					d3 = d2;
					c3 = c2;
					d2 = d;
					c2 = c;
				} else if (d < d3) {
					d3 = d;
					c3 = c;
				}
			}
		}
	}
}

float slimeCell(vec3 c) {
	vec3 p = clamp(c, vec3(0.0), uSlimeD.xyz - 1.0);
	float id = p.x + uSlimeD.x * (p.y + uSlimeD.y * p.z);
	float texelId = floor(id * 0.25);
	vec4 v = texelFetch(uSlimeTex, ivec2(int(mod(texelId, uSlimeD.w)), int(floor(texelId / uSlimeD.w))), 0);
	float lane = id - texelId * 4.0;
	return lane < 0.5 ? v.x : lane < 1.5 ? v.y : lane < 2.5 ? v.z : v.w;
}

vec2 slimeTrail(vec3 p) {
	vec3 g = (p - uSlimeG.xyz) * uSlimeG.w;
	vec3 b = floor(g);
	vec3 f = g - b;
	float total = 0.0;
	float weight = 0.0;
	for (int i = 0; i < 8; i++) {
		vec3 o = vec3(mod(float(i), 2.0), mod(floor(float(i) * 0.5), 2.0), floor(float(i) * 0.25));
		vec3 w3 = mix(1.0 - f, f, o);
		float v = slimeCell(b + o);
		if (v < -0.5) continue;
		float w = w3.x * w3.y * w3.z;
		total += v * w;
		weight += w;
	}
	return vec2(total / max(weight, 1e-3), weight);
}

vec3 boxPoint(vec3 p, vec3 c, float halfSide, float share, float a, float b, float d) {
	if (a < share) {
		float side = floor(b * 11.999);
		float axis = floor(side * 0.25);
		float s1 = mod(side, 2.0) * 2.0 - 1.0;
		float s2 = mod(floor(side * 0.5), 2.0) * 2.0 - 1.0;
		float along = d * 2.0 - 1.0;
		vec3 e = axis < 0.5 ? vec3(along, s1, s2) : axis < 1.5 ? vec3(s1, along, s2) : vec3(s1, s2, along);
		return c + e * halfSide;
	}
	return c + clamp(p - c, vec3(-halfSide), vec3(halfSide));
}

vec3 arcPath(float v, vec3 a, vec3 b, float seed, float t) {
	vec3 ab = b - a;
	float span = length(ab);
	vec3 mid = (a + b) * 0.5 - uCen;
	vec3 lift = mid / max(length(mid), 0.05);
	float env = pow(max(sin(v * PI), 0.0), 0.6);
	float rough = uArc.z * (0.25 + 0.75 * min(span, 1.5));
	float n1 = seed * 13.7;
	vec3 wide = vec3(snoise(vec3(v * 2.6, n1, t * 0.7)), snoise(vec3(v * 2.6 + 17.0, n1, t * 0.7)), snoise(vec3(v * 2.6 + 31.0, n1, t * 0.7)));
	vec3 mids = vec3(snoise(vec3(v * 9.0, n1 + 5.0, t * 1.6)), snoise(vec3(v * 9.0 + 23.0, n1 + 5.0, t * 1.6)), snoise(vec3(v * 9.0 + 47.0, n1 + 5.0, t * 1.6)));
	vec3 fine = vec3(snoise(vec3(v * 31.0, n1 + 9.0, t * 2.8)), snoise(vec3(v * 31.0 + 11.0, n1 + 9.0, t * 2.8)), snoise(vec3(v * 31.0 + 29.0, n1 + 9.0, t * 2.8)));
	return a + ab * v + lift * sin(v * PI) * span * uArcP.x + (wide * 0.17 + mids * 0.06 + fine * 0.018) * rough * env;
}
`;

export const generativeBody = `
	if (uPeel.x > 0.001) {
		float peelMode = uPeel.w;
		float peelT = uGenU.y + (t - uTime) * uPeelP.w;
		float peelK = min(uPeel.x, 1.0);
		float turns = uPeel.y;
		float tall = max(uYR.y - uYR.x, 0.3);
		vec3 q = pos - uCen;
		vec3 qb = base - uCen;
		bool peelFlat = uFlat > 0.5;
		float across = peelFlat ? clamp(length(qb.xy) / (tall * 0.95), 0.0, 1.0) : clamp((uYR.y - base.y) / tall, 0.0, 1.0);
		float around = (peelFlat ? atan(qb.y, qb.x + 1e-5) : atan(qb.z, qb.x + 1e-5)) / 6.2831853;
		float u = across * turns - around;
		float lane = floor(u);
		float f = u - lane - 0.5;
		float along = lane + around + 0.5;
		float fs = f * (1.0 - uPeel.z);
		float cross_ = -(fs - f) / turns * tall;
		float open;
		if (peelMode < 0.5) open = 1.0 - exp(-max(0.0, uPeelP.x * (turns + 1.4) - along) * 0.75);
		else open = uPeelP.x;
		open *= peelK;
		float roll = open * uPeelP.y * (sin(along * 2.4 - peelT * 1.3) * 0.7 + 0.8);
		float wide = f / turns * tall * (1.0 - uPeel.z);
		float edge = smoothstep(0.32, 0.5, abs(f));
		if (peelFlat) {
			vec2 dir = normalize(qb.xy + vec2(1e-4));
			q.xy -= dir * cross_ * peelK;
			q.xy += dir * wide * (cos(roll) - 1.0);
			q.z += wide * sin(roll) + open * uPeelP.z * (0.5 - along / turns) * 1.6;
			float a = open * uPeelQ.y * 0.8;
			q.xy = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
		} else {
			q.y += cross_ * peelK;
			vec2 dir = normalize(q.xz + vec2(1e-4));
			q.y -= wide * (cos(roll) - 1.0);
			q.xz += dir * wide * sin(roll);
			float swing = open * uPeelQ.y;
			if (peelMode > 1.5) {
				float funnel = mix(0.35, 1.7, 1.0 - across);
				q.xz *= mix(1.0, funnel, open);
				swing += open * (across * 5.0 + 1.4 * sin(peelT * 1.3 - across * 3.2));
			}
			float coil = step(0.5, peelMode) * step(peelMode, 1.5);
			q.xz *= 1.0 + open * uPeelP.z * mix(0.75, 0.08, coil);
			q.xz = vec2(q.x * cos(swing) - q.z * sin(swing), q.x * sin(swing) + q.z * cos(swing));
			float stretch = open * uPeelP.z * (peelMode < 0.5 ? 0.55 : peelMode < 1.5 ? 1.15 : 0.8);
			q.y += (0.5 - along / max(turns, 1.0)) * tall * stretch;
			q.y += sin(along * mix(1.7, 0.8, coil) - peelT * mix(1.6, 2.6, coil)) * open * mix(0.05, 0.05 + 0.17 * uPeelP.z, coil);
		}
		pos = uCen + q;
		float runner = pow(1.0 - fract(along * 0.45 - peelT * 0.5), 9.0);
		genMark(uPeelQ.x + along / turns, uPeelQ.z * peelK, (edge * 0.55 + runner * 0.9) * uPeelQ.w * peelK);
		gGenShade *= mix(1.0, 0.55 + 0.45 * cos(roll), open);
		gGenSize *= 1.0 + (runner * 0.8 + edge * 0.25) * uPeelQ.w * peelK;
	}
	if (uRutt.x > 0.001) {
		float scanK = min(uRutt.x, 1.0);
		float ruttT = uGenU.z + (t - uTime) * uRuttP.w;
		float scanTall = max(uYR.y - uYR.x, 0.3);
		float gap = scanTall / max(uRutt.y, 4.0);
		float axis = uRutt.w;
		vec3 qb = base - uCen;
		if (axis > 2.5) axis = hash11(aIdx * 23.7) < 0.5 ? 0.0 : 1.0;
		float coord = axis < 0.5 ? qb.y : axis < 1.5 ? qb.x : (uFlat > 0.5 ? length(qb.xy) : length(qb));
		float row = floor(coord / gap);
		float snap = (row + 0.5) * gap - coord;
		vec3 along3 = axis < 0.5 ? vec3(0.0, 1.0, 0.0) : axis < 1.5 ? vec3(1.0, 0.0, 0.0) : normalize((uFlat > 0.5 ? vec3(qb.xy, 0.0) : qb) + vec3(1e-4));
		vec3 nrm = uFlat > 0.5 ? vec3(0.0, 0.0, 1.0) : (dot(gNormal, gNormal) > 0.01 ? normalize(gNormal) : rad);
		float light = uFlat > 0.5 ? 1.0 : 0.25 + 0.75 * clamp(dot(nrm, vec3(-0.42, 0.62, 0.66)) * 0.6 + 0.5, 0.0, 1.0);
		float level = pow(clamp(gLum, 0.0, 1.0), 0.55) * light;
		float source = uRuttQ.x;
		float sweepPos = axis < 0.5 ? qb.x : qb.y;
		if (source > 0.5 && source < 1.5) {
			float band = clamp(abs(sweepPos) / (scanTall * 0.62), 0.0, 1.0);
			level = texture2D(uSpecTex, vec2(band, 0.5)).r * (0.45 + 0.55 * hash11(row * 3.7 + 1.0)) * 1.4 * mix(0.6, 1.0, light);
		} else if (source > 1.5) {
			float hill = snoise(vec3(sweepPos * 2.3, row * 0.21, ruttT * 0.35)) * 0.6 + snoise(vec3(sweepPos * 6.1, row * 0.37, ruttT * 0.5 + 9.0)) * 0.3;
			float bell = exp(-pow(abs(sweepPos) / (scanTall * 0.27), 2.0));
			level = max(0.0, hill + 0.28) * mix(0.08, 1.0, bell) * 1.25;
		}
		float beamDist = fract(ruttT * 0.16 - coord / (scanTall * 2.0)) - 0.5;
		float beam = uRuttP.w > 0.001 ? exp(-beamDist * beamDist * 256.0) : 0.0;
		vec3 push = uRuttQ.y > 0.5 ? vec3(0.0, 1.0, 0.0) : nrm;
		pos += along3 * snap * scanK;
		pos += push * (level + beam * 0.25) * uRutt.z * 0.55 * scanK;
		float tear = step(0.93, hash11(floor(row * 0.25) * 7.7 + floor(t * 5.0))) * uRuttP.x;
		pos.x += (sin(row * 0.31 + t * 2.1) * 0.05 + sin(row * 1.7 - t * 6.3) * 0.012) * uRuttP.x * scanK + tear * 0.22 * (hash11(floor(t * 5.0) + row * 0.01) - 0.5) * scanK;
		genMark(uRuttQ.z + level * 0.95, uRuttP.y * scanK, (beam * 1.1 + pow(level, 3.0) * 0.4) * uRuttP.z * scanK);
		gGenShade *= mix(1.0, 0.22 + 1.05 * level, scanK * uRuttQ.w);
		gGenSize *= mix(1.0, 0.45 + 0.6 * level + beam * 0.7, scanK);
	}
	if (uSlime.x > 0.001) {
		float slimeK = min(uSlime.x, 1.0);
		float slimeT = uGenT.z + (t - uTime) * uSlimeP.y;
		vec2 trace = slimeTrail(base);
		float vein = smoothstep(uSlimeP.x, uSlimeP.x + 0.42, trace.x);
		float core = smoothstep(uSlimeP.x + 0.3, uSlimeP.x + 1.05, trace.x);
		vec3 nrm = uFlat > 0.5 ? vec3(0.0, 0.0, 1.0) : (dot(gNormal, gNormal) > 0.01 ? normalize(gNormal) : rad);
		float pulseAt = length(base - uCen) * 7.0 + trace.x * 1.8 - slimeT * 3.2;
		float pulse = pow(0.5 + 0.5 * sin(pulseAt), 6.0) * vein;
		float fuzz = hash11(aIdx * 41.3);
		pos += nrm * (vein * 0.45 + core * 0.55 + pulse * 0.35) * (0.55 + 0.45 * fuzz) * uSlime.y * 0.2 * slimeK;
		pos += (genHash3(vec3(aIdx * 913.0, 1.7, 3.1)) - 0.5) * core * fuzz * uSlime.y * 0.05 * slimeK;
		genMark(uSlimeP.z + vein * 0.45 + core * 0.5, vein * uSlimeQ.x * slimeK, (core * 0.35 + pulse * 1.3) * uSlime.z * slimeK);
		gGenShade *= mix(1.0, mix(1.0 - uSlimeP.w, 1.15, vein), slimeK);
		gGenSize *= mix(1.0, mix(1.0 - 0.45 * uSlimeP.w, 1.0 + uSlime.w * (0.6 + pulse), vein), slimeK);
	}
	if (uFoam.x > 0.001) {
		float foamK = min(uFoam.x, 1.0);
		float foamMode = uFoam.w;
		float cell = max(uFoam.y, 0.05);
		float foamT = uGenU.x + (t - uTime) * uFoamP.x;
		vec3 nrm = uFlat > 0.5 ? vec3(0.0, 0.0, 1.0) : (dot(gNormal, gNormal) > 0.01 ? normalize(gNormal) : rad);
		vec3 c1;
		vec3 c2;
		vec3 c3;
		vec3 id1;
		vec3 start = base;
		float pick = hash11(aIdx * 37.1);
		float wallShare = 1.0 - uFoamP.y;
		if (foamMode > 1.5) start = uCen + (base - uCen) * mix(1.0, pow(hash11(aIdx * 19.3 + 2.0), 0.42), uFlat > 0.5 ? 0.0 : 1.0);
		vec3 q = (start - uCen) / cell + 40.0;
		foamCells(q, foamT, uFoam.z, c1, c2, c3, id1);
		vec3 h1 = genHash3(id1 + 7.0);
		vec3 dest = q;
		float foamGlow = 0.0;
		float foamInk = h1.x;
		if (foamMode < 0.5) {
			vec3 n12 = normalize(c2 - c1 + vec3(1e-5));
			float w12 = dot(q - (c1 + c2) * 0.5, n12);
			vec3 shift = -n12 * w12;
			shift -= nrm * dot(shift, nrm);
			float reach = pick < wallShare ? 1.0 : 0.0;
			dest = q + shift * reach;
			dest += nrm * reach * uFoamQ.x * 0.45 * (0.4 + 0.6 * hash11(aIdx * 71.0));
			dest -= nrm * (1.0 - reach) * uFoamQ.x * 0.6 * smoothstep(0.0, 0.45, abs(w12));
			foamGlow = reach;
			gGenShade *= mix(1.0, mix(0.35, 1.1, reach), foamK);
		} else if (foamMode < 1.5) {
			float swell = 0.5 + 0.5 * sin(foamT * (0.8 + h1.y) + h1.z * 6.2831853);
			float life = fract(foamT * 0.13 * (0.6 + h1.x) + h1.y);
			float pop = smoothstep(0.93, 1.0, life);
			float born = smoothstep(0.0, 0.12, life);
			float ballR = (0.3 + 0.2 * h1.z + 0.06 * swell) * born * (1.0 + pop * 1.3);
			vec3 dir = genBall(aIdx * 97.0);
			dest = c1 + dir * ballR;
			float film = 0.5 + 0.5 * sin(dir.y * 5.0 + dir.x * 3.0 + foamT * 2.0 + h1.x * 9.0);
			foamInk = h1.x * 0.5 + film * 0.7;
			foamGlow = pow(film, 3.0) * 0.6 + pop * 1.5;
			gGenHide = max(gGenHide, step(0.98, pop) * foamK);
			gGenSize *= mix(1.0, 0.8 + 0.5 * film * (1.0 - pop), foamK);
			gGenNormal = dir;
			gGenGloss = max(gGenGloss, 0.7 * foamK);
		} else {
			float strut = pick < wallShare ? 1.0 : 0.0;
			vec3 spotQ = q;
			vec3 firstId = id1;
			for (int pass_ = 0; pass_ < 2; pass_++) {
				vec3 wallN = normalize(c2 - c1 + vec3(1e-5));
				vec3 side3 = normalize(c3 - c1 + vec3(1e-5));
				vec3 flatStep = -wallN * dot(spotQ - (c1 + c2) * 0.5, wallN);
				vec3 along3 = side3 - wallN * dot(side3, wallN);
				float lean3 = max(dot(along3, side3), 0.12);
				vec3 edgeStep = -along3 * (dot(spotQ + flatStep - (c1 + c3) * 0.5, side3) / lean3);
				float edgeL = length(edgeStep);
				if (edgeL > 0.6) edgeStep *= 0.6 / edgeL;
				spotQ += flatStep + edgeStep * strut;
				if (pass_ == 0) foamCells(spotQ, foamT, uFoam.z, c1, c2, c3, id1);
			}
			h1 = genHash3(firstId + 7.0);
			dest = spotQ;
			dest += genBall(aIdx * 97.0) * uFoamQ.x * 0.09 * strut;
			foamGlow = strut;
			gGenShade *= mix(1.0, mix(0.3, 1.1, strut), foamK);
			gGenSize *= mix(1.0, mix(0.7, 1.15, strut), foamK);
		}
		pos += (uCen + (dest - 40.0) * cell - base) * foamK;
		float beatWave = pow(0.5 + 0.5 * sin(foamT * 2.4 + h1.y * 6.2831853), 8.0);
		genMark(uFoamP.w + foamInk, uFoamP.z * foamK, foamGlow * (0.18 + 0.7 * beatWave) * uFoamQ.y * foamK);
	}
	if (uOct.x > 0.001) {
		float octK = min(uOct.x, 1.0);
		float octT = uGenT.w + (t - uTime) * uOct.z;
		float side = max(uYR.y - uYR.x, 0.5) * 0.3;
		vec3 p = base - uCen + vec3(0.0013, 0.0021, uFlat * side * 0.5 + 0.0017);
		float a = hash11(aIdx * 17.9);
		float b = hash11(aIdx * 31.7 + 0.3);
		float d = hash11(aIdx * 53.1 + 0.7);
		vec3 placed = vec3(0.0);
		float grown = 1.0;
		float flash = 0.0;
		float depthK = 0.0;
		vec3 slide = vec3(0.0);
		for (int i = 0; i < 6; i++) {
			if (float(i) > uOct.y) break;
			vec3 id = floor(p / side);
			vec3 c = (id + 0.5) * side;
			vec3 h = genHash3(id + float(i) * 17.0);
			vec3 spot = boxPoint(p, c, side * 0.5 * (1.0 - uOctP.x), uOctP.y, a, b, d);
			float hop = sin(octT * (0.5 + h.x) + h.y * 6.2831853);
			vec3 way = h.z < 0.333 ? vec3(1.0, 0.0, 0.0) : h.z < 0.666 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
			slide += (way * hop * side * 0.42 + normalize(c + vec3(1e-4)) * side * 0.5 * (0.5 + 0.5 * hop)) * uOctP.z * grown;
			placed = mix(placed, spot, grown);
			depthK = mix(depthK, float(i), grown);
			float wave = 0.5 + 0.5 * sin(octT * (0.35 + 0.5 * h.y) + h.x * 6.2831853);
			float split = smoothstep(0.42, 0.58, wave + (uOct.w - 0.5) * 1.1 + uBeat * uOctQ.w * 0.35);
			flash = max(flash, split * (1.0 - split) * 4.0 * grown);
			grown *= split;
			if (grown < 0.002) break;
			side *= 0.5;
		}
		vec3 octPos = uCen + placed - vec3(0.0013, 0.0021, uFlat * max(uYR.y - uYR.x, 0.5) * 0.15 + 0.0017) + slide;
		pos += (octPos - base) * octK;
		float wire = a < uOctP.y ? 1.0 : 0.0;
		genMark(uOctQ.x + depthK / max(uOct.y, 1.0) * 0.95, uOctP.w * octK * mix(0.55, 1.0, wire), (wire * 0.28 + flash * 0.9) * uOctQ.y * octK);
		gGenShade *= mix(1.0, mix(uOctQ.z, 1.1, wire), octK);
		gGenSize *= mix(1.0, mix(0.85, 1.05, wire) + flash * 0.4, octK);
	}
	if (uFerro.x > 0.001) {
		float ferroK = min(uFerro.x, 1.0);
		float ferroT = uGenT.y + (t - uTime) * uFerro.w;
		float cell = max(uFerro.y, 0.04);
		vec3 nrm = uFlat > 0.5 ? vec3(0.0, 0.0, 1.0) : (dot(gNormal, gNormal) > 0.01 ? normalize(gNormal) : rad);
		vec3 toA = uFerroM.xyz - pos;
		vec3 toB = uFerroN.xyz - pos;
		float ra = max(uFerroM.w, 0.05);
		float rb = max(uFerroN.w, 0.05);
		float pullA = exp(-dot(toA, toA) / (ra * ra));
		float pullB = uFerroN.w > 0.001 ? exp(-dot(toB, toB) / (rb * rb)) : 0.0;
		float magnets = min(pullA + pullB, 1.15);
		float field = uFerroP.w > 0.5 ? magnets : 0.72 + 0.4 * snoise(base * 1.1 + vec3(0.0, ferroT * 0.5, 3.0));
		field = max(field, 0.0) * uFerro.x;
		vec3 q = pos / cell + vec3(0.0, ferroT * 0.12, 0.0) + 40.0;
		vec3 c1;
		vec3 c2;
		vec3 c3;
		vec3 id1;
		foamCells(q, ferroT * 0.8, uFerroP.x, c1, c2, c3, id1);
		vec3 dv = q - c1;
		float off = abs(dot(dv, nrm));
		vec3 flat3 = dv - nrm * dot(dv, nrm);
		float f1 = length(dv);
		float f2 = max(length(q - c2), 1e-3);
		float top = max(1.0 - off / f2, 0.25);
		float tip = clamp((1.0 - f1 / f2) / top, 0.0, 1.0);
		float hump = smoothstep(0.02, 0.55, field);
		float spike = pow(tip, mix(0.9, 2.6, uFerroP.y)) * hump;
		vec3 lean = normalize(nrm + (toA * pullA + toB * pullB) * 1.4 * step(0.5, uFerroP.w));
		float shiver = 1.0 + 0.12 * sin(t * 9.0 + id1.x * 5.0 + id1.y * 3.0) * uBeat;
		float tall = uFerro.z * (0.55 + 0.45 * genHash3(id1).x) * shiver;
		pos -= flat3 * cell * spike * mix(0.55, 0.93, uFerroP.y) * min(ferroK * 1.2, 1.0);
		pos += lean * (spike * tall * cell * 2.3 + hump * 0.05) * min(field, 1.2);
		vec3 slope = flat3 / max(length(flat3), 1e-3);
		gGenNormal = normalize(nrm * mix(1.0, 0.42, min(spike * 2.0, 1.0) * step(0.02, 1.0 - tip)) + slope * smoothstep(0.03, 0.4, tip) * (1.0 - smoothstep(0.9, 1.0, tip) * 0.6) * hump);
		gGenGloss = max(gGenGloss, uFerroP.z * ferroK);
		genMark(uFerroQ.x + spike * 0.9, uFerroQ.y * ferroK, pow(spike, 3.0) * uFerroQ.z * ferroK);
		gGenShade *= mix(1.0, 0.5 + 0.9 * spike, ferroK * 0.7);
		gGenSize *= mix(1.0, 1.15 - 0.45 * spike, ferroK);
	}
	if (uAttr.x > 0.001) {
		float kind = uAttr.y;
		float attrT = uGenT.x + (t - uTime) * uAttr.w;
		float draw = hash11(aIdx * 11.9 + 0.2);
		float join = clamp((min(uAttr.x, 1.0) * 1.15 - draw) / 0.15, 0.0, 1.0);
		if (join > 0.0) {
			vec4 space = attractorSpace(kind);
			vec3 local = (pos - uCen) / max(uAttrP.w, 0.2);
			float knotStep = 1.0 / max(uAttrP.x, 0.5);
			vec3 knot = (floor(local / knotStep) + 0.5) * knotStep;
			vec3 kh = genHash3(knot * 7.0);
			vec3 seed = mix(knot + (kh - 0.5) * knotStep, local, pow(1.0 - uAttrP.y, 3.0) * 0.5);
			vec3 q = vec3(seed.x, seed.z, seed.y) * space.w * 0.8 + space.xyz;
			float phase = fract(attrT * 0.085 + hash11(aIdx * 3.7));
			float bend = sin(attrT * 0.23 + kh.x * 0.6) * uAttrP.z;
			float dtA = phase * attractorSpan(kind) * uAttr.z / 44.0;
			vec3 v = vec3(0.0);
			for (int i = 0; i < 44; i++) {
				v = attractorFlow(q, kind, bend);
				vec3 half3 = q + v * dtA * 0.5;
				v = attractorFlow(half3, kind, bend);
				q = clamp(q + v * dtA, vec3(-70.0), vec3(70.0));
			}
			vec3 rel = (q - space.xyz) / space.w;
			float far = length(rel);
			if (far > 1.6) rel *= (1.6 + 0.25 * (1.0 - exp(1.6 - far))) / far;
			vec3 thread = uCen + vec3(rel.x, rel.z, rel.y) * uAttrP.w + genBall(aIdx * 57.0) * pow(hash11(aIdx * 29.0), 3.0) * 0.022;
			float leave = smoothstep(0.0, 0.12, phase) * join;
			float ends = smoothstep(0.0, 0.05, phase) * (1.0 - smoothstep(0.9, 1.0, phase));
			float pace = clamp(length(v) / (space.w * (kind < 0.5 ? 7.5 : kind < 1.5 ? 3.2 : kind < 2.5 ? 0.36 : kind < 3.5 ? 9.0 : 1.4)), 0.0, 1.0);
			float dash = pow(1.0 - abs(fract(phase * 5.0 - attrT * 0.35 + kh.y) * 2.0 - 1.0), 14.0);
			pos = mix(pos, thread, leave);
			genMark(uAttrQ.x + pace * 0.75 + phase * 0.35, uAttrQ.y * leave, (dash * 1.4 + pace * 0.15) * uAttrQ.z * leave);
			gGenSize *= mix(1.0, (0.3 + 0.7 * ends) * (0.42 + dash * 0.85), leave);
			gGenHot += dash * uAttrQ.z * 0.5 * leave;
			gGenHide = max(gGenHide, join * step(0.985, phase));
			gGenShade *= mix(1.0, ends, leave);
		}
	}
	if (uArc.x > 0.001) {
		float share = uArc.y * min(uArc.x, 1.0);
		float draw = hash11(aIdx * 71.3 + 0.4);
		float heat = 0.0;
		for (int i = 0; i < 12; i++) {
			if (float(i) >= uArcQ.w) break;
			vec4 sa = uArcA[i];
			if (sa.w < 0.01) continue;
			vec3 da = base - sa.xyz;
			vec3 db = base - uArcB[i].xyz;
			heat = max(heat, sa.w * (exp(-dot(da, da) * 90.0) + exp(-dot(db, db) * 90.0)));
		}
		if (draw < share) {
			int slot = int(floor(hash11(aIdx * 47.9 + 1.3) * uArcQ.w));
			vec4 sa = uArcA[slot];
			vec4 sb = uArcB[slot];
			if (sa.w > 0.01) {
				float v = hash11(aIdx * 5.3 + sb.w);
				float limb = hash11(aIdx * 8.9 + 1.0);
				float arcT = (uGenU.w + (t - uTime) * uArcQ.x) + sb.w * 3.0;
				vec3 spot = arcPath(v, sa.xyz, sb.xyz, sb.w, arcT);
				float strand = 1.0;
				if (limb < uArcP.y) {
					float which = floor(limb / max(uArcP.y, 1e-3) * 3.999);
					float root = 0.18 + 0.19 * which + 0.08 * hash11(sb.w + which);
					vec3 rootAt = arcPath(root, sa.xyz, sb.xyz, sb.w, arcT);
					vec3 way = normalize(genHash3(vec3(which, floor(sb.w * 91.0), 2.0)) - 0.5 + (rootAt - uCen) * 0.5);
					vec3 till = rootAt + way * distance(sa.xyz, sb.xyz) * (0.25 + 0.25 * hash11(which + sb.w * 7.0));
					spot = arcPath(v * v, rootAt, till, sb.w + which + 4.0, arcT) - (arcPath(0.0, rootAt, till, sb.w + which + 4.0, arcT) - rootAt);
					strand = 0.55 * (1.0 - v * 0.7);
				}
				float halo = pow(hash11(aIdx * 13.7), 9.0);
				spot += genBall(aIdx * 57.0) * (halo * 0.13 + 0.004) * uArcP.z;
				float live = smoothstep(0.0, 0.12, sa.w);
				pos = mix(pos, spot, live);
				float flick = 0.78 + 0.22 * sin(arcT * 35.0 + sb.w * 90.0);
				genMark(uArcP.w + 0.25 + v * 0.25, live * uArcQ.z, sa.w * strand * flick * (1.0 - halo * 0.7) * uArcQ.y * 2.4);
				gGenSize *= mix(1.0, (0.22 + 0.4 * strand) * (0.45 + 0.55 * sa.w), live);
				gGenHot += live * strand * flick * (1.0 - halo) * (0.35 + 0.65 * sa.w) * uArcQ.y;
			}
		} else {
			genMark(uArcP.w + 0.6, min(heat, 1.0) * uArcQ.z * 0.8, heat * uArcQ.y * 0.75);
			gGenSize *= 1.0 + heat * 0.35;
		}
	}
`;

export const generativeColor = `
	if (uGen.x > 0.001) {
		float genWrap = mod(gGenInk, 2.0);
		vec3 genTint = experimentPalette(genWrap > 1.0 ? 2.0 - genWrap : genWrap);
		vColor *= mix(1.0, gGenShade, maskV);
		float genLum = dot(vColor, vec3(0.3, 0.59, 0.11));
		vColor = mix(vColor, genTint * uBright * vis * (0.3 + 0.75 * min(genLum / max(uBright * vis, 0.05), 1.4)) * mix(1.0, gGenShade, 0.35), clamp(gGenMix, 0.0, 1.0) * maskV);
		vColor += (genTint * 0.85 + vec3(0.15)) * gGenGlow * maskV * uBright * vis;
		vColor = mix(vColor, (genTint * 0.35 + vec3(1.0)) * max(uBright, 0.6) * vis, clamp(gGenHot, 0.0, 0.92) * maskV);
		if (gGenGloss > 0.001 && dot(gGenNormal, gGenNormal) > 0.01) {
			vec3 wet = normalize(normalMatrix * gGenNormal);
			float face = clamp(dot(wet, vec3(-0.4534135, 0.6549305, 0.6045513)), 0.0, 1.0);
			float shine = pow(clamp(dot(wet, vec3(-0.2532, 0.3657, 0.8956)), 0.0, 1.0), 38.0);
			float back = pow(1.0 - clamp(abs(wet.z), 0.0, 1.0), 3.0);
			vColor *= mix(1.0, 0.16 + 0.95 * face, gGenGloss * maskV);
			vColor += (vec3(1.0) * shine * 1.25 + genTint * back * 0.55) * gGenGloss * maskV * uBright * vis;
		}
		experimentScale *= mix(1.0, max(gGenSize, 0.05), maskV);
	}
`;
