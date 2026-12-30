export const pointsComputeWGSL =  `
struct Frame {
	@size(16) uAdd: f32,
	uExperimentShapeInfo: vec4f,
	uExperimentSim: vec4f,
	uChemistry: vec4f,
	uHist: vec4f,
	uTsplit: vec4f,
	uTsplit2: vec4f,
	uMrel: vec4f,
	uMrel2: vec4f,
	uMrel3: vec4f,
	uLive: vec4f,
	uChemistryB: vec4f,
	uExperimentTint: vec4f,
	uImpossibleStyle: vec4f,
	uImpossibleMix: vec4f,
	uExperimentView: vec4f,
	uImpossible: vec4f,
	uRecursion: vec4f,
	uRecursionStyle: vec4f,
	uRecursionLook: vec4f,
	@size(16) uSolid: vec3f,
	@size(16) uAtt: f32,
	@size(16) uSize: f32,
	@size(16) uPR: f32,
	@size(16) uGlyph: vec3f,
	@size(16) uColorBy: f32,
	@size(16) uBright: f32,
	@size(16) uMaskShow: f32,
	@size(16) uP0: vec3f,
	@size(16) uP1: vec3f,
	@size(16) uP2: vec3f,
	@size(16) uSliceC: vec3f,
	@size(16) uMarkC: vec3f,
	uSplat: vec4f,
	@size(16) uPx: vec2f,
	@size(16) uTime: f32,
	@size(16) uTOff: f32,
	@size(16) uMorph: f32,
	uMorphS: vec4f,
	uMorphO: vec4f,
	uMorphD: vec4f,
	@size(16) uSettle: f32,
	@size(16) uBeat: f32,
	@size(16) uYR: vec2f,
	@size(16) uMouse: vec3f,
	@size(16) uMouseOn: f32,
	@size(16) uShade: f32,
	uCurlP: vec4f,
	uSpecP: vec4f,
	uWaveP: vec4f,
	uWaveSrc: vec4f,
	uPulseP: vec4f,
	uVoxelP: vec4f,
	uGlitchP: vec4f,
	uBlast: vec4f,
	uFlow: vec4f,
	uDisP: vec4f,
	uScope: vec4f,
	uScopeP: vec4f,
	uScopeQ: vec4f,
	@size(16) uScopeC: vec3f,
	uDepth: vec4f,
	uDepthP: vec4f,
	uDepthQ: vec4f,
	@size(16) uFlat: f32,
	uCurl: vec4f,
	uSpec: vec4f,
	uWave: vec4f,
	uTwist: vec4f,
	uPulse: vec4f,
	uVoxel: vec4f,
	uJitter: vec4f,
	uCursor: vec4f,
	uMask: vec4f,
	uMaskA: vec4f,
	uGlitch: vec4f,
	uContact: vec4f,
	uShockP: vec4f,
	uTrk: array<vec4f, 16>,
	uHand: array<vec4f, 12>,
	uGrav: vec4f,
	uSlice: vec4f,
	uSliceM: vec4f,
	uMark: vec4f,
	uGravT: vec4f,
	uPhysP: vec4f,
	@size(16) uAsm: f32,
	uDis: vec4f,
	@size(16) uDisT: f32,
	@size(16) uAnimN: f32,
	@size(16) uCen: vec3f,
	uDisQ: vec4f,
	uGravP: vec4f,
	uHandP: vec4f,
	uImp: array<vec4f, 32>,
	uShock: array<vec4f, 4>,
	uExp: vec4f,
	uExpP: vec4f,
	uGrow: vec4f,
	uGrowP: vec4f,
	@size(16) uGrowSeed: vec3f,
	uJel: array<vec4f, 3>,
	uJelO: array<vec4f, 3>,
	uJelP: vec4f,
	uPhysics: vec4f,
	@size(16) uCollapseTime: f32,
	uCrumble: vec4f,
	uCrumbleT: array<vec4f, 64>,
	uBrushHits: array<vec4f, 20>,
	uPaintP: vec4f,
	uBrushParam: vec4f,
	uLookP2: vec4f,
	uLookP3: vec4f,
	uLookP4: vec4f,
	uLookP5: vec4f,
	@size(16) uGlow: f32,
	uDof: vec4f,
	uHyp: vec4f,
	uHypP: vec4f,
	uCh: vec4f,
	uChA: vec4f,
	uGen: vec4f,
	uGenT: vec4f,
	uGenU: vec4f,
	uAttr: vec4f,
	uAttrP: vec4f,
	uAttrQ: vec4f,
	uFerro: vec4f,
	uFerroP: vec4f,
	uFerroQ: vec4f,
	uFerroM: vec4f,
	uFerroN: vec4f,
	uSlime: vec4f,
	uSlimeP: vec4f,
	uSlimeQ: vec4f,
	uSlimeG: vec4f,
	uSlimeD: vec4f,
	uOct: vec4f,
	uOctP: vec4f,
	uOctQ: vec4f,
	uFoam: vec4f,
	uFoamP: vec4f,
	uFoamQ: vec4f,
	uPeel: vec4f,
	uPeelP: vec4f,
	uPeelQ: vec4f,
	uRutt: vec4f,
	uRuttP: vec4f,
	uRuttQ: vec4f,
	uArc: vec4f,
	uArcP: vec4f,
	uArcQ: vec4f,
	uArcA: array<vec4f, 12>,
	uArcB: array<vec4f, 12>,
	uFr: vec4f,
	uFr2: vec4f,
	uFr3: vec4f,
	uFr4: vec4f,
	uFr5: vec4f,
	uHero: vec4f,
	uFr6: vec4f,
	uFr7: vec4f,
	uFr8: vec4f,
	uFr9: vec4f,
	uFrE: vec4f,
	uShoot: vec4f,
	uShootP: vec4f,
	uShootD: vec4f,
	uShootE: vec4f,
	uShootC: vec4f,
	uShootS: array<vec4f, 24>,
	uShootN: array<vec4f, 24>,
	uShootB: array<vec4f, 6>,
	uScr: vec4f,
	uScrP: vec4f,
	uScrD: vec4f,
	uScrQ: vec4f,
	@size(16) uScrMN: f32,
	uSlit: vec4f,
	uSlitP: vec4f,
	uSlitG: vec4f,
	uSort: vec4f,
	uSortP: vec4f,
	modelMatrix: mat4x4f,
	modelViewMatrix: mat4x4f,
	projectionMatrix: mat4x4f,
	viewMatrix: mat4x4f,
	normalMatrix: mat3x3f,
	@size(16) uRes: vec2f,
	@size(16) uExposure: f32,
	@size(16) uTone: f32,
	@size(16) uDens: f32,
	@size(16) uGhost: f32,
	@size(16) uShape: f32,
	uShd: vec4f,
	uShdL: vec4f,
	uShdP: vec4f,
	@size(16) uShdC: vec3f,
	uLink: vec4f,
	uLinkP: vec4f,
	@size(16) uLinkW: f32,
	@size(16) uScopeW: f32,
	@size(16) uScopeLB: f32,
}
@group(0) @binding(0) var<uniform> fr: Frame;

@group(0) @binding(1) var<storage, read> inP0: array<vec4f>;
@group(0) @binding(2) var<storage, read> inP1: array<vec4f>;
@group(0) @binding(3) var<storage, read> inP2: array<vec4f>;
@group(0) @binding(4) var<storage, read> inP3: array<vec4f>;
@group(0) @binding(9) var<storage, read_write> outA: array<vec4f>;
@group(0) @binding(10) var<storage, read_write> outB: array<vec4f>;
@group(0) @binding(11) var<storage, read_write> outC: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> outD: array<vec4f>;
@group(0) @binding(12) var specTex: texture_2d<f32>;
@group(0) @binding(13) var linSamp: sampler;
@group(0) @binding(14) var pieceTex: texture_2d<f32>;
@group(0) @binding(15) var frTex: texture_2d_array<f32>;
@group(0) @binding(16) var heroTex: texture_2d<f32>;
@group(0) @binding(17) var scrTex: texture_2d<f32>;
@group(0) @binding(18) var scrDep: texture_2d<f32>;
@group(0) @binding(19) var scrMTex: texture_2d<f32>;
@group(0) @binding(20) var slitTex: texture_2d_array<f32>;
@group(0) @binding(21) var sortTex: texture_2d<f32>;
@group(0) @binding(22) var experimentField: texture_2d<f32>;
@group(0) @binding(23) var experimentShapes: texture_2d<f32>;
@group(0) @binding(24) var splatTex: texture_2d<f32>;
@group(0) @binding(25) var slimeTex: texture_2d<f32>;

var<private> aOrigin: vec3f;
var<private> aTarget: vec3f;
var<private> aColor: vec3f;
var<private> aIdx: f32;
var<private> aSculpt: vec3f;
var<private> aNormal: vec3f;
var<private> aNormalB: vec3f;
var<private> aPaint: vec4f;
var<private> aColorB: vec3f;
var<private> aHide: f32;
var<private> aDepth: f32;
var<private> aPath: f32;
var<private> aVis: vec3f;
var<private> vColor: vec3f;
var<private> vD: f32;
var<private> vDk: f32;
var<private> vCoc: f32;
var<private> vGl: f32;
var<private> vSp: vec4f;
var<private> gl_Position: vec4f;
var<private> gl_PointSize: f32;

fn glsl_mod_f(x: f32, y: f32) -> f32 { return x - y * floor(x / y); }

var<private> gGl: f32 = 0.0;
var<private> gCh: f32 = -1.0;
var<private> gDrop: f32 = 0.0;
var<private> gGrow: f32 = 1.0;
var<private> gGrowE: f32 = 0.0;
var<private> gBurst: f32 = 0.0;
var<private> gScopeG: f32 = 0.0;
var<private> gScopeT: f32 = 0.0;
var<private> gScopeD: f32 = 0.0;
var<private> gDepth: f32 = 0.5;
var<private> gMorphLT: f32 = 1.0;
var<private> gCrumbleLive: f32 = 0.0;
var<private> gCrumbleFade: f32 = 0.0;
var<private> gCrumblePos: vec3f = vec3f(0.0);
var<private> gDisK: f32 = 0.0;
var<private> gDepthG: f32 = 0.0;
var<private> gNormal: vec3f = vec3f(0.0);
var<private> gLum: f32 = 0.5;
var<private> gHypW: f32 = 0.0;
var<private> gHypF: f32 = 0.0;
var<private> gChN: f32 = 0.0;
var<private> gGenInk: f32 = 0.0;
var<private> gGenMix: f32 = 0.0;
var<private> gGenGlow: f32 = 0.0;
var<private> gGenShade: f32 = 1.0;
var<private> gGenSize: f32 = 1.0;
var<private> gGenHide: f32 = 0.0;
var<private> gGenGloss: f32 = 0.0;
var<private> gGenHot: f32 = 0.0;
var<private> gGenNormal: vec3f = vec3f(0.0);

fn mod289_vec3(x_in: vec3f) -> vec3f {
	var x: vec3f = x_in;
	return (x - (floor((x * ((1.0 / 289.0)))) * 289.0));
}

fn mod289_vec4(x_in: vec4f) -> vec4f {
	var x: vec4f = x_in;
	return (x - (floor((x * ((1.0 / 289.0)))) * 289.0));
}

fn permute(x_in: vec4f) -> vec4f {
	var x: vec4f = x_in;
	return mod289_vec4((((((x * 34.0)) + 1.0)) * x));
}

fn taylorInvSqrt(r_in: vec4f) -> vec4f {
	var r: vec4f = r_in;
	return (1.79284291400159 - (0.85373472095314 * r));
}

fn snoise(v_in: vec3f) -> f32 {
	var v: vec3f = v_in;
	const C: vec2f = vec2f((1.0 / 6.0), (1.0 / 3.0));
	const D: vec4f = vec4f(0.0, 0.5, 1.0, 2.0);
	var i: vec3f = floor((v + dot(v, C.yyy)));
	var x0: vec3f = ((v - i) + dot(i, C.xxx));
	var g: vec3f = step(x0.yzx, x0.xyz);
	var l: vec3f = (1.0 - g);
	var i1: vec3f = min(g.xyz, l.zxy);
	var i2: vec3f = max(g.xyz, l.zxy);
	var x1: vec3f = ((x0 - i1) + C.xxx);
	var x2: vec3f = ((x0 - i2) + C.yyy);
	var x3: vec3f = (x0 - D.yyy);
	i = mod289_vec3(i);
	var p: vec4f = permute(((permute(((permute((i.z + vec4f(0.0, i1.z, i2.z, 1.0))) + i.y) + vec4f(0.0, i1.y, i2.y, 1.0))) + i.x) + vec4f(0.0, i1.x, i2.x, 1.0)));
	var n_: f32 = 0.142857142857;
	var ns: vec3f = ((n_ * D.wyz) - D.xzx);
	var j: vec4f = (p - (49.0 * floor(((p * ns.z) * ns.z))));
	var x_: vec4f = floor((j * ns.z));
	var y_: vec4f = floor((j - (7.0 * x_)));
	var x: vec4f = ((x_ * ns.x) + ns.yyyy);
	var y: vec4f = ((y_ * ns.x) + ns.yyyy);
	var h: vec4f = ((1.0 - abs(x)) - abs(y));
	var b0: vec4f = vec4f(x.xy, y.xy);
	var b1: vec4f = vec4f(x.zw, y.zw);
	var s0: vec4f = ((floor(b0) * 2.0) + 1.0);
	var s1: vec4f = ((floor(b1) * 2.0) + 1.0);
	var sh: vec4f = -step(h, vec4f(0.0));
	var a0: vec4f = (b0.xzyw + (s0.xzyw * sh.xxyy));
	var a1: vec4f = (b1.xzyw + (s1.xzyw * sh.zzww));
	var p0: vec3f = vec3f(a0.xy, h.x);
	var p1: vec3f = vec3f(a0.zw, h.y);
	var p2: vec3f = vec3f(a1.xy, h.z);
	var p3: vec3f = vec3f(a1.zw, h.w);
	var norm: vec4f = taylorInvSqrt(vec4f(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
	p0 *= vec3f(norm.x);
	p1 *= vec3f(norm.y);
	p2 *= vec3f(norm.z);
	p3 *= vec3f(norm.w);
	var m: vec4f = max((0.6 - vec4f(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3))), vec4f(0.0));
	m = (m * m);
	return (42.0 * dot((m * m), vec4f(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3))));
}

fn curlNoise(v_in: vec3f) -> vec3f {
	var v: vec3f = v_in;
	const C: vec2f = vec2f((1.0 / 6.0), (1.0 / 3.0));
	const D: vec4f = vec4f(0.0, 0.5, 1.0, 2.0);
	var i: vec3f = floor((v + dot(v, C.yyy)));
	var x0: vec3f = ((v - i) + dot(i, C.xxx));
	var g: vec3f = step(x0.yzx, x0.xyz);
	var l: vec3f = (1.0 - g);
	var i1: vec3f = min(g.xyz, l.zxy);
	var i2: vec3f = max(g.xyz, l.zxy);
	var x1: vec3f = ((x0 - i1) + C.xxx);
	var x2: vec3f = ((x0 - i2) + C.yyy);
	var x3: vec3f = (x0 - D.yyy);
	i = mod289_vec3(i);
	var p: vec4f = permute(((permute(((permute((i.z + vec4f(0.0, i1.z, i2.z, 1.0))) + i.y) + vec4f(0.0, i1.y, i2.y, 1.0))) + i.x) + vec4f(0.0, i1.x, i2.x, 1.0)));
	var n_: f32 = 0.142857142857;
	var ns: vec3f = ((n_ * D.wyz) - D.xzx);
	var j: vec4f = (p - (49.0 * floor(((p * ns.z) * ns.z))));
	var x_: vec4f = floor((j * ns.z));
	var y_: vec4f = floor((j - (7.0 * x_)));
	var x: vec4f = ((x_ * ns.x) + ns.yyyy);
	var y: vec4f = ((y_ * ns.x) + ns.yyyy);
	var h: vec4f = ((1.0 - abs(x)) - abs(y));
	var b0: vec4f = vec4f(x.xy, y.xy);
	var b1: vec4f = vec4f(x.zw, y.zw);
	var s0: vec4f = ((floor(b0) * 2.0) + 1.0);
	var s1: vec4f = ((floor(b1) * 2.0) + 1.0);
	var sh: vec4f = -step(h, vec4f(0.0));
	var a0: vec4f = (b0.xzyw + (s0.xzyw * sh.xxyy));
	var a1: vec4f = (b1.xzyw + (s1.xzyw * sh.zzww));
	var p0: vec3f = vec3f(a0.xy, h.x);
	var p1: vec3f = vec3f(a0.zw, h.y);
	var p2: vec3f = vec3f(a1.xy, h.z);
	var p3: vec3f = vec3f(a1.zw, h.w);
	var norm: vec4f = taylorInvSqrt(vec4f(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
	p0 *= vec3f(norm.x);
	p1 *= vec3f(norm.y);
	p2 *= vec3f(norm.z);
	p3 *= vec3f(norm.w);
	var m: vec4f = max((0.6 - vec4f(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3))), vec4f(0.0));
	var m2: vec4f = (m * m);
	var m3: vec4f = (m2 * m);
	var m4: vec4f = (m2 * m2);
	var px: vec4f = vec4f(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3));
	var gr: vec3f = (((((m4.x * p0) + (m4.y * p1)) + (m4.z * p2)) + (m4.w * p3)) - (8.0 * ((((((m3.x * px.x) * x0) + ((m3.y * px.y) * x1)) + ((m3.z * px.z) * x2)) + ((m3.w * px.w) * x3)))));
	return normalize((vec3f((gr.z - gr.y), (gr.x - gr.z), (gr.y - gr.x)) + vec3f(1e-5)));
}

fn hash11(p_in: f32) -> f32 {
	var p: f32 = p_in;
	return fract((sin((p * 127.1)) * 43758.5453));
}

fn hit2(b_in: bool) -> f32 {
	var b: bool = b_in;
	return select(0.0, 1.0, b);
}

fn genHash3(p_in: vec3f) -> vec3f {
	var p: vec3f = p_in;
	return fract((sin(vec3f(dot(p, vec3f(127.1, 311.7, 74.7)), dot(p, vec3f(269.5, 183.3, 246.1)), dot(p, vec3f(113.5, 271.9, 124.6)))) * 43758.5453));
}

fn genBall(seed_in: f32) -> vec3f {
	var seed: f32 = seed_in;
	var z: f32 = ((hash11(((seed * 1.31) + 0.7)) * 2.0) - 1.0);
	var a: f32 = (hash11(((seed * 2.17) + 3.9)) * 6.2831853);
	var r: f32 = sqrt(max(0.0, (1.0 - (z * z))));
	return vec3f((r * cos(a)), z, (r * sin(a)));
}

fn genMark(ink_in: f32, cover_in: f32, glow_in: f32) {
	var ink: f32 = ink_in;
	var cover: f32 = cover_in;
	var glow: f32 = glow_in;
	if ((cover >= gGenMix)) {
		gGenInk = ink;
	}
	gGenMix = max(gGenMix, cover);
	gGenGlow += glow;
}

fn attractorFlow(q_in: vec3f, kind_in: f32, bend_in: f32) -> vec3f {
	var q: vec3f = q_in;
	var kind: f32 = kind_in;
	var bend: f32 = bend_in;
	if ((kind < 0.5)) {
		return vec3f((10.0 * ((q.y - q.x))), ((q.x * (((28.0 + (bend * 9.0)) - q.z))) - q.y), ((q.x * q.y) - (2.6667 * q.z)));
	}
	if ((kind < 1.5)) {
		var lift: f32 = (q.z - 0.7);
		var turn: f32 = (3.5 + (bend * 0.9));
		return vec3f(((lift * q.x) - (turn * q.y)), ((turn * q.x) + (lift * q.y)), ((((0.6 + (0.95 * q.z)) - (((q.z * q.z) * q.z) * 0.3333)) - ((((q.x * q.x) + (q.y * q.y))) * ((1.0 + (0.25 * q.z))))) + ((((0.1 * q.z) * q.x) * q.x) * q.x)));
	}
	if ((kind < 2.5)) {
		var damp: f32 = (0.19 + (bend * 0.03));
		return vec3f((sin(q.y) - (damp * q.x)), (sin(q.z) - (damp * q.y)), (sin(q.x) - (damp * q.z)));
	}
	if ((kind < 3.5)) {
		var damp: f32 = (1.6 + (bend * 0.22));
		return vec3f(((((-damp * q.x) - (4.0 * q.y)) - (4.0 * q.z)) - (q.y * q.y)), ((((-damp * q.y) - (4.0 * q.z)) - (4.0 * q.x)) - (q.z * q.z)), ((((-damp * q.z) - (4.0 * q.x)) - (4.0 * q.y)) - (q.x * q.x)));
	}
	return vec3f((-q.y - q.z), (q.x + (((0.2 + (bend * 0.05))) * q.y)), (0.2 + (q.z * ((q.x - 5.7)))));
}

fn attractorSpace(kind_in: f32) -> vec4f {
	var kind: f32 = kind_in;
	if ((kind < 0.5)) {
		return vec4f(0.0, 0.0, 25.0, 21.0);
	}
	if ((kind < 1.5)) {
		return vec4f(0.0, 0.0, 0.7, 1.35);
	}
	if ((kind < 2.5)) {
		return vec4f(0.0, 0.0, 0.0, 3.3);
	}
	if ((kind < 3.5)) {
		return vec4f(-2.6, -2.6, -2.6, 7.2);
	}
	return vec4f(0.0, 0.0, 6.0, 10.0);
}

fn attractorSpan(kind_in: f32) -> f32 {
	var kind: f32 = kind_in;
	return select(select(select(select(11.0, 1.9, (kind < 3.5)), 17.0, (kind < 2.5)), 5.2, (kind < 1.5)), 1.5, (kind < 0.5));
}

fn foamCells(q_in: vec3f, t_in: f32, disorder_in: f32, c1: ptr<function, vec3f>, c2: ptr<function, vec3f>, c3: ptr<function, vec3f>, id1: ptr<function, vec3f>) {
	var q: vec3f = q_in;
	var t: f32 = t_in;
	var disorder: f32 = disorder_in;
	var cell: vec3f = floor(q);
	var d1: f32 = 1e5;
	var d2: f32 = 1e5;
	var d3: f32 = 1e5;
	(*c1) = vec3f(0.0);
	(*c2) = vec3f(0.0);
	(*c3) = vec3f(0.0);
	(*id1) = vec3f(0.0);
	for (var k: i32 = -1; (k <= 1); k++) {
		for (var j: i32 = -1; (j <= 1); j++) {
			for (var i: i32 = -1; (i <= 1); i++) {
				var id_: vec3f = (cell + vec3f(f32(i), f32(j), f32(k)));
				var h: vec3f = genHash3(id_);
				var c: vec3f = (((id_ + 0.5) + ((((h - 0.5)) * disorder) * 0.7)) + ((0.17 * disorder) * sin((vec3f(t, (t * 0.83), (t * 1.13)) + (h * 6.2831853)))));
				var r: vec3f = (c - q);
				var d: f32 = dot(r, r);
				if ((d < d1)) {
					d3 = d2;
					(*c3) = (*c2);
					d2 = d1;
					(*c2) = (*c1);
					d1 = d;
					(*c1) = c;
					(*id1) = id_;
				} else if ((d < d2)) {
					d3 = d2;
					(*c3) = (*c2);
					d2 = d;
					(*c2) = c;
				} else if ((d < d3)) {
					d3 = d;
					(*c3) = c;
				}
			}
		}
	}
}

fn slimeCell(c_in: vec3f) -> f32 {
	var c: vec3f = c_in;
	var p: vec3f = clamp(c, vec3f(0.0), (fr.uSlimeD.xyz - 1.0));
	var id_: f32 = (p.x + (fr.uSlimeD.x * ((p.y + (fr.uSlimeD.y * p.z)))));
	var texelId: f32 = floor((id_ * 0.25));
	var v: vec4f = textureLoad(slimeTex, vec2i(i32(glsl_mod_f(texelId, fr.uSlimeD.w)), i32(floor((texelId / fr.uSlimeD.w)))), 0);
	var lane: f32 = (id_ - (texelId * 4.0));
	return select(select(select(v.w, v.z, (lane < 2.5)), v.y, (lane < 1.5)), v.x, (lane < 0.5));
}

fn slimeTrail(p_in: vec3f) -> vec2f {
	var p: vec3f = p_in;
	var g: vec3f = (((p - fr.uSlimeG.xyz)) * fr.uSlimeG.w);
	var b: vec3f = floor(g);
	var f: vec3f = (g - b);
	var total: f32 = 0.0;
	var weight: f32 = 0.0;
	for (var i: i32 = 0; (i < 8); i++) {
		var o: vec3f = vec3f(glsl_mod_f(f32(i), 2.0), glsl_mod_f(floor((f32(i) * 0.5)), 2.0), floor((f32(i) * 0.25)));
		var w3: vec3f = mix((1.0 - f), f, o);
		var v: f32 = slimeCell((b + o));
		if ((v < -0.5)) {
			continue;
		}
		var w: f32 = ((w3.x * w3.y) * w3.z);
		total += (v * w);
		weight += w;
	}
	return vec2f((total / max(weight, 1e-3)), weight);
}

fn boxPoint(p_in: vec3f, c_in: vec3f, halfSide_in: f32, share_in: f32, a_in: f32, b_in: f32, d_in: f32) -> vec3f {
	var p: vec3f = p_in;
	var c: vec3f = c_in;
	var halfSide: f32 = halfSide_in;
	var share: f32 = share_in;
	var a: f32 = a_in;
	var b: f32 = b_in;
	var d: f32 = d_in;
	if ((a < share)) {
		var side: f32 = floor((b * 11.999));
		var axis: f32 = floor((side * 0.25));
		var s1: f32 = ((glsl_mod_f(side, 2.0) * 2.0) - 1.0);
		var s2: f32 = ((glsl_mod_f(floor((side * 0.5)), 2.0) * 2.0) - 1.0);
		var along: f32 = ((d * 2.0) - 1.0);
		var e: vec3f = select(select(vec3f(s1, s2, along), vec3f(s1, along, s2), (axis < 1.5)), vec3f(along, s1, s2), (axis < 0.5));
		return (c + (e * halfSide));
	}
	return (c + clamp((p - c), vec3f(-halfSide), vec3f(halfSide)));
}

fn arcPath(v_in: f32, a_in: vec3f, b_in: vec3f, seed_in: f32, t_in: f32) -> vec3f {
	var v: f32 = v_in;
	var a: vec3f = a_in;
	var b: vec3f = b_in;
	var seed: f32 = seed_in;
	var t: f32 = t_in;
	var ab: vec3f = (b - a);
	var span: f32 = length(ab);
	var mid: vec3f = ((((a + b)) * 0.5) - fr.uCen);
	var lift: vec3f = (mid / max(length(mid), 0.05));
	var env: f32 = pow(max(sin((v * 3.1415926535)), 0.0), 0.6);
	var rough: f32 = (fr.uArc.z * ((0.25 + (0.75 * min(span, 1.5)))));
	var n1: f32 = (seed * 13.7);
	var wide: vec3f = vec3f(snoise(vec3f((v * 2.6), n1, (t * 0.7))), snoise(vec3f(((v * 2.6) + 17.0), n1, (t * 0.7))), snoise(vec3f(((v * 2.6) + 31.0), n1, (t * 0.7))));
	var mids: vec3f = vec3f(snoise(vec3f((v * 9.0), (n1 + 5.0), (t * 1.6))), snoise(vec3f(((v * 9.0) + 23.0), (n1 + 5.0), (t * 1.6))), snoise(vec3f(((v * 9.0) + 47.0), (n1 + 5.0), (t * 1.6))));
	var fine: vec3f = vec3f(snoise(vec3f((v * 31.0), (n1 + 9.0), (t * 2.8))), snoise(vec3f(((v * 31.0) + 11.0), (n1 + 9.0), (t * 2.8))), snoise(vec3f(((v * 31.0) + 29.0), (n1 + 9.0), (t * 2.8))));
	return (((a + (ab * v)) + (((lift * sin((v * 3.1415926535))) * span) * fr.uArcP.x)) + ((((((wide * 0.17) + (mids * 0.06)) + (fine * 0.018))) * rough) * env));
}

fn contactAt(c_in: vec3f, st_in: f32, base_in: vec3f, rad_in: vec3f, pos: ptr<function, vec3f>) {
	var c: vec3f = c_in;
	var st: f32 = st_in;
	var base: vec3f = base_in;
	var rad: vec3f = rad_in;
	var dd: vec3f = (base - c);
	var r: f32 = fr.uContact.y;
	var d2: f32 = dot(dd, dd);
	if (((d2 >= (r * r)) || (st < 0.001))) {
		return;
	}
	var f: f32 = (1.0 - (sqrt(d2) / r));
	f = ((f * f) * ((3.0 - (2.0 * f))));
	var k: f32 = ((f * st) * fr.uContact.x);
	if ((fr.uContact.z < 0.5)) {
		(*pos) += ((rad * k) * 0.4);
	} else if ((fr.uContact.z < 1.5)) {
		var ax: vec3f = normalize((c + vec3f(1e-4)));
		var a: f32 = (k * 2.4);
		var q: vec3f = ((*pos) - c);
		(*pos) = (((c + (q * cos(a))) + (cross(ax, q) * sin(a))) + ((ax * dot(ax, q)) * ((1.0 - cos(a)))));
	} else if ((fr.uContact.z < 2.5)) {
		(*pos) -= ((normalize((dd + vec3f(1e-4))) * k) * 0.3);
	} else if ((fr.uContact.z < 3.5)) {
		(*pos) += ((normalize((dd + vec3f(1e-4))) * k) * 0.3);
	} else if ((fr.uContact.z < 4.5)) {
		(*pos) += (((rad * sin(((length(dd) * 20.0) - (fr.uTime * 6.0)))) * k) * 0.14);
	} else if ((fr.uContact.z < 5.5)) {
		var hh: f32 = fract((sin(dot(base.xz, vec2f(12.9898, 78.233))) * 43758.5453));
		(*pos).y -= (((k * k) * 0.55) * ((0.6 + (0.8 * hh))));
		{ let _sw0 = ((*pos).xz + vec2f(((((hh - 0.5)) * k) * 0.06))); (*pos) = vec3f(_sw0.x, (*pos).y, _sw0.y); }
	} else if ((fr.uContact.z < 6.5)) {
		(*pos) += ((curlNoise(((base * 3.0) + (fr.uTime * 0.8))) * k) * 0.45);
	}
}

fn contactK(b_in: vec3f) -> f32 {
	var b: vec3f = b_in;
	var m: f32 = 0.0;
	var r: f32 = (fr.uContact.y * ((1.0 + (0.12 * sin((fr.uTime * 4.0))))));
	for (var i: i32 = 0; (i < 16); i++) {
		if ((f32(i) >= fr.uContact.w)) {
			break;
		}
		var d: f32 = distance(b, fr.uTrk[i].xyz);
		if ((d < r)) {
			m = max(m, (((1.0 - (d / r))) * fr.uTrk[i].w));
		}
	}
	for (var i: i32 = 0; (i < 32); i++) {
		if ((f32(i) >= fr.uShockP.z)) {
			break;
		}
		var d: f32 = distance(b, fr.uImp[i].xyz);
		if ((d < r)) {
			m = max(m, (((1.0 - (d / r))) * fr.uImp[i].w));
		}
	}
	return clamp((m * fr.uContact.x), 0.0, 1.0);
}

fn markK(b_in: vec3f) -> f32 {
	var b: vec3f = b_in;
	if (((fr.uMark.x < 0.5) || (fr.uContact.w < 0.5))) {
		return 0.0;
	}
	var m: f32 = 0.0;
	for (var i: i32 = 0; (i < 16); i++) {
		if ((f32(i) >= fr.uContact.w)) {
			break;
		}
		var d: f32 = distance(b, fr.uTrk[i].xyz);
		if ((d < fr.uMark.y)) {
			m = max(m, (1.0 - (d / fr.uMark.y)));
		}
	}
	return (((m * m) * ((3.0 - (2.0 * m)))) * fr.uMark.z);
}

fn hueRot(c_in: vec3f, a_in: f32) -> vec3f {
	var c: vec3f = c_in;
	var a: f32 = a_in;
	var k: vec3f = vec3f(0.57735);
	return (((c * cos(a)) + (cross(k, c) * sin(a))) + ((k * dot(k, c)) * ((1.0 - cos(a)))));
}

fn sliceK(b_in: vec3f) -> f32 {
	var b: vec3f = b_in;
	if ((fr.uSlice.x < 0.001)) {
		return 0.0;
	}
	var axCode: f32 = glsl_mod_f(fr.uSlice.w, 10.0);
	var nLines: f32 = max(1.0, floor((fr.uSlice.w / 10.0)));
	var c: f32 = select((select((select((((b.x + b.y)) * 0.707), b.z, (axCode < 2.5))), b.x, (axCode < 1.5))), b.y, (axCode < 0.5));
	var v: f32 = clamp((((c + 1.2)) / 2.4), 0.0, 1.0);
	var coord: f32 = glsl_mod_f(((v * nLines) - (fr.uSlice.y * nLines)), 1.0);
	return (((1.0 - smoothstep((fr.uSlice.z * 0.4), fr.uSlice.z, abs((coord - 0.5))))) * fr.uSlice.x);
}

fn disK(b_in: vec3f, idx_in: f32) -> f32 {
	var b: vec3f = b_in;
	var idx: f32 = idx_in;
	if ((fr.uDis.x < 0.001)) {
		return 0.0;
	}
	var st: f32 = fr.uDisP.x;
	var y01: f32 = clamp((((b.y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0);
	if (((st > 2.5) && (st < 3.5))) {
		y01 = (floor(((y01 * 12.0) + 0.001)) / 12.0);
	}
	var h: f32 = select(hash11((idx * 37.3)), hash11((floor((idx * 1800.0)) * 0.731)), (((st > 3.5) && (st < 4.5))));
	var jit: f32 = select(select(select(select(select(select(select(0.1, 0.12, (st < 6.5)), 0.18, (st < 5.5)), 0.3, (st < 4.5)), 0.0, (st < 3.5)), 0.03, (st < 2.5)), 0.28, (st < 1.5)), 0.16, (st < 0.5));
	var m: f32 = fr.uDis.y;
	var still: bool = (fr.uAnimN < 0.5);
	var ord: f32;
	if ((m < 0.5)) {
		ord = (1.0 - y01);
	} else if ((m < 1.5)) {
		ord = select(hash11((idx * 13.7)), ((snoise((b * 1.7)) * 0.5) + 0.5), still);
	} else if ((m < 2.5)) {
		ord = y01;
	} else if ((m < 3.5)) {
		ord = select(y01, clamp(((((b.x - fr.uCen.x)) * 0.3) + 0.5), 0.0, 1.0), still);
	} else {
		var r01: f32 = clamp((length((b - fr.uCen)) / max((((fr.uYR.y - fr.uYR.x)) * 0.6), 0.3)), 0.0, 1.0);
		ord = select((1.0 - r01), r01, (m < 4.5));
	}
	ord = ((ord * ((1.0 - jit))) + (h * jit));
	var w: f32 = max(fr.uDisQ.x, 0.06);
	if (((st > 1.5) && (st < 2.5))) {
		w *= 0.45;
	}
	return clamp(((((fr.uDis.x * ((1.0 + w))) - ord)) / w), 0.0, 1.0);
}

fn growK(b_in: vec3f, idx_in: f32) -> f32 {
	var b: vec3f = b_in;
	var idx: f32 = idx_in;
	var S: f32 = max((fr.uYR.y - fr.uYR.x), 0.5);
	var y01: f32 = clamp((((b.y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0);
	var d: f32;
	if ((fr.uGrow.y < 0.5)) {
		d = ((y01 * 0.8) + (clamp((length((b.xz - fr.uCen.xz)) / S), 0.0, 1.0) * 0.2));
	} else if ((fr.uGrow.y < 1.5)) {
		d = clamp((distance(b, fr.uGrowSeed) / ((S * 1.5))), 0.0, 1.0);
	} else {
		d = clamp((length((b - fr.uCen)) / ((S * 0.7))), 0.0, 1.0);
	}
	var nz: f32 = select(hash11((floor((idx * 700.0)) * 0.37)), ((snoise(((b * 3.0) + 7.0)) * 0.5) + 0.5), (fr.uAnimN < 0.5));
	d = clamp(((d + ((((nz - 0.5)) * 0.45) * fr.uGrow.z)) + (((hash11((idx * 9.1)) - 0.5)) * 0.03)), 0.0, 1.0);
	var w: f32 = max(fr.uGrow.w, 0.04);
	return clamp(((((fr.uGrow.x * ((1.0 + w))) - d)) / w), 0.0, 1.0);
}

fn morphLocal(A_in: vec3f, B_in: vec3f, idx_in: f32) -> f32 {
	var A: vec3f = A_in;
	var B: vec3f = B_in;
	var idx: f32 = idx_in;
	var h: f32 = hash11((idx * 3.17));
	var msty: i32 = i32((fr.uMorphS.x + 0.5));
	if ((msty == 15)) {
		var p: vec3f = ((((A + B)) * 0.5) - fr.uCen);
		var freq: f32 = (4.0 + (fr.uMorphS.z * 4.0));
		var band: f32 = ((sin(((((p.x + (p.z * 0.47))) * freq) + sin((p.y * 4.0)))) * 0.56) + (sin((((p.y - (p.z * 0.38))) * ((freq * 0.78)))) * 0.44));
		var edge: f32 = (0.5 + (band * 0.40));
		return smoothstep((edge - 0.034), (edge + 0.034), fr.uMorph);
	}
	if ((msty == 8)) {
		h = hash11(dot(floor((((A - fr.uCen)) * 5.0)), vec3f(17.13, 31.71, 57.29)));
	}
	if ((msty == 13)) {
		h = hash11(dot(floor((((A - fr.uCen)) * 3.0)), vec3f(12.9, 78.2, 37.7)));
	}
	var ord: f32 = h;
	var so: i32 = i32((fr.uMorphO.x + 0.5));
	var yN: f32 = clamp((((A.y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0);
	if ((so == 1)) {
		ord = ((yN * 0.85) + (h * 0.15));
	} else if ((so == 2)) {
		ord = ((((1.0 - yN)) * 0.85) + (h * 0.15));
	} else if ((so == 3)) {
		ord = ((clamp((length(A) / 1.4), 0.0, 1.0) * 0.85) + (h * 0.15));
	} else if ((so == 4)) {
		ord = ((clamp((((A.x + 1.2)) / 2.4), 0.0, 1.0) * 0.85) + (h * 0.15));
	} else if ((so == 5)) {
		ord = ((((1.0 - gDepth)) * 0.85) + (h * 0.15));
	} else if ((so == 6)) {
		ord = ((gDepth * 0.85) + (h * 0.15));
	}
	if ((msty == 10)) {
		ord = ((((1.0 - gDepth)) * 0.8) + (h * 0.2));
	}
	if ((msty == 11)) {
		ord = ((clamp((((B.y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0) * 0.92) + (h * 0.08));
	}
	var sg: f32 = fr.uMorphS.z;
	return clamp(((fr.uMorph * ((1.0 + sg))) - (ord * sg)), 0.0, 1.0);
}

fn morphEase(x_in: f32) -> f32 {
	var x: f32 = x_in;
	var e: i32 = i32((fr.uMorphO.y + 0.5));
	if ((e == 1)) {
		return (((x * x) * x) * (((x * (((x * 6.0) - 15.0))) + 10.0)));
	}
	if ((e == 2)) {
		var c1: f32 = 1.70158;
		var y: f32 = (x - 1.0);
		return ((1.0 + (((((c1 + 1.0)) * y) * y) * y)) + ((c1 * y) * y));
	}
	return ((x * x) * ((3.0 - (2.0 * x))));
}

fn frDec(a_in: f32) -> f32 {
	var a: f32 = a_in;
	if ((fr.uFr8.x < 0.5)) {
		return a;
	}
	return (glsl_mod_f(floor(((a * 255.0) + 0.5)), 128.0) / 127.0);
}

fn frPlace(lay_in: f32, k_in: f32, n_in: f32, u_in: f32, v_in: f32, nrm: ptr<function, vec3f>) -> vec3f {
	var lay: f32 = lay_in;
	var k: f32 = k_in;
	var n: f32 = n_in;
	var u: f32 = u_in;
	var v: f32 = v_in;
	var t: f32 = select(0.5, (k / ((n - 1.0))), (n > 1.0));
	var W: f32 = fr.uFr2.z;
	var H: f32 = fr.uFr2.w;
	var depth: f32 = fr.uFr3.x;
	(*nrm) = vec3f(0.0, 0.0, 1.0);
	if (((lay > 0.5) && (lay < 1.5))) {
		var gx: f32 = ceil(sqrt((n * ((W / H)))));
		var gy: f32 = ceil((n / gx));
		var s: f32 = min((2.4 / ((gx * W))), (2.4 / ((gy * H))));
		var cx: f32 = glsl_mod_f(k, gx);
		var cy: f32 = floor((k / gx));
		return vec3f(((((((cx - (((gx - 1.0)) * 0.5))) * W) * s) * 1.04) + ((u * W) * s)), (((((((((gy - 1.0)) * 0.5) - cy)) * H) * s) * 1.04) + ((v * H) * s)), 0.0);
	}
	var ad: f32 = (k - fr.uFr4.x);
	if ((lay > 4.5)) {
		var R: f32 = 2.4;
		var sc: f32 = mix(1.0, 0.7, min(abs(ad), 1.0));
		var da: f32 = min(((W * 0.6) / R), (2.2 / max(1.0, (((n - 1.0)) * 0.5))));
		var a: f32 = (sign(ad) * (((min(abs(ad), 1.0) * (((W * 0.86) / R))) + (max((abs(ad) - 1.0), 0.0) * da))));
		(*nrm) = vec3f(sin(a), 0.0, cos(a));
		return ((vec3f((R * sin(a)), 0.0, ((R * cos(a)) - R)) + (((vec3f(cos(a), 0.0, -sin(a)) * u) * W) * sc)) + vec3f(0.0, ((v * H) * sc), 0.0));
	}
	if ((lay > 3.5)) {
		var age: f32 = max(0.0, -ad);
		return vec3f(((u * W) + (fr.uFr8.y * age)), ((v * H) + (fr.uFr8.z * age)), (-fr.uFr9.z * age));
	}
	if (((lay > 1.5) && (lay < 2.5))) {
		var sc: f32 = 0.5;
		var aa: f32 = abs(ad);
		var c1: f32 = ((W * 0.54) + ((W * sc) * 0.53));
		var c: f32 = select((c1 + (((((aa - 1.0)) * W) * sc) * 1.06)), (aa * c1), (aa < 1.0));
		var s: f32 = mix(1.0, sc, min(aa, 1.0));
		return vec3f(((sign(ad) * c) + ((u * W) * s)), ((v * H) * s), 0.0);
	}
	var dz: f32 = select(1.0, -1.0, (((fr.uFr4.y > 0.5) && (fr.uFr4.y < 1.5))));
	var kz: f32 = k;
	var cen: f32 = select(fr.uFr4.x, (((n - 1.0)) * 0.5), (fr.uFr6.y > 0.5));
	var ts: f32 = select(1.0, (1.0 - (0.72 * clamp((max(-ad, 0.0) / max((n - 1.0), 1.0)), 0.0, 1.0))), (lay > 2.5));
	return vec3f(((u * W) * ts), ((v * H) * ts), (((((kz - cen)) * depth) / max((n - 1.0), 1.0)) * dz));
}

fn frMix(k_in: f32, u_in: f32, v_in: f32, nrm: ptr<function, vec3f>) -> vec3f {
	var k: f32 = k_in;
	var u: f32 = u_in;
	var v: f32 = v_in;
	var nA: vec3f;
	var nB: vec3f;
	var pA: vec3f = frPlace(fr.uFr3.y, k, fr.uFr.y, u, v, &nA);
	if ((fr.uFr3.w > 0.0001)) {
		var pB: vec3f = frPlace(fr.uFr3.z, k, fr.uFr.y, u, v, &nB);
		var m: f32 = ((fr.uFr3.w * fr.uFr3.w) * ((3.0 - (2.0 * fr.uFr3.w))));
		(*nrm) = normalize(mix(nA, nB, m));
		return mix(pA, pB, m);
	}
	(*nrm) = nA;
	return pA;
}

fn frBlockPos(aIdx_in: f32, nrm: ptr<function, vec3f>, kk: ptr<function, f32>, cell: ptr<function, vec2f>) -> vec3f {
	var aIdx: f32 = aIdx_in;
	var ip: f32 = floor(((aIdx * fr.uFr.w) + 0.5));
	var k: f32 = floor((ip / fr.uFr.z));
	var loc: f32 = (ip - (k * fr.uFr.z));
	var ci: f32 = glsl_mod_f(loc, fr.uFr2.x);
	var cj: f32 = floor((loc / fr.uFr2.x));
	(*kk) = k;
	(*cell) = vec2f(ci, cj);
	var jt: vec2f = (vec2f(fract((sin((k * 12.9898)) * 43758.5453)), fract((sin(((k * 78.233) + 1.7)) * 24634.6345))) - 0.5);
	return frMix(k, (((((ci + 0.5) + (jt.x * 0.9))) / fr.uFr2.x) - 0.5), (0.5 - ((((cj + 0.5) + (jt.y * 0.9))) / fr.uFr2.y)), nrm);
}

fn frShow(k_in: f32, tcol: ptr<function, vec3f>) -> vec4f {
	var k: f32 = k_in;
	var n: f32 = fr.uFr.y;
	var idx: f32 = fr.uFr4.x;
	var mode: i32 = i32((fr.uFr4.y + 0.5));
	var d: f32 = (k - idx);
	var fw: f32 = max(2.0, (n * 0.04));
	var w: f32 = 1.0;
	var lift: f32 = 0.0;
	var tint: f32 = 0.0;
	(*tcol) = fr.uP2;
	if ((mode == 0)) {
		var hl: f32 = fr.uFr4.w;
		if ((hl > 0.001)) {
			w = ((1.0 - (0.5 * hl)) + ((((0.5 + (1.4 * hl))) * max(0.0, (1.0 - (abs(d) / 2.5)))) * hl));
		}
		if ((d < -0.5)) {
			w *= (0.45 + (0.55 / ((1.0 + (0.2 * (-d))))));
		}
		if (((((d > 0.5) && (fr.uFr6.y < 0.5)) && (abs((fr.uFr3.y - 2.0)) > 0.5)) && (abs((fr.uFr3.y - 5.0)) > 0.5))) {
			w *= select(select(1.0, 0.4, (fr.uFr5.z > 0.5)), 0.0, (fr.uFr5.z > 1.5));
		}
	} else if ((mode == 1)) {
		if ((d < 0.0)) {
			w = max(0.0, (1.0 + (d / fw)));
		}
		lift = (1.0 - w);
		w *= (1.0 + (0.25 * max(0.0, (1.0 - abs(d)))));
	} else if ((mode == 2)) {
		if ((d > 0.0)) {
			w = (max(0.0, (1.0 - (d / fw))) * (select(0.0, 0.5, (d <= fw))));
			lift = (-((1.0 - w)) * 0.6);
		}
		w *= (1.0 + (0.25 * max(0.0, (1.0 - abs(d)))));
	} else if ((mode == 3)) {
		var half_: f32 = max(3.0, (n * 0.08));
		var ad: f32 = abs(d);
		w = select(max(0.0, (1.0 - (((ad - half_)) / fw))), 1.0, (ad <= half_));
		lift = ((((1.0 - w)) * sign((d + 0.0001))) * 0.8);
		w *= (1.0 + (0.25 * max(0.0, (1.0 - ad))));
	} else if ((mode == 6)) {
		var age: f32 = max(0.0, -d);
		var a: f32 = clamp((age / max(1.0, fr.uFr9.w)), 0.0, 1.0);
		w = (pow((1.0 - a), (0.5 + (fr.uFr9.y * 3.0))) * smoothstep(0.15, 1.0, age));
		(*tcol) = select(mix(fr.uP1, fr.uP2, (((a - 0.5)) * 2.0)), mix(fr.uP0, fr.uP1, (a * 2.0)), (a < 0.5));
		tint = (fr.uFr9.x * a);
	} else {
		var span: f32 = max(1.5, (n * max(0.02, fr.uFr4.z)));
		if ((mode == 4)) {
			var beam: f32 = exp(((-((d / span)) * ((d / span))) * 2.0));
			var after: f32 = select(0.0, (exp((d / ((span * 2.4)))) * 0.4), (d < 0.0));
			w = ((0.18 + (beam * 1.5)) + after);
			tint = min(0.85, (beam * 0.8));
			lift = select(0.0, -min(0.35, ((-d / n) * 1.2)), (d < 0.0));
		} else {
			var age: f32 = (-d / span);
			if ((d > 0.0)) {
				w = 0.0;
			} else {
				w = (max(0.0, (exp((-age * 1.1)) * 0.9)) + (1.35 * max(0.0, (1.0 - abs(d)))));
				var t: f32 = min(1.0, age);
				(*tcol) = select(mix(fr.uP1, fr.uP2, (((t - 0.5)) * 2.0)), mix(fr.uP0, fr.uP1, (t * 2.0)), (t < 0.5));
				tint = (min(0.9, (0.3 + (age * 0.7))) * ((1.0 - max(0.0, (1.0 - abs(d))))));
				lift = -min(0.6, (age * 0.25));
			}
		}
	}
	return vec4f(w, lift, tint, 0.0);
}

fn dzone(x_in: f32) -> f32 {
	var x: f32 = x_in;
	var a: f32 = abs(x);
	return ((sign(x) * max((a - fr.uDepthQ.x), 0.0)) / max((1.0 - fr.uDepthQ.x), 0.25));
}

fn depthShape(b_in: vec3f) -> vec3f {
	var b: vec3f = b_in;
	var t: f32 = (fr.uTime - fr.uTOff);
	var A: f32 = fr.uDepth.x;
	var sp: f32 = fr.uDepth.z;
	var dn: f32 = select((1.0 - gDepth), gDepth, (fr.uDepthP.y > 0.0));
	var fo: f32 = select((1.0 - fr.uDepth.w), fr.uDepth.w, (fr.uDepthP.y > 0.0));
	var dd: f32 = dzone((dn - fo));
	var md: i32 = i32((fr.uDepth.y + 0.5));
	if ((md == 0)) {
		b.z += ((dd * A) * 1.2);
	} else if ((md == 1)) {
		var N: f32 = max(2.0, floor((fr.uDepthP.x + 0.5)));
		var x: f32 = (dn * N);
		var dq: f32 = (((floor(x) + smoothstep(0.38, 0.62, fract(x)))) / N);
		b.z += ((dzone((dq - fo)) * A) * 1.5);
	} else {
		var p: f32 = (0.5 - (0.5 * cos(((t * sp) * 0.6))));
		b.z += (((dd * A) * 1.2) * ((0.6 + (((0.4 * p) * p) * ((3.0 - (2.0 * p)))))));
	}
	var a: f32 = ((t * sp) * 0.8);
	{ let _sw1 = (b.xy + ((((vec2f(cos(a), (sin(a) * 0.55)) * dd) * fr.uDepthP.z) * A) * 0.4)); b = vec3f(_sw1.x, _sw1.y, b.z); }
	return b;
}

fn hyperWarp(p_in: vec3f, c_in: vec3f, R_in: f32, md_in: f32, a_in: f32, w4: ptr<function, f32>) -> vec3f {
	var p: vec3f = p_in;
	var c: vec3f = c_in;
	var R: f32 = R_in;
	var md: f32 = md_in;
	var a: f32 = a_in;
	var q: vec3f = (((p - c)) / R);
	var r2: f32 = dot(q, q);
	var h: vec4f = (vec4f((2.0 * q), (r2 - 1.0)) / ((r2 + 1.0)));
	var ca: f32 = cos(a);
	var sa: f32 = sin(a);
	if ((md < 0.5)) {
		{ let _sw2 = vec2f(((h.z * ca) - (h.w * sa)), ((h.z * sa) + (h.w * ca))); h = vec4f(h.x, h.y, _sw2.x, _sw2.y); }
	} else if ((md < 1.5)) {
		{ let _sw3 = vec2f(((h.x * ca) - (h.y * sa)), ((h.x * sa) + (h.y * ca))); h = vec4f(_sw3.x, _sw3.y, h.z, h.w); }
		{ let _sw4 = vec2f(((h.z * ca) - (h.w * sa)), ((h.z * sa) + (h.w * ca))); h = vec4f(h.x, h.y, _sw4.x, _sw4.y); }
	} else if ((md < 2.5)) {
		{ let _sw5 = vec2f(((h.x * ca) - (h.w * sa)), ((h.x * sa) + (h.w * ca))); h = vec4f(_sw5.x, h.y, h.z, _sw5.y); }
		var cb: f32 = cos((a * 0.618));
		var sb: f32 = sin((a * 0.618));
		{ let _sw6 = vec2f(((h.y * cb) - (h.z * sb)), ((h.y * sb) + (h.z * cb))); h = vec4f(h.x, _sw6.x, _sw6.y, h.w); }
	} else {
		var b: f32 = (2.4 * sin(a));
		var cb: f32 = cos(b);
		var sb: f32 = sin(b);
		{ let _sw7 = vec2f(((h.z * cb) - (h.w * sb)), ((h.z * sb) + (h.w * cb))); h = vec4f(h.x, h.y, _sw7.x, _sw7.y); }
	}
	(*w4) = h.w;
	var o: vec3f = ((h.xyz / max((1.0 - h.w), 0.03)) * R);
	var ol: f32 = length(o);
	var oc: f32 = select((1.8 + ((1.0 - exp(-((ol - 1.8)))))), ol, (ol < 1.8));
	return (c + (o * ((oc / max(ol, 1e-4)))));
}

fn chF(q_in: vec3f, n_in: f32, m_in: f32) -> f32 {
	var q: vec3f = q_in;
	var n: f32 = n_in;
	var m: f32 = m_in;
	var f: f32 = ((cos((n * q.x)) * cos((m * q.y))) - (cos((m * q.x)) * cos((n * q.y))));
	if ((fr.uFlat > 0.5)) {
		return f;
	}
	return ((((f + (cos((n * q.y)) * cos((m * q.z)))) - (cos((m * q.y)) * cos((n * q.z)))) + (cos((n * q.z)) * cos((m * q.x)))) - (cos((m * q.z)) * cos((n * q.x))));
}

fn chFG(q_in: vec3f, n_in: f32, m_in: f32, g: ptr<function, vec3f>) -> f32 {
	var q: vec3f = q_in;
	var n: f32 = n_in;
	var m: f32 = m_in;
	var cn: vec3f = cos((n * q));
	var sn: vec3f = sin((n * q));
	var cm: vec3f = cos((m * q));
	var sm: vec3f = sin((m * q));
	var f: f32 = ((cn.x * cm.y) - (cm.x * cn.y));
	(*g) = vec3f((((-n * sn.x) * cm.y) + ((m * sm.x) * cn.y)), (((-m * cn.x) * sm.y) + ((n * cm.x) * sn.y)), 0.0);
	if ((fr.uFlat > 0.5)) {
		return f;
	}
	f += ((((cn.y * cm.z) - (cm.y * cn.z)) + (cn.z * cm.x)) - (cm.z * cn.x));
	(*g).x += (((-m * cn.z) * sm.x) + ((n * cm.z) * sn.x));
	(*g).y += (((-n * sn.y) * cm.z) + ((m * sm.y) * cn.z));
	(*g).z = (((((-m * cn.y) * sm.z) + ((n * cm.y) * sn.z)) - ((n * sn.z) * cm.x)) + ((m * sm.z) * cn.x));
	return f;
}

fn chField(q_in: vec3f) -> f32 {
	var q: vec3f = q_in;
	if ((fr.uCh.y < 0.001)) {
		return chF(q, fr.uChA.x, fr.uChA.y);
	}
	if ((fr.uCh.y > 0.999)) {
		return chF(q, fr.uChA.z, fr.uChA.w);
	}
	return mix(chF(q, fr.uChA.x, fr.uChA.y), chF(q, fr.uChA.z, fr.uChA.w), fr.uCh.y);
}

fn chFieldGrad(q_in: vec3f, g: ptr<function, vec3f>) -> f32 {
	var q: vec3f = q_in;
	if ((fr.uCh.y < 0.001)) {
		return chFG(q, fr.uChA.x, fr.uChA.y, g);
	}
	if ((fr.uCh.y > 0.999)) {
		return chFG(q, fr.uChA.z, fr.uChA.w, g);
	}
	var g1: vec3f;
	var g2: vec3f;
	var f1: f32 = chFG(q, fr.uChA.x, fr.uChA.y, &g1);
	var f2: f32 = chFG(q, fr.uChA.z, fr.uChA.w, &g2);
	(*g) = mix(g1, g2, fr.uCh.y);
	return mix(f1, f2, fr.uCh.y);
}

fn fxDisplace(aOrigin_in: vec3f, aTarget_in: vec3f, aIdx_in: f32, base: ptr<function, vec3f>, maskV: ptr<function, f32>) -> vec3f {
	var aOrigin: vec3f = aOrigin_in;
	var aTarget: vec3f = aTarget_in;
	var aIdx: f32 = aIdx_in;
	var t: f32 = (fr.uTime - fr.uTOff);
	var m: f32 = ((fr.uMorph * fr.uMorph) * ((3.0 - (2.0 * fr.uMorph))));
	(*base) = aTarget;
	gMorphLT = select(1.0, morphLocal(aOrigin, aTarget, aIdx), (fr.uMorph < 0.9999));
	if (((fr.uFr.x > 0.5) && (fr.uMorph > 0.9999))) {
		var fnrm: vec3f;
		var fk: f32;
		var fcell: vec2f;
		(*base) = frBlockPos(aIdx, &fnrm, &fk, &fcell);
	}
	if (((fr.uMorphO.w > 0.5) && (fr.uMorph < 0.9999))) {
		var lt: f32 = gMorphLT;
		var e: f32 = morphEase(lt);
		var sc: f32 = fr.uMorphS.y;
		var sty: i32 = i32((fr.uMorphS.x + 0.5));
		var mid: vec3f = (((aOrigin + aTarget)) * 0.5);
		var cn: vec3f = vec3f(0.0);
		if (((((sty <= 5) || (sty == 10)) || (sty == 11)) || (sty > 15))) {
			cn = curlNoise(((mid * 1.8) + vec3f(0.0, (t * 0.3), 0.0)));
		}
		var hA: f32 = hash11((aIdx * 5.31));
		var hB: f32 = hash11((aIdx * 7.77));
		var hC: f32 = hash11((aIdx * 2.13));
		var flightK: f32 = sin((e * 3.1415926535));
		var om: f32 = (1.0 - e);
		if ((((sty <= 1) || (sty == 3)) || (sty > 15))) {
			var ctrl: vec3f = (mid + ((cn * sc) * (select(0.9, 0.3, (sty == 3)))));
			(*base) = ((((om * om) * aOrigin) + (((2.0 * om) * e) * ctrl)) + ((e * e) * aTarget));
		}
		if ((sty == 0)) {
			var fq: f32 = pow(flightK, 1.2);
			var tb1: vec3f = curlNoise((((*base) * 1.35) + vec3f(0.0, 0.0, (t * 0.35))));
			var tb2: vec3f = curlNoise((((*base) * 3.2) - vec3f((t * 0.55), 0.0, 0.0)));
			(*base) += (((((tb1 * 0.5) + (tb2 * 0.18))) * sc) * fq);
		}
		if ((sty == 1)) {
			var vxz: vec2f = ((*base).xz - fr.uCen.xz);
			var vr: f32 = length(vxz);
			var vang: f32 = ((((sin((e * 3.1415926535)) * fr.uMorphS.w) * 6.2831853) * ((0.7 + (0.3 * hash11((aIdx * 1.3)))))) * pow((1.0 / ((0.32 + vr))), 0.5));
			var vcs: f32 = cos(vang);
			var vsn: f32 = sin(vang);
			vxz = vec2f(((vxz.x * vcs) - (vxz.y * vsn)), ((vxz.x * vsn) + (vxz.y * vcs)));
			vxz *= vec2f((1.0 - ((0.38 * flightK) * smoothstep(0.0, 1.1, vr))));
			{ let _sw8 = (fr.uCen.xz + vxz); (*base) = vec3f(_sw8.x, (*base).y, _sw8.y); }
			(*base).y += ((((((hB - 0.3)) * 0.35) * sc) * flightK) * flightK);
		}
		if ((sty == 3)) {
			var band: f32 = (smoothstep(0.0, 0.3, lt) * ((1.0 - smoothstep(0.6, 1.0, lt))));
			var sq: vec3f = ((((floor(((((*base) - fr.uCen)) * 20.0)) + 0.5)) / 20.0) + fr.uCen);
			(*base) = mix((*base), sq, (band * 0.8));
			(*base) += ((((vec3f(hA, hB, hC) - 0.5)) * 0.045) * band);
		}
		if ((sty == 4)) {
			var H: f32 = (((0.45 + (0.85 * hA))) * sc);
			var cloud: vec3f = ((aOrigin + vec3f(0.0, H, 0.0)) + (((((cn * ((0.5 + (0.7 * hB)))) + (((vec3f(hA, hC, hB) - 0.5)) * 0.45))) * sc) * 0.8));
			if ((e < 0.5)) {
				var k1: f32 = clamp((e / 0.5), 0.0, 1.0);
				var u1: f32 = (1.0 - pow((1.0 - k1), 2.4));
				(*base) = (mix(aOrigin, cloud, u1) + (((curlNoise(((aOrigin * 2.0) + vec3f(0.0, (t * 0.4), 0.0))) * 0.12) * sc) * sin((k1 * 3.1415926535))));
			} else {
				var k2: f32 = clamp((((e - 0.5)) / 0.5), 0.0, 1.0);
				var u2: f32 = (1.0 - pow((1.0 - k2), 2.0));
				(*base) = (mix(cloud, aTarget, u2) + ((((curlNoise(((cloud * 1.5) + vec3f((t * 0.3), 0.0, 0.0))) * 0.1) * sc) * sin((k2 * 3.1415926535))) * ((1.0 - k2))));
			}
		}
		if ((sty == 5)) {
			var fl5: f32 = (fr.uYR.x - 0.02);
			var R5: f32 = (0.55 + (0.35 * sc));
			var an5: f32 = (hA * 6.2831853);
			var rr5: f32 = (sqrt(hB) * R5);
			var hh5: f32 = ((pow(max(0.0, (1.0 - (rr5 / R5))), 0.85) * 0.85) * ((0.7 + (0.3 * hC))));
			var heap: vec3f = vec3f((fr.uCen.x + (cos(an5) * rr5)), (fl5 + hh5), (fr.uCen.z + (sin(an5) * rr5)));
			if ((e < 0.5)) {
				var k1: f32 = clamp((e / 0.5), 0.0, 1.0);
				var fall: f32 = (k1 * k1);
				var slide: f32 = (1.0 - pow((1.0 - k1), 2.0));
				var p1: vec3f = vec3f(mix(aOrigin.x, heap.x, slide), mix(aOrigin.y, heap.y, fall), mix(aOrigin.z, heap.z, slide));
				{ let _sw9 = (p1.xz + ((((vec2f(hA, hC) - 0.5)) * 0.06) * sin((k1 * 3.1415926535)))); p1 = vec3f(_sw9.x, p1.y, _sw9.y); }
				(*base) = p1;
			} else {
				var k2: f32 = clamp((((e - 0.5)) / 0.5), 0.0, 1.0);
				var gr: f32 = ((k2 * k2) * ((3.0 - (2.0 * k2))));
				var p2: vec3f = mix(heap, aTarget, gr);
				p2.y += (((0.3 * sc) * sin((k2 * 3.1415926535))) * ((0.4 + hA)));
				p2 += ((cn * 0.12) * sin((k2 * 3.1415926535)));
				(*base) = p2;
			}
		}
		if ((sty == 2)) {
			var fl: f32 = (fr.uYR.x - 0.04);
			var h1: f32 = hA;
			var h2: f32 = hB;
			var h3: f32 = hC;
			var dx: vec3f = normalize(((vec3f(aOrigin.x, 0.0, aOrigin.z) + (vec3f((h1 - 0.5), 0.0, (h2 - 0.5)) * 0.9)) + vec3f(1e-3, 0.0, 0.0)));
			var spd: f32 = (((0.35 + (h3 * 1.1))) * sc);
			var gy: f32 = (fl + (h1 * 0.03));
			if ((lt < 0.45)) {
				var vy0: f32 = (((0.5 + (h2 * 1.3))) * sc);
				var te: f32 = clamp((lt / 0.45), 0.0, 1.0);
				var tau: f32 = (te * 1.6);
				var pf: vec3f = aOrigin;
				{ let _sw10 = (pf.xz + (((dx.xz * spd) * ((1.0 - exp((-2.2 * tau))))) * 1.4)); pf = vec3f(_sw10.x, pf.y, _sw10.y); }
				var g2: f32 = 2.1;
				var disc: f32 = ((vy0 * vy0) + ((4.0 * g2) * max((aOrigin.y - gy), 0.0)));
				var tL: f32 = (((vy0 + sqrt(disc))) / ((2.0 * g2)));
				var yb: f32 = ((aOrigin.y + (vy0 * tau)) - ((g2 * tau) * tau));
				if ((tau > tL)) {
					var vI: f32 = (vy0 - ((2.0 * g2) * tL));
					var v1: f32 = (-0.3 * vI);
					var tb: f32 = (tau - tL);
					yb = select(gy, ((gy + (v1 * tb)) - ((g2 * tb) * tb)), (tb < (v1 / g2)));
				}
				pf.y = mix(max(yb, gy), gy, smoothstep(0.9, 1.0, te));
				(*base) = pf;
			} else {
				var pl: vec3f = aOrigin;
				{ let _sw11 = (pl.xz + (((dx.xz * spd) * ((1.0 - exp(-3.52)))) * 1.4)); pl = vec3f(_sw11.x, pl.y, _sw11.y); }
				pl.y = gy;
				if ((lt < 0.58)) {
					(*base) = pl;
				} else {
					var tg: f32 = clamp((((lt - 0.58)) / 0.42), 0.0, 1.0);
					var eg: f32 = ((tg * tg) * ((3.0 - (2.0 * tg))));
					var c2: vec3f = (((((pl + aTarget)) * 0.5) + vec3f(0.0, (0.5 + (0.6 * h2)), 0.0)) + ((cn * 0.2) * sc));
					var og: f32 = (1.0 - eg);
					(*base) = ((((og * og) * pl) + (((2.0 * og) * eg) * c2)) + ((eg * eg) * aTarget));
				}
			}
		}
		if ((sty == 6)) {
			var hw4: f32;
			var q4: vec3f = mix(aOrigin, aTarget, smoothstep(0.38, 0.62, e));
			(*base) = hyperWarp(q4, fr.uCen, (1.3 * max(sc, 0.15)), select(0.0, 1.0, (fr.uMorphS.w > 1.05)), ((2.4 * sin((e * 3.1415926535))) * ((0.85 + (0.15 * hash11((aIdx * 2.7)))))), &hw4);
			gHypW = hw4;
			gHypF = max(gHypF, smoothstep(0.55, 0.97, hw4));
		}
		if ((sty == 7)) {
			var co7: vec3f = (aOrigin - fr.uCen);
			var ct7: vec3f = (aTarget - fr.uCen);
			var d17: vec3f = normalize((co7 + vec3f(1e-3)));
			var d27: vec3f = normalize((ct7 + vec3f(1e-3)));
			var R7: f32 = (0.7 + (0.5 * sc));
			var k1: f32 = clamp((e / 0.35), 0.0, 1.0);
			var k2: f32 = clamp((((e - 0.35)) / 0.3), 0.0, 1.0);
			var k3: f32 = clamp((((e - 0.65)) / 0.35), 0.0, 1.0);
			k1 = ((k1 * k1) * ((3.0 - (2.0 * k1))));
			k2 = ((k2 * k2) * ((3.0 - (2.0 * k2))));
			k3 = ((k3 * k3) * ((3.0 - (2.0 * k3))));
			if ((e < 0.35)) {
				(*base) = mix(aOrigin, (fr.uCen + (d17 * R7)), k1);
			} else if ((e < 0.65)) {
				(*base) = (fr.uCen + (normalize((mix(d17, d27, k2) + vec3f(1e-3))) * R7));
			} else {
				(*base) = mix((fr.uCen + (d27 * R7)), aTarget, k3);
			}
			(*base) += (((normalize((((*base) - fr.uCen) + vec3f(1e-3))) * 0.05) * sin(((dot(d17, vec3f(5.0, 7.0, 3.0)) * 2.0) + (t * 3.0)))) * sin((clamp(e, 0.0, 1.0) * 3.1415926535)));
		}
		if ((sty == 8)) {
			var ch8: f32 = hash11(dot(floor((((aOrigin - fr.uCen)) * 5.0)), vec3f(17.13, 31.71, 57.29)));
			var c8: vec3f = (mid + vec3f(0.0, (((0.35 + (0.8 * ch8))) * sc), 0.0));
			(*base) = ((((om * om) * aOrigin) + (((2.0 * om) * e) * c8)) + ((e * e) * aTarget));
		}
		if ((sty == 9)) {
			var q9a: vec3f = (aOrigin - fr.uCen);
			var q9b: vec3f = (aTarget - fr.uCen);
			var k1: f32 = clamp((e / 0.4), 0.0, 1.0);
			var k2: f32 = clamp((((e - 0.4)) / 0.2), 0.0, 1.0);
			var k3: f32 = clamp((((e - 0.6)) / 0.4), 0.0, 1.0);
			k1 = ((k1 * k1) * ((3.0 - (2.0 * k1))));
			k2 = ((k2 * k2) * ((3.0 - (2.0 * k2))));
			k3 = ((k3 * k3) * ((3.0 - (2.0 * k3))));
			var fa: vec3f = vec3f(0.0, q9a.y, q9a.z);
			var fb: vec3f = vec3f(0.0, q9b.y, q9b.z);
			if ((e < 0.4)) {
				(*base) = (fr.uCen + mix(q9a, fa, k1));
			} else if ((e < 0.6)) {
				(*base) = (fr.uCen + mix(fa, fb, k2));
			} else {
				(*base) = (fr.uCen + mix(fb, q9b, k3));
			}
		}
		if ((sty == 10)) {
			var dz: f32 = (1.6 * max(sc, 0.3));
			var RA: vec3f = (aOrigin + vec3f(0.0, 0.0, ((((gDepth - 0.5)) * dz) * fr.uMorphD.x)));
			var RB: vec3f = (aTarget + vec3f(0.0, 0.0, ((((gDepth - 0.5)) * dz) * fr.uMorphD.y)));
			if ((e < 0.3)) {
				var k1: f32 = clamp((e / 0.3), 0.0, 1.0);
				k1 = ((k1 * k1) * ((3.0 - (2.0 * k1))));
				(*base) = mix(aOrigin, RA, k1);
			} else if ((e < 0.7)) {
				var k2: f32 = clamp((((e - 0.3)) / 0.4), 0.0, 1.0);
				k2 = ((k2 * k2) * ((3.0 - (2.0 * k2))));
				var c10: vec3f = (((((RA + RB)) * 0.5) + vec3f(0.0, 0.0, ((((0.3 + gDepth)) * 0.7) * sc))) + ((cn * 0.25) * sc));
				var o10: f32 = (1.0 - k2);
				(*base) = ((((o10 * o10) * RA) + (((2.0 * o10) * k2) * c10)) + ((k2 * k2) * RB));
			} else {
				var k3: f32 = clamp((((e - 0.7)) / 0.3), 0.0, 1.0);
				k3 = ((k3 * k3) * ((3.0 - (2.0 * k3))));
				(*base) = mix(RB, aTarget, k3);
			}
		}
		if ((sty == 11)) {
			var head: vec3f = vec3f(fr.uCen.x, (fr.uYR.y + 0.45), fr.uCen.z);
			if ((e < 0.55)) {
				var k1: f32 = clamp((e / 0.55), 0.0, 1.0);
				(*base) = (mix(aOrigin, head, ((k1 * k1) * ((3.0 - (2.0 * k1))))) + (((cn * 0.15) * sc) * sin((k1 * 3.1415926535))));
			} else {
				var nozzle: vec3f = (aTarget + vec3f(0.0, 0.22, 0.0));
				var k2: f32 = clamp((((e - 0.55)) / 0.45), 0.0, 1.0);
				var o11: f32 = (1.0 - k2);
				var p11: vec3f = ((((o11 * o11) * head) + (((2.0 * o11) * k2) * vec3f(nozzle.x, head.y, nozzle.z))) + ((k2 * k2) * nozzle));
				(*base) = mix(p11, aTarget, smoothstep(0.85, 1.0, k2));
			}
		}
		if ((sty == 12)) {
			var a12: f32 = ((hA * 6.2831853) + (t * 2.4));
			var ring: vec3f = (fr.uCen + ((vec3f(cos(a12), sin(a12), 0.0) * ((0.32 + (0.06 * hB)))) * ((0.6 + (0.4 * sc)))));
			if ((e < 0.5)) {
				var k1: f32 = clamp((e / 0.5), 0.0, 1.0);
				var qa: vec3f = (aOrigin - fr.uCen);
				var sw1: f32 = ((k1 * k1) * 5.0);
				var c1: f32 = cos(sw1);
				var s1: f32 = sin(sw1);
				var ra: vec3f = (fr.uCen + vec3f(((qa.x * c1) - (qa.y * s1)), ((qa.x * s1) + (qa.y * c1)), qa.z));
				(*base) = mix(ra, ring, ((k1 * k1) * ((3.0 - (2.0 * k1)))));
			} else {
				var k2: f32 = clamp((((e - 0.5)) / 0.5), 0.0, 1.0);
				var qb: vec3f = (aTarget - fr.uCen);
				var sw2: f32 = ((((1.0 - k2)) * ((1.0 - k2))) * 5.0);
				var c2: f32 = cos(sw2);
				var s2: f32 = sin(sw2);
				var rb: vec3f = (fr.uCen + vec3f(((qb.x * c2) - (qb.y * s2)), ((qb.x * s2) + (qb.y * c2)), qb.z));
				(*base) = mix(ring, rb, ((k2 * k2) * ((3.0 - (2.0 * k2)))));
			}
		}
		if ((sty == 13)) {
			var ca: vec3f = ((((floor((((aOrigin - fr.uCen)) * 3.0)) + 0.5)) / 3.0) + fr.uCen);
			var cb: vec3f = ((((floor((((aTarget - fr.uCen)) * 3.0)) + 0.5)) / 3.0) + fr.uCen);
			var sa: f32 = hash11(dot(floor((((aOrigin - fr.uCen)) * 3.0)), vec3f(12.9, 78.2, 37.7)));
			var sb: f32 = hash11(dot(floor((((aTarget - fr.uCen)) * 3.0)), vec3f(12.9, 78.2, 37.7)));
			var k1: f32 = clamp((e / 0.6), 0.0, 1.0);
			var k2: f32 = clamp((((1.0 - e)) / 0.6), 0.0, 1.0);
			var da: vec3f = normalize((((ca - fr.uCen) + (vec3f((sa - 0.5), 0.3, 0.2) * 0.6)) + vec3f(1e-3)));
			var db: vec3f = normalize((((cb - fr.uCen) + (vec3f((sb - 0.5), 0.3, 0.2) * 0.6)) + vec3f(1e-3)));
			var ra: f32 = ((k1 * 3.1415926535) * ((0.8 + (1.6 * sa))));
			var rb: f32 = ((k2 * 3.1415926535) * ((0.8 + (1.6 * sb))));
			var la: vec3f = (aOrigin - ca);
			var lb: vec3f = (aTarget - cb);
			la = vec3f(((la.x * cos(ra)) - (la.y * sin(ra))), ((la.x * sin(ra)) + (la.y * cos(ra))), la.z);
			lb = vec3f(((lb.x * cos(rb)) - (lb.y * sin(rb))), ((lb.x * sin(rb)) + (lb.y * cos(rb))), lb.z);
			var P1: vec3f = (((ca + la) + ((((da * k1) * k1) * 1.3) * sc)) - vec3f(0.0, (((0.9 * k1) * k1) * k1), 0.0));
			var P2: vec3f = (((cb + lb) + ((((db * k2) * k2) * 1.3) * sc)) - vec3f(0.0, (((0.9 * k2) * k2) * k2), 0.0));
			(*base) = mix(P1, P2, smoothstep(0.42, 0.58, e));
		}
		if ((sty == 14)) {
			var ab: vec3f = (aTarget - aOrigin);
			var L14: f32 = length(ab);
			var ax: vec3f = select(vec3f(0.0, 1.0, 0.0), (ab / L14), (L14 > 1e-4));
			var n1: vec3f = normalize(cross(ax, select(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 1.0, 0.0), (abs(ax.y) < 0.9))));
			var n2: vec3f = cross(ax, n1);
			var bund: f32 = ((floor((hA * 10.0)) / 10.0) * 6.2831853);
			var nb: vec3f = ((n1 * cos(bund)) + (n2 * sin(bund)));
			(*base) = (mix(aOrigin, aTarget, e) + ((((nb * sin((e * 3.1415926535))) * ((0.25 + (0.55 * L14)))) * sc) * ((0.85 + (0.3 * hB)))));
		}
		if ((sty == 15)) {
			(*base) = mix(aOrigin, aTarget, e);
			(*base) += ((vec3f(0.13, 0.16, 0.7) * sin((lt * 3.1415926535))) * sc);
		}
		if ((abs(fr.uMorphD.z) > 0.001)) {
			var sm: f32 = ((fr.uMorph * fr.uMorph) * ((3.0 - (2.0 * fr.uMorph))));
			var ra: f32 = ((fr.uMorphD.z * 6.2831853) * sm);
			var q: vec3f = ((*base) - fr.uCen);
			(*base) = (fr.uCen + vec3f(((q.x * cos(ra)) - (q.z * sin(ra))), q.y, ((q.x * sin(ra)) + (q.z * cos(ra)))));
		}
	}
	if ((fr.uDepth.x > 0.001)) {
		(*base) = depthShape((*base));
	}
	var rad: vec3f = normalize(((*base) + vec3f(1e-4)));
	rad = normalize(mix(rad, vec3f(0.0, 0.0, 1.0), (0.8 * fr.uFlat)));
	if (((fr.uAnimN > 0.5) && (dot(gNormal, gNormal) > 0.01))) {
		rad = normalize(gNormal);
	}
	var pos: vec3f = (*base);
	if ((fr.uCh.x > 0.001)) {
		var chh: f32 = (max((fr.uYR.y - fr.uYR.x), 0.5) * 0.5);
		var chk: f32 = ((1.5708 * fr.uCh.z) / chh);
		var chq: vec3f = (((pos - fr.uCen)) * chk);
		var chn: vec3f = select((select(rad, normalize(gNormal), (dot(gNormal, gNormal) > 0.01))), vec3f(0.0, 0.0, 1.0), (fr.uFlat > 0.5));
		for (var ci: i32 = 0; (ci < 4); ci++) {
			var cg: vec3f;
			var cf: f32 = chFieldGrad(chq, &cg);
			cg -= (chn * dot(cg, chn));
			var cst: vec3f = ((-cf * cg) / max(dot(cg, cg), 0.01));
			var csl: f32 = length(cst);
			if ((csl > 0.7)) {
				cst *= vec3f((0.7 / csl));
			}
			chq += cst;
		}
		var cfe: f32 = abs(chField(chq));
		gChN = exp((-cfe * 5.0));
		var ctk: f32 = floor((t * 30.0));
		var cbz: vec3f = (((((vec3f(hash11(((aIdx * 3.1) + ctk)), hash11(((aIdx * 5.7) + ctk)), hash11(((aIdx * 1.3) + ctk))) - 0.5)) * ((1.0 - gChN))) * fr.uCh.w) * ((0.03 + (fr.uBeat * 0.05))));
		pos = mix(pos, ((fr.uCen + (chq / chk)) + cbz), min(fr.uCh.x, 1.0));
	}
	if ((fr.uTwist.x > 0.001)) {
		var y01t: f32 = clamp(((((*base).y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0);
		var tw: f32 = (fr.uTwist.x * ((1.0 + (select(0.0, (0.35 * sin(((t * fr.uTwist.z) * 2.0))), (fr.uTwist.z > 0.01))))));
		if ((fr.uTwist.y < 0.5)) {
			var a: f32 = ((pos.y * tw) * 1.6);
			var c: f32 = cos(a);
			var s: f32 = sin(a);
			{ let _sw12 = (mat2x2f(c, -s, s, c) * pos.xz); pos = vec3f(_sw12.x, pos.y, _sw12.y); }
		} else if ((fr.uTwist.y < 1.5)) {
			pos.x += (((y01t * y01t) * tw) * 0.9);
			pos.y -= ((((y01t * y01t) * y01t) * tw) * 0.16);
		} else if ((fr.uTwist.y < 2.5)) {
			{ let _sw13 = (pos.xz * vec2f((1.0 + (((tw * 0.6) * ((0.5 - y01t))) * 2.0)))); pos = vec3f(_sw13.x, pos.y, _sw13.y); }
		} else if ((fr.uTwist.y < 3.5)) {
			var sw: f32 = sin(((pos.y * 3.2) - (t * ((0.9 + fr.uTwist.z)))));
			pos.x += ((sw * tw) * 0.2);
			pos.z += ((cos(((pos.y * 3.2) - (t * ((0.9 + fr.uTwist.z))))) * tw) * 0.12);
		} else {
			{ let _sw14 = (pos.xz * vec2f((1.0 + ((tw * 0.3) * sin(((y01t * 6.2831) - (t * ((1.2 + fr.uTwist.z))))))))); pos = vec3f(_sw14.x, pos.y, _sw14.y); }
		}
	}
	if ((fr.uWave.x > 0.001)) {
		var wv: f32 = 0.0;
		if ((fr.uWaveP.y < 0.5)) {
			wv = sin((((distance((*base), fr.uWaveSrc.xyz) * fr.uWave.y) * 2.0) - ((t * 3.0) * fr.uWaveP.x)));
		} else if ((fr.uWaveP.y < 1.5)) {
			var age: f32 = (fr.uTime - fr.uWaveP.w);
			if ((age > 0.0)) {
				var d: f32 = distance((*base), fr.uWaveSrc.xyz);
				var ring: f32 = ((age * fr.uWaveP.x) * 1.3);
				wv = ((sin(((((d - ring)) * fr.uWave.y) * 2.6)) * exp((-abs((d - ring)) * 2.5))) * exp((-age * fr.uWaveP.z)));
			}
		} else if ((fr.uWaveP.y < 2.5)) {
			var wd: vec3f = vec3f(cos(fr.uWaveSrc.w), 0.0, sin(fr.uWaveSrc.w));
			wv = sin((((dot((*base), wd) * fr.uWave.y) * 2.0) - ((t * 3.0) * fr.uWaveP.x)));
		} else if ((fr.uWaveP.y < 3.5)) {
			var yw: f32 = clamp(((((*base).y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0);
			wv = sin((((atan2(((*base).z - fr.uCen.z), ((*base).x - fr.uCen.x)) * 3.0) + ((yw * fr.uWave.y) * 1.3)) - ((t * 3.0) * fr.uWaveP.x)));
		} else {
			wv = sin(((((*base).y * fr.uWave.y) * 2.0) - ((t * 3.0) * fr.uWaveP.x)));
		}
		pos += ((((rad * wv) * fr.uWave.x) * 0.14) * ((1.0 + (1.5 * fr.uFlat))));
	}
	if ((fr.uSpec.x > 0.001)) {
		var y01s: f32 = clamp(((((*base).y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0);
		if ((fr.uSpec.y < 0.5)) {
			pos += (((rad * textureSampleLevel(specTex, linSamp, vec2f((abs(atan2((*base).z, (*base).x)) / 3.1415926535), 0.5), 0.0).r) * fr.uSpec.x) * 0.7);
		} else if ((fr.uSpec.y < 1.5)) {
			pos += (((rad * textureSampleLevel(specTex, linSamp, vec2f(y01s, 0.5), 0.0).r) * fr.uSpec.x) * 0.7);
		} else if ((fr.uSpec.y < 2.5)) {
			var ub: f32 = (floor(((abs(atan2((*base).z, (*base).x)) / 3.1415926535) * fr.uSpecP.y)) / fr.uSpecP.y);
			pos += (((rad * textureSampleLevel(specTex, linSamp, vec2f(ub, 0.5), 0.0).r) * fr.uSpec.x) * 0.8);
		} else {
			var xs: f32 = clamp((abs((*base).x) / 1.2), 0.0, 1.0);
			pos.y += (((textureSampleLevel(specTex, linSamp, vec2f(xs, 0.5), 0.0).r * fr.uSpec.x) * 0.8) * ((0.35 + (0.65 * y01s))));
		}
	}
	if ((fr.uPulse.x > 0.001)) {
		var pe: f32 = fr.uPulse.x;
		if ((fr.uPulseP.x > 0.5)) {
			var age: f32 = ((fr.uTime - fr.uPulseP.z) - (length((*base)) * fr.uPulseP.y));
			var env: f32 = select(0.0, (exp(((-age * 3.2) * fr.uPulseP.w)) * smoothstep(0.0, 0.04, age)), (age > 0.0));
			var age2: f32 = (age - 0.2);
			env += select(0.0, ((0.55 * exp(((-age2 * 3.2) * fr.uPulseP.w))) * smoothstep(0.0, 0.04, age2)), (age2 > 0.0));
			pe = ((fr.uPulse.x * env) * 1.6);
			if ((fr.uPulseP.x > 1.5)) {
				pos.y *= (1.0 + (pe * 0.2));
				{ let _sw15 = (pos.xz * vec2f((1.0 - (pe * 0.11)))); pos = vec3f(_sw15.x, pos.y, _sw15.y); }
				pe = 0.0;
			}
		}
		pos += (((rad * pe) * 0.28) * ((1.0 + (1.5 * fr.uFlat))));
		pos *= vec3f((1.0 + (pe * 0.1)));
	}
	if ((fr.uBlast.x > 0.001)) {
		var age: f32 = (fr.uTime - fr.uBlast.w);
		if ((age > 0.0)) {
			var env: f32 = (exp((-age * fr.uBlast.y)) * cos(((age * fr.uBlast.y) * 3.0)));
			var rnd: f32 = (0.45 + (0.55 * mix(1.0, hash11((aIdx * 7.1)), fr.uBlast.z)));
			var dir: vec3f = normalize((rad + ((((vec3f(hash11(aIdx), hash11((aIdx + 1.0)), hash11((aIdx + 2.0))) - 0.5)) * 0.7) * fr.uBlast.z)));
			pos += ((((dir * env) * rnd) * fr.uBlast.x) * 0.75);
		}
	}
	if ((fr.uFlow.x > 0.001)) {
		var fc: vec3f = curlNoise((((*base) * fr.uFlow.y) + vec3f(0.0, ((t * fr.uFlow.z) * 0.1), 0.0)));
		var tg: vec3f = normalize(((fc - (rad * dot(fc, rad))) + vec3f(1e-4)));
		tg = ((tg * cos(fr.uFlow.w)) + (cross(rad, tg) * sin(fr.uFlow.w)));
		var ph: f32 = ((t * fr.uFlow.z) + (hash11((aIdx * 5.3)) * 6.2831));
		pos += (((tg * sin(ph)) * fr.uFlow.x) * 0.24);
	}
	if (((fr.uMark.x > 3.5) && (fr.uMark.x < 5.5))) {
		var mkd: f32 = markK((*base));
		if ((fr.uMark.x < 4.5)) {
			pos += ((rad * mkd) * 0.22);
		} else {
			pos = mix(pos, (((floor((pos / 0.06)) + 0.5)) * 0.06), smoothstep(0.0, 0.4, mkd));
		}
	}
	if (((fr.uSliceM.x > 0.5) && (fr.uSliceM.x < 1.5))) {
		pos += ((rad * sliceK((*base))) * fr.uSliceM.y);
	}
	var dk: f32 = disK((*base), aIdx);
	gDisK = dk;
	if ((dk > 0.0)) {
		var sc: f32 = fr.uDisQ.y;
		var ds: f32 = fr.uDisP.x;
		var y01d: f32 = clamp(((((*base).y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0);
		var cl: f32 = floor((aIdx * 1800.0));
		var ch: f32 = hash11((cl * 0.731));
		var ch2: f32 = hash11(((cl * 1.913) + 3.1));
		var cd: vec3f = ((*base) - fr.uCen);
		var outd: vec3f = (cd / ((length(cd) + 1e-3)));
		var dsp: vec3f = select(((*base) * 1.8), (vec3f(hash11((aIdx * 1.7)), hash11((aIdx * 2.3)), hash11((aIdx * 3.1))) * 8.0), (fr.uAnimN > 0.5));
		pos += ((((curlNoise((dsp + vec3f(0.0, (-t * 0.6), (t * 0.3)))) * dk) * fr.uDisT) * 0.22) * sc);
		if ((ds < 0.5)) {
			var wv: vec3f = vec3f(((fr.uDis.w * 1.4) + 0.2), (-fr.uDis.z * 0.5), 0.3);
			var sp: f32 = (0.65 + (0.35 * sin(((y01d * 7.0) + (t * 0.8)))));
			pos += (((((wv * dk) * dk) * 1.5) * sp) * sc);
		} else if ((ds < 1.5)) {
			pos.y += (((dk * dk) * ((0.7 + (0.5 * ch)))) * sc);
			{ let _sw16 = (pos.xz + ((((vec2f(sin(((t * 1.5) + (ch * 6.0))), cos(((t * 1.3) + (ch * 5.0)))) * dk) * 0.1) * sc) + ((vec2f((fr.uDis.w * 0.5), 0.0) * dk) * sc))); pos = vec3f(_sw16.x, pos.y, _sw16.y); }
		} else if ((ds < 2.5)) {
			pos += ((((outd * dk) * 0.12) * sc) + vec3f(0.0, ((dk * 0.05) * sc), 0.0));
		} else if ((ds < 3.5)) {
			var band: f32 = floor(((y01d * 12.0) + 0.001));
			var sg: f32 = select(-1.0, 1.0, (glsl_mod_f(band, 2.0) < 0.5));
			pos.x += (((((sg * dk) * dk) * 1.7) * sc) + ((fr.uDis.w * dk) * 0.3));
			pos.y -= ((((dk * dk) * fr.uDis.z) * 0.25) * sc);
		} else if ((ds < 4.5)) {
			var mv: vec3f = vec3f(((((ch - 0.5)) * 0.9) + (fr.uDis.w * 0.3)), 0.0, (((ch2 - 0.5)) * 0.9));
			pos += ((mv * dk) * sc);
			pos.y = max((pos.y - ((((dk * dk) * ((0.5 + fr.uDis.z))) * 1.8) * sc)), (fr.uYR.x + (ch * 0.05)));
		} else if ((ds < 5.5)) {
			pos.y = max((pos.y - ((((dk * dk) * ((0.5 + fr.uDis.z))) * 2.2) * sc)), (fr.uYR.x + (hash11((aIdx * 5.1)) * 0.05)));
			pos.x += (((fr.uDis.w * dk) * 0.25) * sc);
		} else if ((ds < 6.5)) {
			var q: vec3f = ((*base) - fr.uCen);
			var ang: f32 = (((dk * dk) * ((3.2 + (fr.uDis.w * 1.2)))) * sc);
			var cs: f32 = cos(ang);
			var sn: f32 = sin(ang);
			{ let _sw17 = vec2f(((q.x * cs) - (q.z * sn)), ((q.x * sn) + (q.z * cs))); q = vec3f(_sw17.x, q.y, _sw17.y); }
			q *= vec3f((1.0 - ((0.9 * dk) * dk)));
			pos = ((fr.uCen + q) + vec3f(0.0, (((dk * dk) * 0.45) * sc), 0.0));
		} else {
			pos += (((outd * pow(dk, 0.7)) * ((1.1 + (0.3 * ch)))) * sc);
			pos.y -= ((((dk * dk) * fr.uDis.z) * 0.8) * sc);
		}
	}
	if ((fr.uExp.x > 0.001)) {
		var eg: f32 = max(1.0, floor((pow(fr.uExp.y, (1.0 / 3.0)) + 0.5)));
		var ecs: f32 = ((max((fr.uYR.y - fr.uYR.x), 0.5) * 1.15) / eg);
		var eq: vec3f = ((((*base) - fr.uCen)) / ecs);
		eq += (vec3f(sin(((eq.y * 2.1) + 1.3)), sin(((eq.z * 1.7) + 0.4)), sin(((eq.x * 2.3) + 2.1))) * 0.22);
		var ecell: vec3f = floor(eq);
		var pid: f32 = glsl_mod_f(abs(dot(ecell, vec3f(17.0, 59.0, 131.0))), 4093.0);
		var pc: vec3f = (fr.uCen + (((ecell + 0.5)) * ecs));
		var h1: f32 = hash11((pid * 1.7));
		var h2: f32 = hash11((pid * 2.9));
		var h3: f32 = hash11((pid * 4.1));
		var od: vec3f = (pc - fr.uCen);
		var dr: vec3f = normalize(((od + ((((vec3f(h1, h2, h3) - 0.5)) * 0.35) * ((length(od) + 0.3)))) + vec3f(1e-4)));
		var ke: f32 = clamp((((fr.uExp.x - (h2 * fr.uExp.z))) / max((1.0 - fr.uExp.z), 0.2)), 0.0, 1.0);
		ke = ((ke * ke) * ((3.0 - (2.0 * ke))));
		var ax: vec3f = normalize((vec3f((h1 - 0.5), (h3 - 0.5), (h2 - 0.5)) + vec3f(1e-3)));
		var ang: f32 = (((ke * ((h3 - 0.5))) * 3.0) * fr.uExp.w);
		var qe: vec3f = (pos - pc);
		qe = (((qe * cos(ang)) + (cross(ax, qe) * sin(ang))) + ((ax * dot(ax, qe)) * ((1.0 - cos(ang)))));
		pos = ((pc + qe) + (((dr * ke) * fr.uExpP.x) * ((0.5 + (0.5 * h1)))));
	}
	if ((fr.uGrowP.z > 0.5)) {
		gGrow = growK((*base), aIdx);
		gGrowE = ((gGrow * ((1.0 - gGrow))) * 4.0);
		pos += (((rad * gGrowE) * fr.uGrowP.x) * 0.12);
		var yG: f32 = clamp(((((*base).y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0);
		{ let _sw18 = (pos.xz + ((((vec2f(sin(((t * 1.2) + (yG * 5.0))), cos(((t * 0.9) + (yG * 4.0)))) * 0.018) * fr.uGrowP.y) * gGrow) * ((0.3 + yG)))); pos = vec3f(_sw18.x, pos.y, _sw18.y); }
	}
	if ((fr.uJelP.z > 0.001)) {
		for (var ji: i32 = 0; (ji < 3); ji++) {
			var jage: f32 = (fr.uTime - fr.uJel[ji].w);
			if (((jage < 0.0) || (jage > 7.0))) {
				continue;
			}
			var jd: f32 = distance((*base), fr.uJelO[ji].xyz);
			var ja: f32 = (jage - (jd * 0.45));
			if ((ja < 0.0)) {
				continue;
			}
			var env: f32 = (exp((-ja * fr.uJelP.y)) * sin((ja * fr.uJelP.x)));
			pos += (((fr.uJel[ji].xyz * env) * fr.uJelP.z) * 0.35);
			pos += ((((((((*base) - fr.uJelO[ji].xyz)) * env) * fr.uJelP.w) * fr.uJelP.z) * 0.16) * length(fr.uJel[ji].xyz));
		}
	}
	if ((fr.uGrav.x > 0.001)) {
		var gq: vec3f = (pos - fr.uGravP.xyz);
		var gr: f32 = (length(gq) + 1e-3);
		var gin: f32 = (1.0 - smoothstep((fr.uGravP.w * 0.7), (fr.uGravP.w * 1.7), gr));
		var ga: f32 = smoothstep(0.0, 1.0, clamp((fr.uGrav.x * gin), 0.0, 1.0));
		var up: vec3f = normalize(vec3f((sin(fr.uGravT.x) * cos(fr.uGravT.y)), cos(fr.uGravT.x), (sin(fr.uGravT.x) * sin(fr.uGravT.y))));
		var ref_: vec3f = select(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 1.0, 0.0), (abs(up.y) < 0.99));
		var e1: vec3f = normalize(cross(ref_, up));
		var e2: vec3f = cross(up, e1);
		var lx: f32 = dot(gq, e1);
		var lh: f32 = dot(gq, up);
		var lz: f32 = dot(gq, e2);
		if ((fr.uGrav.y < 0.5)) {
			var ph0: f32 = ((t * fr.uGrav.z) * 0.45);
			var ang: f32 = (ga * (((ph0 * 0.8) + ((1.3 * sin((ph0 * 0.6))) / ((0.5 + gr))))));
			var ca: f32 = cos(ang);
			var sa: f32 = sin(ang);
			var nx: f32 = ((lx * ca) - (lz * sa));
			var nz: f32 = ((lx * sa) + (lz * ca));
			var az: f32 = atan2(nz, nx);
			lh = ((lh * ((1.0 - (fr.uGrav.w * ga)))) + (((0.07 * gr) * sin(((az * 2.0) + (t * 0.4)))) * ga));
			var arm: f32 = sin((((2.0 * az) - (3.4 * log((gr + 0.15)))) + (t * 0.25)));
			var ar: f32 = (1.0 + (((0.2 * arm) * ga) * fr.uGrav.w));
			lx = (nx * ar);
			lz = (nz * ar);
		} else if ((fr.uGrav.y < 1.5)) {
			var h1: f32 = hash11((aIdx * 91.7));
			var ph: f32 = fract((((t * 0.16) * fr.uGrav.z) + h1));
			var sg: f32 = select(-1.0, 1.0, (h1 > 0.5));
			var r0: f32 = max(gr, 0.08);
			if (((ph < 0.8) || (fr.uGravT.w < 0.01))) {
				var s: f32 = clamp((ph / 0.8), 0.0, 1.0);
				var rr: f32 = ((r0 * pow((1.0 - s), 1.6)) + 0.03);
				var ang: f32 = (((s * s) * 11.0) * ga);
				var az0: f32 = atan2(lz, lx);
				var flt: f32 = (1.0 - ((fr.uGrav.w * s) * ga));
				var ha: f32 = (lh * flt);
				var k: f32 = mix(1.0, (rr / r0), ga);
				var rl: f32 = (length(vec2f(lx, lz)) * k);
				lx = (cos((az0 + ang)) * rl);
				lz = (sin((az0 + ang)) * rl);
				lh = (ha * mix(1.0, (rr / r0), ga));
			} else {
				var u: f32 = (((ph - 0.8)) / 0.2);
				var len: f32 = ((((fr.uGravT.w * ((0.4 + (h1 * 0.9)))) * u) * u) * ga);
				var az0: f32 = (atan2(lz, lx) + (t * 2.0));
				lx = ((cos(az0) * 0.05) * ((1.0 - (u * 0.5))));
				lz = ((sin(az0) * 0.05) * ((1.0 - (u * 0.5))));
				lh = (sg * ((0.08 + len)));
			}
		} else if ((fr.uGrav.y > 3.5)) {
			var rr0: f32 = length(vec2f(lx, lz));
			var ringN: f32 = floor((rr0 * 5.0));
			var rr1: f32 = mix(rr0, (((ringN + 0.5)) / 5.0), (ga * 0.85));
			var dirR: f32 = select(-1.0, 1.0, (glsl_mod_f(ringN, 2.0) < 0.5));
			var az1: f32 = (atan2(lz, lx) + ((((dirR * t) * fr.uGrav.z) * ((0.25 + (0.5 / ((0.4 + rr1)))))) * ga));
			lx = (cos(az1) * rr1);
			lz = (sin(az1) * rr1);
			lh = (lh * ((1.0 - (fr.uGrav.w * ga))));
		} else if ((fr.uGrav.y > 2.5)) {
			var q: vec3f = (((e1 * lx) + (up * lh)) + (e2 * lz));
			var ax: vec3f = normalize((vec3f((hash11((aIdx * 13.1)) - 0.5), (hash11((aIdx * 7.7)) - 0.5), (hash11((aIdx * 3.3)) - 0.5)) + vec3f(1e-3)));
			var ang: f32 = ((((t * fr.uGrav.z) * ((0.7 + (1.6 / ((gr + 0.3)))))) * ga) * ((0.6 + (0.8 * hash11((aIdx * 5.9))))));
			q = (((q * cos(ang)) + (cross(ax, q) * sin(ang))) + ((ax * dot(ax, q)) * ((1.0 - cos(ang)))));
			q *= vec3f((1.0 + (((fr.uGravT.z * 0.3) * ga) * sin(((t * 0.8) + (aIdx * 40.0))))));
			lx = dot(q, e1);
			lh = dot(q, up);
			lz = dot(q, e2);
		} else {
			var sd: f32 = (aIdx * 61.0);
			var ang: f32 = (((0.14 * fr.uGrav.z) * t) * ga);
			var ca: f32 = cos(ang);
			var sa: f32 = sin(ang);
			var nx: f32 = ((lx * ca) - (lz * sa));
			var nz: f32 = ((lx * sa) + (lz * ca));
			var amp: f32 = (0.4 + (fr.uGravT.z * 1.2));
			lx = (nx + (((ga * 0.12) * amp) * sin((((t * 0.55) * fr.uGrav.z) + (sd * 1.3)))));
			lz = (nz + (((ga * 0.12) * amp) * cos((((t * 0.5) * fr.uGrav.z) + (sd * 0.8)))));
			lh += (((ga * 0.2) * amp) * sin((((t * 0.7) * fr.uGrav.z) + sd)));
			var br: f32 = (1.0 + (((0.2 * amp) * ga) * ((0.5 + (0.5 * sin((((t * 0.35) * fr.uGrav.z) + (sd * 0.4))))))));
			lx *= br;
			lz *= br;
			lh *= br;
		}
		pos = (((fr.uGravP.xyz + (e1 * lx)) + (up * lh)) + (e2 * lz));
	}
	if ((fr.uCurl.x > 0.001)) {
		if ((fr.uCurlP.z > 1.5)) {
			var yc: f32 = clamp(((((*base).y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0);
			var band: f32 = floor(((yc * 8.0) + 0.001));
			var sg: f32 = select(-1.0, 1.0, (glsl_mod_f(band, 2.0) < 0.5));
			var ang: f32 = (((sg * sin((((t * fr.uCurlP.x) * 0.7) + (band * 0.8)))) * min(fr.uCurl.x, 2.0)) * 0.55);
			var q: vec3f = (pos - fr.uCen);
			var cs: f32 = cos(ang);
			var sn: f32 = sin(ang);
			{ let _sw19 = vec2f(((q.x * cs) - (q.z * sn)), ((q.x * sn) + (q.z * cs))); q = vec3f(_sw19.x, q.y, _sw19.y); }
			pos = (fr.uCen + q);
		} else {
			var ca: f32 = (pow(fr.uCurl.x, 1.45) * 0.055);
			var thr: f32 = ((snoise((((*base) * 1.8) + (t * 0.3))) * 0.5) + 0.5);
			var det: f32 = smoothstep(0.35, 0.85, (thr + (min(fr.uCurl.x, 1.0) * 0.12)));
			var cn: vec3f = ((curlNoise((((*base) * fr.uCurl.y) + (vec3f((t * 0.4), (t * 0.3), (t * 0.5)) * fr.uCurlP.x))) * det) * ca);
			if ((fr.uCurlP.z > 0.5)) {
				var fd: vec3f = vec3f(cos(fr.uCurlP.y), 0.35, sin(fr.uCurlP.y));
				var ph: f32 = (0.5 + (0.5 * sin((((t * fr.uCurlP.x) * 0.7) + (hash11((aIdx * 3.7)) * 6.2831)))));
				cn += ((((fd * ph) * det) * ca) * 0.9);
			}
			pos += cn;
		}
	}
	if ((fr.uGlitch.x > 0.001)) {
		var yg: f32 = clamp(((((*base).y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0);
		var spd: f32 = fr.uGlitchP.y;
		var cyc: f32 = ((t * spd) * 1.1);
		var bst: f32 = (step(0.55, hash11(((floor(cyc) * 3.17) + 1.3))) * ((1.0 - smoothstep(0.0, 0.4, fract(cyc)))));
		gBurst = bst;
		var I: f32 = (fr.uGlitch.x * ((0.55 + (((0.5 + (fr.uGlitchP.w * 1.6))) * bst))));
		var gm: f32 = fr.uGlitchP.z;
		var tick: f32 = floor(((t * 10.0) * spd));
		var hit: bool = false;
		if ((gm < 0.5)) {
			var band: f32 = floor((yg * fr.uGlitch.y));
			var r: f32 = hash11(((band * 13.7) + tick));
			if ((r > 0.55)) {
				var shf: f32 = (((((r - 0.5)) * 2.4) * ((hash11((band + 7.0)) - 0.5))) * I);
				pos.x += (shf * ((1.0 + fr.uFlat)));
				pos.z += (((shf * 1.6) * ((hash11((band + 3.0)) - 0.5))) * ((1.0 + fr.uFlat)));
				hit = true;
			}
		} else if ((gm < 1.5)) {
			var cell: vec3f = floor(((*base) * vec3f(4.0, (fr.uGlitch.y * 0.35), 4.0)));
			var r: f32 = hash11((dot(cell, vec3f(12.9, 78.2, 37.7)) + (tick * 1.7)));
			if ((r > 0.62)) {
				var hv: vec3f = (vec3f(hash11((r * 91.0)), hash11((r * 57.0)), hash11((r * 33.0))) - 0.5);
				pos += ((((hv * ((r - 0.55))) * 1.6) * I) * vec3f(1.0, 0.35, 1.0));
				hit = true;
			}
		} else {
			var row: f32 = floor(((yg * fr.uGlitch.y) * 3.0));
			var r: f32 = hash11(((row * 5.3) + (tick * 2.3)));
			if ((r > 0.8)) {
				pos.x += (((((hash11(((row * 9.1) + tick)) - 0.5)) * 2.4) * I) * ((1.0 + fr.uFlat)));
				hit = true;
			}
			pos.x += ((((hash11((row + tick)) - 0.5)) * 0.02) * I);
		}
		if (hit) {
			gGl = I;
			if ((fr.uGlitchP.x > 0.5)) {
				var chn: f32 = floor((hash11(((aIdx * 17.3) + tick)) * 3.0));
				pos.x += ((((chn - 1.0)) * 0.09) * I);
				gCh = chn;
			}
		}
		gDrop = (step(hash11(((aIdx * 3.7) + tick)), (((fr.uGlitch.z * 0.4) * bst) * fr.uGlitch.x)) * hit2(hit));
	}
	if ((fr.uVoxel.x > 0.01)) {
		var vm: f32 = fr.uVoxelP.x;
		var amp: f32 = fr.uVoxelP.w;
		var g: f32 = (mix(0.3, mix(0.035, 0.07, fr.uFlat), clamp(fr.uVoxel.x, 0.0, 1.0)) * fr.uVoxelP.z);
		if (((vm > 1.5) && (vm < 2.5))) {
			g *= (1.0 + (0.35 * sin(((t * fr.uVoxelP.y) * 2.0))));
		}
		var cell: vec3f = floor((pos / g));
		var q: vec3f = (((cell + 0.5)) * g);
		if (((vm > 0.5) && (vm < 1.5))) {
			var h2: f32 = hash11(dot(cell, vec3f(12.9, 78.2, 37.7)));
			q.y += ((((((h2 - 0.5)) * g) * 2.0) * amp) * sin((((t * fr.uVoxelP.y) * 1.5) + (h2 * 6.2831))));
		} else if (((vm > 2.5) && (vm < 3.5))) {
			q.y += (((sin(((dot(cell.xz, vec2f(0.7, 0.5)) * 0.55) - ((t * fr.uVoxelP.y) * 2.0))) * g) * 1.6) * amp);
		} else if (((vm > 3.5) && (vm < 4.5))) {
			var stp: f32 = ((g * 2.0) * max(amp, 0.3));
			q.y = ((((floor((((pos.y - fr.uYR.x)) / stp)) + 0.5)) * stp) + fr.uYR.x);
		} else if ((vm > 4.5)) {
			var hv: vec3f = (vec3f(hash11(dot(cell, vec3f(12.9, 78.2, 37.7))), hash11(dot(cell, vec3f(39.3, 11.1, 52.7))), hash11(dot(cell, vec3f(7.7, 91.3, 23.9)))) - 0.5);
			q += ((((hv * g) * 3.0) * amp) * ((0.5 + (0.5 * sin((((t * fr.uVoxelP.y) * 2.0) + (hv.x * 12.0)))))));
		}
		q.z += (((fr.uFlat * ((gLum - 0.5))) * g) * 9.0);
		pos = mix(pos, q, smoothstep(0.0, 0.25, fr.uVoxel.x));
	}
	if ((fr.uJitter.x > 0.001)) {
		pos += ((vec3f(sin(((t * 17.0) + (aIdx * 91.0))), sin(((t * 13.0) + (aIdx * 57.0))), sin(((t * 11.0) + (aIdx * 33.0)))) * fr.uJitter.x) * 0.03);
	}
	if ((fr.uPeel.x > 0.001)) {
		var peelMode: f32 = fr.uPeel.w;
		var peelT: f32 = (fr.uGenU.y + (((t - fr.uTime)) * fr.uPeelP.w));
		var peelK: f32 = min(fr.uPeel.x, 1.0);
		var turns: f32 = fr.uPeel.y;
		var tall: f32 = max((fr.uYR.y - fr.uYR.x), 0.3);
		var q: vec3f = (pos - fr.uCen);
		var qb: vec3f = ((*base) - fr.uCen);
		var peelFlat: bool = (fr.uFlat > 0.5);
		var across: f32 = select(clamp((((fr.uYR.y - (*base).y)) / tall), 0.0, 1.0), clamp((length(qb.xy) / ((tall * 0.95))), 0.0, 1.0), peelFlat);
		var around: f32 = ((select(atan2(qb.z, (qb.x + 1e-5)), atan2(qb.y, (qb.x + 1e-5)), peelFlat)) / 6.2831853);
		var u: f32 = ((across * turns) - around);
		var lane: f32 = floor(u);
		var f: f32 = ((u - lane) - 0.5);
		var along: f32 = ((lane + around) + 0.5);
		var fs: f32 = (f * ((1.0 - fr.uPeel.z)));
		var cross_: f32 = ((-((fs - f)) / turns) * tall);
		var open: f32;
		if ((peelMode < 0.5)) {
			open = (1.0 - exp((-max(0.0, ((fr.uPeelP.x * ((turns + 1.4))) - along)) * 0.75)));
		} else {
			open = fr.uPeelP.x;
		}
		open *= peelK;
		var roll: f32 = ((open * fr.uPeelP.y) * (((sin(((along * 2.4) - (peelT * 1.3))) * 0.7) + 0.8)));
		var wide: f32 = (((f / turns) * tall) * ((1.0 - fr.uPeel.z)));
		var edge: f32 = smoothstep(0.32, 0.5, abs(f));
		if (peelFlat) {
			var dir: vec2f = normalize((qb.xy + vec2f(1e-4)));
			{ let _sw20 = (q.xy - ((dir * cross_) * peelK)); q = vec3f(_sw20.x, _sw20.y, q.z); }
			{ let _sw21 = (q.xy + ((dir * wide) * ((cos(roll) - 1.0)))); q = vec3f(_sw21.x, _sw21.y, q.z); }
			q.z += ((wide * sin(roll)) + (((open * fr.uPeelP.z) * ((0.5 - (along / turns)))) * 1.6));
			var a: f32 = ((open * fr.uPeelQ.y) * 0.8);
			{ let _sw22 = vec2f(((q.x * cos(a)) - (q.y * sin(a))), ((q.x * sin(a)) + (q.y * cos(a)))); q = vec3f(_sw22.x, _sw22.y, q.z); }
		} else {
			q.y += (cross_ * peelK);
			var dir: vec2f = normalize((q.xz + vec2f(1e-4)));
			q.y -= (wide * ((cos(roll) - 1.0)));
			{ let _sw23 = (q.xz + ((dir * wide) * sin(roll))); q = vec3f(_sw23.x, q.y, _sw23.y); }
			var swing: f32 = (open * fr.uPeelQ.y);
			if ((peelMode > 1.5)) {
				var funnel: f32 = mix(0.35, 1.7, (1.0 - across));
				{ let _sw24 = (q.xz * vec2f(mix(1.0, funnel, open))); q = vec3f(_sw24.x, q.y, _sw24.y); }
				swing += ((peelT * open) * ((0.5 + (across * 1.4))));
			}
			var coil: f32 = (step(0.5, peelMode) * step(peelMode, 1.5));
			{ let _sw25 = (q.xz * vec2f((1.0 + ((open * fr.uPeelP.z) * mix(0.75, 0.08, coil))))); q = vec3f(_sw25.x, q.y, _sw25.y); }
			{ let _sw26 = vec2f(((q.x * cos(swing)) - (q.z * sin(swing))), ((q.x * sin(swing)) + (q.z * cos(swing)))); q = vec3f(_sw26.x, q.y, _sw26.y); }
			var stretch: f32 = ((open * fr.uPeelP.z) * (select(select(0.8, 1.15, (peelMode < 1.5)), 0.55, (peelMode < 0.5))));
			q.y += ((((0.5 - (along / max(turns, 1.0)))) * tall) * stretch);
			q.y += ((sin(((along * mix(1.7, 0.8, coil)) - (peelT * mix(1.6, 2.6, coil)))) * open) * mix(0.05, (0.05 + (0.17 * fr.uPeelP.z)), coil));
		}
		pos = (fr.uCen + q);
		var runner: f32 = pow((1.0 - fract(((along * 0.45) - (peelT * 0.5)))), 9.0);
		genMark((fr.uPeelQ.x + (along / turns)), (fr.uPeelQ.z * peelK), (((((edge * 0.55) + (runner * 0.9))) * fr.uPeelQ.w) * peelK));
		gGenShade *= mix(1.0, (0.55 + (0.45 * cos(roll))), open);
		gGenSize *= (1.0 + (((((runner * 0.8) + (edge * 0.25))) * fr.uPeelQ.w) * peelK));
	}
	if ((fr.uRutt.x > 0.001)) {
		var scanK: f32 = min(fr.uRutt.x, 1.0);
		var ruttT: f32 = (fr.uGenU.z + (((t - fr.uTime)) * fr.uRuttP.w));
		var scanTall: f32 = max((fr.uYR.y - fr.uYR.x), 0.3);
		var gap: f32 = (scanTall / max(fr.uRutt.y, 4.0));
		var axis: f32 = fr.uRutt.w;
		var qb: vec3f = ((*base) - fr.uCen);
		if ((axis > 2.5)) {
			axis = select(1.0, 0.0, (hash11((aIdx * 23.7)) < 0.5));
		}
		var coord: f32 = select(select((select(length(qb), length(qb.xy), (fr.uFlat > 0.5))), qb.x, (axis < 1.5)), qb.y, (axis < 0.5));
		var row: f32 = floor((coord / gap));
		var snap: f32 = ((((row + 0.5)) * gap) - coord);
		var along3: vec3f = select(select(normalize(((select(qb, vec3f(qb.xy, 0.0), (fr.uFlat > 0.5))) + vec3f(1e-4))), vec3f(1.0, 0.0, 0.0), (axis < 1.5)), vec3f(0.0, 1.0, 0.0), (axis < 0.5));
		var nrm: vec3f = select((select(rad, normalize(gNormal), (dot(gNormal, gNormal) > 0.01))), vec3f(0.0, 0.0, 1.0), (fr.uFlat > 0.5));
		var light: f32 = select((0.25 + (0.75 * clamp(((dot(nrm, vec3f(-0.42, 0.62, 0.66)) * 0.6) + 0.5), 0.0, 1.0))), 1.0, (fr.uFlat > 0.5));
		var level: f32 = (pow(clamp(gLum, 0.0, 1.0), 0.55) * light);
		var source: f32 = fr.uRuttQ.x;
		var sweepPos: f32 = select(qb.y, qb.x, (axis < 0.5));
		if (((source > 0.5) && (source < 1.5))) {
			var band: f32 = clamp((abs(sweepPos) / ((scanTall * 0.62))), 0.0, 1.0);
			level = (((textureSampleLevel(specTex, linSamp, vec2f(band, 0.5), 0.0).r * ((0.45 + (0.55 * hash11(((row * 3.7) + 1.0)))))) * 1.4) * mix(0.6, 1.0, light));
		} else if ((source > 1.5)) {
			var hill: f32 = ((snoise(vec3f((sweepPos * 2.3), (row * 0.21), (ruttT * 0.35))) * 0.6) + (snoise(vec3f((sweepPos * 6.1), (row * 0.37), ((ruttT * 0.5) + 9.0))) * 0.3));
			var bell: f32 = exp(-pow((sweepPos / ((scanTall * 0.27))), 2.0));
			level = ((max(0.0, (hill + 0.28)) * mix(0.08, 1.0, bell)) * 1.25);
		}
		var beam: f32 = select(0.0, exp(-pow((((fract((ruttT * 0.16)) - fract((((coord + scanTall)) / ((scanTall * 2.0)))))) * 16.0), 2.0)), (fr.uRuttP.w > 0.001));
		var push: vec3f = select(nrm, vec3f(0.0, 1.0, 0.0), (fr.uRuttQ.y > 0.5));
		pos += ((along3 * snap) * scanK);
		pos += ((((push * ((level + (beam * 0.25)))) * fr.uRutt.z) * 0.55) * scanK);
		var tear: f32 = (step(0.93, hash11(((floor((row * 0.25)) * 7.7) + floor((t * 5.0))))) * fr.uRuttP.x);
		pos.x += ((((((sin(((row * 0.31) + (t * 2.1))) * 0.05) + (sin(((row * 1.7) - (t * 6.3))) * 0.012))) * fr.uRuttP.x) * scanK) + (((tear * 0.22) * ((hash11((floor((t * 5.0)) + (row * 0.01))) - 0.5))) * scanK));
		genMark((fr.uRuttQ.z + (level * 0.95)), (fr.uRuttP.y * scanK), (((((beam * 1.1) + (pow(level, 3.0) * 0.4))) * fr.uRuttP.z) * scanK));
		gGenShade *= mix(1.0, (0.22 + (1.05 * level)), (scanK * fr.uRuttQ.w));
		gGenSize *= mix(1.0, ((0.45 + (0.6 * level)) + (beam * 0.7)), scanK);
	}
	if ((fr.uSlime.x > 0.001)) {
		var slimeK: f32 = min(fr.uSlime.x, 1.0);
		var slimeT: f32 = (fr.uGenT.z + (((t - fr.uTime)) * fr.uSlimeP.y));
		var trace: vec2f = slimeTrail((*base));
		var vein: f32 = smoothstep(fr.uSlimeP.x, (fr.uSlimeP.x + 0.42), trace.x);
		var core: f32 = smoothstep((fr.uSlimeP.x + 0.3), (fr.uSlimeP.x + 1.05), trace.x);
		var nrm: vec3f = select((select(rad, normalize(gNormal), (dot(gNormal, gNormal) > 0.01))), vec3f(0.0, 0.0, 1.0), (fr.uFlat > 0.5));
		var pulseAt: f32 = (((length(((*base) - fr.uCen)) * 7.0) + (trace.x * 1.8)) - (slimeT * 3.2));
		var pulse: f32 = (pow((0.5 + (0.5 * sin(pulseAt))), 6.0) * vein);
		var fuzz: f32 = hash11((aIdx * 41.3));
		pos += (((((nrm * ((((vein * 0.45) + (core * 0.55)) + (pulse * 0.35)))) * ((0.55 + (0.45 * fuzz)))) * fr.uSlime.y) * 0.2) * slimeK);
		pos += (((((((genHash3(vec3f((aIdx * 913.0), 1.7, 3.1)) - 0.5)) * core) * fuzz) * fr.uSlime.y) * 0.05) * slimeK);
		genMark(((fr.uSlimeP.z + (vein * 0.45)) + (core * 0.5)), ((vein * fr.uSlimeQ.x) * slimeK), (((((core * 0.35) + (pulse * 1.3))) * fr.uSlime.z) * slimeK));
		gGenShade *= mix(1.0, mix((1.0 - fr.uSlimeP.w), 1.15, vein), slimeK);
		gGenSize *= mix(1.0, mix((1.0 - (0.45 * fr.uSlimeP.w)), (1.0 + (fr.uSlime.w * ((0.6 + pulse)))), vein), slimeK);
	}
	if ((fr.uFoam.x > 0.001)) {
		var foamK: f32 = min(fr.uFoam.x, 1.0);
		var foamMode: f32 = fr.uFoam.w;
		var cell: f32 = max(fr.uFoam.y, 0.05);
		var foamT: f32 = (fr.uGenU.x + (((t - fr.uTime)) * fr.uFoamP.x));
		var nrm: vec3f = select((select(rad, normalize(gNormal), (dot(gNormal, gNormal) > 0.01))), vec3f(0.0, 0.0, 1.0), (fr.uFlat > 0.5));
		var c1: vec3f;
		var c2: vec3f;
		var c3: vec3f;
		var id1: vec3f;
		var start: vec3f = (*base);
		var pick: f32 = hash11((aIdx * 37.1));
		var wallShare: f32 = (1.0 - fr.uFoamP.y);
		if ((foamMode > 1.5)) {
			start = (fr.uCen + ((((*base) - fr.uCen)) * mix(1.0, pow(hash11(((aIdx * 19.3) + 2.0)), 0.42), select(1.0, 0.0, (fr.uFlat > 0.5)))));
		}
		var q: vec3f = ((((start - fr.uCen)) / cell) + 40.0);
		foamCells(q, foamT, fr.uFoam.z, &c1, &c2, &c3, &id1);
		var h1: vec3f = genHash3((id1 + 7.0));
		var dest: vec3f = q;
		var foamGlow: f32 = 0.0;
		var foamInk: f32 = h1.x;
		if ((foamMode < 0.5)) {
			var n12: vec3f = normalize(((c2 - c1) + vec3f(1e-5)));
			var w12: f32 = dot((q - (((c1 + c2)) * 0.5)), n12);
			var shift: vec3f = (-n12 * w12);
			shift -= (nrm * dot(shift, nrm));
			var reach: f32 = select(0.0, 1.0, (pick < wallShare));
			dest = (q + (shift * reach));
			dest += ((((nrm * reach) * fr.uFoamQ.x) * 0.45) * ((0.4 + (0.6 * hash11((aIdx * 71.0))))));
			dest -= ((((nrm * ((1.0 - reach))) * fr.uFoamQ.x) * 0.6) * smoothstep(0.0, 0.45, abs(w12)));
			foamGlow = reach;
			gGenShade *= mix(1.0, mix(0.35, 1.1, reach), foamK);
		} else if ((foamMode < 1.5)) {
			var swell: f32 = (0.5 + (0.5 * sin(((foamT * ((0.8 + h1.y))) + (h1.z * 6.2831853)))));
			var life: f32 = fract((((foamT * 0.13) * ((0.6 + h1.x))) + h1.y));
			var pop: f32 = smoothstep(0.93, 1.0, life);
			var born: f32 = smoothstep(0.0, 0.12, life);
			var ballR: f32 = (((((0.3 + (0.2 * h1.z)) + (0.06 * swell))) * born) * ((1.0 + (pop * 1.3))));
			var dir: vec3f = genBall((aIdx * 97.0));
			dest = (c1 + (dir * ballR));
			var film: f32 = (0.5 + (0.5 * sin(((((dir.y * 5.0) + (dir.x * 3.0)) + (foamT * 2.0)) + (h1.x * 9.0)))));
			foamInk = ((h1.x * 0.5) + (film * 0.7));
			foamGlow = ((pow(film, 3.0) * 0.6) + (pop * 1.5));
			gGenHide = max(gGenHide, (step(0.98, pop) * foamK));
			gGenSize *= mix(1.0, (0.8 + ((0.5 * film) * ((1.0 - pop)))), foamK);
			gGenNormal = dir;
			gGenGloss = max(gGenGloss, (0.7 * foamK));
		} else {
			var strut: f32 = select(0.0, 1.0, (pick < wallShare));
			var spotQ: vec3f = q;
			var firstId: vec3f = id1;
			for (var pass_: i32 = 0; (pass_ < 2); pass_++) {
				var wallN: vec3f = normalize(((c2 - c1) + vec3f(1e-5)));
				var side3: vec3f = normalize(((c3 - c1) + vec3f(1e-5)));
				var flatStep: vec3f = (-wallN * dot((spotQ - (((c1 + c2)) * 0.5)), wallN));
				var along3: vec3f = (side3 - (wallN * dot(side3, wallN)));
				var lean3: f32 = max(dot(along3, side3), 0.12);
				var edgeStep: vec3f = (-along3 * ((dot(((spotQ + flatStep) - (((c1 + c3)) * 0.5)), side3) / lean3)));
				var edgeL: f32 = length(edgeStep);
				if ((edgeL > 0.6)) {
					edgeStep *= vec3f((0.6 / edgeL));
				}
				spotQ += (flatStep + (edgeStep * strut));
				if ((pass_ == 0)) {
					foamCells(spotQ, foamT, fr.uFoam.z, &c1, &c2, &c3, &id1);
				}
			}
			h1 = genHash3((firstId + 7.0));
			dest = spotQ;
			dest += (((genBall((aIdx * 97.0)) * fr.uFoamQ.x) * 0.09) * strut);
			foamGlow = strut;
			gGenShade *= mix(1.0, mix(0.3, 1.1, strut), foamK);
			gGenSize *= mix(1.0, mix(0.7, 1.15, strut), foamK);
		}
		pos += ((((fr.uCen + (((dest - 40.0)) * cell)) - (*base))) * foamK);
		var beatWave: f32 = pow((0.5 + (0.5 * sin(((foamT * 2.4) + (h1.y * 6.2831853))))), 8.0);
		genMark((fr.uFoamP.w + foamInk), (fr.uFoamP.z * foamK), (((foamGlow * ((0.18 + (0.7 * beatWave)))) * fr.uFoamQ.y) * foamK));
	}
	if ((fr.uOct.x > 0.001)) {
		var octK: f32 = min(fr.uOct.x, 1.0);
		var octT: f32 = (fr.uGenT.w + (((t - fr.uTime)) * fr.uOct.z));
		var side: f32 = (max((fr.uYR.y - fr.uYR.x), 0.5) * 0.3);
		var p: vec3f = (((*base) - fr.uCen) + vec3f(0.0013, 0.0021, (((fr.uFlat * side) * 0.5) + 0.0017)));
		var a: f32 = hash11((aIdx * 17.9));
		var b: f32 = hash11(((aIdx * 31.7) + 0.3));
		var d: f32 = hash11(((aIdx * 53.1) + 0.7));
		var placed: vec3f = vec3f(0.0);
		var grown: f32 = 1.0;
		var flash: f32 = 0.0;
		var depthK: f32 = 0.0;
		var slide: vec3f = vec3f(0.0);
		for (var i: i32 = 0; (i < 6); i++) {
			if ((f32(i) > fr.uOct.y)) {
				break;
			}
			var id_: vec3f = floor((p / side));
			var c: vec3f = (((id_ + 0.5)) * side);
			var h: vec3f = genHash3((id_ + (f32(i) * 17.0)));
			var spot: vec3f = boxPoint(p, c, ((side * 0.5) * ((1.0 - fr.uOctP.x))), fr.uOctP.y, a, b, d);
			var hop: f32 = sin(((octT * ((0.5 + h.x))) + (h.y * 6.2831853)));
			var way: vec3f = select(select(vec3f(0.0, 0.0, 1.0), vec3f(0.0, 1.0, 0.0), (h.z < 0.666)), vec3f(1.0, 0.0, 0.0), (h.z < 0.333));
			slide += (((((((way * hop) * side) * 0.42) + (((normalize((c + vec3f(1e-4))) * side) * 0.5) * ((0.5 + (0.5 * hop)))))) * fr.uOctP.z) * grown);
			placed = mix(placed, spot, grown);
			depthK = mix(depthK, f32(i), grown);
			var wave: f32 = (0.5 + (0.5 * sin(((octT * ((0.35 + (0.5 * h.y)))) + (h.x * 6.2831853)))));
			var split: f32 = smoothstep(0.42, 0.58, ((wave + (((fr.uOct.w - 0.5)) * 1.1)) + ((fr.uBeat * fr.uOctQ.w) * 0.35)));
			flash = max(flash, (((split * ((1.0 - split))) * 4.0) * grown));
			grown *= split;
			if ((grown < 0.002)) {
				break;
			}
			side *= 0.5;
		}
		var octPos: vec3f = (((fr.uCen + placed) - vec3f(0.0013, 0.0021, (((fr.uFlat * max((fr.uYR.y - fr.uYR.x), 0.5)) * 0.15) + 0.0017))) + slide);
		pos += (((octPos - (*base))) * octK);
		var wire: f32 = select(0.0, 1.0, (a < fr.uOctP.y));
		genMark((fr.uOctQ.x + ((depthK / max(fr.uOct.y, 1.0)) * 0.95)), ((fr.uOctP.w * octK) * mix(0.55, 1.0, wire)), (((((wire * 0.28) + (flash * 0.9))) * fr.uOctQ.y) * octK));
		gGenShade *= mix(1.0, mix(fr.uOctQ.z, 1.1, wire), octK);
		gGenSize *= mix(1.0, (mix(0.85, 1.05, wire) + (flash * 0.4)), octK);
	}
	if ((fr.uFerro.x > 0.001)) {
		var ferroK: f32 = min(fr.uFerro.x, 1.0);
		var ferroT: f32 = (fr.uGenT.y + (((t - fr.uTime)) * fr.uFerro.w));
		var cell: f32 = max(fr.uFerro.y, 0.04);
		var nrm: vec3f = select((select(rad, normalize(gNormal), (dot(gNormal, gNormal) > 0.01))), vec3f(0.0, 0.0, 1.0), (fr.uFlat > 0.5));
		var toA: vec3f = (fr.uFerroM.xyz - pos);
		var toB: vec3f = (fr.uFerroN.xyz - pos);
		var ra: f32 = max(fr.uFerroM.w, 0.05);
		var rb: f32 = max(fr.uFerroN.w, 0.05);
		var pullA: f32 = exp((-dot(toA, toA) / ((ra * ra))));
		var pullB: f32 = select(0.0, exp((-dot(toB, toB) / ((rb * rb)))), (fr.uFerroN.w > 0.001));
		var magnets: f32 = min((pullA + pullB), 1.15);
		var field: f32 = select((0.72 + (0.4 * snoise((((*base) * 1.1) + vec3f(0.0, (ferroT * 0.5), 3.0))))), magnets, (fr.uFerroP.w > 0.5));
		field = (max(field, 0.0) * fr.uFerro.x);
		var q: vec3f = (((pos / cell) + vec3f(0.0, (ferroT * 0.12), 0.0)) + 40.0);
		var c1: vec3f;
		var c2: vec3f;
		var c3: vec3f;
		var id1: vec3f;
		foamCells(q, (ferroT * 0.8), fr.uFerroP.x, &c1, &c2, &c3, &id1);
		var dv: vec3f = (q - c1);
		var off: f32 = abs(dot(dv, nrm));
		var flat3: vec3f = (dv - (nrm * dot(dv, nrm)));
		var f1: f32 = length(dv);
		var f2: f32 = max(length((q - c2)), 1e-3);
		var top: f32 = max((1.0 - (off / f2)), 0.25);
		var tip: f32 = clamp((((1.0 - (f1 / f2))) / top), 0.0, 1.0);
		var hump: f32 = smoothstep(0.02, 0.55, field);
		var spike: f32 = (pow(tip, mix(0.9, 2.6, fr.uFerroP.y)) * hump);
		var lean: vec3f = normalize((nrm + (((((toA * pullA) + (toB * pullB))) * 1.4) * step(0.5, fr.uFerroP.w))));
		var shiver: f32 = (1.0 + ((0.12 * sin((((t * 9.0) + (id1.x * 5.0)) + (id1.y * 3.0)))) * fr.uBeat));
		var tall: f32 = ((fr.uFerro.z * ((0.55 + (0.45 * genHash3(id1).x)))) * shiver);
		pos -= ((((flat3 * cell) * spike) * mix(0.55, 0.93, fr.uFerroP.y)) * min((ferroK * 1.2), 1.0));
		pos += ((lean * (((((spike * tall) * cell) * 2.3) + (hump * 0.05)))) * min(field, 1.2));
		var slope: vec3f = (flat3 / max(length(flat3), 1e-3));
		gGenNormal = normalize(((nrm * mix(1.0, 0.42, (min((spike * 2.0), 1.0) * step(0.02, (1.0 - tip))))) + (((slope * smoothstep(0.03, 0.4, tip)) * ((1.0 - (smoothstep(0.9, 1.0, tip) * 0.6)))) * hump)));
		gGenGloss = max(gGenGloss, (fr.uFerroP.z * ferroK));
		genMark((fr.uFerroQ.x + (spike * 0.9)), (fr.uFerroQ.y * ferroK), ((pow(spike, 3.0) * fr.uFerroQ.z) * ferroK));
		gGenShade *= mix(1.0, (0.5 + (0.9 * spike)), (ferroK * 0.7));
		gGenSize *= mix(1.0, (1.15 - (0.45 * spike)), ferroK);
	}
	if ((fr.uAttr.x > 0.001)) {
		var kind: f32 = fr.uAttr.y;
		var attrT: f32 = (fr.uGenT.x + (((t - fr.uTime)) * fr.uAttr.w));
		var draw: f32 = hash11(((aIdx * 11.9) + 0.2));
		var join: f32 = clamp(((((min(fr.uAttr.x, 1.0) * 1.15) - draw)) / 0.15), 0.0, 1.0);
		if ((join > 0.0)) {
			var space: vec4f = attractorSpace(kind);
			var local: vec3f = (((pos - fr.uCen)) / max(fr.uAttrP.w, 0.2));
			var knotStep: f32 = (1.0 / max(fr.uAttrP.x, 0.5));
			var knot: vec3f = (((floor((local / knotStep)) + 0.5)) * knotStep);
			var kh: vec3f = genHash3((knot * 7.0));
			var seed: vec3f = mix((knot + (((kh - 0.5)) * knotStep)), local, (pow((1.0 - fr.uAttrP.y), 3.0) * 0.5));
			var q: vec3f = (((vec3f(seed.x, seed.z, seed.y) * space.w) * 0.8) + space.xyz);
			var phase: f32 = fract(((attrT * 0.085) + hash11((aIdx * 3.7))));
			var bend: f32 = (sin(((t * 0.23) + (kh.x * 0.6))) * fr.uAttrP.z);
			var dtA: f32 = (((phase * attractorSpan(kind)) * fr.uAttr.z) / 44.0);
			var v: vec3f = vec3f(0.0);
			for (var i: i32 = 0; (i < 44); i++) {
				v = attractorFlow(q, kind, bend);
				var half3: vec3f = (q + ((v * dtA) * 0.5));
				v = attractorFlow(half3, kind, bend);
				q = clamp((q + (v * dtA)), vec3f(-70.0), vec3f(70.0));
			}
			var rel: vec3f = (((q - space.xyz)) / space.w);
			var far: f32 = length(rel);
			if ((far > 1.6)) {
				rel *= vec3f((((1.6 + (0.25 * ((1.0 - exp((1.6 - far))))))) / far));
			}
			var thread: vec3f = ((fr.uCen + (vec3f(rel.x, rel.z, rel.y) * fr.uAttrP.w)) + ((genBall((aIdx * 57.0)) * pow(hash11((aIdx * 29.0)), 3.0)) * 0.022));
			var leave: f32 = (smoothstep(0.0, 0.12, phase) * join);
			var ends: f32 = (smoothstep(0.0, 0.05, phase) * ((1.0 - smoothstep(0.9, 1.0, phase))));
			var pace: f32 = clamp((length(v) / ((space.w * (select(select(select(select(1.4, 9.0, (kind < 3.5)), 0.36, (kind < 2.5)), 3.2, (kind < 1.5)), 7.5, (kind < 0.5)))))), 0.0, 1.0);
			var dash: f32 = pow((1.0 - abs(((fract((((phase * 5.0) - (attrT * 0.35)) + kh.y)) * 2.0) - 1.0))), 14.0);
			pos = mix(pos, thread, leave);
			genMark(((fr.uAttrQ.x + (pace * 0.75)) + (phase * 0.35)), (fr.uAttrQ.y * leave), (((((dash * 1.4) + (pace * 0.15))) * fr.uAttrQ.z) * leave));
			gGenSize *= mix(1.0, (((0.3 + (0.7 * ends))) * ((0.42 + (dash * 0.85)))), leave);
			gGenHot += (((dash * fr.uAttrQ.z) * 0.5) * leave);
			gGenHide = max(gGenHide, (join * step(0.985, phase)));
			gGenShade *= mix(1.0, ends, leave);
		}
	}
	if ((fr.uArc.x > 0.001)) {
		var share: f32 = (fr.uArc.y * min(fr.uArc.x, 1.0));
		var draw: f32 = hash11(((aIdx * 71.3) + 0.4));
		var heat: f32 = 0.0;
		for (var i: i32 = 0; (i < 12); i++) {
			if ((f32(i) >= fr.uArcQ.w)) {
				break;
			}
			var sa: vec4f = fr.uArcA[i];
			if ((sa.w < 0.01)) {
				continue;
			}
			var da: vec3f = ((*base) - sa.xyz);
			var db: vec3f = ((*base) - fr.uArcB[i].xyz);
			heat = max(heat, (sa.w * ((exp((-dot(da, da) * 90.0)) + exp((-dot(db, db) * 90.0))))));
		}
		if ((draw < share)) {
			var slot: i32 = i32(min(floor(((draw / max(share, 1e-4)) * fr.uArcQ.w)), (fr.uArcQ.w - 1.0)));
			var sa: vec4f = fr.uArcA[slot];
			var sb: vec4f = fr.uArcB[slot];
			if ((sa.w > 0.01)) {
				var v: f32 = hash11(((aIdx * 5.3) + sb.w));
				var limb: f32 = hash11(((aIdx * 8.9) + 1.0));
				var arcT: f32 = (((fr.uGenU.w + (((t - fr.uTime)) * fr.uArcQ.x))) + (sb.w * 3.0));
				var spot: vec3f = arcPath(v, sa.xyz, sb.xyz, sb.w, arcT);
				var strand: f32 = 1.0;
				if ((limb < fr.uArcP.y)) {
					var which: f32 = floor(((limb / max(fr.uArcP.y, 1e-3)) * 3.999));
					var root: f32 = ((0.18 + (0.19 * which)) + (0.08 * hash11((sb.w + which))));
					var rootAt: vec3f = arcPath(root, sa.xyz, sb.xyz, sb.w, arcT);
					var way: vec3f = normalize(((genHash3(vec3f(which, floor((sb.w * 91.0)), 2.0)) - 0.5) + (((rootAt - fr.uCen)) * 0.5)));
					var till: vec3f = (rootAt + ((way * distance(sa.xyz, sb.xyz)) * ((0.25 + (0.25 * hash11((which + (sb.w * 7.0))))))));
					spot = (arcPath((v * v), rootAt, till, ((sb.w + which) + 4.0), arcT) - ((arcPath(0.0, rootAt, till, ((sb.w + which) + 4.0), arcT) - rootAt)));
					strand = (0.55 * ((1.0 - (v * 0.7))));
				}
				var halo: f32 = pow(hash11((aIdx * 13.7)), 9.0);
				spot += ((genBall((aIdx * 57.0)) * (((halo * 0.13) + 0.004))) * fr.uArcP.z);
				var live: f32 = smoothstep(0.0, 0.12, sa.w);
				pos = mix(pos, spot, live);
				var flick: f32 = (0.7 + (0.3 * sin(((t * 47.0) + (sb.w * 90.0)))));
				genMark(((fr.uArcP.w + 0.25) + (v * 0.25)), (live * fr.uArcQ.z), (((((sa.w * strand) * flick) * ((1.0 - (halo * 0.7)))) * fr.uArcQ.y) * 2.4));
				gGenSize *= mix(1.0, (((0.22 + (0.4 * strand))) * ((0.45 + (0.55 * sa.w)))), live);
				gGenHot += (((((live * strand) * flick) * ((1.0 - halo))) * ((0.35 + (0.65 * sa.w)))) * fr.uArcQ.y);
			}
		} else {
			genMark((fr.uArcP.w + 0.6), ((min(heat, 1.0) * fr.uArcQ.z) * 0.8), ((heat * fr.uArcQ.y) * 0.75));
			gGenSize *= (1.0 + (heat * 0.35));
		}
	}
	if ((fr.uHyp.x > 0.001)) {
		var hw: f32;
		var hp: vec3f = hyperWarp(pos, fr.uCen, (1.25 / max(fr.uHyp.w, 0.05)), fr.uHyp.z, (fr.uHyp.y - (fr.uTOff * fr.uHypP.w)), &hw);
		var hk: f32 = min(fr.uHyp.x, 1.0);
		pos = mix(pos, hp, hk);
		gHypW = hw;
		gHypF = (smoothstep(mix(0.99, 0.6, fr.uHypP.z), 0.997, hw) * hk);
	}
	(*maskV) = 1.0;
	if ((fr.uMask.x > 0.5)) {
		var y01: f32 = clamp(((((*base).y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0);
		var soft: f32 = max(fr.uMask.z, 0.02);
		if ((fr.uMask.x < 1.5)) {
			(*maskV) = smoothstep((fr.uMaskA.x - (soft * 0.5)), (fr.uMaskA.x + (soft * 0.5)), y01);
		} else if ((fr.uMask.x < 2.5)) {
			var r: f32 = ((fr.uMask.y * 1.6) + 0.01);
			(*maskV) = (1.0 - smoothstep((r * ((1.0 - soft))), r, distance((*base), fr.uMaskA.xyz)));
		} else if ((fr.uMask.x < 3.5)) {
			var n: f32 = ((snoise((((*base) * 1.6) + vec3f(0.0, fr.uMaskA.w, (fr.uMaskA.w * 0.6)))) * 0.5) + 0.5);
			(*maskV) = smoothstep(((1.0 - fr.uMask.y) - (soft * 0.3)), ((1.0 - fr.uMask.y) + (soft * 0.3)), n);
		} else {
			var w: f32 = ((fr.uMask.y * 0.35) + 0.004);
			(*maskV) = (1.0 - smoothstep(w, ((w + (soft * 0.3)) + 0.02), abs((y01 - fr.uMaskA.x))));
		}
		if ((fr.uMask.w > 0.5)) {
			(*maskV) = (1.0 - (*maskV));
		}
	}
	pos = mix((*base), pos, (*maskV));
	if ((fr.uContact.x > 0.001)) {
		for (var i: i32 = 0; (i < 16); i++) {
			if ((f32(i) >= fr.uContact.w)) {
				break;
			}
			contactAt(fr.uTrk[i].xyz, fr.uTrk[i].w, (*base), rad, &pos);
		}
		for (var i: i32 = 0; (i < 32); i++) {
			if ((f32(i) >= fr.uShockP.z)) {
				break;
			}
			contactAt(fr.uImp[i].xyz, fr.uImp[i].w, (*base), rad, &pos);
		}
	}
	if ((fr.uShockP.x > 0.001)) {
		for (var i: i32 = 0; (i < 4); i++) {
			var age: f32 = fr.uShock[i].w;
			if ((age < 0.0)) {
				continue;
			}
			var dist: f32 = distance((*base), fr.uShock[i].xyz);
			var x: f32 = (((dist - (age * fr.uShockP.y))) / 0.22);
			pos += ((((rad * exp((-x * x))) * exp((-age * 0.9))) * fr.uShockP.x) * 0.45);
		}
	}
	if ((fr.uBrushParam.x > 0.001)) {
		for (var i: i32 = 0; (i < 20); i++) {
			var age: f32 = fr.uBrushHits[i].w;
			if ((age < 0.0)) {
				continue;
			}
			var dist: f32 = distance((*base), fr.uBrushHits[i].xyz);
			var r: f32 = fr.uBrushParam.y;
			if ((dist < r)) {
				var life: f32 = (1.0 - (age / fr.uBrushParam.z));
				var infl: f32 = ((((1.0 - (dist / r))) * life) * fr.uBrushParam.x);
				pos += ((rad * infl) * 0.35);
			}
		}
	}
	if ((fr.uPhysics.x > 0.001)) {
		var crumble: bool = (fr.uCrumble.x > 0.5);
		var chunkSize: f32 = fr.uCrumble.z;
		var cb: vec3f = (*base);
		var seed: f32 = hash11(((aIdx * 1234.56) + 17.1));
		var seed2: f32 = hash11(((aIdx * 2345.67) + 39.3));
		var seed3: f32 = hash11(((aIdx * 3456.78) + 81.7));
		var flatSource: bool = (fr.uCrumble.x > 1.5);
		if ((crumble && flatSource)) {
			cb = vec3f((*base).xy, 0.0);
		}
		if ((crumble && (chunkSize > 0.004))) {
			var cell: vec3f = select(floor(((*base) / chunkSize)), vec3f(floor(((*base).xy / chunkSize)), 0.0), flatSource);
			cb = select((((cell + 0.5)) * chunkSize), vec3f((((cell.xy + 0.5)) * chunkSize), 0.0), flatSource);
			var cid: f32 = dot(cell, vec3f(1.0, 57.0, 113.0));
			seed = hash11(((cid * 1.37) + 17.1));
			seed2 = hash11(((cid * 2.11) + 39.3));
			seed3 = hash11(((cid * 3.07) + 81.7));
		}
		var yP: f32 = clamp((((cb.y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0);
		var live: f32 = 1.0;
		var pt: f32;
		if (crumble) {
			var thr: f32 = clamp(mix(seed, (1.0 - yP), (fr.uPhysP.y * 0.8)), 0.0, 0.999);
			var bin: i32 = i32((thr * 255.0));
			var crumbleRow: vec4f = fr.uCrumbleT[(bin / 4)];
			var lane: i32 = (bin - (((bin / 4)) * 4));
			var brokeAt: f32 = select((select((select(crumbleRow.w, crumbleRow.z, (lane == 2))), crumbleRow.y, (lane == 1))), crumbleRow.x, (lane == 0));
			live = select(0.0, 1.0, (brokeAt > -0.5));
			pt = max(0.0, (fr.uCrumble.y - brokeAt));
		} else {
			var onset: f32 = (((((1.0 - yP)) * fr.uPhysP.y) * 1.3) + (seed * 0.3));
			pt = max(0.0, (fr.uCollapseTime - onset));
		}
		var radd: vec3f = normalize((cb + vec3f(1e-3)));
		var tang: vec3f = normalize((vec3f(-cb.z, 0.0, cb.x) + vec3f(1e-3, 0.0, 0.0)));
		var speedScale: f32 = select(1.0, 0.7, crumble);
		var scatterAngle: f32 = (seed3 * 6.2831853);
		var scatterDir: vec3f = vec3f(cos(scatterAngle), 0.0, sin(scatterAngle));
		var throwDir: vec3f = select((radd * ((0.5 + (seed * 1.1)))), ((scatterDir * ((0.4 + (1.5 * seed)))) + (radd * 0.2)), crumble);
		var v0: vec3f = ((((throwDir + ((tang * fr.uPhysP.z) * ((0.3 + (seed3 * 0.9)))))) * fr.uPhysP.x) * speedScale);
		var vy0: f32 = ((((0.5 + (seed2 * 1.0))) * fr.uPhysP.x) * speedScale);
		var g: f32 = (fr.uPhysics.y * 3.8);
		var floorY: f32 = (fr.uYR.x - 0.04);
		var drag: f32 = (1.0 - exp((-pt * 1.5)));
		var pPhys: vec3f = cb;
		pPhys.x += (((v0.x * drag) / 1.5) + ((fr.uPhysics.w * 0.5) * drag));
		pPhys.z += ((v0.z * drag) / 1.5);
		var h0: f32 = max((cb.y - floorY), 0.0);
		var vimp: f32 = sqrt(((vy0 * vy0) + ((2.0 * g) * h0)));
		var t1: f32 = (((vy0 + vimp)) / g);
		var yy: f32;
		if ((pt < t1)) {
			yy = ((cb.y + (vy0 * pt)) - (((0.5 * g) * pt) * pt));
		} else {
			var tt: f32 = (pt - t1);
			var vy: f32 = (vimp * fr.uPhysics.z);
			var hh: f32 = 0.0;
			for (var b: i32 = 0; (b < 4); b++) {
				var T: f32 = ((2.0 * vy) / g);
				if ((tt < T)) {
					hh = ((vy * tt) - (((0.5 * g) * tt) * tt));
					break;
				}
				tt -= T;
				vy *= fr.uPhysics.z;
			}
			yy = (floorY + max(hh, 0.0));
		}
		pPhys.y = max(yy, floorY);
		if (crumble) {
			var tumble: f32 = (((((1.0 - exp((-pt * 2.2)))) * ((seed2 - 0.5))) * 9.0) * ((0.4 + fr.uPhysP.z)));
			var ct: f32 = cos(tumble);
			var st: f32 = sin(tumble);
			var offset: vec3f = ((*base) - cb);
			if (flatSource) {
				offset.z = mix((*base).z, 0.0, smoothstep(0.0, 0.4, pt));
			}
			{ let _sw27 = vec2f(((offset.x * ct) - (offset.z * st)), ((offset.x * st) + (offset.z * ct))); offset = vec3f(_sw27.x, offset.y, _sw27.y); }
			{ let _sw28 = vec2f(((offset.x * ct) - (offset.y * st)), ((offset.x * st) + (offset.y * ct))); offset = vec3f(_sw28.x, _sw28.y, offset.z); }
			pPhys += offset;
			pPhys.y = max(pPhys.y, floorY);
		} else {
			var spinA: f32 = (((((1.0 - exp((-pt * 1.2)))) * fr.uPhysP.z) * ((seed2 - 0.5))) * 2.0);
			var sq: vec2f = pPhys.xz;
			var cs: f32 = cos(spinA);
			var sn: f32 = sin(spinA);
			{ let _sw29 = vec2f(((sq.x * cs) - (sq.y * sn)), ((sq.x * sn) + (sq.y * cs))); pPhys = vec3f(_sw29.x, pPhys.y, _sw29.y); }
		}
		var strength: f32 = (min(1.0, fr.uPhysics.x) * live);
		var target_: vec3f = mix(pos, pPhys, strength);
		if ((fr.uAsm > 0.0)) {
			var s0: f32 = ((yP * 0.42) + (seed * 0.2));
			var sA: f32 = clamp(((((fr.uAsm * 1.4) - s0)) / 0.55), 0.0, 1.0);
			var eA: f32 = ((sA * sA) * ((3.0 - (2.0 * sA))));
			var side: vec3f = normalize((cross((pPhys - pos), vec3f(0.0, 1.0, 0.0)) + vec3f(1e-3)));
			target_ = mix(target_, pos, eA);
			target_ += (((side * sin((eA * 3.14159))) * 0.45) * ((seed3 - 0.3)));
			target_.y += ((sin((eA * 3.14159)) * 0.5) * ((0.4 + seed)));
		}
		if (crumble) {
			gCrumbleLive = live;
			gCrumblePos = target_;
			gCrumbleFade = (((live * smoothstep(1.6, 5.5, pt)) * fr.uCrumble.w) * ((1.0 - clamp((fr.uAsm * 1.6), 0.0, 1.0))));
		}
		pos = target_;
	}
	if ((fr.uHandP.x > 0.001)) {
		for (var i: i32 = 0; (i < 12); i++) {
			if ((f32(i) >= fr.uHandP.w)) {
				break;
			}
			var hd: vec3f = (pos - fr.uHand[i].xyz);
			var r: f32 = fr.uHandP.y;
			var d2: f32 = dot(hd, hd);
			if ((d2 < (r * r))) {
				var f: f32 = (1.0 - (sqrt(d2) / r));
				f = ((f * f) * ((3.0 - (2.0 * f))));
				var hs: f32 = fr.uHand[i].w;
				if ((hs > 1.5)) {
					hs -= 2.0;
					var a: f32 = (((f * hs) * fr.uHandP.x) * 2.6);
					var ca: f32 = cos(a);
					var sa: f32 = sin(a);
					var q: vec2f = (pos.xz - fr.uHand[i].xz);
					{ let _sw30 = (fr.uHand[i].xz + vec2f(((q.x * ca) - (q.y * sa)), ((q.x * sa) + (q.y * ca)))); pos = vec3f(_sw30.x, pos.y, _sw30.y); }
					pos.y += (((f * hs) * fr.uHandP.x) * 0.12);
				} else {
					pos += ((((normalize((hd + vec3f(1e-3))) * f) * hs) * fr.uHandP.x) * 0.75);
				}
			}
		}
	}
	if (((fr.uMouseOn > 0.5) && (fr.uCursor.x > 0.001))) {
		var tm: vec3f = (pos - fr.uMouse);
		var r2: f32 = (fr.uCursor.y * fr.uCursor.y);
		var d2: f32 = dot(tm, tm);
		if ((d2 < r2)) {
			var f: f32 = (1.0 - (d2 / r2));
			if ((fr.uCursor.z > 1.5)) {
				var vax: vec3f = normalize((vec3f(fr.modelViewMatrix[0][2], fr.modelViewMatrix[1][2], fr.modelViewMatrix[2][2]) + vec3f(1e-5)));
				var ca: f32 = (((f * f) * fr.uCursor.x) * 2.2);
				var cc: f32 = cos(ca);
				var cs: f32 = sin(ca);
				pos = (((fr.uMouse + (tm * cc)) + (cross(vax, tm) * cs)) + ((vax * dot(vax, tm)) * ((1.0 - cc))));
			} else {
				pos += (((((normalize((tm + vec3f(1e-3))) * f) * f) * fr.uCursor.x) * 0.6) * fr.uCursor.z);
			}
		}
	}
	return pos;
}

fn chemistryWave(p_in: vec3f, frequency_in: f32, t_in: f32, warp_in: f32) -> f32 {
	var p: vec3f = p_in;
	var frequency: f32 = frequency_in;
	var t: f32 = t_in;
	var warp: f32 = warp_in;
	var flow: vec3f = vec3f(snoise(((p * 1.1) + (t * 0.03))), snoise((((p * 1.1) + 7.3) - (t * 0.025))), snoise(((p * 1.1) + 13.1)));
	var w: vec3f = ((p * frequency) + ((flow * 1.7) * warp));
	var s: f32 = (((((cos((dot(w, vec3f(0.93, 0.21, -0.3)) + (t * 0.22))) + cos(((dot(w, vec3f(-0.35, 0.88, 0.32)) - (t * 0.18)) + 1.7))) + cos(((dot(w, vec3f(0.28, -0.41, 0.87)) + (t * 0.14)) + 3.1))) + cos(((dot(w, vec3f(-0.71, -0.52, -0.47)) - (t * 0.16)) + 4.6))) + cos(((dot(w, vec3f(0.52, 0.61, -0.6)) + (t * 0.2)) + 2.3))) + cos(((dot(w, vec3f(0.12, -0.83, -0.54)) - (t * 0.12)) + 5.4)));
	return (s * 0.4082);
}

fn experimentHash(seed_in: i32) -> f32 {
	var seed: i32 = seed_in;
	var v: i32 = ((((((seed % 65521)) * 25173) + 13849)) % 65521);
	var m: i32 = (v % 32749);
	return (f32(((((m * m) + (v * 31))) % 65521)) / 65521.0);
}

fn experimentCell(id__in: i32, page_in: i32) -> vec4f {
	var id_: i32 = id__in;
	var page: i32 = page_in;
	return textureLoad(experimentField, vec2i((id_ % 256), ((id_ / 256) + (page * 128))), 0);
}

fn sampleExperimentField(packed__in: i32, page_in: i32) -> vec4f {
	var packed_: i32 = packed__in;
	var page: i32 = page_in;
	var id_: i32 = (packed_ / 512);
	var fraction: i32 = (packed_ % 512);
	var a: f32 = (f32((fraction % 8)) / 7.0);
	var b: f32 = (f32((((fraction / 8)) % 8)) / 7.0);
	var c: f32 = (f32((fraction / 64)) / 7.0);
	var x: i32 = 1;
	var y: i32 = 32;
	var z: i32 = 1024;
	if ((a < b)) {
		var t: f32 = a;
		a = b;
		b = t;
		var s: i32 = x;
		x = y;
		y = s;
	}
	if ((b < c)) {
		var t: f32 = b;
		b = c;
		c = t;
		var s: i32 = y;
		y = z;
		z = s;
	}
	if ((a < b)) {
		var t: f32 = a;
		a = b;
		b = t;
		var s: i32 = x;
		x = y;
		y = s;
	}
	var p0: vec4f = experimentCell(id_, page);
	var p1: vec4f = experimentCell((id_ + x), page);
	var p2: vec4f = experimentCell(((id_ + x) + y), page);
	var p3: vec4f = experimentCell((((id_ + x) + y) + z), page);
	var w: vec4f = (vec4f((1.0 - a), (a - b), (b - c), c) * step(vec4f(0.5), vec4f(p0.w, p1.w, p2.w, p3.w)));
	var total: f32 = dot(w, vec4f(1.0));
	var value: vec4f = ((((((p0 * w.x) + (p1 * w.y)) + (p2 * w.z)) + (p3 * w.w))) / max(total, 0.001));
	return vec4f(value.xyz, (((value.w - 2.0)) * step(0.001, total)));
}

fn experimentColor(value_in: f32) -> vec3f {
	var value: f32 = value_in;
	return (vec3f(glsl_mod_f(value, 256.0), glsl_mod_f(floor((value / 256.0)), 256.0), floor((value / 65536.0))) / 255.0);
}

fn experimentYaw(p_in: vec3f, angle_in: f32) -> vec3f {
	var p: vec3f = p_in;
	var angle: f32 = angle_in;
	var c: f32 = cos(angle);
	var s: f32 = sin(angle);
	return vec3f(((p.x * c) - (p.z * s)), p.y, ((p.x * s) + (p.z * c)));
}

fn histColor(cx_in: i32, cy_in: i32, age_in: f32) -> vec3f {
	var cx: i32 = cx_in;
	var cy: i32 = cy_in;
	var age: f32 = age_in;
	var slot: i32 = i32(glsl_mod_f(((fr.uHist.z - floor(age)) + (fr.uHist.w * 8.0)), fr.uHist.w));
	return textureLoad(slitTex, vec3i(cx, cy, slot).xy, vec3i(cx, cy, slot).z, 0).rgb;
}

fn experimentPalette(t_in: f32) -> vec3f {
	var t: f32 = t_in;
	t = clamp(t, 0.0, 1.0);
	return select(mix(fr.uP1, fr.uP2, (((t - 0.5)) * 2.0)), mix(fr.uP0, fr.uP1, (t * 2.0)), (t < 0.5));
}

fn viewForm(id__in: i32, p_in: vec3f, n_in: vec3f, pointId_in: i32, yaw_in: f32) -> vec3f {
	var id_: i32 = id__in;
	var p: vec3f = p_in;
	var n: vec3f = n_in;
	var pointId: i32 = pointId_in;
	var yaw: f32 = yaw_in;
	var c: vec3f = fr.uCen;
	var d: vec3f = (p - c);
	if ((id_ == 1)) {
		return experimentYaw(p, ((p.y * 2.4) + (p.x * 0.8)));
	}
	if ((id_ == 2)) {
		return vec3f((p.x + (0.3 * sin((p.y * 7.0)))), ((p.y * 0.85) + (p.z * 0.35)), ((-p.z * 0.35) + (0.47 * sin(((p.x * 6.7) + (p.y * 3.2))))));
	}
	if ((id_ == 3)) {
		return (c + ((d / max(length(d), 0.001)) * 0.95));
	}
	if ((id_ == 4)) {
		var view: vec3f = vec3f(sin(yaw), 0.0, cos(yaw));
		return (p - ((view * dot(d, view)) * 0.96));
	}
	if ((id_ == 5)) {
		var h: f32 = experimentHash(((pointId * 7) + 3));
		var dir: vec3f = (vec3f(experimentHash(((pointId * 11) + 5)), experimentHash(((pointId * 13) + 1)), experimentHash(((pointId * 17) + 9))) - 0.5);
		return ((p + (n * 0.2)) + ((dir * 0.4) * ((0.75 + (0.25 * sin(((fr.uTime * 1.3) + (h * 6.28))))))));
	}
	if ((id_ == 6)) {
		return (floor(((p / 0.14) + 0.5)) * 0.14);
	}
	if ((id_ == 7)) {
		var k: f32 = (0.38 + (0.62 * abs(sin((p.y * 3.2)))));
		return vec3f((c.x + (d.x * k)), p.y, (c.z + (d.z * k)));
	}
	return p;
}

fn main_() {
	if ((aHide > 0.5)) {
		gl_Position = vec4f(2.0, 2.0, 2.0, 1.0);
		gl_PointSize = 0.0;
		vColor = vec3f(0.0);
		vD = 0.0;
		vCoc = 0.0;
		vGl = 0.0;
		return;
	}
	var frCol: vec3f = vec3f(1.0);
	var frNrm: vec3f = vec3f(0.0, 0.0, 1.0);
	var frLift: f32 = 0.0;
	var frAp: f32 = -1.0;
	var frDep: f32 = 0.5;
	if ((fr.uFr.x > 0.5)) {
		var fk: f32;
		var fcell: vec2f;
		var fp: vec3f = frBlockPos(aIdx, &frNrm, &fk, &fcell);
		frAp = (((fcell.y + (fcell.x / fr.uFr2.x))) / fr.uFr2.y);
		var tcol: vec3f;
		var sh: vec4f = frShow(fk, &tcol);
		var cull: bool = (sh.x < 0.02);
		var frBg: f32 = 0.0;
		if (((fr.uFr8.x > 0.5) && !cull)) {
			if ((fk < ((fr.uFr.y - fr.uFr9.w) - 0.5))) {
				cull = true;
			}
			frBg = select(1.0, 0.0, (textureLoad(frTex, vec3i(i32(fcell.x), i32(fcell.y), i32(glsl_mod_f((fk + fr.uFr5.x), fr.uFr.y))).xy, vec3i(i32(fcell.x), i32(fcell.y), i32(glsl_mod_f((fk + fr.uFr5.x), fr.uFr.y))).z, 0).a > 0.5));
			if (((frBg > 0.5) && (fract((sin((dot(fcell, vec2f(7.13, 3.71)) + (fk * 2.31))) * 51731.7)) > fr.uFr8.w))) {
				cull = true;
			}
		}
		if (((fr.uAdd < 0.5) && (sh.x < 1.0))) {
			if ((fract((sin((dot(fcell, vec2f(39.346, 11.135)) + (fk * 1.713))) * 24634.6345)) > sh.x)) {
				cull = true;
			}
		}
		if ((fr.uAdd < 0.5)) {
			sh.x = 1.0;
		}
		if (((fr.uHero.w > 0.5) && (abs((fk - floor((fr.uFr4.x + 0.5)))) < 0.1))) {
			cull = true;
		}
		var dl: f32 = abs((fk - fr.uFr4.x));
		var keep: f32 = mix(1.0, clamp((1.0 / ((1.0 + (dl * 0.45)))), 0.08, 1.0), fr.uFr5.y);
		var hs: f32 = fract((sin((dot(fcell, vec2f(12.9898, 78.233)) + (fk * 0.731))) * 43758.5453));
		if (((dl > 0.5) && (hs > keep))) {
			cull = true;
		}
		if ((fr.uFr7.x < 0.999)) {
			var tx: f32 = (dl / max((fr.uFr7.x * fr.uFr.y), 1.0));
			if (((tx >= 1.0) || (hs > (1.0 - smoothstep(min((1.0 - fr.uFr7.z), 0.999), 1.0, tx))))) {
				cull = true;
			}
		}
		if (cull) {
			gl_Position = vec4f(2.0, 2.0, 2.0, 1.0);
			gl_PointSize = 0.0;
			vColor = vec3f(0.0);
			vD = 0.0;
			vCoc = 0.0;
			vGl = 0.0;
			return;
		}
		var layer: i32 = i32(glsl_mod_f((fk + fr.uFr5.x), fr.uFr.y));
		var fc: vec3f = textureLoad(frTex, vec3i(i32(fcell.x), i32(fcell.y), layer).xy, vec3i(i32(fcell.x), i32(fcell.y), layer).z, 0).rgb;
		fc = min((fc * fr.uFr5.w), vec3f(1.6));
		if ((abs(fr.uFr7.y) > 0.001)) {
			fc = max(mix(vec3f(dot(fc, vec3f(0.3, 0.59, 0.11))), fc, (1.0 + (fr.uFr7.y * (select(1.0, 2.0, (fr.uFr7.y > 0.0)))))), vec3f(0.0));
		}
		if ((fr.uFr6.z > 0.5)) {
			var lt: f32 = pow(dot(fc, vec3f(0.3, 0.59, 0.11)), 0.4545);
			if (select((lt > fr.uFr6.w), (lt < fr.uFr6.w), (fr.uFr6.z < 1.5))) {
				gl_Position = vec4f(2.0, 2.0, 2.0, 1.0);
				gl_PointSize = 0.0;
				vColor = vec3f(0.0);
				vD = 0.0;
				vCoc = 0.0;
				vGl = 0.0;
				return;
			}
		}
		var l: f32 = dot(fc, vec3f(0.3, 0.59, 0.11));
		frCol = ((((fc * ((1.0 - sh.z))) + ((tcol * ((0.35 + (l * 1.6)))) * sh.z))) * sh.x);
		if ((frBg > 0.5)) {
			frCol *= vec3f(0.4);
		}
		var frGs: vec2f = fr.uFr2.xy;
		var frEw: f32 = fr.uFrE.y;
		var frEk: f32 = fr.uFrE.x;
		if (((frEk > 0.001) && (fr.uFr8.x < 0.5))) {
			var ce: vec2f = min(fcell, ((frGs - 1.0) - fcell));
			var edge: f32 = (1.0 - smoothstep((frEw * 0.5), (frEw + 0.5), min(ce.x, ce.y)));
			var ecol: vec3f = select(fr.uP2, vec3f(1.0), (fr.uFrE.z > 0.5));
			frCol = mix(frCol, (ecol * ((0.9 + (0.5 * sh.x)))), (edge * min(frEk, 1.0)));
		}
		frLift = sh.y;
		if ((fr.uDepth.x > 0.001)) {
			frDep = frDec(textureLoad(frTex, vec3i(i32(fcell.x), i32(fcell.y), layer).xy, vec3i(i32(fcell.x), i32(fcell.y), layer).z, 0).a);
			frDep = pow(max(clamp((((((frDep - 0.5)) * fr.uDepthQ.z) + 0.5) + fr.uDepthQ.y), 0.0, 1.0), 1e-4), fr.uDepthQ.w);
			var dkeep: f32 = mix(fr.uFr7.w, 1.0, (1.0 - clamp(abs((fk - fr.uFr4.x)), 0.0, 1.0)));
			frDep = mix(fr.uDepth.w, frDep, dkeep);
		}
	}
	var base: vec3f;
	var maskV: f32;
	gDepth = select(aDepth, frDep, (fr.uFr.x > 0.5));
	gNormal = aNormal;
	gLum = select(dot(aColor, vec3f(0.3, 0.59, 0.11)), dot(frCol, vec3f(0.3, 0.59, 0.11)), (fr.uFr.x > 0.5));
	if ((fr.uScope.x > 0.001)) {
		var rv: bool = (fr.uScope.y > 1.5);
		var cm: f32 = select(fr.uScope.y, (fr.uScope.y - 2.0), rv);
		var ap0: f32 = select(aPath, frAp, (frAp >= 0.0));
		var ap: f32 = select(ap0, (1.0 - ap0), rv);
		if ((fr.uScopeP.w > 1.5)) {
			ap = fract((ap * fr.uScopeP.w));
		}
		var sAge: f32 = (fr.uScope.z - ap);
		var hideAll: f32 = ((select(0.0, 1.0, (ap < fr.uScopeP.z))) * min(1.0, (fr.uScopeP.x * 4.0)));
		if ((sAge >= 0.0)) {
			gScopeT = ((select(exp(((-sAge * 4.0) / max(fr.uScope.w, 0.02))), 1.0, (cm < 0.5))) * fr.uScopeP.y);
			gScopeG = (exp((-sAge * 45.0)) * fr.uScopeP.y);
			if (((fr.uScopeP.z > 0.0) && (ap >= fr.uScopeP.z))) {
				gScopeG = max(gScopeG, exp((-((ap - fr.uScopeP.z)) * 45.0)));
			}
			gScopeD = hideAll;
		} else {
			gScopeD = max(clamp(((fr.uScopeP.x * fr.uScope.x) * 1.6), 0.0, 1.0), hideAll);
		}
	}
	var pos: vec3f = fxDisplace(aOrigin, aTarget, aIdx, &base, &maskV);
	pos += aSculpt;
	var experimentTint: f32 = 0.0;
	var experimentScale: f32 = 1.0;
	var sculptMix: f32 = 0.0;
	var sculptColor: vec3f = vec3f(0.0);
	var copyShade: f32 = 0.0;
	var autoLight: f32 = 0.0;
	var bite: f32 = 0.0;
	var chemBody: f32 = 0.0;
	var chemCore: f32 = 0.0;
	var chemRim: f32 = 0.0;
	var shiftGlow: f32 = 0.0;
	if ((fr.uExperimentSim.x > 0.5)) {
		var field: vec4f = sampleExperimentField(i32(aVis.z), 0);
		var fieldPush: f32 = length(field.xyz);
		if ((fieldPush > 0.0005)) {
			var fieldId: i32 = i32(floor(((aIdx * fr.uExperimentView.w) + 0.5)));
			var fieldVary: f32 = (0.7 + (0.6 * experimentHash(((fieldId * 19) + 5))));
			var fieldSpray: vec3f = (vec3f(experimentHash(((fieldId * 23) + 1)), experimentHash(((fieldId * 29) + 2)), experimentHash(((fieldId * 31) + 3))) - 0.5);
			pos += ((((field.xyz * fieldVary) + ((fieldSpray * min(fieldPush, 0.5)) * 0.45))) * maskV);
		}
		experimentTint = (field.w * maskV);
		if ((fr.uChemistry.x > 0.001)) {
			var colony: f32 = clamp((max(0.0, field.w) * maskV), 0.0, 1.3);
			var growth: f32 = clamp(colony, 0.0, 1.0);
			var spread: vec4f = sampleExperimentField(i32(aVis.z), 1);
			var pulse: f32 = clamp((spread.z * maskV), 0.0, 1.0);
			var wave: f32 = chemistryWave(base, fr.uChemistry.z, fr.uTime, fr.uChemistryB.y);
			var cover: f32 = fr.uChemistryB.z;
			var softness: f32 = mix(0.3, 2.2, fr.uChemistryB.x);
			var reach: f32 = mix(1.9, mix(0.95, 0.2, cover), growth);
			var dome: f32;
			if ((fr.uChemistry.y < 0.5)) {
				chemBody = smoothstep(reach, (reach + (0.14 * softness)), wave);
				dome = smoothstep((reach - (0.1 * softness)), (reach + 0.9), wave);
				chemCore = smoothstep((reach + 0.3), (reach + 0.85), wave);
			} else {
				var width: f32 = (((select(0.05, 0.2, (fr.uChemistry.y < 1.5))) * mix(0.5, 1.7, cover)) * growth);
				chemBody = (1.0 - smoothstep(width, (width + ((select(0.1, 0.16, (fr.uChemistry.y < 1.5))) * softness)), abs(wave)));
				dome = chemBody;
				chemCore = smoothstep(0.55, 1.0, chemBody);
			}
			var arrival: f32 = smoothstep(0.02, 0.2, growth);
			chemBody = max((chemBody * arrival), (pulse * 0.6));
			dome = max((dome * arrival), (pulse * 0.5));
			chemRim = ((chemBody * ((1.0 - chemCore))) + (pulse * 0.8));
			var chemNormal: vec3f = select(aNormalB, mix(aNormal, aNormalB, fr.uMorph), (fr.uMorph < 0.9999));
			chemNormal = select(vec3f(0.0, 1.0, 0.0), normalize(chemNormal), (length(chemNormal) > 0.0));
			var lift: f32 = (((((dome * 0.7) + (chemCore * 0.3))) * ((0.85 + (0.25 * wave)))) * ((1.0 + (fr.uBeat * 0.3))));
			pos += ((chemNormal * lift) * fr.uChemistry.x);
		}
		var hungerInk: f32 = fr.uExperimentSim.w;
		if ((hungerInk > 0.001)) {
			var contact: vec4f = sampleExperimentField(i32(aVis.z), 1);
			autoLight = ((smoothstep(0.09, 0.75, max(contact.y, length(field.xyz))) * maskV) * hungerInk);
			var grain: f32 = experimentHash((i32(floor(((aIdx * fr.uExperimentView.w) + 0.5))) + 931));
			bite = ((smoothstep(0.23, 0.66, contact.x) * smoothstep((grain * 0.85), ((grain * 0.85) + 0.12), contact.x)) * maskV);
		}
	}
	if ((fr.uImpossible.x > 0.001)) {
		var turn: f32 = (fract((fr.uExperimentView.x / 6.2831853)) * 3.0);
		var width: f32 = mix(0.4, 0.9, fr.uImpossible.z);
		var pointId: i32 = i32(floor(((aIdx * fr.uExperimentView.w) + 0.5)));
		var lag: f32 = ((1.0 - (fr.uImpossible.y * 0.5)) + (experimentHash(((pointId * 29) + 7)) * fr.uImpossible.y));
		var first: f32 = (1.0 - smoothstep(0.06, width, (min(turn, (3.0 - turn)) * lag)));
		var second: f32 = (1.0 - smoothstep(0.06, width, (abs((turn - 1.0)) * lag)));
		var third: f32 = (1.0 - smoothstep(0.06, width, (abs((turn - 2.0)) * lag)));
		shiftGlow = (((min(1.0, (4.0 * ((((first * ((1.0 - first))) + (second * ((1.0 - second)))) + (third * ((1.0 - third))))))) * fr.uImpossibleMix.w) * fr.uImpossible.x) * maskV);
		var formNormal: vec3f = select(aNormalB, mix(aNormal, aNormalB, fr.uMorph), (fr.uMorph < 0.9999));
		formNormal = select(vec3f(0.0, 1.0, 0.0), normalize(formNormal), (length(formNormal) > 0.0));
		var idA: i32 = i32((fr.uImpossibleStyle.x + 0.5));
		var idB: i32 = i32((fr.uImpossibleStyle.y + 0.5));
		var idC: i32 = i32((fr.uImpossibleStyle.z + 0.5));
		var targetA: vec3f = (base + (((viewForm(idA, base, formNormal, pointId, fr.uExperimentView.x) - base)) * fr.uImpossibleMix.x));
		var targetB: vec3f = (base + (((viewForm(idB, base, formNormal, pointId, fr.uExperimentView.x) - base)) * fr.uImpossibleMix.y));
		var targetC: vec3f = (base + (((viewForm(idC, base, formNormal, pointId, fr.uExperimentView.x) - base)) * fr.uImpossibleMix.z));
		var q: i32 = i32(min(floor(((((f32(pointId) + 0.5)) * fr.uExperimentShapeInfo.x) / max(1.0, fr.uExperimentView.w))), (fr.uExperimentShapeInfo.x - 1.0)));
		var flags: i32 = i32(fr.uExperimentShapeInfo.z);
		var rows: i32 = i32(fr.uExperimentShapeInfo.y);
		if ((((idA == 8) && (first > 0.0001)) && (((flags % 2)) == 1))) {
			var sampleA: vec4f = textureLoad(experimentShapes, vec2i((q % 256), (q / 256)), 0);
			targetA = (sampleA.xyz + fr.uCen);
			sculptColor += (experimentColor(sampleA.w) * first);
			sculptMix += first;
		}
		if ((((idB == 8) && (second > 0.0001)) && (((((flags / 2)) % 2)) == 1))) {
			var sampleB: vec4f = textureLoad(experimentShapes, vec2i((q % 256), ((q / 256) + rows)), 0);
			targetB = (sampleB.xyz + fr.uCen);
			sculptColor += (experimentColor(sampleB.w) * second);
			sculptMix += second;
		}
		if ((((idC == 8) && (third > 0.0001)) && (flags >= 4))) {
			var sampleC: vec4f = textureLoad(experimentShapes, vec2i((q % 256), ((q / 256) + (2 * rows))), 0);
			targetC = (sampleC.xyz + fr.uCen);
			sculptColor += (experimentColor(sampleC.w) * third);
			sculptMix += third;
		}
		sculptColor /= vec3f(max(sculptMix, 0.001));
		sculptMix = ((min(1.0, sculptMix) * fr.uImpossible.x) * maskV);
		var toA: vec3f = (targetA - base);
		var toB: vec3f = (targetB - base);
		var toC: vec3f = (targetC - base);
		var axis: vec3f = vec3f(0.28, 0.88, 0.36);
		var arc: vec3f = cross(axis, ((((toA * first) * ((1.0 - first))) + ((toB * second) * ((1.0 - second)))) - ((toC * third) * ((1.0 - third)))));
		var weights: f32 = max(1.0, ((first + second) + third));
		pos += (((((((((toA * first) + (toB * second)) + (toC * third))) / weights) + (arc * fr.uImpossible.w))) * fr.uImpossible.x) * maskV);
	}
	if ((fr.uRecursion.x > 0.001)) {
		var nearLod: f32 = fr.uExperimentView.z;
		var pointId: i32 = i32(floor(((aIdx * fr.uExperimentView.w) + 0.5)));
		var draw: f32 = experimentHash(((pointId * 17) + 139));
		var levelGate: f32 = min(0.97, (((fr.uRecursion.w * fr.uRecursion.x) * maskV) * mix(0.45, 1.0, nearLod)));
		if ((draw < levelGate)) {
			var levelDraw: f32 = experimentHash(((pointId * 29) + 719));
			var first: f32 = (1.0 - smoothstep((levelGate - 0.06), levelGate, draw));
			var secondGate: f32 = mix(0.29, 0.66, nearLod);
			var thirdGate: f32 = mix(0.04, 0.25, nearLod);
			var second: f32 = (1.0 - smoothstep((secondGate - 0.06), secondGate, levelDraw));
			var third: f32 = (1.0 - smoothstep((thirdGate - 0.035), thirdGate, levelDraw));
			var row: i32 = (i32(fr.uExperimentShapeInfo.y) * 3);
			var copyCenter: vec3f = fr.uCen;
			var copyScale: f32 = 1.0;
			var copyYaw: f32 = 0.0;
			var copyLayout: f32 = fr.uRecursionStyle.w;
			for (var i: i32 = 0; (i < 3); i++) {
				if ((f32(i) >= fr.uRecursion.y)) {
					break;
				}
				var weight: f32 = (first * (select(select(third, second, (i == 1)), 1.0, (i == 0))));
				if ((weight <= 0.001)) {
					break;
				}
				var copies: f32 = max(2.0, floor((fr.uRecursionStyle.x / f32((i + 1)))));
				var groupId: f32 = floor((experimentHash((((pointId * ((41 + (i * 12)))) + 1279) + (i * 193))) * copies));
				var anchor: vec3f = (textureLoad(experimentShapes, vec2i(i32(groupId), row), 0).xyz - fr.uCen);
				var turn: f32 = ((((groupId / copies)) * 6.2831853) + (f32(i) * 0.62));
				if ((copyLayout > 1.5)) {
					var height: f32 = ((groupId / max(1.0, (copies - 1.0))) - 0.5);
					anchor = vec3f((cos((turn * 1.7)) * 0.88), (height * 1.72), (sin((turn * 1.7)) * 0.88));
				} else if ((copyLayout > 0.5)) {
					anchor = vec3f(cos(turn), (sin((turn * 2.0)) * 0.23), sin(turn));
				}
				copyCenter += (((experimentYaw(anchor, copyYaw) * fr.uRecursionStyle.y) * copyScale) * weight);
				copyYaw += ((sin((turn + 0.74)) * fr.uRecursionStyle.z) * weight);
				copyScale *= mix(1.0, fr.uRecursion.z, weight);
				experimentScale *= mix(1.0, (mix(0.42, 0.96, fr.uRecursionLook.x) + (nearLod * 0.06)), weight);
				copyShade += ((weight * fr.uRecursionLook.y) * 0.36);
			}
			pos = (copyCenter + (experimentYaw((pos - fr.uCen), copyYaw) * copyScale));
		}
	}
	if ((gScopeG > 0.01)) {
		pos += (((((vec3f(hash11((aIdx * 13.1)), hash11((aIdx * 7.7)), hash11((aIdx * 3.3))) - 0.5)) * gScopeG) * fr.uScopeQ.w) * 0.4);
	}
	if ((fr.uFr.x > 0.5)) {
		pos += ((frNrm * frLift) * 0.7);
	}
	var dkv: f32 = gDisK;
	vDk = max(max(max(dkv, gDrop), (1.0 - gGrow)), bite);
	var t: f32 = (fr.uTime - fr.uTOff);
	var disp: f32 = clamp((length((pos - base)) * 1.5), 0.0, 1.0);
	var k: f32;
	if ((fr.uColorBy < 0.5)) {
		k = clamp((disp + (fr.uBeat * 0.12)), 0.0, 1.0);
	} else if ((fr.uColorBy < 1.5)) {
		k = clamp((((pos.y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0);
	} else {
		k = fract(((aIdx * 3.0) + (t * 0.03)));
	}
	var col: vec3f = select(mix(fr.uP1, fr.uP2, (((k - 0.5)) * 2.0)), mix(fr.uP0, fr.uP1, (k * 2.0)), (k < 0.5));
	var ltC: f32 = select(1.0, gMorphLT, (fr.uMorph < 0.9999));
	var eC: f32 = select(1.0, (select(morphEase(ltC), smoothstep(0.5, 0.9, ltC), (i32((fr.uMorphS.x + 0.5)) == 2))), (fr.uMorph < 0.9999));
	var colM: vec3f = mix(aColor, aColorB, eC);
	if ((fr.uFr.x > 0.5)) {
		colM = frCol;
	}
	colM = mix(colM, sculptColor, sculptMix);
	if ((fr.uSlit.x > 0.001)) {
		var sip: f32 = floor(((aIdx * fr.uSlitG.z) + 0.5));
		var sci: f32 = glsl_mod_f(sip, fr.uSlitG.x);
		var scj: f32 = floor((sip / fr.uSlitG.x));
		var suv0: vec2f = vec2f((((sci + 0.5)) / fr.uSlitG.x), (((scj + 0.5)) / fr.uSlitG.y));
		var sm: i32 = i32((fr.uSlit.w + 0.5));
		var sf: f32;
		if ((sm == 0)) {
			sf = suv0.y;
		} else if ((sm == 1)) {
			sf = suv0.x;
		} else if ((sm == 2)) {
			sf = clamp((length((((suv0 - 0.5)) * vec2f((fr.uSlitG.x / fr.uSlitG.y), 1.0))) * 1.25), 0.0, 1.0);
		} else if ((sm == 3)) {
			sf = select((1.0 - gLum), (1.0 - gDepth), (fr.uDepth.x > 0.001));
		} else {
			sf = ((snoise(vec3f(((suv0 * vec2f((fr.uSlitG.x / fr.uSlitG.y), 1.0)) * 2.5), (fr.uTime * 0.12))) * 0.5) + 0.5);
		}
		if ((fr.uSlitP.y > 0.001)) {
			sf = fract((sf + ((fr.uTime * fr.uSlitP.y) * 0.25)));
		}
		if ((fr.uSlitP.w > 1.5)) {
			sf = (floor((sf * fr.uSlitP.w)) / ((fr.uSlitP.w - 1.0)));
		}
		sf = clamp(sf, 0.0, 1.0);
		if ((fr.uSlitP.x < 0.0)) {
			sf = (1.0 - sf);
		}
		var sd: f32 = ((sf * fr.uSlit.y) * ((fr.uSlitG.w - 1.0)));
		var s0: f32 = floor(sd);
		var sl0: i32 = i32(glsl_mod_f(((fr.uSlit.z - s0) + (fr.uSlitG.w * 8.0)), fr.uSlitG.w));
		var sl1: i32 = i32(glsl_mod_f((((fr.uSlit.z - s0) - 1.0) + (fr.uSlitG.w * 8.0)), fr.uSlitG.w));
		var scol: vec3f = mix(textureLoad(slitTex, vec3i(i32(sci), i32(scj), sl0).xy, vec3i(i32(sci), i32(scj), sl0).z, 0).rgb, textureLoad(slitTex, vec3i(i32(sci), i32(scj), sl1).xy, vec3i(i32(sci), i32(scj), sl1).z, 0).rgb, (sd - s0));
		var sk: f32 = min(fr.uSlit.x, 1.0);
		colM = mix(colM, scol, sk);
		pos.z -= ((((sf * fr.uSlit.y) * fr.uSlitP.z) * 1.2) * sk);
	}
	if ((fr.uSort.x > 0.001)) {
		var qi: f32 = floor(((aIdx * fr.uSortP.x) + 0.5));
		var qd: vec2f = textureLoad(sortTex, vec2i(i32(glsl_mod_f(qi, 2048.0)), i32(floor((qi / 2048.0)))), 0).xy;
		var qline: f32 = select(floor((qi / fr.uSortP.y)), glsl_mod_f(qi, fr.uSortP.y), (fr.uSort.w > 0.5));
		var qm: i32 = i32((fr.uSort.y + 0.5));
		var qk: f32 = 1.0;
		if ((qm == 1)) {
			qk = (0.5 + (0.5 * sin((((fr.uTime * fr.uSort.z) * 1.6) - (qline * 0.07)))));
		} else if ((qm == 2)) {
			qk = clamp((fr.uBeat * 1.4), 0.0, 1.0);
		} else if ((qm == 3)) {
			qk = (0.5 + (0.5 * sin(((fr.uTime * fr.uSort.z) * 1.2))));
		}
		qk = (((qk * qk) * ((3.0 - (2.0 * qk)))) * min(fr.uSort.x, 1.0));
		{ let _sw31 = (pos.xy + ((qd * qk) * fr.uSortP.z)); pos = vec3f(_sw31.x, _sw31.y, pos.z); }
		colM *= vec3f((1.0 + ((min((length(qd) * 6.0), 1.0) * qk) * fr.uSortP.w)));
	}
	if (((fr.uTsplit.x > 0.001) || (fr.uMrel.x > 0.001))) {
		var histTotal: f32 = (fr.uHist.x * fr.uHist.y);
		var histIndex: f32 = floor(((aIdx * histTotal) + 0.5));
		var hx: i32 = i32(glsl_mod_f(histIndex, fr.uHist.x));
		var hy: i32 = i32(floor((histIndex / fr.uHist.x)));
		var hmax: vec2i = vec2i((i32(fr.uHist.x) - 1), (i32(fr.uHist.y) - 1));
		if ((fr.uTsplit.x > 0.001)) {
			var splitMode: i32 = i32((fr.uTsplit.y + 0.5));
			var spreadAge: f32 = fr.uTsplit.z;
			var offset: vec2f = (vec2f(cos(fr.uTsplit2.y), sin(fr.uTsplit2.y)) * fr.uTsplit2.x);
			var here: vec2i = vec2i(hx, hy);
			var redAt: vec2i = here;
			var blueAt: vec2i = here;
			var greenAge: f32 = 0.0;
			var blueAge: f32 = 0.0;
			if ((splitMode != 1)) {
				greenAge = spreadAge;
				blueAge = (spreadAge * 2.0);
			}
			if ((splitMode != 0)) {
				redAt = clamp((here + vec2i(i32(floor((offset.x + 0.5))), i32(floor((offset.y + 0.5))))), vec2i(0), hmax);
				blueAt = clamp((here - vec2i(i32(floor((offset.x + 0.5))), i32(floor((offset.y + 0.5))))), vec2i(0), hmax);
			}
			var sr: vec3f = histColor(redAt.x, redAt.y, 0.0);
			var sg: vec3f = histColor(hx, hy, greenAge);
			var sb: vec3f = histColor(blueAt.x, blueAt.y, blueAge);
			var split: vec3f = vec3f(sr.r, sg.g, sb.b);
			var neutral: vec3f = ((((sr + sg) + sb)) / 3.0);
			split = (neutral + (((split - neutral)) * ((1.0 - (fr.uTsplit.w * 0.75)))));
			var splitLum: f32 = dot(split, vec3f(0.3, 0.59, 0.11));
			split = (mix(vec3f(splitLum), split, fr.uTsplit2.z) * fr.uTsplit2.w);
			colM = mix(colM, split, min(fr.uTsplit.x, 1.0));
		}
		if ((fr.uMrel.x > 0.001)) {
			var hx1: i32 = min((hx + 1), hmax.x);
			var hy1: i32 = min((hy + 1), hmax.y);
			var present: vec3f = histColor(hx, hy, 0.0);
			var presentRight: vec3f = histColor(hx1, hy, 0.0);
			var presentDown: vec3f = histColor(hx, hy1, 0.0);
			var energy: f32 = 0.0;
			var energyMax: f32 = 0.0;
			for (var i: i32 = 1; (i <= 4); i++) {
				var age: f32 = ((f32(i) * fr.uMrel.w) * 0.25);
				var past: vec3f = histColor(hx, hy, age);
				var pastRight: vec3f = histColor(hx1, hy, age);
				var pastDown: vec3f = histColor(hx, hy1, age);
				var d: f32 = (((length((present - past)) * 0.5) + (length((presentRight - pastRight)) * 0.25)) + (length((presentDown - pastDown)) * 0.25));
				energy += (d * 0.25);
				energyMax = max(energyMax, d);
			}
			energy = mix(energy, energyMax, 0.4);
			energy = (smoothstep(fr.uMrel2.x, (fr.uMrel2.x + (0.12 / max(fr.uMrel.z, 0.3))), energy) * min(1.0, ((energy * fr.uMrel.z) * 1.4)));
			energy = (((energy * energy) * ((3.0 - (2.0 * energy)))) * min(fr.uMrel.x, 1.0));
			var liftNormal: vec3f = select(aNormalB, mix(aNormal, aNormalB, fr.uMorph), (fr.uMorph < 0.9999));
			liftNormal = select(vec3f(0.0, 0.0, 1.0), normalize(liftNormal), (length(liftNormal) > 0.0));
			var liftMode: i32 = i32((fr.uMrel.y + 0.5));
			if ((liftMode == 1)) {
				var lh: f32 = experimentHash(((i32(floor(((aIdx * fr.uExperimentView.w) + 0.5))) * 5) + 11));
				var scatter: vec3f = (vec3f(experimentHash(((i32(histIndex) * 3) + 1)), experimentHash(((i32(histIndex) * 7) + 2)), experimentHash(((i32(histIndex) * 13) + 3))) - 0.5);
				pos += ((((((liftNormal * 0.7) + (scatter * 1.2))) * energy) * fr.uMrel3.x) * ((0.5 + (lh * 0.5))));
			} else if ((liftMode == 2)) {
				pos += (((vec3f(0.0, 1.0, 0.0) * energy) * fr.uMrel3.x) * 0.5);
			} else {
				pos += (((liftNormal * energy) * fr.uMrel3.x) * 0.5);
			}
			var hot: vec3f = experimentPalette((0.55 + (0.45 * energy)));
			colM = mix(colM, (hot * ((0.7 + (0.8 * energy)))), (fr.uMrel2.w * energy));
			colM *= vec3f((1.0 - ((fr.uMrel2.y * ((1.0 - energy))) * min(fr.uMrel.x, 1.0))));
			experimentScale *= (1.0 + (energy * fr.uMrel2.z));
		}
	}
	var nrmM: vec3f = mix(aNormal, aNormalB, eC);
	if (((fr.uColorBy > 2.5) && (fr.uColorBy < 3.5))) {
		col = colM;
	} else if (((fr.uColorBy > 3.5) && (fr.uColorBy < 4.5))) {
		col = fr.uSolid;
	} else if ((fr.uColorBy > 4.5)) {
		var wn: vec3f = (mat3x3f(vec3f(fr.modelMatrix[0].xyz), vec3f(fr.modelMatrix[1].xyz), vec3f(fr.modelMatrix[2].xyz)) * nrmM);
		wn = select(vec3f(0.0, 1.0, 0.0), normalize(wn), (length(wn) > 0.0));
		col = pow(((wn * 0.5) + 0.5), vec3f(2.2));
	}
	var vm: f32 = ((fr.uMorph * fr.uMorph) * ((3.0 - (2.0 * fr.uMorph))));
	var vis: f32 = mix(aVis.x, aVis.y, vm);
	var wound: f32 = max(0.0, -experimentTint);
	var rim: f32 = (smoothstep(0.05, 0.21, wound) * ((1.0 - smoothstep(0.24, 0.65, wound))));
	vColor = (((mix(col, sculptColor, sculptMix) * fr.uBright) * ((1.0 + (fr.uBeat * 0.3)))) * vis);
	vColor *= vec3f(((((1.0 - (0.32 * wound)) - (0.2 * copyShade))) * ((1.0 - bite))));
	vColor += (((((((mix(fr.uP1, fr.uP2, 0.65) * rim) * fr.uExperimentSim.z) * 0.65) + ((experimentPalette(fr.uExperimentTint.x) * autoLight) * 0.38))) * fr.uBright) * vis);
	if ((fr.uChemistry.x > 0.001)) {
		var pigment: f32 = (chemBody * fr.uExperimentSim.y);
		var hue: f32 = fr.uExperimentTint.z;
		var dye: vec3f = ((mix(experimentPalette((hue + (chemCore * 0.4))), (col * 1.6), fr.uExperimentTint.w) * fr.uBright) * vis);
		vColor = mix((vColor * ((1.0 - (0.38 * fr.uExperimentSim.y)))), ((vColor * 0.4) + (dye * 1.15)), pigment);
		vColor += (((((experimentPalette((hue + 0.45)) * chemRim) * fr.uExperimentSim.y) * (((0.4 + (0.9 * fr.uChemistry.w)) + (fr.uBeat * 0.4)))) * fr.uBright) * vis);
		experimentScale *= ((1.0 + ((chemBody * 0.44) * fr.uChemistryB.w)) + ((chemRim * 0.76) * fr.uChemistryB.w));
	}
	vColor += ((((fr.uP2 * shiftGlow) * 0.1) * fr.uBright) * vis);
	experimentScale *= ((((1.0 + (rim * 0.23)) + (shiftGlow * 0.14))) * ((1.0 - (bite * 0.78))));
	if (((fr.uPaintP.x > 0.5) && (aPaint.w > 0.002))) {
		var pa: f32 = aPaint.w;
		var cov: f32 = (1.0 - exp((-pa * 3.4)));
		cov *= mix(1.0, (0.8 + (0.4 * hash11((aIdx * 91.7)))), fr.uPaintP.y);
		var pig: vec3f = pow(max(aPaint.rgb, vec3f(0.002)), vec3f((0.7 + (0.5 * min(pa, 1.6)))));
		vColor = select(mix(vColor, (pig * fr.uBright), cov), (vColor * mix(vec3f(1.0), (pig * 1.15), cov)), (fr.uPaintP.z > 0.5));
	}
	if (((fr.uMask.x > 0.5) && (fr.uMaskShow > 0.5))) {
		vColor = mix(vColor, (fr.uP2 * 1.4), (maskV * 0.55));
	}
	if ((fr.uCh.x > 0.001)) {
		vColor *= vec3f(mix(1.0, (0.45 + (1.1 * gChN)), min(fr.uCh.x, 1.0)));
	}
	if ((fr.uHyp.x > 0.001)) {
		var hk4: f32 = clamp((((gHypW + 1.0)) * 0.5), 0.0, 1.0);
		var hc: vec3f = select(mix(fr.uP1, fr.uP2, (((hk4 - 0.5)) * 2.0)), mix(fr.uP0, fr.uP1, (hk4 * 2.0)), (hk4 < 0.5));
		vColor = mix(vColor, ((hc * fr.uBright) * ((0.55 + (0.9 * dot(vColor, vec3f(0.3, 0.59, 0.11)))))), (fr.uHypP.y * min(fr.uHyp.x, 1.0)));
	}
	if ((fr.uGen.x > 0.001)) {
		var genWrap: f32 = glsl_mod_f(gGenInk, 2.0);
		var genTint: vec3f = experimentPalette(select(genWrap, (2.0 - genWrap), (genWrap > 1.0)));
		vColor *= vec3f(mix(1.0, gGenShade, maskV));
		var genLum: f32 = dot(vColor, vec3f(0.3, 0.59, 0.11));
		vColor = mix(vColor, ((((genTint * fr.uBright) * vis) * ((0.3 + (0.75 * min((genLum / max((fr.uBright * vis), 0.05)), 1.4))))) * mix(1.0, gGenShade, 0.35)), (clamp(gGenMix, 0.0, 1.0) * maskV));
		vColor += (((((((genTint * 0.85) + vec3f(0.15))) * gGenGlow) * maskV) * fr.uBright) * vis);
		vColor = mix(vColor, (((((genTint * 0.35) + vec3f(1.0))) * max(fr.uBright, 0.6)) * vis), (clamp(gGenHot, 0.0, 0.92) * maskV));
		if (((gGenGloss > 0.001) && (dot(gGenNormal, gGenNormal) > 0.01))) {
			var wet: vec3f = normalize((fr.normalMatrix * gGenNormal));
			var face: f32 = clamp(dot(wet, vec3f(-0.4534135, 0.6549305, 0.6045513)), 0.0, 1.0);
			var shine: f32 = pow(clamp(dot(wet, vec3f(-0.2532, 0.3657, 0.8956)), 0.0, 1.0), 38.0);
			var back: f32 = pow((1.0 - clamp(abs(wet.z), 0.0, 1.0)), 3.0);
			vColor *= vec3f(mix(1.0, (0.16 + (0.95 * face)), (gGenGloss * maskV)));
			vColor += ((((((((vec3f(1.0) * shine) * 1.25) + ((genTint * back) * 0.55))) * gGenGloss) * maskV) * fr.uBright) * vis);
		}
		experimentScale *= mix(1.0, max(gGenSize, 0.05), maskV);
	}
	vColor *= vec3f((1.0 - (0.6 * gHypF)));
	if (((fr.uShade > 0.001) && (dot(nrmM, nrmM) > 0.01))) {
		var nv: vec3f = normalize((fr.normalMatrix * nrmM));
		var lit: f32 = dot(nv, vec3f(-0.4534135, 0.6549305, 0.6045513));
		var f: f32 = (0.18 + (1.05 * pow(clamp(((lit * 0.5) + 0.5), 0.0, 1.0), 1.6)));
		f *= select(1.0, mix(1.0, 0.55, clamp((-nv.z * 1.6), 0.0, 1.0)), (nv.z < 0.0));
		vColor *= vec3f(mix(1.0, f, fr.uShade));
	}
	if (((((fr.uLookP4.y > 0.001) || (fr.uLookP4.z > 0.001))) && (dot(nrmM, nrmM) > 0.01))) {
		var nvr: vec3f = normalize((fr.normalMatrix * nrmM));
		var rimF: f32 = pow((1.0 - clamp(abs(nvr.z), 0.0, 1.0)), 2.0);
		vColor += ((((((vColor * 0.7) + 0.2)) * rimF) * fr.uLookP4.y) * 1.6);
		var pearl: vec3f = (0.5 + (0.5 * cos((6.2831853 * ((((rimF * 0.9) + (hash11((aIdx * 0.37)) * 0.15)) + vec3f(0.0, 0.33, 0.67)))))));
		var lumR: f32 = dot(vColor, vec3f(0.3, 0.59, 0.11));
		vColor = mix(vColor, (pearl * ((0.35 + (lumR * 1.3)))), (fr.uLookP4.z * ((0.25 + (0.65 * rimF)))));
	}
	if ((fr.uLookP4.w > 0.001)) {
		var twk: f32 = pow((0.5 + (0.5 * sin(((fr.uTime * ((1.5 + (hash11((aIdx * 3.1)) * 4.0)))) + (hash11(aIdx) * 40.0))))), 6.0);
		vColor *= vec3f((1.0 + ((fr.uLookP4.w * 3.0) * twk)));
	}
	vGl = clamp(((sqrt(max(dot(vColor, vec3f(0.3, 0.59, 0.11)), 0.0)) * 0.85) + (((hash11((aIdx * 1.7)) - 0.5)) * 0.35)), 0.0, 1.0);
	if ((fr.uBrushParam.x > 0.001)) {
		var bGlow: f32 = 0.0;
		for (var i: i32 = 0; (i < 20); i++) {
			var age: f32 = fr.uBrushHits[i].w;
			if ((age < 0.0)) {
				continue;
			}
			var dist: f32 = distance(base, fr.uBrushHits[i].xyz);
			if ((dist < fr.uBrushParam.y)) {
				var life: f32 = (1.0 - (age / fr.uBrushParam.z));
				bGlow = max(bGlow, (((1.0 - (dist / fr.uBrushParam.y))) * life));
			}
		}
		if ((bGlow > 0.001)) {
			vColor += (((fr.uP2 * bGlow) * 2.2) * fr.uBrushParam.x);
		}
	}
	if ((fr.uHandP.x > 0.001)) {
		var hg: f32 = 0.0;
		for (var i: i32 = 0; (i < 12); i++) {
			if ((f32(i) >= fr.uHandP.w)) {
				break;
			}
			var hdst: f32 = distance(pos, fr.uHand[i].xyz);
			if ((hdst < fr.uHandP.y)) {
				hg = max(hg, (((1.0 - (hdst / fr.uHandP.y))) * (select(abs(fr.uHand[i].w), (fr.uHand[i].w - 2.0), (fr.uHand[i].w > 1.5)))));
			}
		}
		vColor += ((((fr.uP2 * hg) * hg) * 1.6) * fr.uHandP.x);
	}
	var mkv: f32 = markK(base);
	if ((mkv > 0.0)) {
		if ((fr.uMark.x < 1.5)) {
			vColor = mix(vColor, (((vec3f(1.0) - min(vColor, vec3f(1.0)))) * 1.3), mkv);
		} else if ((fr.uMark.x < 2.5)) {
			vColor = mix(vColor, (hueRot(vColor, ((fr.uTime * 2.0) + (length(base) * 6.0))) * 1.15), mkv);
		} else if ((fr.uMark.x < 3.5)) {
			var edge: f32 = (smoothstep(0.0, 0.35, mkv) * ((1.0 - smoothstep(0.35, 0.9, mkv))));
			vColor = ((vColor * ((1.0 - smoothstep(0.35, 0.9, mkv)))) + ((fr.uMarkC * edge) * 2.0));
		} else if ((fr.uMark.x < 4.5)) {
			vColor *= vec3f((1.0 + (mkv * 0.8)));
		} else if ((fr.uMark.x > 5.5)) {
			vColor += ((fr.uMarkC * mkv) * 1.8);
		}
	}
	var cvan: f32 = 0.0;
	if (((fr.uContact.z > 6.5) && (fr.uContact.x > 0.001))) {
		cvan = contactK(base);
		vColor *= vec3f((1.0 - smoothstep(0.1, 0.8, cvan)));
	}
	var sl: f32 = 0.0;
	if ((fr.uSlice.x > 0.001)) {
		var axCode: f32 = glsl_mod_f(fr.uSlice.w, 10.0);
		var nLines: f32 = max(1.0, floor((fr.uSlice.w / 10.0)));
		var c: f32 = select((select((select((((base.x + base.y)) * 0.707), base.z, (axCode < 2.5))), base.x, (axCode < 1.5))), base.y, (axCode < 0.5));
		var v: f32 = clamp((((c + 1.2)) / 2.4), 0.0, 1.0);
		if ((fr.uSliceM.x > 1.5)) {
			var d: f32 = (fr.uSlice.y - v);
			sl = (((1.0 - smoothstep(0.0, ((fr.uSlice.z * 0.3) + 0.012), abs(d)))) * fr.uSlice.x);
			vColor *= vec3f(mix(1.0, smoothstep(-0.012, 0.012, d), min(fr.uSlice.x, 1.0)));
			vColor += (((select(fr.uSliceC, (vColor * 0.25), (fr.uSliceM.z > 0.5))) * sl) * 2.4);
		} else {
			var coord: f32 = glsl_mod_f(((v * nLines) - (fr.uSlice.y * nLines)), 1.0);
			sl = (((1.0 - smoothstep((fr.uSlice.z * 0.4), fr.uSlice.z, abs((coord - 0.5))))) * fr.uSlice.x);
			vColor += (((select(fr.uSliceC, (vColor * 0.25), (fr.uSliceM.z > 0.5))) * sl) * 2.2);
		}
	}
	if ((fr.uDepth.x > 0.001)) {
		if ((fr.uDepthP.w > 1.5)) {
			var jet: vec3f = clamp(vec3f((1.5 - abs(((4.0 * gDepth) - 3.0))), (1.5 - abs(((4.0 * gDepth) - 2.0))), (1.5 - abs(((4.0 * gDepth) - 1.0)))), vec3f(0.0), vec3f(1.0));
			vColor = mix(vColor, (jet * ((0.4 + (0.95 * dot(vColor, vec3f(0.3, 0.59, 0.11)))))), 0.88);
		} else if ((fr.uDepthP.w > 0.5)) {
			vColor = vec3f(gDepth);
		}
	}
	if ((fr.uScope.x > 0.001)) {
		vColor = mix(vColor, (fr.uScopeC * 1.4), (fr.uScopeQ.x * gScopeT));
		vColor += (((fr.uScopeC * gScopeG) * fr.uScopeQ.z) * 3.0);
	}
	if ((gGl > 0.0)) {
		vColor *= vec3f((0.55 + (0.45 * hash11((floor((fr.uTime * 24.0)) + floor((pos.y * 14.0)))))));
		vColor *= vec3f((1.0 - ((0.45 * min(gGl, 1.0)) * step(0.5, fract((pos.y * 38.0))))));
		if ((gCh > -0.5)) {
			vColor = mix(vColor, (vColor * vec3f(select(0.05, 2.2, (gCh < 0.5)), select(0.05, 2.2, (abs((gCh - 1.0)) < 0.5)), select(0.05, 2.2, (gCh > 1.5)))), min(1.0, gGl));
		}
		vColor += ((vec3f(0.25, 0.3, 0.35) * gBurst) * min(gGl, 1.0));
	}
	if ((fr.uGrowP.z > 0.5)) {
		vColor += ((mix(vec3f(0.3, 0.95, 0.4), fr.uP2, 0.3) * pow(gGrowE, 1.6)) * 0.55);
	}
	if ((dkv > 0.0)) {
		var edge: f32 = (smoothstep(0.02, 0.25, dkv) * ((1.0 - smoothstep(0.25, 0.75, dkv))));
		if (((fr.uDisP.x > 0.5) && (fr.uDisP.x < 1.5))) {
			vColor += ((vec3f(1.0, 0.42, 0.08) * edge) * 2.4);
		} else {
			vColor += (((fr.uP2 * edge) * fr.uDisQ.z) * 2.0);
		}
	}
	var mkm: f32 = 0.0;
	if (((fr.uMorph < 0.9999) && (fr.uMorphO.z > 0.001))) {
		mkm = (sin((gMorphLT * 3.1415926535)) * fr.uMorphO.z);
		vColor += (((vColor * mkm) * 1.1) + ((fr.uP2 * mkm) * 0.25));
	}
	var mfs: f32 = select(1.0, mix(1.0, fr.uMorphD.w, sin((gMorphLT * 3.1415926535))), (fr.uMorph < 0.9999));
	if (((fr.uSettle >= 0.0) && (fr.uSettle < 1.0))) {
		var yS: f32 = clamp((((base.y - fr.uYR.x)) / max((fr.uYR.y - fr.uYR.x), 1e-4)), 0.0, 1.0);
		var dd: f32 = (((yS - (((fr.uSettle * 1.35) - 0.15)))) / 0.14);
		var band: f32 = (exp((-dd * dd)) * ((1.0 - fr.uSettle)));
		mkm += (band * 1.0);
		vColor += (((vColor * band) * 0.9) + ((fr.uP2 * band) * 0.2));
		pos += ((normalize((vec3f(pos.x, 0.0, pos.z) + vec3f(1e-4))) * band) * 0.03);
	}
	var shSzMul: f32 = 1.0;
	if ((fr.uShoot.x > 0.001)) {
		var bsh: vec3f = (base - fr.uCen);
		var nsh: vec3f = select(normalize((bsh + vec3f(1e-4))), normalize(nrmM), (dot(nrmM, nrmM) > 0.01));
		var shOff: vec3f = vec3f(0.0);
		var shK: f32 = 0.0;
		var hsh: f32 = hash11((aIdx * 3.77));
		var shFam: bool = ((((fr.uShoot.y > 1.5) && (fr.uShoot.y < 2.5))) || (fr.uShoot.y > 3.5));
		var bm: f32 = 0.0;
		var bd: f32 = 1.0;
		var bs: vec4f = vec4f(0.0);
		var bn: vec4f = vec4f(0.0, 0.0, 1.0, 1.0);
		for (var i: i32 = 0; (i < 24); i++) {
			var sd: vec4f = fr.uShootS[i];
			if ((sd.w < 0.002)) {
				continue;
			}
			var dsh: f32 = (distance(base, sd.xyz) / fr.uShoot.z);
			if ((dsh >= 1.0)) {
				continue;
			}
			if (shFam) {
				var m: f32 = (1.0 - smoothstep((1.0 - max(fr.uShootE.x, 0.02)), 1.0, dsh));
				if ((m > bm)) {
					bm = m;
					bd = dsh;
					bs = sd;
					bn = fr.uShootN[i];
				}
				continue;
			}
			var pr: f32 = (1.0 - dsh);
			var grow: f32 = (sd.w * fr.uShoot.w);
			if ((fr.uShoot.y < 0.5)) {
				pr = ((pr * pr) * pr);
				shOff += ((nsh * pr) * grow);
			} else if ((fr.uShoot.y < 1.5)) {
				pr = ((pr * pr) * ((3.0 - (2.0 * pr))));
				shOff += (((nsh * pr) * grow) * 0.55);
			} else {
				pr = (pr * pr);
				var ph: f32 = ((fr.uShootP.z * 2.2) + (f32(i) * 1.7));
				var side: vec3f = normalize((cross(nsh, vec3f(0.31, 0.92, 0.23)) + vec3f(1e-4)));
				shOff += (((nsh * pr) * grow) + ((((side * sin((ph + (dsh * 9.0)))) * pr) * grow) * ((0.25 + (0.6 * fr.uShootP.y)))));
			}
			shK = max(shK, (pr * min((sd.w * 1.5), 1.0)));
		}
		if ((shFam && (bm > 0.0))) {
			var d: f32 = (bs.w * ((1.0 - (fr.uShootE.y * hsh))));
			var stp: f32 = max(fr.uShootD.y, 0.005);
			var dn: vec3f = select(normalize(((bs.xyz - fr.uCen) + vec3f(1e-4))), normalize(bn.xyz), (length(bn.xyz) > 0.01));
			if (((fr.uShootD.x > 0.5) && (fr.uShootD.x < 1.5))) {
				dn = normalize(((bs.xyz - fr.uCen) + vec3f(1e-4)));
			} else if (((fr.uShootD.x > 1.5) && (fr.uShootD.x < 2.5))) {
				dn = vec3f(0.0, 1.0, 0.0);
			} else if ((fr.uShootD.x > 2.5)) {
				dn = normalize((vec3f(fr.modelViewMatrix[0][2], fr.modelViewMatrix[1][2], fr.modelViewMatrix[2][2]) + vec3f(1e-5)));
			}
			var md: f32 = fr.uShoot.y;
			var off: vec3f;
			if ((md < 2.5)) {
				off = ((dn * d) * bm);
			} else if ((md < 4.5)) {
				var tt: f32 = hash11((aIdx * 5.13));
				var pf: f32 = (pow(tt, 0.75) * smoothstep(0.0, 0.6, bm));
				var prel: vec3f = (base - bs.xyz);
				off = (((dn * d) * pf) - ((((prel - (dn * dot(dn, prel)))) * fr.uShootE.z) * clamp((((d * pf) * 1.5) / fr.uShoot.z), 0.0, 1.0)));
			} else if ((md < 5.5)) {
				var tiers: f32 = max(fr.uShootD.z, 2.0);
				var ring: f32 = min(floor(((((1.0 - bd)) * tiers) + 0.001)), (tiers - 1.0));
				off = (((dn * d) * mix(0.25, 1.0, (ring / ((tiers - 1.0))))) * bm);
			} else if ((md < 6.5)) {
				var cl: vec3f = floor((base / max((fr.uShoot.z * ((0.08 + (0.55 * fr.uShootD.z)))), 0.01)));
				var hc: f32 = hash11(dot(cl, vec3f(17.13, 31.71, 57.29)));
				var tilt: vec3f = (vec3f(hash11((hc * 91.0)), hash11((hc * 57.0)), hash11((hc * 33.0))) - 0.5);
				off = (((normalize((dn + (tilt * 0.7))) * d) * ((0.45 + (hc * 1.1)))) * bm);
			} else if ((md < 7.5)) {
				var layer: f32 = floor((hash11((aIdx * 9.71)) * max(fr.uShootD.z, 2.0)));
				off = ((dn * max(0.0, (d - ((layer * stp) * 0.75)))) * bm);
			} else if ((md < 8.5)) {
				var rel: vec3f = (base - bs.xyz);
				var ang: f32 = (((d / stp) * 0.6) * fr.uShootD.z);
				var ca: f32 = cos(ang);
				var sa: f32 = sin(ang);
				var rr: vec3f = (((rel * ca) + (cross(dn, rel) * sa)) + ((dn * dot(dn, rel)) * ((1.0 - ca))));
				off = ((((rr - rel) + (dn * d))) * bm);
			} else {
				var rd: vec3f = (vec3f(hash11((aIdx * 1.3)), hash11((aIdx * 2.9)), hash11((aIdx * 5.1))) - 0.5);
				off = (((normalize((dn + (rd * fr.uShootD.z))) * d) * ((0.35 + (hash11((aIdx * 7.7)) * 1.3)))) * bm);
			}
			off += ((((vec3f(sin(((fr.uShootP.z * 1.7) + (hsh * 6.283))), cos(((fr.uShootP.z * 1.3) + (hsh * 4.1))), sin(((fr.uShootP.z * 1.1) + (hsh * 2.7)))) * 0.03) * min(d, 1.0)) * fr.uShootP.y) * bm);
			shOff += off;
			var stK: f32 = clamp((d / stp), 0.0, 1.0);
			shK = max(shK, (bm * stK));
			shSzMul = (1.0 + ((bm * stK) * fr.uShootP.w));
			vColor *= vec3f(mix(1.0, bn.w, bm));
			shSzMul *= mix(1.0, max(bn.w, 0.05), bm);
		}
		if (!shFam) {
			shOff *= vec3f((1.0 + ((fr.uShootP.y * 0.1) * sin(((fr.uShootP.z * 3.0) + (hsh * 6.283))))));
		}
		pos += (shOff * min(fr.uShoot.x, 1.0));
		vColor += ((((((fr.uP2 * 1.4) + (vColor * 0.3))) * shK) * fr.uShootP.x) * min(fr.uShoot.x, 1.0));
	}
	if ((fr.uScr.x > 0.001)) {
		var bsx: vec3f = (base - fr.uCen);
		var hyx: f32 = max((fr.uYR.y - fr.uYR.x), 1e-4);
		var arx: f32 = max(fr.uScrP.w, 0.05);
		var suv: vec2f;
		var smask: f32 = 1.0;
		if ((fr.uScr.y < 0.5)) {
			suv = vec2f(((atan2(bsx.z, bsx.x) / 6.2831853) + 0.5), clamp((((base.y - fr.uYR.x)) / hyx), 0.0, 1.0));
			suv.x = fract(((((suv.x - 0.5)) / fr.uScr.z) + 0.5));
		} else if (((fr.uScr.y < 1.5) || (fr.uScr.y > 2.5))) {
			suv = vec2f((0.5 + (bsx.x / ((hyx * arx)))), (0.5 + (((base.y - (((fr.uYR.x + fr.uYR.y)) * 0.5))) / hyx)));
			suv = ((((suv - 0.5)) / fr.uScr.z) + 0.5);
			var cr: f32 = cos(fr.uScrP.x);
			var sr: f32 = sin(fr.uScrP.x);
			suv = (vec2f(((cr * ((suv.x - 0.5))) - (sr * ((suv.y - 0.5)))), ((sr * ((suv.x - 0.5))) + (cr * ((suv.y - 0.5))))) + 0.5);
			smask = (((step(0.0, suv.x) * step(suv.x, 1.0)) * step(0.0, suv.y)) * step(suv.y, 1.0));
			if ((dot(nrmM, nrmM) > 0.01)) {
				smask *= smoothstep(-0.35, 0.25, nrmM.z);
			}
		} else {
			var cpx: vec4f = ((fr.projectionMatrix * fr.modelViewMatrix) * vec4f(pos, 1.0));
			var nd: vec2f = (cpx.xy / max(cpx.w, 1e-4));
			var scrAsp: f32 = (fr.projectionMatrix[1][1] / fr.projectionMatrix[0][0]);
			suv = vec2f((0.5 + (((nd.x * 0.5) * scrAsp) / arx)), (0.5 + (nd.y * 0.5)));
			suv = ((((suv - 0.5)) / fr.uScr.z) + 0.5);
			var cr: f32 = cos(fr.uScrP.x);
			var sr: f32 = sin(fr.uScrP.x);
			suv = (vec2f(((cr * ((suv.x - 0.5))) - (sr * ((suv.y - 0.5)))), ((sr * ((suv.x - 0.5))) + (cr * ((suv.y - 0.5))))) + 0.5);
			smask = (((step(0.0, suv.x) * step(suv.x, 1.0)) * step(0.0, suv.y)) * step(suv.y, 1.0));
		}
		var scr: vec3f = (textureSampleLevel(scrTex, linSamp, clamp(suv, vec2f(0.0), vec2f(1.0)), 0.0).rgb * fr.uScr.w);
		var slum: f32 = dot(scr, vec3f(0.3, 0.59, 0.11));
		var sdv: f32 = 0.0;
		if ((fr.uScrD.x > 0.5)) {
			sdv = select(textureSampleLevel(scrDep, linSamp, clamp(suv, vec2f(0.0), vec2f(1.0)), 0.0).r, clamp((slum / max(fr.uScr.w, 0.05)), 0.0, 1.0), (fr.uScrD.x < 1.5));
			sdv = clamp(((((sdv - 0.5)) * fr.uScrD.w) + 0.5), 0.0, 1.0);
			if ((fr.uScrD.z < 0.0)) {
				sdv = (1.0 - sdv);
			}
			if ((fr.uScrQ.x > 0.5)) {
				scr = vec3f(sdv);
			}
		}
		var smem: vec4f = vec4f(0.0);
		if ((fr.uScrQ.y > 0.5)) {
			var smi: f32 = floor(((aIdx * fr.uScrMN) + 0.5));
			smem = textureLoad(scrMTex, vec2i(i32(glsl_mod_f(smi, 2048.0)), i32(floor((smi / 2048.0)))), 0);
			{ let _sw32 = ((smem.rgb * smem.rgb) * 4.0); smem = vec4f(_sw32.x, _sw32.y, _sw32.z, smem.w); }
			scr = max(scr, smem.rgb);
		}
		vColor = mix(vColor, mix((vColor * 0.35), scr, fr.uScrP.z), (smask * fr.uScr.x));
		if ((fr.uScrQ.y > 0.5)) {
			vColor = mix(vColor, mix((vColor * 0.35), smem.rgb, fr.uScrP.z), ((smem.a * ((1.0 - smask))) * fr.uScr.x));
		}
		if ((fr.uScrD.x > 0.5)) {
			var dirn: vec3f = select(normalize((bsx + vec3f(1e-4))), normalize(nrmM), (dot(nrmM, nrmM) > 0.01));
			pos += (((((dirn * sdv) * fr.uScrD.y) * 0.45) * smask) * fr.uScr.x);
		}
	}
	if ((gCrumbleLive > 0.5)) {
		pos = gCrumblePos;
		vColor *= vec3f((1.0 - (gCrumbleFade * 0.85)));
	}
	vD = disp;
	var mv: vec4f = (fr.modelViewMatrix * vec4f(pos, 1.0));
	if ((fr.uLookP3.x > 0.001)) {
		var fogT: f32 = clamp((((((-mv.z - fr.uLookP3.y)) / max(fr.uLookP5.x, 0.05)) * 0.5) + 0.5), 0.0, 1.0);
		vDk = max(vDk, ((fr.uLookP3.x * 0.92) * smoothstep(0.2, 1.0, fogT)));
	}
	gl_Position = (fr.projectionMatrix * mv);
	var szNoise: f32 = 1.0;
	if ((fr.uLookP2.x > 0.001)) {
		szNoise = (1.0 + (fr.uLookP2.x * ((snoise(((base * 2.2) + (fr.uTime * 0.4))) * 0.75))));
	}
	var szAudio: f32 = 1.0;
	if ((fr.uLookP2.y > 0.001)) {
		var bandAudio: f32 = mix(fr.uBeat, fr.uSpec.x, step(0.0, base.y));
		szAudio = (1.0 + (fr.uLookP2.y * (((bandAudio * 1.2) * ((0.6 + (0.4 * sin((aIdx * 62.8)))))))));
	}
	var coc: f32 = 0.0;
	if ((fr.uDof.x > 0.5)) {
		var viewDist: f32 = -mv.z;
		coc = clamp((abs((viewDist - fr.uDof.y)) / max(0.05, fr.uDof.z)), 0.0, 1.0);
	}
	vCoc = coc;
	var s: f32 = (((((fr.uSize * fr.uPR) * (((((1.0 + (disp * 0.5)) + (fr.uBeat * 0.2)) + (sl * 1.2)) + (mkm * 0.7)))) * fr.uGlyph.y) * fr.uFr6.x) * mfs);
	s *= shSzMul;
	s *= ((((((max(0.15, (szNoise * szAudio)) * ((1.0 - (fr.uDisQ.w * dkv)))) * mix(0.3, 1.0, gGrow)) * ((1.0 + (select(0.0, (mkv * 0.9), ((fr.uMark.x > 3.5) && (fr.uMark.x < 4.5))))))) * ((1.0 - (0.6 * (select(0.0, smoothstep(0.35, 0.9, mkv), ((fr.uMark.x > 2.5) && (fr.uMark.x < 3.5)))))))) * ((1.0 - (0.7 * smoothstep(0.3, 0.8, cvan))))) * ((0.25 + (0.75 * vis))));
	s *= ((1.0 + (coc * 2.4)));
	s *= (1.0 - (0.85 * gHypF));
	s *= (((((1.0 + (gScopeT * fr.uScopeQ.y)) + ((gScopeG * fr.uScopeQ.z) * 2.5)) + (gDepthG * 0.8))) * ((1.0 - gScopeD)));
	var sMod: f32 = (((s * experimentScale) * ((1.0 - (0.45 * gCrumbleFade)))) / max((fr.uSize * fr.uPR), 0.0001));
	s *= select(0.73, ((0.73 * fr.uAtt) / max(-mv.z, (fr.uAtt * 0.1))), (fr.uAtt > 0.001));
	s *= (1.0 + (0.5 * fr.uLookP3.z));
	if ((fr.uAdd > 0.5)) {
		s *= (0.5 + fr.uGlow);
	}
	gl_PointSize = clamp(((s * experimentScale) * ((1.0 - (0.45 * gCrumbleFade)))), 1.0, 95.0);
	vSp = vec4f(0.0);
	if ((fr.uSplat.x > 0.5)) {
		var si: i32 = (i32(((aIdx * fr.uSplat.w) + 0.5)) * 2);
		var sst: vec2i = vec2i((si % 2048), (si / 2048));
		var sca: vec4f = textureLoad(splatTex, sst, 0);
		var scb: vec4f = textureLoad(splatTex, (sst + vec2i(1, 0)), 0);
		if ((scb.w > 0.5)) {
			var eqf: f32 = clamp(pow((fr.uLookP5.w / sqrt(max(((((sca.x + sca.w) + scb.y)) / 3.0), 1e-24))), fr.uLookP5.y), 0.25, 4.0);
			var sk: f32 = ((sMod * fr.uSplat.y) * eqf);
			var sr0: vec3f = (vec3f(sca.x, sca.y, sca.z) * ((sk * sk)));
			var sr1: vec3f = (vec3f(sca.y, sca.w, scb.x) * ((sk * sk)));
			var sr2: vec3f = (vec3f(sca.z, scb.x, scb.y) * ((sk * sk)));
			var sfoc: vec2f = ((vec2f(fr.projectionMatrix[0][0], fr.projectionMatrix[1][1]) * 0.5) * fr.uPx);
			var j0: vec3f = vec3f(sfoc.x, 0.0, 0.0);
			var j1: vec3f = vec3f(0.0, sfoc.y, 0.0);
			if ((fr.projectionMatrix[3][3] < 0.5)) {
				var siz: f32 = (1.0 / mv.z);
				j0 = vec3f((sfoc.x * siz), 0.0, (((-sfoc.x * mv.x) * siz) * siz));
				j1 = vec3f(0.0, (sfoc.y * siz), (((-sfoc.y * mv.y) * siz) * siz));
			}
			var mc0: vec3f = fr.modelViewMatrix[0].xyz;
			var mc1: vec3f = fr.modelViewMatrix[1].xyz;
			var mc2: vec3f = fr.modelViewMatrix[2].xyz;
			var t0: vec3f = vec3f(dot(mc0, j0), dot(mc1, j0), dot(mc2, j0));
			var t1: vec3f = vec3f(dot(mc0, j1), dot(mc1, j1), dot(mc2, j1));
			var v0: vec3f = vec3f(dot(sr0, t0), dot(sr1, t0), dot(sr2, t0));
			var v1: vec3f = vec3f(dot(sr0, t1), dot(sr1, t1), dot(sr2, t1));
			var qa: f32 = (dot(t0, v0) + 0.3);
			var qd: f32 = (dot(t1, v1) + 0.3);
			var qb: f32 = dot(t0, v1);
			var qdet: f32 = ((qa * qd) - (qb * qb));
			var qmid: f32 = (0.5 * ((qa + qd)));
			var spw: f32 = min(4.0, (log(max((min(scb.z, 0.99) * 40.0), 1e-4)) / fr.uLookP5.z));
			var qside: f32 = (2.0 * sqrt(((2.0 * max(spw, 0.2)) * ((qmid + sqrt(max(0.0, ((qmid * qmid) - qdet))))))));
			if ((spw <= 0.0)) {
				vSp.w = -1.0;
			} else if ((qdet > 0.0)) {
				gl_PointSize = clamp(qside, 1.0, fr.uSplat.z);
				vSp = vec4f((vec3f(qd, -qb, qa) * (((qside * qside) / qdet))), min(scb.z, 0.99));
				vD = spw;
			}
		}
	}
	if ((((((((gScopeD > 0.97) || (dkv > 0.97)) || (gDrop > 0.5)) || (gGrow < 0.03)) || (gHypF > 0.97)) || (bite > 0.97)) || (gGenHide > 0.97))) {
		gl_Position = vec4f(2.0, 2.0, 2.0, 1.0);
		gl_PointSize = 0.0;
	}
}


@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
	let i = gid.x;
	let count = arrayLength(&inP0) / 2u;
	if (i >= count) { return; }
	let o = inP0[i];
	let t = inP0[count + i];
	let ca = inP1[i];
	let cb = inP1[count + i];
	let na = inP2[i];
	let sc = inP3[i];
	aOrigin = o.xyz;
	aHide = o.w;
	aTarget = t.xyz;
	aDepth = t.w;
	aColor = ca.rgb;
	aPath = ca.w;
	aColorB = cb.rgb;
	aVis = vec3f(cb.w, na.w, inP2[count + i].w);
	aNormal = na.xyz;
	aNormalB = inP2[count + i].xyz;
	aSculpt = sc.xyz;

	aIdx = sc.w;
	aPaint = inP3[count + i];
	main_();
	outA[i] = gl_Position;
	outB[i] = vec4f(vColor, gl_PointSize);
	outC[i] = vec4f(vD, vDk, vCoc, vGl);
	outD[i] = vSp;
}
`;
