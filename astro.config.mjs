import {defineConfig} from 'astro/config';

// The address of the site. Everything else derives its links from these two lines.
const site = 'https://homesmartmesh.github.io';
const base = '/smart-home-projects/';

export default defineConfig({
    site,
    base,
    trailingSlash: 'always',
    compressHTML: true,
    devToolbar: {enabled: false},
});
