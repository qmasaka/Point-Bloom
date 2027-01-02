import { KERNELS_WASM } from './kernels.generated.js';

let compiled = null;

async function compileKernels() {
	try {
		const bytes = Uint8Array.from(atob(KERNELS_WASM), (c) => c.charCodeAt(0));
		compiled = await WebAssembly.compile(bytes);
	} catch (e) {
		compiled = null;
	}
}

export const kernelsReady = compileKernels();

export const hasKernels = () => compiled !== null;

export function openKernels(plan) {
	if (!compiled) return null;
	try {
		const { exports: run } = new WebAssembly.Instance(compiled);
		const entries = Object.entries(plan);
		const at = {};
		for (const [name, [Type, length]] of entries) {
			at[name] = run.reserve(length * Type.BYTES_PER_ELEMENT);
			if (!at[name]) return null;
		}
		const view = {};
		for (const [name, [Type, length]] of entries) view[name] = new Type(run.memory.buffer, at[name], length);
		return { run, at, view };
	} catch (e) {
		return null;
	}
}
