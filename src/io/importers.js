import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { ColladaLoader } from 'three/addons/loaders/ColladaLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { TDSLoader } from 'three/addons/loaders/TDSLoader.js';
import { ThreeMFLoader } from 'three/addons/loaders/3MFLoader.js';
import { PCDLoader } from 'three/addons/loaders/PCDLoader.js';
import { XYZLoader } from 'three/addons/loaders/XYZLoader.js';
import { AMFLoader } from 'three/addons/loaders/AMFLoader.js';
import { USDZLoader } from 'three/addons/loaders/USDZLoader.js';
import { TGALoader } from 'three/addons/loaders/TGALoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { unzipSync } from 'three/addons/libs/fflate.module.js';
import { extOf, baseName, stripExt, yieldUI } from '../core/util.js';
import { parseSplatPLY, parseCompressedPLY, parseSplatFile } from './splat-formats.js';
import { translateSplat } from '../points/splat-tools.js';
import { weldExact } from '../core/geom.js';
import { toStandard, finalizeMaterial, fillTextureFromFile, loadTextureFile, detectSlot, assignTexture, slotByKey, SLOTS } from '../scene/materials.js';

export const MODEL_FORMATS = {
	obj: 'Wavefront OBJ',
	glb: 'glTF Binary',
	gltf: 'glTF',
	fbx: 'Autodesk FBX',
	dae: 'Collada',
	stl: 'STL',
	ply: 'PLY',
	splat: 'Гауссовы сплаты',
	'3ds': '3D Studio',
	'3mf': '3MF',
	pcd: 'PCD (облако точек)',
	xyz: 'XYZ (облако точек)',
	amf: 'AMF',
	usdz: 'USDZ',
	off: 'OFF',
};
export const IMAGE_EXT = ['png', 'apng', 'jpg', 'jpeg', 'jpe', 'jfif', 'pjpeg', 'webp', 'bmp', 'gif', 'tga', 'avif', 'heic', 'heif', 'svg', 'ico', 'tif', 'tiff'];
const isModelFile = (f) => extOf(f.name) in MODEL_FORMATS;
const isImageFile = (f) => IMAGE_EXT.includes(extOf(f.name));

export const ACCEPT_ALL = ['.zip', '.mtl', '.bin', ...Object.keys(MODEL_FORMATS).map((e) => '.' + e), ...IMAGE_EXT.map((e) => '.' + e), '.mp4', '.webm', '.mov', '.pcv'].join(',');

function resourcePath(path) {
	const parts = [];
	for (const part of path.replace(/\\/g, '/').split('/')) {
		if (part === '..') parts.pop();
		else if (part && part !== '.') parts.push(part);
	}
	return parts.join('/');
}

class ResourceMap {
	constructor(files, archiveEntries) {
		this.files = files;
		this.archiveEntries = archiveEntries;
		this.byPath = new Map();
		this.byName = new Map();
		this.byStem = new Map();
		this.urls = new Map();
		this.usedImages = new Set();
		for (const f of files) {
			const archive = this.archiveOf(f);
			const path = this.pathOf(f);
			const name = baseName(path).toLowerCase();
			if (!this.byPath.has(archive)) this.byPath.set(archive, new Map());
			this.byPath.get(archive).set(path, f);
			for (const [index, key] of [[this.byName, name], [this.byStem, stripExt(name)]]) {
				if (!index.has(key)) index.set(key, []);
				index.get(key).push(f);
			}
		}
	}
	archiveOf(file) {
		return this.archiveEntries.get(file)?.archive || null;
	}
	pathOf(file) {
		return resourcePath(this.archiveEntries.get(file)?.path || file.webkitRelativePath || file.name);
	}
	find(path, source) {
		if (!path) return null;
		try {
			path = decodeURIComponent(path);
		} catch (e) {
		}
		const archive = this.archiveOf(source);
		const index = this.byPath.get(archive);
		const sourcePath = this.pathOf(source);
		const dir = sourcePath.slice(0, sourcePath.lastIndexOf('/') + 1);
		const relative = resourcePath(dir + path);
		const absolute = resourcePath(path);
		const name = baseName(absolute).toLowerCase();
		const sameName = this.byName.get(name);
		const local = sameName?.filter((f) => this.archiveOf(f) === archive);
		const folded = (path) => local?.find((f) => this.pathOf(f).toLowerCase() === path.toLowerCase());
		const exact = index.get(relative) || folded(relative) || index.get(absolute) || folded(absolute);
		if (exact) return exact;
		for (const matches of [sameName, this.byStem.get(stripExt(name))]) {
			if (!matches) continue;
			const scoped = matches === sameName ? local : matches.filter((f) => this.archiveOf(f) === archive);
			if (scoped.length === 1) return scoped[0];
			if (matches.length === 1) return matches[0];
		}
		return null;
	}
	urlFor(path, source) {
		if (/^(data|blob|https?):/i.test(path)) return path;
		const f = this.find(path, source);
		if (!f) return null;
		if (isImageFile(f)) this.usedImages.add(f);
		if (!this.urls.has(f)) this.urls.set(f, URL.createObjectURL(f));
		return this.urls.get(f);
	}
	dispose() {
		for (const u of this.urls.values()) URL.revokeObjectURL(u);
	}
}

