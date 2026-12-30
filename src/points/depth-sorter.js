function makeSorter() {
	let centers = null;
	let depth = null;
	let keys = null;
	const counts = new Uint32Array(65536);
	const starts = new Uint32Array(65536);
	return {
		load(c) {
			centers = c;
			const n = c.length / 3;
			depth = new Float32Array(n);
			keys = new Uint16Array(n);
		},
		sort(row, out, limit) {
			const n = Math.min(depth.length, limit > 0 ? limit : depth.length);
			const a = row[0];
			const b = row[1];
			const c = row[2];
			let lo = Infinity;
			let hi = -Infinity;
			for (let i = 0; i < n; i++) {
				const z = a * centers[i * 3] + b * centers[i * 3 + 1] + c * centers[i * 3 + 2];
				depth[i] = z;
				if (z < lo) lo = z;
				if (z > hi) hi = z;
			}
			const scale = 65535 / (hi - lo || 1);
			counts.fill(0);
			for (let i = 0; i < n; i++) {
				const k = Math.max(0, Math.min(65535, ((depth[i] - lo) * scale) | 0));
				keys[i] = k;
				counts[k]++;
			}
			starts[0] = 0;
			for (let k = 1; k < 65536; k++) starts[k] = starts[k - 1] + counts[k - 1];
			for (let i = 0; i < n; i++) out[starts[keys[i]]++] = i;
			return out;
		},
	};
}

function startSortWorker() {
	if (typeof Worker === 'undefined') return null;
	const code = `const sorter = (${makeSorter.toString()})();
self.onmessage = (e) => {
	const d = e.data;
	if (d.centers) {
		sorter.load(d.centers);
		return;
	}
	const out = d.out && d.out.length === d.n ? d.out : new self[d.type](d.n);
	sorter.sort(d.row, out, d.limit);
	self.postMessage({ id: d.id, out, limit: d.limit }, [out.buffer]);
};`;
	try {
		const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
		const w = new Worker(url);
		URL.revokeObjectURL(url);
		return w;
	} catch (e) {
		return null;
	}
}

export class DepthSorter {
	constructor(onSorted, Type = Float32Array) {
		this.onSorted = onSorted;
		this.Type = Type;
		this.worker = startSortWorker();
		this.local = this.worker ? null : makeSorter();
		if (this.worker) {
			this.worker.onmessage = (e) => this._done(e.data);
			this.worker.onerror = () => {
				try {
					this.worker?.terminate();
				} catch (e) {
				}
				this.worker = null;
				this.local = makeSorter();
				if (this._centers) this.local.load(this._centers);
				this.inflight = 0;
				this.wanted ||= this._sent;
				this._send();
			};
		}
		this.count = 0;
		this.id = 0;
		this.inflight = 0;
		this.wanted = null;
		this.lastRow = null;
		this.spare = null;
		this._centers = null;
	}

	load(centers) {
		this._centers = new Float32Array(centers);
		const copy = new Float32Array(centers);
		this.count = copy.length / 3;
		this.id++;
		this.wanted = null;
		this._sent = null;
		this.lastRow = null;
		this.lastLimit = 0;
		this.spare = null;
		if (this.worker) this.worker.postMessage({ centers: copy }, [copy.buffer]);
		else this.local.load(copy);
	}

	want(row, limit = this.count) {
		if (!this.count) return;
		limit = Math.max(1, Math.min(this.count, Math.round(limit)));
		const len = Math.sqrt(row[0] * row[0] + row[1] * row[1] + row[2] * row[2]) || 1;
		const ux = row[0] / len, uy = row[1] / len, uz = row[2] / len;
		const last = this.lastRow;
		if (limit === this.lastLimit && last && ux * last[0] + uy * last[1] + uz * last[2] > 0.99995) return;
		this.wanted = { row, unit: [ux, uy, uz], limit };
		this._send();
	}

	recycle(arr) {
		if (arr && arr.length === this.count && arr instanceof this.Type) this.spare = arr;
	}

	_send() {
		if (!this.wanted || this.inflight > 0) return;
		const { row, unit, limit } = this.wanted;
		this._sent = this.wanted;
		this.wanted = null;
		this.lastRow = unit;
		this.lastLimit = limit;
		if (!this.worker) {
			const out = this.spare || new this.Type(this.count);
			this.spare = null;
			this.onSorted(this.local.sort(row, out, limit), limit);
			return;
		}
		this.inflight++;
		const out = this.spare;
		this.spare = null;
		this.worker.postMessage({ id: this.id, n: this.count, row, out, type: this.Type.name, limit }, out ? [out.buffer] : []);
	}

	_done(d) {
		this.inflight = Math.max(0, this.inflight - 1);
		if (d.id === this.id && d.out.length === this.count) this.onSorted(d.out, d.limit);
		this._send();
	}

	dispose() {
		if (this.worker) this.worker.terminate();
		this.worker = null;
		this.count = 0;
	}
}
