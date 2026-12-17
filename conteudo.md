# Textos do portfólio (rascunho para revisão)

Marque o que mudar. Nada aqui foi inventado; onde faltou dado, há [PERGUNTA].

---

## PT

### Início
**Lucas Leite Pereira**
Dados e IA · Niterói, RJ
Estagiário em Engenharia de Dados na Prefeitura de Niterói. Construo pipelines de dados e aplicações com IA, do experimento medido ao produto.
Links: GitHub (LucasLeitePereira) · LinkedIn (lucasleitep) · E-mail [PERGUNTA: qual e-mail mostrar?]

### Sobre
Estudo Sistemas de Informação na Unilasalle-RJ, depois de passar pela Física na UFF, de onde trouxe a base de matemática. Gosto de problemas em que dá para medir: antes de escolher uma ferramenta, testo, comparo e registro o porquê de cada decisão. Hoje meu foco é IA aplicada: visão computacional, modelos de linguagem e busca para agentes.

### Experiência
**Estagiário em Engenharia de Dados · SIGeo, Prefeitura de Niterói** — abr/2026 – atual
Trabalho no Data Lake da Prefeitura com Microsoft Fabric e no desenvolvimento de agentes de IA sobre esses dados. Apresentei o projeto em evento público.

**Estagiário · Lymtech** — jul/2025 – abr/2026 [PERGUNTA: título exato do cargo]
Desenvolvimento em PeopleSoft/PeopleCode, SQL Server e APIs REST. Conduzi reuniões em espanhol com equipes da Colômbia e da Espanha.

**NASA Space Apps Challenge 2026 · time Outliers** — nov/2026
Desafio Lunar Landing Site Navigator: fui responsável pelos dados lunares. Gerei os perfis de horizonte e o terreno 3D de 4 sítios de pouso no polo sul da Lua, a partir de modelos de elevação da NASA (Python, NumPy, rasterio, SPICE), e validei os resultados contra efemérides do JPL Horizons e mapas de iluminação da NASA.

### Projetos
**Tradutor de mangá** — github.com/LucasLeitePereira/manga-translator
Problema: traduzir mangá, manhwa e HQ automaticamente, direto no navegador.
O que fiz: montei um gabarito com 30 páginas e medi cada etapa em experimentos separados: detecção de texto (recall 0,95 nos balões), OCR (erro de caractere 7,5%) e tradução, comparando seis tradutores com chrF e COMET e uma avaliação humana às cegas, que levou o Gemini ao primeiro lugar. O resultado virou um produto: servidor local em FastAPI e uma extensão do Chrome.
Stack: Python, PaddleOCR, Opus-MT, Gemini, DeepL, FastAPI, Chrome MV3.

**docserver: RAG local para agentes de IA** — github.com/LucasLeitePereira/docserver
Problema: agentes de IA esquecem o que já foi aprendido em cada projeto.
O que fiz: um servidor que reúne documentos (Markdown, Word, PDF, planilhas), faz busca híbrida (BM25 + vetorial, com embeddings multilíngues que rodam em CPU) e a entrega a qualquer cliente MCP, como Claude, Copilot e Cursor. Uso no dia a dia como memória central de todos os meus projetos, com fluxo de revisão antes de indexar.
Stack: Python, BM25, multilingual-e5, MCP, Docker.

### Formação
- Sistemas de Informação · Unilasalle-RJ · 2024 – 2028 (previsão)
- Física · UFF · 2023 – 2024 (não concluído)
- Idiomas: português (nativo), espanhol (profissional), inglês [PERGUNTA: nível]

### Contato
Aberto a oportunidades em dados e IA, no Rio ou remoto.

---

## EN

### Hero
**Lucas Leite Pereira**
Data & AI · Niterói, Brazil
Data Engineering intern at the City of Niterói. I build data pipelines and AI applications, from measured experiments to working products.

### About
I study Information Systems at Unilasalle-RJ, after a stint in Physics at UFF that gave me a solid math foundation. I like problems I can measure: before picking a tool, I test, compare and write down why. My focus today is applied AI: computer vision, language models and retrieval for agents.

### Experience
**Data Engineering Intern · SIGeo, City of Niterói** — Apr 2026 – present
I work on the city's Data Lake with Microsoft Fabric and build AI agents on top of that data. I presented the project at a public event.

**Intern · Lymtech** — Jul 2025 – Apr 2026
PeopleSoft/PeopleCode, SQL Server and REST APIs. Led meetings in Spanish with teams in Colombia and Spain.

**NASA Space Apps Challenge 2026 · team Outliers** — Nov 2026
Lunar Landing Site Navigator: I owned the lunar data. I generated horizon profiles and 3D terrain for 4 landing sites at the lunar south pole from NASA elevation models (Python, NumPy, rasterio, SPICE) and validated them against JPL Horizons ephemerides and NASA illumination maps.

### Projects
**Manga translator** — Problem: translate manga, manhwa and comics automatically, right in the browser. I built a 30-page ground truth and measured each stage separately: text detection (0.95 recall on speech balloons), OCR (7.5% character error rate) and translation, comparing six translators with chrF, COMET and a blind human evaluation, which put Gemini first. It became a product: a local FastAPI server plus a Chrome extension.

**docserver: local RAG for AI agents** — Problem: AI agents forget what was learned in each project. A server that ingests documents (Markdown, Word, PDF, spreadsheets), runs hybrid search (BM25 + vectors, multilingual embeddings on CPU) and serves it to any MCP client (Claude, Copilot, Cursor). I use it daily as the shared memory of all my projects, with a review step before indexing.

### Education
- B.S. Information Systems · Unilasalle-RJ · 2024 – 2028 (expected)
- Physics · UFF · 2023 – 2024 (not completed)
- Languages: Portuguese (native), Spanish (professional), English

### Contact
Open to data and AI roles, in Rio de Janeiro or remote.