function makeManager(res, ctx, file) {
	const m = new THREE.LoadingManager();
	m.setURLModifier((url) => {
		const u = res.urlFor(url, file);
		if (u) return u;
		if (!/^(data|blob|https?):/i.test(url)) {
			ctx.missing.add(baseName(url));
			return 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';
		}
		return url;
	});
	m.addHandler(/\.tga$/i, new TGALoader(m));
	return m;
}

function waitManager(manager, ms = 20000) {
	let started = false;
	let finished = false;
	let idleTimer = 0;
	let maxTimer = 0;
	let resolveFn = null;
	const finish = () => {
		if (finished) return;
		finished = true;
		clearTimeout(idleTimer);
		clearTimeout(maxTimer);
		if (resolveFn) resolveFn();
	};
	const promise = new Promise((resolve) => {
		resolveFn = resolve;
		manager.onStart = () => {
			started = true;
			clearTimeout(idleTimer);
		};
		manager.onLoad = finish;
		manager.onError = () => {};
		maxTimer = setTimeout(finish, ms);
	});
	promise.arm = () => {
		if (!started && !finished) idleTimer = setTimeout(() => { if (!started) finish(); }, 60);
	};
	return promise;
}

async function readTextSmart(file) {
	const buf = await file.arrayBuffer();
	try {
		return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^\uFEFF/, '');
	} catch (e) {
		return new TextDecoder('windows-1251').decode(buf);
	}
}

async function loadOBJ(file, res, ctx) {
	const text = await readTextSmart(file);
	let materials = null;
	const wanted = [...text.matchAll(/^mtllib\s+(.+)$/gm)].map((m) => m[1].trim());
	let mtlFile = null;
	for (const w of wanted) {
		mtlFile = res.find(w, file);
		if (mtlFile && extOf(mtlFile.name) === 'mtl') break;
		mtlFile = null;
	}
	if (!mtlFile) {
		const mtls = res.files.filter((f) => extOf(f.name) === 'mtl');
		if (mtls.length === 1) mtlFile = mtls[0];
	}
	if (mtlFile) {
		const creator = new MTLLoader().parse(await readTextSmart(mtlFile), '');
		const absent = new Set();
		creator.loadTexture = (url) => {
			const f = res.find(url, mtlFile);
			const tex = new THREE.Texture();
			if (!f || !isImageFile(f)) {
				ctx.missing.add(baseName(url));
				absent.add(tex);
				return tex;
			}
			res.usedImages.add(f);
			ctx.pending.push(
				fillTextureFromFile(tex, f).catch((e) => ctx.warnings.push(`Текстура «${baseName(url)}»: ${e.message}`))
			);
			return tex;
		};
		creator.preload();
		for (const m of Object.values(creator.materials)) {
			for (const [slot, value] of Object.entries(m)) if (absent.has(value)) m[slot] = null;
		}
		materials = creator;
	} else if (wanted.length) {
		ctx.warnings.push(`Файл материалов «${wanted[0]}» не найден. Перетащите .mtl и текстуры вместе с моделью.`);
	}
	const loader = new OBJLoader();
	if (materials) loader.setMaterials(materials);
	return loader.parse(text);
}

