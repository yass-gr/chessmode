import { describe, expect, it } from 'vitest';
import { coverScale, hopArc } from './hop.ts';

describe('hopArc', () => {
	const from = { x: 20, y: 200 }, to = { x: 120, y: 150 };
	const arc = hopArc(from, to, 60);

	it('starts and lands on the given squares', () => {
		expect(arc.points[0]).toMatchObject(from);
		expect(arc.points.at(-1)!.x).toBeCloseTo(to.x);
		expect(arc.points.at(-1)!.y).toBeCloseTo(to.y);
	});

	it('rises above both squares in between', () => {
		const apex = Math.min(...arc.points.map(p => p.y));
		expect(apex).toBeLessThan(to.y);
	});

	it('moves sideways at a constant speed', () => {
		const steps = arc.points.slice(1).map((p, i) => p.x - arc.points[i].x);
		for (const step of steps) expect(step).toBeCloseTo(steps[0]);
	});

	it('measures a growing path that ends at the full length', () => {
		expect(arc.lengths[0]).toBe(0);
		for (let i = 1; i < arc.lengths.length; i++) expect(arc.lengths[i]).toBeGreaterThan(arc.lengths[i - 1]);
		expect(arc.lengths.at(-1)).toBeGreaterThan(Math.hypot(to.x - from.x, to.y - from.y));
	});
});

describe('coverScale', () => {
	it('grows the square past the farthest corner', () => {
		const scale = coverScale({ x: 100, y: 300 }, 50, { width: 400, height: 800 });
		const half = (50 * scale) / 2;
		expect(half).toBeGreaterThanOrEqual(Math.hypot(300, 500));
	});
});
