<script lang="ts">
	import { onMount } from 'svelte';
	import { coverScale, hopArc, type Point } from '#lib/splash/hop.ts';
	import { reducedMotion } from '#lib/motion.ts';

	let { ondone }: { ondone: () => void } = $props();

	const N = 5, MID = 2, START = [3, 0] as const, KNIGHT = 80;
	const tiles = Array.from({ length: N * N }, (_, i) => ({ r: Math.floor(i / N), c: i % N }));
	const particles = Array.from({ length: 14 }, (_, i) => i);
	const PARTICLE_COLORS = ['#ff6b2c', '#ff8f57', '#f6e6d2', '#ffb58c'];

	let root: HTMLDivElement;
	let stage: HTMLDivElement;
	let trail: SVGPathElement;
	let pos: HTMLDivElement, rot: HTMLDivElement, squash: HTMLDivElement, shadowAt: HTMLDivElement, shadow: HTMLDivElement;
	let fx: HTMLDivElement;
	let hot = $state<HTMLSpanElement>();
	let underline: HTMLDivElement, tagline: HTMLParagraphElement;
	const tileEls: HTMLElement[] = [];
	const letterEls: HTMLElement[] = [];
	const ringEls: HTMLElement[] = [];
	const particleEls: HTMLElement[] = [];
	let viewBox = $state('0 0 1 1');
	let gradient = $state({ x1: 0, y1: 0, x2: 1, y2: 1 });

	const out = 'cubic-bezier(.22,1,.36,1)';
	const spring = 'cubic-bezier(.34,1.56,.64,1)';
	const running: Animation[] = [];
	let finished = false;

	function play(el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
		const animation = el.animate(frames, { fill: 'both', ...options });
		running.push(animation);
		return animation;
	}
	/** Later animations on an element hold only forwards, so they never paint over earlier ones while waiting. */
	const then = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => play(el, frames, { ...options, fill: 'forwards' });

	function centre(el: Element): Point {
		const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
		return { x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top };
	}

	function finish() {
		if (finished) return;
		finished = true;
		ondone();
	}

	function skip() {
		if (finished) return;
		play(root, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }).finished.then(finish, finish);
	}

	function animateQuiet() {
		const to = centre(tileEls[MID * N + MID]);
		pos.style.transform = `translate(${to.x - KNIGHT / 2}px, ${to.y - KNIGHT * 0.92}px)`;
		shadowAt.style.transform = `translate(${to.x}px, ${to.y}px)`;
		play(stage, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
		play(root, [{ opacity: 1 }, { opacity: 0 }], { delay: 900, duration: 300, fill: 'forwards' }).finished.then(finish, finish);
	}

	function animate() {
		const width = stage.clientWidth, height = stage.clientHeight;
		viewBox = `0 0 ${width} ${height}`;
		const from = centre(tileEls[START[0] * N + START[1]]);
		const to = centre(tileEls[MID * N + MID]);
		const tileSize = tileEls[0].getBoundingClientRect().width;
		gradient = { x1: from.x, y1: from.y, x2: to.x, y2: to.y };
		stage.style.transformOrigin = `${to.x}px ${to.y}px`;
		fx.style.transform = `translate(${to.x}px, ${to.y}px)`;

		for (const [i, tile] of tileEls.entries()) {
			const { r, c } = tiles[i];
			const d = Math.abs(r - MID) + Math.abs(c - MID);
			play(tile, [{ opacity: 0, transform: 'scale(.7) translateY(8px)' }, { opacity: 1, transform: 'none' }], { delay: 40 + d * 45, duration: 460, easing: out });
		}

		play(squash, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { delay: 260, duration: 420, easing: spring });
		play(shadowAt, [{ opacity: 0 }, { opacity: 1 }], { delay: 260, duration: 300 });
		then(squash, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.14,.8)' }], { delay: 700, duration: 170, easing: 'ease-in' });

		const HOP = 870, FLIGHT = 520, LAND = HOP + FLIGHT;
		const arc = hopArc(from, to, 64);
		const feet = (p: Point) => `translate(${p.x - KNIGHT / 2}px, ${p.y - KNIGHT * 0.92}px)`;
		play(pos, arc.points.map(p => ({ transform: feet(p), offset: p.t })), { delay: HOP, duration: FLIGHT, easing: 'linear' });
		play(rot, [
			{ transform: 'rotate(0) scale(1,1)' },
			{ transform: 'rotate(-9deg) scale(.92,1.1)', offset: 0.25 },
			{ transform: 'rotate(0) scale(1,1)', offset: 0.55 },
			{ transform: 'rotate(7deg) scale(.96,1.05)', offset: 0.85 },
			{ transform: 'rotate(0) scale(1,1)' }
		], { delay: HOP, duration: FLIGHT, easing: 'linear' });
		play(shadowAt, arc.points.map(p => ({ transform: `translate(${from.x + (to.x - from.x) * p.t}px, ${from.y + (to.y - from.y) * p.t}px)`, offset: p.t })), { delay: HOP, duration: FLIGHT, easing: 'linear' });
		play(shadow, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.5)', opacity: 0.35, offset: 0.5 }, { transform: 'scale(1)', opacity: 1 }], { delay: HOP, duration: FLIGHT, easing: 'ease-in-out' });

		const lift = KNIGHT * 0.42;
		trail.setAttribute('d', 'M' + arc.points.map(p => `${p.x.toFixed(1)} ${(p.y - lift).toFixed(1)}`).join(' L'));
		const total = arc.lengths.at(-1)!;
		trail.style.strokeDasharray = `${total} ${total + 10}`;
		play(trail, arc.lengths.map((length, i) => ({ strokeDashoffset: total - length, offset: arc.points[i].t })), { delay: HOP, duration: FLIGHT, easing: 'linear' });
		then(trail, [{ opacity: 1 }, { opacity: 0 }], { delay: LAND + 60, duration: 420, easing: 'ease-out' });

		then(squash, [
			{ transform: 'scale(1,1)' },
			{ transform: 'scale(1.2,.78)', offset: 0.22 },
			{ transform: 'scale(.94,1.07)', offset: 0.5 },
			{ transform: 'scale(1.03,.98)', offset: 0.75 },
			{ transform: 'scale(1,1)' }
		], { delay: LAND, duration: 520, easing: 'ease-out' });
		for (const [i, ring] of ringEls.entries()) {
			then(ring, [
				{ transform: 'scale(.3, .15)', opacity: 0.95, borderWidth: '3px' },
				{ transform: `scale(${2.6 + i}, ${(2.6 + i) / 2})`, opacity: 0, borderWidth: '1px' }
			], { delay: LAND + i * 90, duration: 620 + i * 120, easing: out });
		}
		for (const [i, dot] of particleEls.entries()) {
			const angle = (i / particleEls.length) * Math.PI * 2 + (i % 2) * 0.2;
			const reach = 34 + ((i * 37) % 26);
			const dx = Math.cos(angle) * reach, dy = Math.sin(angle) * reach * 0.5 - 14 - (i % 3) * 6;
			const size = 0.6 + (i % 4) * 0.22;
			then(dot, [
				{ transform: `translate(0,0) scale(${size})`, opacity: 1 },
				{ transform: `translate(${dx * 0.8}px, ${dy * 0.8}px) scale(${size})`, opacity: 1, offset: 0.5 },
				{ transform: `translate(${dx}px, ${dy + 10}px) scale(0)`, opacity: 0 }
			], { delay: LAND + (i % 3) * 18, duration: 560 + (i % 5) * 40, easing: out });
		}
		play(stage, [{ translate: '0 0' }, { translate: '0 3px' }, { translate: '0 -2px' }, { translate: '0 1px' }, { translate: '0 0' }], { delay: LAND, duration: 240, easing: 'ease-out', fill: 'none' });
		if (hot) play(hot, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.12)', offset: 0.35 }, { opacity: 1, transform: 'scale(1)' }], { delay: LAND, duration: 480, easing: out });

		for (const [i, letter] of letterEls.entries()) {
			play(letter, [{ transform: 'translateY(110%) rotate(8deg)' }, { transform: 'translateY(0) rotate(0)' }], { delay: 1500 + i * 34, duration: 560, easing: out });
		}
		play(underline, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { delay: 1800, duration: 520, easing: out });
		play(tagline, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { delay: 1900, duration: 420, easing: out });

		const EXIT = 2350;
		then(squash, [{ transform: 'scale(1,1)', opacity: 1 }, { transform: 'scale(1.25,.55)', opacity: 1, offset: 0.5 }, { transform: 'scale(.2,0)', opacity: 0 }], { delay: EXIT, duration: 260, easing: 'cubic-bezier(.55,0,1,.45)' });
		then(shadowAt, [{ opacity: 1 }, { opacity: 0 }], { delay: EXIT, duration: 200 });
		const cover = coverScale(to, tileSize, { width, height });
		then(stage, [
			{ transform: 'scale(1)', easing: 'cubic-bezier(.3,0,.5,1)' },
			{ transform: 'scale(.94)', offset: 0.3, easing: 'cubic-bezier(.55,0,.85,.4)' },
			{ transform: `scale(${cover})` }
		], { delay: EXIT + 160, duration: 620, easing: 'linear' });
		then(root, [{ opacity: 1 }, { opacity: 0 }], { delay: EXIT + 760, duration: 300, easing: 'ease-out' }).finished.then(finish, finish);
	}

	onMount(() => {
		if (reducedMotion()) animateQuiet();
		else animate();
		return () => running.forEach(a => a.cancel());
	});
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="splash" bind:this={root} onpointerdown={skip} aria-hidden="true">
	<div class="stage" bind:this={stage}>
		<div class="board">
			{#each tiles as tile, i}
				<i bind:this={tileEls[i]} class:dark={(tile.r + tile.c) % 2} class:start={tile.r === START[0] && tile.c === START[1]}>
					{#if tile.r === MID && tile.c === MID}<span class="hot" bind:this={hot}></span>{/if}
				</i>
			{/each}
		</div>
		<svg class="trail" {viewBox}>
			<defs>
				<linearGradient id="splash-trail" gradientUnits="userSpaceOnUse" x1={gradient.x1} y1={gradient.y1} x2={gradient.x2} y2={gradient.y2}>
					<stop offset="0" stop-color="#ff6b2c" stop-opacity="0" />
					<stop offset=".5" stop-color="#ff6b2c" stop-opacity=".75" />
					<stop offset="1" stop-color="#ffb58c" stop-opacity=".95" />
				</linearGradient>
			</defs>
			<path bind:this={trail} stroke="url(#splash-trail)" />
		</svg>
		<div class="fx" bind:this={fx}>
			{#each [0, 1] as i}<span class="ring" bind:this={ringEls[i]}></span>{/each}
			{#each particles as i}<span class="dot" bind:this={particleEls[i]} style:background={PARTICLE_COLORS[i % PARTICLE_COLORS.length]}></span>{/each}
		</div>
		<div class="shadow-at" bind:this={shadowAt}><div class="shadow" bind:this={shadow}></div></div>
		<div class="knight" bind:this={pos}>
			<div class="rot" bind:this={rot}>
				<div class="squash" bind:this={squash}><img src="/img/mascot/neutral.webp" alt="" width="80" height="80" /></div>
			</div>
		</div>
		<div class="brand">
			<p class="word">
				{#each 'Chessmode' as letter, i}
					<span class="mask"><span class:accent={i >= 5} bind:this={letterEls[i]}>{letter}</span></span>
				{/each}
			</p>
			<div class="underline" bind:this={underline}></div>
			<p class="tagline" bind:this={tagline}>Openings that stick</p>
		</div>
	</div>
	<div class="vignette"></div>
</div>

<style>
	.splash {
		position: fixed;
		inset: 0;
		z-index: 1000;
		overflow: hidden;
		background: var(--bg);
		touch-action: none;
	}
	.stage {
		position: absolute;
		inset: 0;
	}
	.vignette {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: radial-gradient(120% 70% at 50% 40%, transparent 40%, rgba(0, 0, 0, 0.55));
	}
	.board {
		position: absolute;
		left: 50%;
		top: 40%;
		width: 252px;
		height: 252px;
		margin: -126px 0 0 -126px;
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 3px;
		mask-image: radial-gradient(closest-side, #000 55%, transparent 100%);
	}
	.board i {
		position: relative;
		border-radius: 6px;
		background: #1f1f23;
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.045), inset 0 -1px 0 rgba(0, 0, 0, 0.35);
	}
	.board i.dark {
		background: #161619;
	}
	.board i.start {
		box-shadow: inset 0 0 0 1.5px rgba(255, 107, 44, 0.45);
	}
	.hot {
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background: linear-gradient(160deg, var(--accent-hi), var(--accent) 55%, var(--accent-lo));
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.4), 0 0 26px 4px rgba(255, 107, 44, 0.55);
	}
	.trail {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}
	.trail path {
		fill: none;
		stroke-width: 5;
		stroke-linecap: round;
	}
	.fx {
		position: absolute;
		left: 0;
		top: 0;
	}
	.ring {
		position: absolute;
		width: 60px;
		height: 60px;
		margin: -30px 0 0 -30px;
		border-radius: 50%;
		border: 2px solid var(--accent-hi);
		opacity: 0;
	}
	.dot {
		position: absolute;
		width: 7px;
		height: 7px;
		margin: -3.5px 0 0 -3.5px;
		border-radius: 50%;
		opacity: 0;
	}
	.shadow-at {
		position: absolute;
		left: 0;
		top: 0;
	}
	.shadow {
		width: 52px;
		height: 12px;
		margin: -6px 0 0 -26px;
		border-radius: 50%;
		background: radial-gradient(closest-side, rgba(0, 0, 0, 0.75), transparent);
	}
	.knight {
		position: absolute;
		left: 0;
		top: 0;
		width: 80px;
		height: 80px;
	}
	.rot,
	.squash {
		width: 100%;
		height: 100%;
		transform-origin: 50% 92%;
	}
	.squash img {
		display: block;
		width: 100%;
		height: 100%;
		filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.45));
	}
	.brand {
		position: absolute;
		left: 0;
		right: 0;
		top: calc(40% + 122px);
		display: grid;
		justify-items: center;
	}
	.word {
		margin: 0;
		display: flex;
		font: 750 30px/1.1 var(--font);
		letter-spacing: -0.035em;
	}
	.mask {
		display: inline-flex;
		overflow: hidden;
		padding: 0 1px 6px;
		margin-bottom: -6px;
	}
	.mask span {
		display: inline-block;
	}
	.accent {
		color: var(--accent);
	}
	.underline {
		width: 132px;
		height: 3px;
		margin-top: 10px;
		border-radius: 3px;
		background: linear-gradient(90deg, transparent, var(--accent) 20%, var(--accent-hi) 50%, var(--accent) 80%, transparent);
	}
	.tagline {
		margin: 12px 0 0;
		color: var(--text-3);
		font-size: 13px;
		letter-spacing: 0.02em;
	}
</style>