async function loadGLTF(file, res, ctx) {
	const manager = makeManager(res, ctx, file);
	const loader = new GLTFLoader(manager);
	loader.setMeshoptDecoder(MeshoptDecoder);
	const ext = extOf(file.name);
	const data = ext === 'glb' ? await file.arrayBuffer() : await file.text();
	const wait = waitManager(manager);
	const gltf = await new Promise((resolve, reject) => loader.parse(data, '', resolve, (e) => reject(e && e.message ? e : new Error(String(e)))));
	wait.arm();
	await wait;
	gltf.scene.userData.clips = gltf.animations || [];
	return gltf.scene;
}

async function loadFBX(file, res, ctx) {
	const manager = makeManager(res, ctx, file);
	const wait = waitManager(manager);
	const obj = new FBXLoader(manager).parse(await file.arrayBuffer(), '');
	wait.arm();
	await wait;
	obj.userData.clips = obj.animations || [];
	return obj;
}

async function loadDAE(file, res, ctx) {
	const manager = makeManager(res, ctx, file);
	const wait = waitManager(manager);
	const dae = new ColladaLoader(manager).parse(await file.text(), '');
	wait.arm();
	await wait;
	return dae.scene;
}

async function load3DS(file, res, ctx) {
	const manager = makeManager(res, ctx, file);
	const wait = waitManager(manager);
	const obj = new TDSLoader(manager).parse(await file.arrayBuffer(), '');
	wait.arm();
	await wait;
	return obj;
}

async function load3MF(file, res, ctx) {
	const manager = makeManager(res, ctx, file);
	const wait = waitManager(manager);
	const obj = new ThreeMFLoader(manager).parse(await file.arrayBuffer());
	wait.arm();
	await wait;
	return obj;
}

async function loadAMF(file, res, ctx) {
	const manager = makeManager(res, ctx, file);
	return new AMFLoader(manager).parse(await file.arrayBuffer());
}

async function loadUSDZ(file, res, ctx) {
	const manager = makeManager(res, ctx, file);
	const wait = waitManager(manager, 8000);
	const obj = new USDZLoader(manager).parse(await file.arrayBuffer());
	wait.arm();
	await wait;
	return obj;
}

async function loadSTL(file) {
	const g = new STLLoader().parse(await file.arrayBuffer());
	const hasColor = !!g.attributes.color;
	const mat = new THREE.MeshStandardMaterial({ name: 'STL', color: hasColor ? 0xffffff : 0xb9bec7, roughness: 0.6, metalness: 0.1, vertexColors: hasColor });
	return new THREE.Mesh(g, mat);
}

async function loadPLY(file) {
	const buf = await file.arrayBuffer();
	const head = new TextDecoder('latin1').decode(new Uint8Array(buf, 0, Math.min(buf.byteLength, 4096)));
	if (head.includes('f_dc_0')) {
		const pts = parseSplatPLY(buf, stripExt(file.name), head.includes('Point Bloom'));
		if (pts) return pts;
	}
	if (head.includes('packed_position') && head.includes('element chunk')) {
		const pts = parseCompressedPLY(buf, stripExt(file.name).replace(/\.compressed$/, ''));
		if (pts) return pts;
	}
	const g = new PLYLoader().parse(buf);
	const hasFaces = !!g.index || (g.attributes.position && g.userData && g.userData.faces);
	const hasColor = !!g.attributes.color;
	if (g.index) {
		if (!g.attributes.normal) g.computeVertexNormals();
		return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'PLY', color: hasColor ? 0xffffff : 0xb9bec7, roughness: 0.65, metalness: 0.05, vertexColors: hasColor }));
	}
	void hasFaces;
	return new THREE.Points(g, new THREE.PointsMaterial({ size: 0.01, vertexColors: hasColor, color: hasColor ? 0xffffff : 0xdddddd }));
}

async function loadSplat(file) {
	const pts = parseSplatFile(await file.arrayBuffer(), stripExt(file.name));
	if (!pts) throw new Error('Файл сплатов пустой или повреждён');
	return pts;
}

async function loadPCD(file) {
	return new PCDLoader().parse(await file.arrayBuffer());
}

async function loadXYZ(file) {
	const g = new XYZLoader().parse(await file.text());
	const hasColor = !!g.attributes.color;
	return new THREE.Points(g, new THREE.PointsMaterial({ size: 0.01, vertexColors: hasColor, color: hasColor ? 0xffffff : 0xdddddd }));
}

