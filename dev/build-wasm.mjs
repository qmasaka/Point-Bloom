import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(root, 'src/core/kernels.generated.js');
const local = join(homedir(), '.cargo/bin/rustc');
const rustc = process.env.RUSTC || (existsSync(local) ? local : 'rustc');
const folder = mkdtempSync(join(tmpdir(), 'kernels-'));
const binary = join(folder, 'kernels.wasm');

try {
	const result = spawnSync(
		rustc,
		[
			'--edition=2021',
			'--target=wasm32-unknown-unknown',
			'--crate-type=cdylib',
			'--crate-name=kernels',
			'-Copt-level=3',
			'-Clto=fat',
			'-Cpanic=abort',
			'-Cstrip=symbols',
			'-Ctarget-feature=+simd128',
			'-o',
			binary,
			'native/kernels.rs',
		],
		{ cwd: root, stdio: 'inherit' },
	);
	if (result.error) throw result.error;
	if (result.status !== 0) process.exitCode = result.status || 1;
	else {
		const bytes = readFileSync(binary);
		await WebAssembly.compile(bytes);
		writeFileSync(target, `export const KERNELS_WASM = '${bytes.toString('base64')}';\n`);
		console.log(`Готово: ${bytes.length} байт, ${target}`);
	}
} finally {
	rmSync(folder, { recursive: true, force: true });
}
