export interface Point {
	x: number;
	y: number;
}

export interface Arc {
	/** Points sampled at even steps of time, so a linear animation through them moves like a thrown body. */
	points: (Point & { t: number })[];
	/** Path length up to each point, for drawing the trail in step with the jump. */
	lengths: number[];
}

/** A jump from `from` to `to` that rises `lift` pixels above the higher of the two. */
export function hopArc(from: Point, to: Point, lift: number, steps = 28): Arc {
	const control = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - lift };
	const points = Array.from({ length: steps + 1 }, (_, i) => {
		const t = i / steps, u = 1 - t;
		return {
			x: u * u * from.x + 2 * u * t * control.x + t * t * to.x,
			y: u * u * from.y + 2 * u * t * control.y + t * t * to.y,
			t
		};
	});
	const lengths = [0];
	for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
	return { points, lengths };
}

/** How far a square of `size` centred at `center` must scale to cover every corner of the viewport. */
export function coverScale(center: Point, size: number, viewport: { width: number; height: number }): number {
	const reach = Math.hypot(Math.max(center.x, viewport.width - center.x), Math.max(center.y, viewport.height - center.y));
	return (reach * 2) / size;
}