async function loadOFF(file) {
	const lines = (await file.text()).split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
	let i = 0;
	let head = lines[i++] || '';
	const colored = /^C?OFF/.test(head) && head.startsWith('COFF');
	let counts;
	if (/^C?OFF\s+\d/.test(head)) counts = head.replace(/^C?OFF\s+/, '');
	else counts = lines[i++];
	const [nv, nf] = counts.split(/\s+/).map(Number);
	const pos = new Float32Array(nv * 3);
	const col = colored ? new Float32Array(nv * 3) : null;
	for (let v = 0; v < nv; v++) {
		const p = lines[i++].split(/\s+/).map(Number);
		pos.set(p.slice(0, 3), v * 3);
		if (col) for (let k = 0; k < 3; k++) col[v * 3 + k] = (p[3 + k] ?? 255) / 255;
	}
	const idx = [];
	for (let f = 0; f < nf; f++) {
		const p = lines[i++].split(/\s+/).map(Number);
		const n = p[0];
		for (let k = 1; k < n - 1; k++) idx.push(p[1], p[1 + k], p[2 + k]);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
	if (idx.length) {
		g.setIndex(idx);
		g.computeVertexNormals();
		return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'OFF', color: col ? 0xffffff : 0xb9bec7, vertexColors: !!col, roughness: 0.65 }));
	}
	return new THREE.Points(g, new THREE.PointsMaterial({ size: 0.01, vertexColors: !!col }));
}

const LOADERS = {
	obj: loadOBJ,
	glb: loadGLTF,
	gltf: loadGLTF,
	fbx: loadFBX,
	dae: loadDAE,
	'3ds': load3DS,
	'3mf': load3MF,
	amf: loadAMF,
	usdz: loadUSDZ,
	stl: loadSTL,
	ply: loadPLY,
	splat: loadSplat,
	pcd: loadPCD,
	xyz: loadXYZ,
	off: loadOFF,
};

function localBounds(obj) {
	const bounds = new THREE.Box3();
	const box = new THREE.Box3();
	const collect = (node, matrix) => {
		const g = node.geometry;
		if (g) {
			if (!g.boundingBox) g.computeBoundingBox();
			bounds.union(box.copy(g.boundingBox).applyMatrix4(matrix));
		}
		for (const child of node.children) collect(child, new THREE.Matrix4().multiplyMatrices(matrix, child.matrix));
	};
	collect(obj, new THREE.Matrix4());
	return bounds;
}

function centerObject(obj) {
	obj.updateWorldMatrix(true, true);
	const box = new THREE.Box3().setFromObject(obj);
	if (box.isEmpty()) return;
	const c = new THREE.Vector3();
	if (obj.matrixWorld.determinant()) obj.worldToLocal(box.getCenter(c));
	else localBounds(obj).getCenter(c);
	if (!c.lengthSq()) return;
	if (obj.isMesh || obj.isPoints) {
		const geometry = obj.geometry;
		obj.traverse((child) => {
			if (child !== obj && child.geometry === geometry && obj.geometry === geometry) obj.geometry = geometry.clone();
		});
		obj.geometry.translate(-c.x, -c.y, -c.z);
		if (!obj.geometry.morphTargetsRelative && obj.geometry.morphAttributes.position) {
			const shift = new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z);
			for (const morph of obj.geometry.morphAttributes.position) morph.applyMatrix4(shift);
		}
		if (obj.userData.splat) translateSplat(obj, -c.x, -c.y, -c.z);
	}
	for (const child of obj.children) {
		if (!child.matrixAutoUpdate) child.position.setFromMatrixPosition(child.matrix);
		child.position.sub(c);
		if (!child.matrixAutoUpdate) child.matrix.setPosition(child.position);
	}
	obj.position.copy(c.applyMatrix4(obj.matrix));
	if (!obj.matrixAutoUpdate) obj.matrix.setPosition(obj.position);
	obj.updateMatrixWorld(true);
}

