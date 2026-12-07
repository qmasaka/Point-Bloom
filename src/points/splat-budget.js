export class SplatBudget {
	constructor(target = 22, floor = 0.12) {
		this.target = target;
		this.floor = floor;
		this.fraction = 1;
		this.ema = 16;
		this.last = 0;
		this.hold = 0;
	}

	reset() {
		this.fraction = 1;
		this.ema = 16;
		this.last = 0;
		this.hold = 0;
	}

	tick(now, busy) {
		const dt = this.last ? now - this.last : 0;
		this.last = now;
		if (!busy) {
			this.last = 0;
			this.hold = 0;
			return this.fraction;
		}
		if (dt <= 0 || dt > 200) return this.fraction;
		this.ema += (dt - this.ema) * 0.25;
		if (this.ema > this.target * 1.15) {
			this.fraction = Math.max(this.floor, this.fraction * 0.88);
			this.ema = this.target;
		} else if (this.ema < this.target * 0.75 && this.fraction < 1) {
			this.fraction = Math.min(1, this.fraction * 1.06);
		}
		return this.fraction;
	}
}
