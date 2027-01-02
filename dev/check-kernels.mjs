import { registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (path) => import(pathToFileURL(join(root, path)).href);

const SKIN_TOLERANCE = 2e-5;
const SKIN_SIZES = [1999, 2000, 20001, 150000, 1000000];
const FRAME_SIZES = [[7, 5], [33, 19], [377, 212], [640, 360], [1280, 720]];
const FRAMES = 40;

function seeded(seed) {
	let s = seed;
	return () => {
		s ^= s << 13;
		s ^= s >>> 17;
		s ^= s << 5;
		return (s >>> 0) / 4294967296;
	};
}

function timed(work, runs) {
	const spans = [];
	for (let i = 0; i < runs; i++) {
		const start = performance.now();
		work(i);
		spans.push(performance.now() - start);
	}
	spans.sort((a, b) => a - b);
	return spans[spans.length >> 1];
}

function randomMatrix(THREE, random) {
	const turn = new THREE.Euler(random() * 6, random() * 6, random() * 6);
	const place = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5);
	const size = new THREE.Vector3(0.6 + random(), 0.6 + random(), 0.6 + random());
	return new THREE.Matrix4().compose(place, new THREE.Quaternion().setFromEuler(turn), size);
}

function skinnedCloud(THREE, count, bones, withNormals) {
	const random = seeded(count + bones);
	const skinned = new THREE.Object3D();
	skinned.bindMatrixInverse = randomMatrix(THREE, random);
	skinned.skeleton = { boneMatrices: new Float32Array(bones * 16) };
	const rigid = Array.from({ length: 300 }, () => new THREE.Object3D());
	for (const mesh of [skinned, ...rigid]) {
		mesh.matrixAutoUpdate = false;
		mesh.matrix.copy(randomMatrix(THREE, random));
		mesh.updateWorldMatrix(true, false);
	}
	for (let i = 0; i < bones; i++) randomMatrix(THREE, random).toArray(skinned.skeleton.boneMatrices, i * 16);
	const anim = {
		parts: [{ skinned: true, mesh: skinned }, ...rigid.map((mesh) => ({ skinned: false, mesh }))],
		part: Uint16Array.from({ length: count }, () => (random() < 0.9 ? 0 : 1 + Math.floor(random() * rigid.length))),
		bp: Float32Array.from({ length: count * 3 }, () => random() * 2 - 1),
		bi: Uint16Array.from({ length: count * 4 }, () => Math.floor(random() * bones)),
		bw: new Float32Array(count * 4),
		bn: withNormals ? Float32Array.from({ length: count * 3 }, () => random() * 2 - 1) : null,
	};
	for (let i = 0; i < count; i++) {
		const used = Math.floor(random() * 5);
		for (let j = 0; j < used; j++) anim.bw[i * 4 + Math.floor(random() * 4)] = random();
		if (anim.bn && random() < 0.01) anim.bn.fill(0, i * 3, i * 3 + 3);
	}
	return { anim, norm: { cx: 0.2, cy: -0.1, cz: 0.3, k: 1.7 } };
}

function videoFrames(cols, rows) {
	const random = seeded(cols * rows);
	return Array.from({ length: FRAMES }, (_, f) => {
		const rgb = new Uint8Array(cols * rows * 3);
		const cut = f > FRAMES * 0.7 ? 90 : 0;
		const at = ((f % 24) / 24) * cols;
		for (let y = 0, k = 0; y < rows; y++) {
			for (let x = 0; x < cols; x++, k += 3) {
				const inside = f < 30 && (x - at) ** 2 + (y - rows / 2) ** 2 < (rows / 4) ** 2;
				const light = inside ? 230 : 60 + cut + ((x * 7 + y * 3) % 40) + random() * 6;
				rgb[k] = light;
				rgb[k + 1] = light * 0.8;
				rgb[k + 2] = 200 - light * 0.5;
			}
		}
		return rgb;
	});
}