function processImported(root, fileName, ctx, opts) {
	const name = stripExt(fileName);
	const clips = root.userData.clips || [];
	const junk = [];
	root.traverse((o) => {
		if (o.isLight || o.isCamera) junk.push(o);
	});
	junk.forEach((o) => o.removeFromParent());

	const matCache = new Map();
	const norm = (m) => {
		if (!matCache.has(m)) matCache.set(m, toStandard(m, ctx.report));
		return matCache.get(m);
	};
	let counter = 0;
	root.traverse((o) => {
		if (o.isMesh) {
			o.material = Array.isArray(o.material) ? o.material.map(norm) : norm(o.material);
			if (!o.name) o.name = 'Mesh ' + ++counter;
			const g = o.geometry;
			if (g && !g.attributes.normal && g.attributes.position) g.computeVertexNormals();
			if (opts.weld && g && !g.index && !o.isSkinnedMesh && g.attributes.position && g.attributes.position.count < 30_000_000) {
				o.geometry = weldExact(g);
				if (o.geometry !== g) g.dispose();
			}
		} else if (o.isPoints && !o.name) o.name = 'Точки ' + ++counter;
	});
	for (const m of matCache.values()) finalizeMaterial(m);

	let top = root;
	if (!(root.isMesh || root.isPoints)) {
		const kids = root.children.filter((c) => !c.userData.helper);
		if (root.matrixAutoUpdate) root.updateMatrix();
		if (kids.length === 1 && (root.type === 'Group' || root.type === 'Scene') && root.matrix.equals(new THREE.Matrix4())) {
			top = kids[0];
			top.removeFromParent();
		} else if (root.isScene) {
			const grp = new THREE.Group().copy(root, false);
			for (const k of [...root.children]) grp.add(k);
			top = grp;
		}
	}
	top.name = name || top.name || 'Модель';
	if (clips.length) top.userData.clips = clips;
	let rigged = false;
	top.traverse((o) => {
		if (o.isSkinnedMesh) rigged = true;
	});
	if (opts.centerOrigin && !rigged) {
		centerObject(top);
	}
	return top;
}

async function expandZips(files, ctx) {
	const out = [];
	for (const f of files) {
		if (extOf(f.name) !== 'zip') {
			out.push(f);
			continue;
		}
		try {
			const entries = unzipSync(new Uint8Array(await f.arrayBuffer()));
			let n = 0;
			for (const [rawPath, bytes] of Object.entries(entries)) {
				const path = rawPath.replace(/\\/g, '/');
				if (path.endsWith('/') || !baseName(path) || path.includes('__MACOSX') || baseName(path).startsWith('.')) continue;
				const file = new File([bytes], baseName(path), { type: '' });
				ctx.archiveEntries.set(file, { archive: f, path });
				out.push(file);
				n++;
			}
			ctx.notes.push(`Архив «${f.name}»: ${n} файл(ов)`);
		} catch (e) {
			ctx.warnings.push(`Не удалось распаковать «${f.name}»: ${e.message}`);
		}
	}
	return out;
}

