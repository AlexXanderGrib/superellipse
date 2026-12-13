import adapter from '@sveltejs/adapter-static';

/**
 * @type {import('@sveltejs/kit').Config}
 */
const config = {
	kit: {
		adapter: adapter(),
		inlineStyleThreshold: 8192,
		alias: {
			'$lib/*': './src/lib'
		}
	}
};

export default config;
