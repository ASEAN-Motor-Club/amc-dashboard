import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    // SSR is mandatory: the backend JWT stays in an HttpOnly cookie and never reaches the browser.
    adapter: adapter(),
  },
};

export default config;
