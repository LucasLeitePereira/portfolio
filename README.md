# Portfólio · Lucas Leite Pereira

Site pessoal em [Astro](https://astro.build), estático, em português (`/`) e inglês (`/en/`).

## Rodar localmente

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # gera dist/
```

## Onde editar

- `src/content.js`: textos da página inicial, em PT e EN.
- `src/projects.js`: páginas técnicas dos projetos.
- `public/`: imagens, currículo (`cv/`), imagem de prévia (`og.png`) e ícone.

## Domínio

O endereço do site sai de `astro.config.mjs`:

1. `SITE_URL`, se definida (ex.: `https://meudominio.com.br`);
2. senão, `VERCEL_PROJECT_PRODUCTION_URL`, que a Vercel preenche sozinha com o domínio de produção: o domínio próprio, quando houver, ou o `.vercel.app`.

Para trocar pelo seu domínio: na Vercel, abra o projeto → **Settings → Domains**, adicione o domínio e configure o DNS como a Vercel indicar. Depois faça um novo deploy (**Deployments → Redeploy**, ou qualquer push na `main`) para o link canônico e a imagem de prévia passarem a usar o domínio novo.
