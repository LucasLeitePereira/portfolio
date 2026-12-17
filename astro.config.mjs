import { defineConfig } from 'astro/config';

// Domínio do site. Na Vercel, VERCEL_PROJECT_PRODUCTION_URL já traz o domínio
// próprio quando existe (senão, o .vercel.app). SITE_URL força outro endereço.
const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.SITE_URL ?? (vercelDomain ? `https://${vercelDomain}` : 'http://localhost:4321');

export default defineConfig({ site });