export async function importFiles(app, fileList, { mode = 'auto', opts } = {}) {
	const ctx = { pending: [], warnings: [], missing: new Set(), notes: [], report: {}, archiveEntries: new WeakMap() };
	const options = opts || app.settings.importOpts;
	const files = await expandZips(Array.from(fileList), ctx);
	const models = files.filter(isModelFile);
	const images = files.filter(isImageFile);
	const result = { models: [], warnings: ctx.warnings, assigned: [] };

	if (!models.length) {
		if (images.length) {
			result.assigned = await assignTextureFiles(app, images, null);
		} else if (files.length) {
			ctx.warnings.push('Не нашёл поддерживаемых файлов. Нужна модель (OBJ, GLB, FBX, STL, PLY…) или изображение-текстура.');
		}
		return result;
	}

	const res = new ResourceMap(files, ctx.archiveEntries);
	const loaded = [];
	for (let i = 0; i < models.length; i++) {
		const f = models[i];
		const ext = extOf(f.name);
		app.ui.busy(`Читаю ${f.name}${models.length > 1 ? ` (${i + 1} из ${models.length})` : ''}`, i / models.length);
		await yieldUI();
		try {
			const raw = await LOADERS[ext](f, res, ctx);
			app.ui.busy(`Обрабатываю ${f.name}`, (i + 0.6) / models.length);
			await yieldUI();
			await Promise.all(ctx.pending);
			ctx.pending.length = 0;
			loaded.push({ file: f, object: processImported(raw, f.name, ctx, options) });
		} catch (e) {
			console.error(e);
			let msg = e && e.message ? e.message : String(e);
			if (/draco/i.test(msg)) msg = 'модель сжата Draco (пока не поддерживается)';
			ctx.warnings.push(`Не удалось открыть «${f.name}»: ${msg}`);
		}
	}
	res.dispose();

	if (!loaded.length) return result;

	const replace = mode === 'replace' || (mode === 'auto' && app.model.renderables().length === 0);
	if (replace) app.model.clear();
	app.display.apply();
	const placed = replace ? new THREE.Box3() : app.viewport.getBounds(app.viewport.root);
	for (const { object } of loaded) {
		app.model.add(object, app.viewport.root);
		if (!placed.isEmpty()) {
			const b = app.viewport.getBounds(object);
			if (!b.isEmpty()) {
				const gap = Math.max(placed.max.x - placed.min.x, b.max.x - b.min.x, 1e-6) * 0.15;
				object.position.x += placed.max.x + gap - b.min.x;
				object.updateMatrixWorld(true);
			}
		}
		placed.union(app.viewport.getBounds(object));
	}
	app.model.changed();
	result.models = loaded.map((l) => l.file.name);
	result.objects = loaded.map((l) => l.object);
	app.model.select(loaded.length === 1 ? loaded[0].object : null);
	if (mode === 'add') {
		const added = loaded.map((l) => l.object);
		app.history.push({
			label: 'Добавить модель',
			undo: () => {
				for (const object of added) app.model.remove(object);
			},
			redo: () => {
				for (const object of added) app.model.add(object, app.viewport.root);
				app.model.select(added.length === 1 ? added[0] : null);
			},
		}, false);
	}

	const unusedImages = images.filter((f) => !res.usedImages.has(f));
	if (unusedImages.length) {
		const hasTextures = app.model.materials().some((m) => SLOTS.some((s) => m[s.key]));
		if (!hasTextures || !models.some((f) => extOf(f.name) === 'obj')) {
			result.assigned = await assignTextureFiles(app, unusedImages, null, { quiet: true });
		}
	}
	if (ctx.missing.size) ctx.warnings.push('Не найдены текстуры: ' + [...ctx.missing].slice(0, 6).join(', ') + (ctx.missing.size > 6 ? '…' : '') + '. Перетащите их вместе с моделью или добавьте на вкладке «Материал».');
	if (ctx.report.bump) ctx.warnings.push('Bump-карты преобразованы в карты нормалей.');
	return result;
}

export async function assignTextureFiles(app, imageFiles, material, { forceSlot = null, quiet = false } = {}) {
	const mats = app.model.materials();
	if (!mats.length) {
		app.toast('Сначала загрузите модель, затем добавляйте текстуры', 'warn');
		return [];
	}
	let target = material || app.model.activeMaterial;
	if (!target || !mats.includes(target)) target = mats[0];
	const assigned = [];
	const multi = imageFiles.length > 1;
	for (const f of imageFiles) {
		let slotKey = forceSlot || detectSlot(f.name);
		if (slotKey === 'unsupported') {
			if (multi) {
				app.toast(`Пропущено «${f.name}»: такой тип карты не поддерживается в glTF`, 'warn');
				continue;
			}
			slotKey = 'map';
		}
		try {
			app.ui.busy('Загружаю текстуру ' + f.name);
			const tex = await loadTextureFile(f);
			const before = app.captureMaterial(target);
			assignTexture(target, slotKey, tex);
			const after = app.captureMaterial(target);
			app.history.push(
				{
					label: 'Текстура: ' + f.name,
					redo: () => {
						app.applyMaterialState(target, after);
						app.afterMaterialChange({ record: false });
					},
					undo: () => {
						app.applyMaterialState(target, before);
						app.afterMaterialChange({ record: false });
					},
				},
				false
			);
			assigned.push({ file: f.name, slot: slotKey, material: target.name || 'Материал' });
		} catch (e) {
			console.error(e);
			app.toast(`Не удалось загрузить «${f.name}»: ${e.message}`, 'error');
		}
	}
	app.afterMaterialChange({ record: false });
	if (assigned.length && !quiet) {
		const label = assigned.map((a) => `${slotByKey(a.slot).short}`).join(', ');
		app.toast(`Текстура применена (${label}) к «${assigned[0].material}»`, 'ok');
	}
	app.ui.idle();
	return assigned;
}
