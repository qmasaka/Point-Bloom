import { hasKernels, openKernels } from '../core/kernels.js';

const PART_FLOATS = 20;
const BONES_LINK = 16;
const FEW_POINTS = 2000;
const WEIGHTLESS = 1e-6;
const workspaces = new WeakMap();

const bonesKey = (post) => post.map((slot) => slot.bones?.length || 0).join();

function packWeights(anim, post, view) {
	const { part, bi, bw } = anim;
	for (let i = 0; i < part.length; i++) {
		const bones = post[part[i]].bones;
		if (!bones) continue;
		const first = i * 4;
		const limit = bones.length / 16;
		let sum = 0, used = first;
		for (let j = first; j < first + 4; j++) {
			const weight = bw[j];
			if (!(weight > 0)) continue;
			if (bi[j] >= limit) return false;
			view.weight[used] = weight;
			view.bone[used++] = bi[j];
			sum += weight;
		}
		if (sum < WEIGHTLESS) view.weight[first] = 0;
	}
	return true;
}

function openWorkspace(anim, post, key) {
	const count = anim.part.length;
	const plan = {
		part: [Uint16Array, count],
		place: [Float32Array, count * 3],
		bone: [Uint16Array, count * 4],
		weight: [Float32Array, count * 4],
		normal: [Float32Array, anim.bn ? count * 3 : 1],
		out: [Float32Array, count * 3],
		outNormal: [Float32Array, anim.bn ? count * 3 : 1],
		parts: [Float32Array, post.length * PART_FLOATS],
		bounds: [Float32Array, 8],
	};
	post.forEach((slot, i) => {
		if (slot.bones) plan['bones' + i] = [Float32Array, slot.bones.length];
	});
	const kernels = openKernels(plan);
	if (!kernels || !packWeights(anim, post, kernels.view)) return { key, kernels: null };
	kernels.view.part.set(anim.part);
	kernels.view.place.set(anim.bp);
	if (anim.bn) kernels.view.normal.set(anim.bn);
	const links = new Uint32Array(kernels.view.parts.buffer, kernels.at.parts, post.length * PART_FLOATS);
	post.forEach((slot, i) => {
		if (slot.bones) links[i * PART_FLOATS + BONES_LINK] = kernels.at['bones' + i];
	});
	return { key, kernels };
}

export function skinWithKernel(anim, post, { cx, cy, cz, k }, out, outNormal) {
	const count = anim.part.length;
	if (!hasKernels() || count < FEW_POINTS || out.length < count * 3 || (outNormal && outNormal.length < count * 3)) return null;
	const key = bonesKey(post);
	let space = workspaces.get(anim);
	if (!space || space.key !== key) {
		space = openWorkspace(anim, post, key);
		workspaces.set(anim, space);
	}
	if (!space.kernels) return null;
	const { run, at, view } = space.kernels;
	post.forEach(({ e, bones }, i) => {
		const o = i * PART_FLOATS;
		for (let c = 0; c < 12; c++) view.parts[o + c] = e[c] * k;
		view.parts[o + 12] = (e[12] - cx) * k;
		view.parts[o + 13] = (e[13] - cy) * k;
		view.parts[o + 14] = (e[14] - cz) * k;
		if (!bones) return;
		const scaled = view['bones' + i];
		for (let c = 0; c < bones.length; c++) scaled[c] = bones[c] * k;
	});
	run.skin(count, at.part, at.place, at.bone, at.weight, outNormal ? at.normal : 0, at.parts, at.out, at.outNormal, at.bounds);
	out.set(view.out);
	if (outNormal) outNormal.set(view.outNormal);
	const [x0, y0, z0, , x1, y1, z1] = view.bounds;
	return x0 <= x1 ? [x0, x1, y0, y1, z0, z1] : null;
}
