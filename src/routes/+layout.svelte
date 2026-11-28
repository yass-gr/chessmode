<script lang="ts">
	import '../app.css';
	import { setupNative, isNative } from '#lib/native.ts';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { onNavigate } from '$app/navigation';
	import TabBar from '#lib/components/TabBar.svelte';
	import TopNav from '#lib/components/TopNav.svelte';
	import CourseEntry from '#lib/components/CourseEntry.svelte';
	import { isImmersive, navKind } from '#lib/motion.ts';
	import Splash from '#lib/components/Splash.svelte';
	import { shouldShowSplash } from '#lib/splash/when.ts';

	let { children } = $props();

	const immersive = $derived(isImmersive(page.url.pathname));

	const SPLASH_SEEN = 'chessmode/splash-seen';
	function sessionFlag(): boolean {
		try { return sessionStorage.getItem(SPLASH_SEEN) === '1'; } catch { return false; }
	}
	let splash = $state(shouldShowSplash({
		automated: navigator.webdriver,
		app: isNative() || matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true,
		path: location.pathname,
		seen: sessionFlag()
	}));
	function splashDone() {
		splash = false;
		try { sessionStorage.setItem(SPLASH_SEEN, '1'); } catch {}
	}

	/** Safari animates its own edge-swipe back; animating the pop again would play it twice. */
	let edgeSwipeAt = 0;
	onMount(() => {
		void setupNative();
		if (import.meta.env.PROD && !isNative() && 'serviceWorker' in navigator) void navigator.serviceWorker.register('/service-worker.js');
		// A touchstart listener is also what lets iOS Safari apply :active on touch-down.
		const touch = (e: TouchEvent) => {
			const x = e.touches[0]?.clientX ?? innerWidth / 2;
			if (x < 24 || x > innerWidth - 24) edgeSwipeAt = Date.now();
		};
		document.addEventListener('touchstart', touch, { passive: true });
		return () => document.removeEventListener('touchstart', touch);
	});

	let transitionId = 0;
	onNavigate((nav) => {
		if (!document.startViewTransition || !nav.from || !nav.to) return;
		const kind = navKind(nav.from.url.pathname, nav.to.url.pathname, nav.type === 'popstate' ? nav.delta : undefined);
		if (kind === 'none') return;
		if (nav.type === 'popstate' && Date.now() - edgeSwipeAt < 1000) return;

		const root = document.documentElement;
		const id = ++transitionId;
		root.dataset.nav = kind;
		return new Promise<void>((resolve) => {
			const transition = document.startViewTransition(async () => {
				resolve();
				await nav.complete;
			});
			transition.finished.finally(() => {
				if (id === transitionId) delete root.dataset.nav;
			});
		});
	});
</script>

<svelte:head>
	<title>Chessmode</title>
</svelte:head>

{#if !immersive}
	<TopNav />
{/if}

{@render children()}
<CourseEntry />

{#if !immersive}
	<TabBar />
{/if}

{#if splash}
	<Splash ondone={splashDone} />
{/if}