async function measure() {
	const kernels = await load('src/core/kernels.js');
	await kernels.kernelsReady;
	const THREE = await import('three');
	const { evalAnimPoints } = await load('src/animation/anim-controller.js');
	const { shapeBounds } = await load('src/effects/engine/shape-state.js');
	const { MotionMap } = await load('src/effects/engine/video-motion.js');
	const skins = [];
	for (const count of SKIN_SIZES) {
		for (const normals of [true, false]) {
			const { anim, norm } = skinnedCloud(THREE, count, 60, normals);
			const out = new Float32Array(count * 3);
			const outNormal = normals ? new Float32Array(count * 3) : null;
			let bounds;
			const pose = () => {
				bounds = evalAnimPoints(anim, norm, out, outNormal) || shapeBounds(out);
			};
			const start = performance.now();
			pose();
			const first = performance.now() - start;
			const ms = timed(pose, 15);
			skins.push({ name: `поза ${count}${normals ? ' с нормалями' : ''}`, ms, first, out, outNormal, bounds });
		}
	}
	const motions = [];
	for (const [cols, rows] of FRAME_SIZES) {
		const frames = videoFrames(cols, rows);
		const map = new MotionMap(cols, rows);
		const alphas = [];
		const bodies = [];
		const ms = timed((i) => {
			map.feed(frames[i], i < FRAMES / 2 ? undefined : { gain: 4, threshold: 0.02, memory: 30 });
			alphas.push(map.alpha.slice());
			bodies.push(Array.from(map.body.subarray(0, map.bodyCount)));
		}, FRAMES);
		motions.push({ name: `движение ${cols}x${rows}`, ms, alphas, bodies });
	}
	return { on: kernels.hasKernels(), skins, motions };
}

function worstGap(a, b) {
	let worst = 0;
	for (let i = 0; i < a.length; i++) {
		const gap = Math.abs(a[i] - b[i]);
		if (!(gap <= worst)) worst = gap;
	}
	return worst;
}

function report(name, ok, plain, fast, note) {
	console.log(`${ok ? 'ок    ' : 'ОШИБКА'} ${name.padEnd(28)} JS ${plain.toFixed(2).padStart(7)} мс   WASM ${fast.toFixed(2).padStart(7)} мс   ${(plain / fast).toFixed(1).padStart(5)}x   ${note}`);
	if (!ok) process.exitCode = 1;
}

function compare(plain, fast) {
	if (plain.on || !fast.on) {
		console.log('ОШИБКА: ядра должны быть выключены в первом прогоне и включены во втором');
		process.exitCode = 1;
	}
	plain.skins.forEach((a, i) => {
		const b = fast.skins[i];
		const gap = Math.max(worstGap(a.out, b.out), worstGap(a.bounds, b.bounds), a.outNormal ? worstGap(a.outNormal, b.outNormal) : 0);
		report(a.name, gap <= SKIN_TOLERANCE, a.ms, b.ms, `расхождение ${gap.toExponential(1)}, первый вызов ${b.first.toFixed(1)} мс`);
	});
	plain.motions.forEach((a, i) => {
		const b = fast.motions[i];
		let cells = 0, total = 0, far = 0, moved = 0, bodyTotal = 0;
		a.alphas.forEach((alpha, f) => {
			for (let k = 0; k < alpha.length; k++) {
				const gap = Math.abs((alpha[k] & 127) - (b.alphas[f][k] & 127));
				total++;
				if (gap) cells++;
				if (gap > 1) far++;
			}
			const known = new Set(a.bodies[f]);
			const other = new Set(b.bodies[f]);
			bodyTotal += known.size;
			for (const cell of known) if (!other.has(cell)) moved++;
			for (const cell of other) if (!known.has(cell)) moved++;
		});
		const ok = far === 0 && cells <= total * 1e-3 && moved <= bodyTotal * 1e-4 + 1;
		report(a.name, ok, a.ms, b.ms, `отличий на 1/127: ${cells} из ${total}, в силуэте ${moved} из ${bodyTotal}`);
	});
}

if (isMainThread) {
	const runs = [];
	for (const plain of [true, false]) {
		runs.push(
			await new Promise((resolve, reject) => {
				const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { plain } });
				worker.once('message', resolve);
				worker.once('error', reject);
			}),
		);
	}
	compare(...runs);
	if (!process.exitCode) console.log('Результаты JS и WebAssembly совпадают.');
} else {
	registerHooks({
		resolve: (name, context, next) => (name === 'three' ? { url: pathToFileURL(join(root, 'vendor/three/build/three.module.js')).href, shortCircuit: true } : next(name, context)),
	});
	if (workerData.plain) globalThis.WebAssembly = undefined;
	parentPort.postMessage(await measure());
}
