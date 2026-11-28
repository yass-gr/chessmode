export interface SplashContext {
	/** Automated browsers skip it so tests never wait behind the overlay. */
	automated: boolean;
	/** The Android app or an installed home-screen app. */
	app: boolean;
	path: string;
	/** Already played in this session, so returning to the tab or reloading does not replay it. */
	seen: boolean;
}

/** Apps open with the splash on any screen; a browser tab only on the home page, so shared links open straight away. */
export function shouldShowSplash({ automated, app, path, seen }: SplashContext): boolean {
	if (automated || seen) return false;
	return app || path === '/';
}
