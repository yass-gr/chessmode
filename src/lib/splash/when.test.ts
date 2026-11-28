import { describe, expect, it } from 'vitest';
import { shouldShowSplash } from './when.ts';

const base = { automated: false, app: false, path: '/', seen: false };

describe('shouldShowSplash', () => {
	it('plays once per session', () => {
		expect(shouldShowSplash(base)).toBe(true);
		expect(shouldShowSplash({ ...base, seen: true })).toBe(false);
	});
	it('plays on any screen in the app but only on home in a browser tab', () => {
		expect(shouldShowSplash({ ...base, path: '/review/12' })).toBe(false);
		expect(shouldShowSplash({ ...base, app: true, path: '/review/12' })).toBe(true);
	});
	it('never plays in automated browsers', () => {
		expect(shouldShowSplash({ ...base, automated: true, app: true })).toBe(false);
	});
});
