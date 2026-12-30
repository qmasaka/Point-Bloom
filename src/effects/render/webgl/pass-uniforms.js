import * as THREE from 'three';

const EMPTY = {
	float: () => 0,
	vec2: () => new THREE.Vector2(),
	vec3: () => new THREE.Vector3(),
	sampler2D: () => null,
};

export function passUniforms(fragmentShader) {
	const uniforms = {};
	for (const [, type, names] of fragmentShader.matchAll(/^uniform (\w+) ([^;]+);/gm)) {
		for (const name of names.split(',')) uniforms[name.trim()] = { value: EMPTY[type]() };
	}
	return uniforms;
}

export function applyPassValues(uniforms, values) {
	for (const [name, value] of Object.entries(values)) {
		const slot = uniforms[name];
		if (!slot) continue;
		if (Array.isArray(value)) slot.value.fromArray(value);
		else slot.value = value;
	}
}
