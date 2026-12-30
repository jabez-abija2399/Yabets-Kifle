import { slugs } from './scripts/work.mjs'
export default {
  build: { rollupOptions: { input: ['index.html', ...slugs.map(s => `work/${s}.html`)] } },
}
