// Páginas técnicas dos projetos. Blocos: p (parágrafo), list, table, decisions, flow, figure.

export const projects = {
  docserver: {
    repo: 'docserver',
    pt: {
      title: 'docserver',
      tagline: 'Servidor de RAG local que dá memória a agentes de IA, via MCP.',
      facts: [['Linguagem', 'Python 3.11+'], ['Protocolo', 'MCP (stdio e HTTP)'], ['Índice', 'SQLite FTS5 + sqlite-vec'], ['Testes', '221 com pytest']],
      sections: [
        { h: 'Contexto', blocks: [
          { p: 'Nasceu de um problema do trabalho. Na SIGeo, os agentes de IA que ajudam a construir os pipelines de dados redescobriam, a cada sessão, as mesmas decisões e armadilhas. Isso custa tokens e repete erros. O docserver centraliza a documentação e o conhecimento revisado de um projeto e os entrega sob demanda a qualquer cliente MCP: Claude Code, Claude Desktop, VS Code com Copilot ou Cursor.' },
          { p: 'Hoje ele é a base de conhecimento do fluxo de agentes que uso na SIGeo e nos meus projetos pessoais.' },
        ] },
        { h: 'Arquitetura', blocks: [
          { flow: [
            ['Ingestão', 'docs-fonte/ → extract.py → Markdown normalizado → chunk.py → index.py → indice.db (FTS5 + sqlite-vec)'],
            ['Consulta', 'Agente de IA → MCP (stdio) → server.py → buscar / listar_documentos / ler_documento'],
            ['Conhecimento', 'agente escreve em _pendentes/ → watcher → checagens → revisor de outro modelo → aprovado entra no índice'],
          ] },
          { list: [
            'Formatos: Markdown e texto (cópia direta); DOCX, PPTX, XLSX e HTML (markitdown); PDF (pymupdf4llm, com fallback para markitdown); CSV vira tabela Markdown.',
            'Três ferramentas MCP: `buscar` (com filtro opcional por documento), `listar_documentos` e `ler_documento`.',
            'Um watcher (watchdog) observa a pasta de origem e dispara a mesma ingestão completa do comando `ingest`.',
          ] },
        ] },
        { h: 'Decisões técnicas e o porquê', blocks: [
          { decisions: [
            ['SQLite FTS5 + sqlite-vec, sem banco vetorial dedicado', 'Um banco vetorial resolveria só metade do problema e pioraria a busca por termo exato (nome de coluna, endpoint). O FTS5 já entrega BM25, e o sqlite-vec põe os vetores no mesmo arquivo. Para centenas de documentos, um serviço a mais não se paga.'],
            ['Normalizar tudo para Markdown antes de indexar', 'Separa dois problemas difíceis de depurar juntos: "a extração saiu ruim" e "a busca não achou o trecho". De quebra, uma pessoa consegue ler o mesmo texto que o agente lê.'],
            ['Busca híbrida com Reciprocal Rank Fusion (k = 60)', 'BM25 e cosseno vivem em escalas diferentes; somar os scores faz um dominar o outro. O RRF usa só a posição em cada lista. Como o RRF sempre devolve resultados, mesmo sem nada relevante, veio junto um corte: o trecho sobrevive se cobre pelo menos 50% do peso IDF dos termos da consulta ou se o cosseno passa de 0,85.'],
            ['Corte de 0,85 calibrado no corpus real', 'O multilingual-e5-small comprime as similaridades entre 0,7 e 0,9: uma consulta sem relação nenhuma ("receita de bolo") chegava a 0,83–0,85. Consultas respondidas pelo corpus ficaram entre 0,87 e 0,90. O valor inicial, 0,80, deixava passar ruído.'],
            ['Chunks pelo tokenizer real, até 400 tokens', 'O e5 trunca em silêncio tudo que passa de 512 tokens. A estimativa de 4 caracteres por token é otimista em português e em tabelas. A quebra tenta parágrafo, linha e frase, e só corta palavra em último caso.'],
            ['Embeddings locais, em CPU, normalizados', 'Nada sai da máquina na hora da busca, porque documentação interna pode ter segredos. Com vetores normalizados, a distância L2 do sqlite-vec vira cosseno por fórmula fechada (sim = 1 − d²/2).'],
            ['Modelo aquecido em thread no startup', 'Importar torch e o modelo leva de 70 a 120 s em CPU no Windows. Carregar antes de atender estourava o timeout de 30 s do `initialize` do cliente MCP; carregar na primeira busca fazia ela esperar tudo. A thread resolve os dois.'],
            ['Watcher em processo separado e SQLite em WAL', 'No stdio, o stdout é o canal do protocolo. Com o journal padrão, a reingestão bloqueava as leituras e a busca falhava com `database is locked`. Em WAL, a busca continua vendo o índice anterior até o commit.'],
            ['Conhecimento só entra revisado, e por outro modelo', 'Arquivos de contexto gerados por LLM chegaram a piorar o sucesso das tarefas e encarecer cerca de 20% (arXiv 2602.11988), e um LLM-juiz favorece texto do próprio modelo. Por isso o agente escreve em quarentena, checagens baratas barram segredos e front matter inválido, e um revisor de outro modelo aprova, ajusta ou rejeita. Toda decisão fica assinada e registrada.'],
            ['Busca léxica por padrão', 'Na avaliação, léxico e híbrido acertaram 100% nos dois perfis de pergunta; o vetorial puro caiu para 9 de 10 no perfil técnico (termos curtos como "Retry-After"). Sem embeddings, a imagem Docker fica cerca de 2,5 GB menor e a sessão não paga a carga do modelo. Os embeddings continuam opcionais.'],
          ] },
        ] },
        { h: 'Avaliação e testes', blocks: [
          { p: 'Um conjunto de perguntas (`avaliacao/perguntas.yaml`) mede, por perfil (técnico e linguagem natural), se o documento esperado aparece no top-5 de cada modo de busca. No corpus real, com 169 trechos:' },
          { table: { head: ['Modo', 'Perfil técnico', 'Perfil natural'], rows: [['Léxico (BM25)', '100%', '100%'], ['Vetorial', '90% (9/10)', '100%'], ['Híbrido (RRF + corte)', '100%', '100%']] } },
          { p: '221 testes automatizados com pytest cobrem extração, chunking, índice, servidor, watcher e revisão.' },
        ] },
        { h: 'Limites e próximos passos', blocks: [
          { list: [
            'O conjunto de avaliação ainda é pequeno; o próximo passo é montar 50 a 100 perguntas reais, incluindo perguntas sem resposta no corpus.',
            'A economia de tokens é plausível, mas não está comprovada: o harness em `avaliacao/tokens/` compara o custo com e sem o MCP.',
            'Reindexação completa, e não incremental: com centenas de arquivos leva segundos, e manter dois caminhos não compensa ainda.',
          ] },
        ] },
      ],
      stack: ['Python', 'SQLite FTS5', 'sqlite-vec', 'multilingual-e5-small', 'sentence-transformers', 'FastMCP', 'watchdog', 'markitdown', 'pymupdf4llm', 'Docker', 'pytest'],
    },
    en: {
      title: 'docserver',
      tagline: 'A local RAG server that gives AI agents a memory, over MCP.',
      facts: [['Language', 'Python 3.11+'], ['Protocol', 'MCP (stdio and HTTP)'], ['Index', 'SQLite FTS5 + sqlite-vec'], ['Tests', '221 with pytest']],
      sections: [
        { h: 'Context', blocks: [
          { p: 'It came from a problem at work. At SIGeo, the AI agents that help build the data pipelines rediscovered the same decisions and pitfalls every session, which costs tokens and repeats mistakes. docserver centralizes a project\'s documentation and reviewed knowledge and serves it on demand to any MCP client: Claude Code, Claude Desktop, VS Code with Copilot or Cursor.' },
          { p: 'Today it is the knowledge base of the agent workflow I use at SIGeo and in my personal projects.' },
        ] },
        { h: 'Architecture', blocks: [
          { flow: [
            ['Ingestion', 'docs-fonte/ → extract.py → normalized Markdown → chunk.py → index.py → indice.db (FTS5 + sqlite-vec)'],
            ['Query', 'AI agent → MCP (stdio) → server.py → buscar / listar_documentos / ler_documento'],
            ['Knowledge', 'agent writes to _pendentes/ → watcher → checks → reviewer on a different model → approved docs get indexed'],
          ] },
          { list: [
            'Formats: Markdown and text (copied as is); DOCX, PPTX, XLSX and HTML (markitdown); PDF (pymupdf4llm, falling back to markitdown); CSV becomes a Markdown table.',
            'Three MCP tools: `buscar` (search, with an optional document filter), `listar_documentos` and `ler_documento`.',
            'A watcher (watchdog) monitors the source folder and triggers the same full ingestion as the `ingest` command.',
          ] },
        ] },
        { h: 'Technical decisions and why', blocks: [
          { decisions: [
            ['SQLite FTS5 + sqlite-vec instead of a vector database', 'A vector DB would solve only half the problem and make exact-term search (column names, endpoints) worse. FTS5 ships BM25, and sqlite-vec keeps vectors in the same file. For hundreds of documents, an extra service does not pay off.'],
            ['Normalize everything to Markdown before indexing', 'It separates two problems that are hard to debug together: "extraction went wrong" and "search missed the passage". As a bonus, people can read the same text the agent reads.'],
            ['Hybrid search with Reciprocal Rank Fusion (k = 60)', 'BM25 and cosine live on different scales; adding scores lets one dominate. RRF only uses ranks. Since RRF always returns results, even when nothing is relevant, a cutoff came with it: a passage survives if it covers at least 50% of the query\'s IDF weight or its cosine exceeds 0.85.'],
            ['0.85 cutoff calibrated on the real corpus', 'multilingual-e5-small squeezes similarities between 0.7 and 0.9: an unrelated query ("cake recipe") reached 0.83–0.85, while queries the corpus answers landed at 0.87–0.90. The initial 0.80 let noise through.'],
            ['Chunks sized by the real tokenizer, up to 400 tokens', 'e5 silently truncates anything beyond 512 tokens, and the 4-characters-per-token estimate is optimistic for Portuguese and tables. Splitting tries paragraph, line and sentence, cutting words only as a last resort.'],
            ['Local, CPU-only, normalized embeddings', 'Nothing leaves the machine at query time, since internal docs may hold secrets. With normalized vectors, sqlite-vec\'s L2 distance turns into cosine in closed form (sim = 1 − d²/2).'],
            ['Model warmed up in a thread at startup', 'Importing torch and the model takes 70–120 s on CPU on Windows. Loading before serving broke the MCP client\'s 30 s `initialize` timeout; loading on first search made that search wait for everything. A background thread fixes both.'],
            ['Watcher in its own process, SQLite in WAL mode', 'Over stdio, stdout is the protocol channel. With the default journal, re-ingestion blocked reads and searches failed with `database is locked`. In WAL, search keeps seeing the previous index until commit.'],
            ['Knowledge only gets in after review, by another model', 'LLM-generated context files were found to lower task success and raise cost by about 20% (arXiv 2602.11988), and an LLM judge favors its own model\'s text. So agents write to quarantine, cheap checks block secrets and invalid front matter, and a reviewer on a different model approves, edits or rejects. Every decision is signed and logged.'],
            ['Lexical search by default', 'In the evaluation, lexical and hybrid both scored 100% on both question profiles; pure vector dropped to 9 of 10 on the technical profile (short terms like "Retry-After"). Without embeddings the Docker image is about 2.5 GB smaller and sessions skip model loading. Embeddings remain optional.'],
          ] },
        ] },
        { h: 'Evaluation and tests', blocks: [
          { p: 'A question set (`avaliacao/perguntas.yaml`) measures, per profile (technical and natural language), whether the expected document shows up in each search mode\'s top 5. On the real corpus, with 169 chunks:' },
          { table: { head: ['Mode', 'Technical', 'Natural'], rows: [['Lexical (BM25)', '100%', '100%'], ['Vector', '90% (9/10)', '100%'], ['Hybrid (RRF + cutoff)', '100%', '100%']] } },
          { p: '221 automated pytest tests cover extraction, chunking, index, server, watcher and review.' },
        ] },
        { h: 'Limits and next steps', blocks: [
          { list: [
            'The evaluation set is still small; next is 50–100 real questions, including ones the corpus cannot answer.',
            'Token savings are plausible but not proven: the harness in `avaliacao/tokens/` compares cost with and without MCP.',
            'Full re-indexing, not incremental: with hundreds of files it takes seconds, and two code paths are not worth it yet.',
          ] },
        ] },
      ],
      stack: ['Python', 'SQLite FTS5', 'sqlite-vec', 'multilingual-e5-small', 'sentence-transformers', 'FastMCP', 'watchdog', 'markitdown', 'pymupdf4llm', 'Docker', 'pytest'],
    },
  },

  'manga-translator': {
    repo: 'manga-translator',
    pt: {
      title: 'Tradutor de mangá',
      status: 'Pesquisa em andamento',
      tagline: 'Pesquisa sobre detecção, OCR e tradução de quadrinhos, medidos etapa por etapa. O MVP, uma extensão do Chrome, já funciona; a avaliação continua.',
      facts: [['Idiomas', 'inglês → português'], ['Gabarito', '45 páginas anotadas'], ['Produto', 'FastAPI + extensão MV3'], ['Hardware alvo', '8 GB de RAM, só CPU']],
      sections: [
        { h: 'Objetivo e restrições', blocks: [
          { p: 'Traduzir mangá, manhwa e HQ no próprio computador: achar os balões, ler o texto, traduzir e escrever por cima. A restrição é de hardware: tem de rodar num notebook com 8 GB de RAM e GPU de 2 GB; o que é pesado (treino, COMET) vai para o Google Colab.' },
          { p: 'Cada escolha foi feita com número, contra um gabarito próprio, e registrada num diário de decisões no repositório.' },
        ] },
        { h: 'Metodologia', blocks: [
          { list: [
            'Gabarito no Label Studio: 45 páginas de HQ, manhwa e mangá, com a caixa e o texto de cada região, e tradução de referência em 78 caixas.',
            'Quatro classes: `balao`, `fora_balao` (narração, créditos), `sfx` (onomatopeia) e `cenario` (placas, jornais). Métricas por classe, para a onomatopeia não esconder o desempenho nos balões.',
            'Validação (21 páginas) e teste (24) separados por obra, não por página: páginas da mesma obra têm o mesmo traço e a mesma fonte, e o teste mediria memória do estilo. O teste é aberto uma única vez, no fim.',
          ] },
        ] },
        { h: 'Esteira', blocks: [
          { flow: [
            ['1. Detecção', 'PaddleOCR PP-OCRv5_mobile_det acha as linhas de texto'],
            ['2. OCR', 'PP-OCRv5_mobile_rec lê cada linha; confiança abaixo de 0,5 é descartada'],
            ['3. Agrupamento', 'linhas vizinhas viram um balão; ordem de leitura (direita para a esquerda no mangá)'],
            ['4. Tradução', 'Gemini com a imagem da página → DeepL com contexto → Opus-MT local'],
            ['5. Renderização', 'a extensão desenha a tradução sobre o balão; clique mostra o original'],
          ] },
        ] },
        { h: 'Experimento 1: detecção', blocks: [
          { p: 'O gabarito cobre o balão inteiro; o detector do Paddle cobre só o texto. Com a régua usual (IoU ≥ 0,5), o recall de balões dava 0,37, mas só 1 de 67 balões não tinha detecção por perto. Troquei a régua: um bloco acerta se mais da metade dele está dentro da caixa do gabarito.' },
          { p: 'As linhas são agrupadas quando o espaço vertical é menor que 0,5 × a altura da linha e elas se cruzam na horizontal. Com o fator 1,0, balões encostados viravam um só.' },
          { table: { head: ['Agrupamento', 'Recall (balão)', 'Precisão'], rows: [['fator 1,0', '0,89', '0,88'], ['fator 0,5 (escolhido)', '0,95', '0,90']] } },
          { p: 'Onomatopeias ficaram em recall 0,23 e viraram a última prioridade: pesam pouco na leitura. Armadilha resolvida no caminho: o PaddlePaddle 3.3 quebra a inferência em CPU (bug do oneDNN), então a versão foi fixada em 3.2.2.' },
        ] },
        { h: 'Experimento 2: OCR', blocks: [
          { p: 'Taxa de erro por caractere (CER) nos balões: 0,075, com mediana de 0,033 e 25 de 66 balões perfeitos. Narração e créditos ficaram em 0,25. Custo: 1,13 s por balão na CPU do Colab.' },
          { p: 'Ampliar a página para 1500 px e alinhar o detector a esse tamanho levou o OCR de 80,3 para 90,9 de chrF contra o texto digitado. A separação de palavras coladas (wordsegment) também entrou na esteira.' },
        ] },
        { h: 'Experimento 3: tradução', blocks: [
          { p: 'Seis tradutores, medidos com COMET (wmt22-comet-da) e chrF contra a tradução de referência. A comparação justa é a da página batman_01, cuja referência segue a edição brasileira publicada:' },
          { table: { head: ['Sistema', 'COMET', 'chrF'], rows: [['NLLB (pequeno)', '0,766', '44,6'], ['Opus-MT', '0,831', '49,6'], ['Google', '0,860', '56,1'], ['Gemini (com a imagem)', '0,883', '62,2'], ['DeepL', '0,916', '71,2'], ['DeepL com o texto da página', '0,943', '81,8']] } },
          { p: 'As métricas preferem o DeepL, mas o Gemini resolvia o que os outros erravam: expressões idiomáticas, gírias e frases que dependem da cena. Para desempatar, fiz uma avaliação humana às cegas, com ordem sorteada:' },
          { table: { head: ['Sistema', 'Nota média (1 a 5)', 'Vitórias'], rows: [['Gemini', '4,71', '7'], ['DeepL com contexto', '4,50', '4']] } },
          { p: 'Houve 3 empates em 14 falas. É uma amostra pequena, de um avaliador, e está registrada assim. Sobre o OCR real, o Gemini chegou a 73,1 de chrF contra 56,1 do Opus-MT, porque usa a imagem para corrigir o que o OCR leu errado.' },
        ] },
        { h: 'Produto', blocks: [
          { list: [
            'Servidor FastAPI local (porta 8765) recebe a imagem e devolve os balões traduzidos; a resposta fica em cache pelo hash da imagem (página repetida: 0,07 s).',
            'Tradução em cascata: Gemini flash-lite (2,2 s em média, chrF 68,9) → Gemini flash → DeepL → Opus-MT offline. Teto de 20 s por pedido.',
            'A camada gratuita do Gemini tem 20 pedidos por dia por modelo; o produto troca de modelo quando a cota acaba, o que dá cerca de 80 páginas por dia.',
            'Extensão do Chrome (Manifest V3): traduz o capítulo inteiro ou uma imagem pelo menu de contexto.',
            'Armadilha no Windows: o torch precisa ser importado antes do Paddle, senão falha com WinError 127.',
          ] },
        ] },
        { h: 'Estado atual e próximos testes', blocks: [
          { p: 'O MVP (servidor local e extensão do Chrome) funciona desde dezembro de 2026. A pesquisa segue em andamento, e estes são os próximos passos:' },
          { list: [
            'Avaliação final no conjunto de teste: 24 páginas de 4 obras, reservadas desde o início e abertas uma única vez, com os números finais por tipo de obra.',
            'Ampliar a avaliação humana, hoje feita em 14 falas de uma página, com um avaliador.',
            'Guardar as páginas em que o tradutor falhar no uso real; elas viram dados novos.',
            'Depois: japonês (trocando o OCR pelo manga-ocr), inpainting para apagar o texto original e tradução de onomatopeias.',
          ] },
        ] },
        { h: 'Limites conhecidos', blocks: [
          { list: [
            'Intenção ainda falha: "don\'t see the drop" é uma ordem ("não olha"), e nenhum sistema acertou, nem vendo a página.',
            'O balão é coberto por uma caixa branca, sem inpainting.',
          ] },
        ] },
      ],
      stack: ['Python', 'PaddleOCR', 'Label Studio', 'Gemini API', 'DeepL API', 'Opus-MT', 'NLLB', 'COMET', 'sacrebleu', 'FastAPI', 'Chrome MV3', 'Google Colab', 'pytest'],
    },
    en: {
      title: 'Manga translator',
      status: 'Ongoing research',
      tagline: 'Research on comic text detection, OCR and translation, measured stage by stage. The MVP, a Chrome extension, already works; evaluation continues.',
      facts: [['Languages', 'English → Portuguese'], ['Ground truth', '45 annotated pages'], ['Product', 'FastAPI + MV3 extension'], ['Target hardware', '8 GB RAM, CPU only']],
      sections: [
        { h: 'Goal and constraints', blocks: [
          { p: 'Translate manga, manhwa and comics on your own computer: find the balloons, read the text, translate and draw it back. The constraint is hardware: it must run on a laptop with 8 GB of RAM and a 2 GB GPU; heavy work (training, COMET) goes to Google Colab.' },
          { p: 'Every choice was made with a number, against my own ground truth, and logged in a decision journal in the repository.' },
        ] },
        { h: 'Methodology', blocks: [
          { list: [
            'Ground truth in Label Studio: 45 pages of comics, manhwa and manga, with the box and text of every region, plus reference translations for 78 boxes.',
            'Four classes: `balao` (balloon), `fora_balao` (narration, credits), `sfx` (sound effects) and `cenario` (signs, newspapers). Metrics per class, so sound effects do not hide balloon performance.',
            'Validation (21 pages) and test (24) split by title, not by page: pages of the same title share art and lettering, so the test would measure style memory. The test set is opened only once, at the end.',
          ] },
        ] },
        { h: 'Pipeline', blocks: [
          { flow: [
            ['1. Detection', 'PaddleOCR PP-OCRv5_mobile_det finds text lines'],
            ['2. OCR', 'PP-OCRv5_mobile_rec reads each line; confidence below 0.5 is dropped'],
            ['3. Grouping', 'neighboring lines become a balloon; reading order (right to left for manga)'],
            ['4. Translation', 'Gemini with the page image → DeepL with context → local Opus-MT'],
            ['5. Rendering', 'the extension draws the translation over the balloon; click shows the original'],
          ] },
        ] },
        { h: 'Experiment 1: detection', blocks: [
          { p: 'The ground truth covers the whole balloon; the Paddle detector covers only the text. With the usual criterion (IoU ≥ 0.5), balloon recall was 0.37, yet only 1 in 67 balloons had no detection nearby. I changed the criterion: a block counts if more than half of it lies inside the ground-truth box.' },
          { p: 'Lines are grouped when the vertical gap is under 0.5 × the line height and they overlap horizontally. With a factor of 1.0, touching balloons merged into one.' },
          { table: { head: ['Grouping', 'Recall (balloon)', 'Precision'], rows: [['factor 1.0', '0.89', '0.88'], ['factor 0.5 (chosen)', '0.95', '0.90']] } },
          { p: 'Sound effects reached 0.23 recall and became the lowest priority, since they matter little for reading. A pitfall solved along the way: PaddlePaddle 3.3 breaks CPU inference (oneDNN bug), so the version is pinned to 3.2.2.' },
        ] },
        { h: 'Experiment 2: OCR', blocks: [
          { p: 'Character error rate (CER) on balloons: 0.075, median 0.033, with 25 of 66 balloons perfect. Narration and credits stood at 0.25. Cost: 1.13 s per balloon on Colab\'s CPU.' },
          { p: 'Upscaling the page to 1500 px and matching the detector to that size took OCR from 80.3 to 90.9 chrF against the typed text. Splitting glued words (wordsegment) also joined the pipeline.' },
        ] },
        { h: 'Experiment 3: translation', blocks: [
          { p: 'Six translators, scored with COMET (wmt22-comet-da) and chrF against the reference translation. The fair comparison is page batman_01, whose reference follows the published Brazilian edition:' },
          { table: { head: ['System', 'COMET', 'chrF'], rows: [['NLLB (small)', '0.766', '44.6'], ['Opus-MT', '0.831', '49.6'], ['Google', '0.860', '56.1'], ['Gemini (with the image)', '0.883', '62.2'], ['DeepL', '0.916', '71.2'], ['DeepL with page text', '0.943', '81.8']] } },
          { p: 'The metrics favor DeepL, but Gemini fixed what the others got wrong: idioms, slang and lines that depend on the scene. To break the tie, I ran a blind human evaluation with randomized order:' },
          { table: { head: ['System', 'Mean score (1–5)', 'Wins'], rows: [['Gemini', '4.71', '7'], ['DeepL with context', '4.50', '4']] } },
          { p: 'There were 3 ties across 14 lines. It is a small sample from a single rater, and it is reported as such. On real OCR output, Gemini reached 73.1 chrF against Opus-MT\'s 56.1, because it uses the image to correct OCR mistakes.' },
        ] },
        { h: 'Product', blocks: [
          { list: [
            'A local FastAPI server (port 8765) takes the image and returns translated balloons; responses are cached by image hash (repeated page: 0.07 s).',
            'Translation cascade: Gemini flash-lite (2.2 s on average, 68.9 chrF) → Gemini flash → DeepL → offline Opus-MT. 20 s cap per request.',
            'Gemini\'s free tier allows 20 requests a day per model; the product rotates models when a quota runs out, giving about 80 pages a day.',
            'Chrome extension (Manifest V3): translates a whole chapter, or a single image from the context menu.',
            'Windows pitfall: torch must be imported before Paddle, or it fails with WinError 127.',
          ] },
        ] },
        { h: 'Current state and next tests', blocks: [
          { p: 'The MVP (local server and Chrome extension) has worked since December 2026. The research is ongoing, and these are the next steps:' },
          { list: [
            'Final evaluation on the test set: 24 pages from 4 titles, held out from the start and opened only once, with final numbers per type of title.',
            'Broaden the human evaluation, currently 14 lines from one page with a single rater.',
            'Keep the pages where the translator fails in real use; they become new data.',
            'Later: Japanese (swapping the OCR for manga-ocr), inpainting to erase the original text, and sound-effect translation.',
          ] },
        ] },
        { h: 'Known limits', blocks: [
          { list: [
            'Intent still fails: "don\'t see the drop" is an order ("don\'t look"), and no system got it, even with the page.',
            'Balloons are covered by a white box, with no inpainting.',
          ] },
        ] },
      ],
      stack: ['Python', 'PaddleOCR', 'Label Studio', 'Gemini API', 'DeepL API', 'Opus-MT', 'NLLB', 'COMET', 'sacrebleu', 'FastAPI', 'Chrome MV3', 'Google Colab', 'pytest'],
    },
  },

  'mapa-crime-niteroi': {
    site: 'https://lucasleitepereira.github.io/mapa-crime-niteroi/',
    pt: {
      title: 'Mapa do crime em Niterói',
      tagline: 'Pipeline de dados de segurança pública que junta registros oficiais, tiroteios e notícias para mostrar onde o crime acontece em Niterói, e o que esses números não dizem.',
      facts: [['Linguagem', 'Python 3.10+'], ['Fontes', 'ISP, Fogo Cruzado, notícias, SIGeo'], ['Armazenamento', 'Parquet, bronze e silver'], ['Atualização', 'mensal, no GitHub Actions']],
      sections: [
        { h: 'Motivação', blocks: [
          { p: 'Ultimamente tenho circulado bastante por Niterói, e não conhecer bem os lugares atrapalha: sem informação, um bairro desconhecido parece perigoso só pela fama, e isso cria um medo que muitas vezes não tem fundamento. Quis verificar com dados se alguns lugares são mesmo perigosos.' },
          { p: 'É um projeto pessoal, feito só com dados públicos. O código fica num repositório privado; o mapa é publicado à parte.' },
        ] },
        { h: 'Fontes', blocks: [
          { table: { head: ['Fonte', 'O que traz', 'Desde', 'Onde'], rows: [
            ['ISP-RJ', 'registros oficiais por tipo de crime e mês', '2003', 'área da delegacia'],
            ['Instituto Fogo Cruzado (API)', 'tiroteios relatados por moradores, imprensa e polícia', 'jul/2016', 'ponto (coordenada)'],
            ['Notícias (O São Gonçalo e Enfoco)', 'casos relatados pela imprensa', 'mar/2020', 'bairro, rua ou comunidade'],
            ['SIGeo e Censo 2022 (IBGE)', 'limites de bairros e comunidades; moradores por bairro', '—', 'polígono'],
          ] } },
        ] },
        { h: 'Arquitetura', blocks: [
          { flow: [
            ['Bronze', 'cada coleta grava o arquivo bruto com data, origem e hash em um `manifesto.jsonl`; nenhuma versão antiga é apagada'],
            ['Silver', 'tabelas em Parquet: `isp_dp_mes`, `ocorrencias`, `ocorrencia_fontes`, `bairros`, `comunidades` e `dps`'],
            ['Mapa', 'a página lê a silver e gera duas versões: a completa, só local, e a pública, sem casos individuais'],
            ['Publicação', 'GitHub Actions todo dia 28: coleta, monta a silver, confere e envia só a página para o repositório público'],
          ] },
          { list: [
            'Uma CLI (`nitseg`) cobre tudo: `coletar`, `silver`, `mapa`, `conferir-noticias` e `conferir-site`.',
            'O mapa não usa biblioteca de mapas: os polígonos são simplificados com GeoPandas e embutidos na página, que funciona no celular.',
          ] },
        ] },
        { h: 'Notícias lidas por IA', blocks: [
          { p: 'Todo dia de manhã, um agente de IA (Claude) varre os jornais e grava os casos novos em `noticias/AAAA-MM-DD.jsonl`. Os arquivos se acumulam ao longo do mês e entram na silver junto com o ISP e o Fogo Cruzado. As regras da extração ficam num contrato escrito, que o agente segue e um comando confere:' },
          { list: [
            'Uma matéria com três furtos vira três linhas; três matérias sobre o mesmo furto apontam para o mesmo `caso`.',
            'O que a matéria não informa fica vazio. Nada é deduzido, e o lugar da prisão nunca é usado como lugar do crime.',
            'Cada caso guarda um trecho curto que comprova o local, mas nunca nomes de vítimas ou suspeitos, nem o texto integral.',
            '`nitseg conferir-noticias` valida o formato, os códigos de crime e os campos antes de os casos entrarem na silver.',
          ] },
          { p: 'As 4.515 matérias antigas, de 2020 em diante, foram lidas por regras (expressões sobre o título e a abertura), só em jornais que permitem robôs no `robots.txt`. Numa conferência manual de 60 delas, o bairro estava certo em 94% das que tinham bairro. Esses casos ficam marcados com `extracao = automatica`, para quem usa os dados saber que erram mais.' },
        ] },
        { h: 'Decisões técnicas e o porquê', blocks: [
          { decisions: [
            ['Taxa por 10 mil moradores, com corte de 1.500 moradores', 'O total favorece os bairros grandes: mais gente, mais casos. A taxa corrige isso, mas explode em bairros quase sem moradores, então quem tem menos de 1.500 fica sem taxa.'],
            ['Nunca somar as fontes', 'O mesmo roubo pode estar no ISP e nas notícias. Casos parecidos de fontes diferentes (mesmo crime e bairro, até um dia de diferença) recebem só um aviso, `possivel_repeticao_de`; juntá-los sozinho apagaria casos reais.'],
            ['Uma coluna de precisão em cada caso', '`alta` tem coordenada, `media` tem rua ou comunidade, `baixa` só tem bairro. Só os tiroteios têm ponto, então só eles viram mancha de calor; o resto é colorido por área.'],
            ['Hora do Fogo Cruzado: o "Z" não vale', 'A API manda horário de Brasília com um "Z" de UTC no fim. A meia-noite, que na fonte quer dizer "hora desconhecida", apareceu em 139 registros como 00:00Z e só em 35 como 03:00Z. Tratar o "Z" como UTC deixava todas as horas 3 h atrasadas. Agora ele é ignorado, e 00:00 fica sem hora.'],
            ['Versão pública com privacidade por padrão', 'Sem ruas nem dias, violência sexual agrupada em "Outros", comunidades com menos de 5 casos desligadas e tiroteios levados para o centro de um quadrado de 200 m. Links de notícia só aparecem se todas as palavras do endereço forem lugares conhecidos ou estiverem numa lista aprovada, para não expor nomes ou apelidos.'],
            ['Conferir antes de publicar', 'Fontes corrigem registros, mas uma queda de mais de 5% em algum total indica coleta incompleta, e a publicação para. O site do ISP às vezes não responde, então cada fonte tem 4 tentativas; se uma falha, o site fica como estava.'],
            ['Código privado, site público com um commit só', 'A rotina envia só a página para um repositório público e refaz sempre o mesmo commit, para que uma versão antiga do mapa não fique no histórico.'],
          ] },
        ] },
        { h: 'O que os dados não dizem', blocks: [
          { list: [
            'A causa das mudanças: os números mostram a queda dos roubos e a alta dos golpes, mas não provam o porquê.',
            'O crime que ninguém registrou: o ISP conta boletins de ocorrência; se registrar fica mais fácil, o número sobe sem haver mais crime.',
            'Qual bairro é mais perigoso: o dado oficial só existe por delegacia, e a imprensa cobre mais alguns lugares do que outros.',
          ] },
        ] },
        { h: 'Próximos passos', blocks: [
          { list: [
            'Revisar à mão os casos da varredura diária, com a meta de 90% dos bairros corretos.',
            'Transformar nome de rua em ponto, com uma base de logradouros como a do IBGE, e um grau de precisão próprio para isso.',
          ] },
        ] },
      ],
      stack: ['Python', 'pandas', 'GeoPandas', 'PyArrow / Parquet', 'requests', 'lxml', 'LLM (Claude)', 'GitHub Actions', 'GitHub Pages', 'pytest'],
    },
    en: {
      title: 'Niterói crime map',
      tagline: 'A public safety data pipeline that combines official records, shootings and news to show where crime happens in Niterói, and what those numbers do not say.',
      facts: [['Language', 'Python 3.10+'], ['Sources', 'ISP, Fogo Cruzado, news, SIGeo'], ['Storage', 'Parquet, bronze and silver'], ['Updates', 'monthly, on GitHub Actions']],
      sections: [
        { h: 'Motivation', blocks: [
          { p: "Lately I've been getting around Niterói a lot, and not knowing the places well gets in the way: without information, an unfamiliar neighborhood seems dangerous just because of its reputation, which creates a fear that is often unfounded. I wanted to check with data whether some places really are dangerous." },
          { p: 'It is a personal project built only on public data. The code lives in a private repository; the map is published separately.' },
        ] },
        { h: 'Sources', blocks: [
          { table: { head: ['Source', 'What it provides', 'Since', 'Location'], rows: [
            ['ISP-RJ (state public security institute)', 'official records by crime type and month', '2003', 'police precinct area'],
            ['Fogo Cruzado Institute (API)', 'shootings reported by residents, press and police', 'Jul 2016', 'point (coordinates)'],
            ['News (O São Gonçalo and Enfoco)', 'cases reported by the press', 'Mar 2020', 'neighborhood, street or favela'],
            ['SIGeo and 2022 Census (IBGE)', 'neighborhood and favela boundaries; residents per neighborhood', '—', 'polygon'],
          ] } },
        ] },
        { h: 'Architecture', blocks: [
          { flow: [
            ['Bronze', 'every collection stores the raw file with date, origin and hash in a `manifesto.jsonl`; no old version is ever deleted'],
            ['Silver', 'Parquet tables: `isp_dp_mes`, `ocorrencias`, `ocorrencia_fontes`, `bairros`, `comunidades` and `dps`'],
            ['Map', 'the page reads the silver layer and builds two versions: the full one, local only, and the public one, with no individual cases'],
            ['Publishing', 'GitHub Actions on the 28th of every month: collect, build silver, check, and push only the page to the public repository'],
          ] },
          { list: [
            'A CLI (`nitseg`) covers everything: `coletar` (collect), `silver`, `mapa` (map), `conferir-noticias` and `conferir-site` (checks).',
            'The map uses no mapping library: polygons are simplified with GeoPandas and embedded in the page, which works on phones.',
          ] },
        ] },
        { h: 'News read by AI', blocks: [
          { p: 'Every morning, an AI agent (Claude) scans the newspapers and writes the new cases to `noticias/AAAA-MM-DD.jsonl`. The files accumulate over the month and enter the silver layer together with ISP and Fogo Cruzado. The extraction rules live in a written contract that the agent follows and a command checks:' },
          { list: [
            'An article with three thefts becomes three rows; three articles about the same theft point to the same `caso` (case).',
            'Whatever the article does not say stays empty. Nothing is inferred, and the place of arrest is never used as the place of the crime.',
            'Each case keeps a short excerpt that proves the location, but never names of victims or suspects, nor the full text.',
            '`nitseg conferir-noticias` validates the format, crime codes and fields before the cases enter the silver layer.',
          ] },
          { p: 'The 4,515 older articles, from 2020 on, were read by rules (patterns over the headline and lead), only from newspapers whose `robots.txt` allows crawlers. In a manual check of 60 of them, the neighborhood was right in 94% of those that named one. These cases are flagged `extracao = automatica`, so whoever uses the data knows they are less reliable.' },
        ] },
        { h: 'Technical decisions and why', blocks: [
          { decisions: [
            ['Rate per 10,000 residents, with a 1,500-resident floor', 'Totals favor large neighborhoods: more people, more cases. The rate fixes that but explodes in neighborhoods with almost no residents, so those under 1,500 get no rate.'],
            ['Never add sources together', 'The same robbery can be in ISP data and in the news. Similar cases from different sources (same crime and neighborhood, within a day) only get a warning, `possivel_repeticao_de`; merging them automatically would erase real cases.'],
            ['A precision column on every case', '`alta` has coordinates, `media` has a street or favela, `baixa` only a neighborhood. Only shootings have a point, so only they become a heatmap; everything else is colored by area.'],
            ['Fogo Cruzado timestamps: the "Z" is wrong', 'The API sends Brasília time with a UTC "Z" at the end. Midnight, which means "unknown time" at the source, showed up in 139 records as 00:00Z and only 35 as 03:00Z. Treating the "Z" as UTC shifted every time by 3 hours. It is now ignored, and 00:00 gets no time.'],
            ['Privacy by default in the public version', 'No streets or days, sexual violence grouped under "Other", favelas with fewer than 5 cases turned off and shootings moved to the center of a 200 m square. News links only appear if every word in the URL is a known place or on an approved list, so no names or nicknames are exposed.'],
            ['Check before publishing', 'Sources correct records, but a drop of more than 5% in any total signals an incomplete collection, and publishing stops. The ISP site sometimes does not respond, so each source gets 4 attempts; if one fails, the site stays as it was.'],
            ['Private code, public site with a single commit', 'The routine pushes only the page to a public repository and always rewrites the same commit, so an old version of the map never stays in the history.'],
          ] },
        ] },
        { h: 'What the data does not say', blocks: [
          { list: [
            'The cause of changes: the numbers show robberies falling and scams rising, but do not prove why.',
            'Unreported crime: ISP counts police reports; if reporting gets easier, the number rises without more crime.',
            'Which neighborhood is most dangerous: official data only exists per precinct, and the press covers some places more than others.',
          ] },
        ] },
        { h: 'Next steps', blocks: [
          { list: [
            'Manually review the cases from the daily scan, aiming for 90% correct neighborhoods.',
            'Turn street names into points using a street database such as IBGE\'s, with its own precision level.',
          ] },
        ] },
      ],
      stack: ['Python', 'pandas', 'GeoPandas', 'PyArrow / Parquet', 'requests', 'lxml', 'LLM (Claude)', 'GitHub Actions', 'GitHub Pages', 'pytest'],
    },
  },

  'recomendador-filmes': {
    repo: 'estudo-recomendador-filmes',
    pt: {
      title: 'Recomendador de filmes',
      status: 'Concluído',
      tagline: 'Primeiro modelo que treino do zero: recomendar os próximos 10 filmes de cada pessoa no MovieLens 1M, da base de popularidade à fatoração de matrizes e a um primeiro modelo de sequência, todos medidos com a mesma régua.',
      facts: [['Dados', 'MovieLens 1M'], ['Tarefa', 'top-10 do próximo filme'], ['Métricas', 'recall@10 e NDCG@10'], ['Ambiente', 'Google Colab']],
      sections: [
        { h: 'Objetivo', blocks: [
          { p: 'Dois motivos me levaram a este estudo: numa entrevista de emprego, não soube explicar bem como funcionam os sistemas de recomendação; e, para disputar vagas em IA, eu precisava ter treinado pelo menos um modelo.' },
          { p: 'Aprender na prática o ciclo completo de treinar um modelo: preparar os dados, separar treino e teste sem vazamento, definir a métrica, treinar, medir e comparar. A recomendação de filmes é o problema-escola; o passo seguinte é treinar outro modelo, para o tradutor de mangá.' },
          { p: 'Escrevo o código com orientação de IA e explico cada parte. O projeto avançou um experimento por vez, cada um num notebook, e um modelo só era aceito se vencesse o anterior.' },
        ] },
        { h: 'Em poucas palavras', blocks: [
          { p: 'Para quem não é da área, as ideias principais com comparações do dia a dia:' },
          { list: [
            '**Recomendar:** é como o atendente de uma locadora que conhece tudo o que você já alugou e sugere 10 filmes. O acerto (recall@10) é a parte das pessoas em que o filme que ela realmente viu depois estava entre os 10.',
            '**Validação e teste:** ajustar o modelo olhando o teste é como refazer a prova até passar. A validação é um simulado: escolho as configurações nela e abro a prova uma vez só.',
            '**Fatoração:** cada pessoa e cada filme ganham uma ficha de gostos com 128 números. O modelo aprende essas fichas sozinho e recomenda os filmes cuja ficha mais combina com a da pessoa.',
            '**Regularização (freio):** é como um aluno com pouco espaço na cola: ele só anota o que cai sempre, em vez de decorar a prova do ano passado. Freio demais é andar de bicicleta com o freio puxado.',
            '**Sorteio dos negativos:** é uma rifa em que cada filme ganha um bilhete por pessoa que o viu. Os filmes famosos saem mais vezes como exemplo de "isto ela não viu".',
            '**Variação entre medições:** o acerto sobe e desce um pouco sem o modelo mudar, como uma balança de farmácia. Por isso comparo a média de várias medições, nunca o pico.',
            '**Markov:** a Bia pediu café na padaria; de todo mundo que pediu café, o que veio logo depois? O modelo olha só o último pedido e esquece o resto.',
            '**Bootstrap:** perguntar a 10 clientes se preferem o pão novo e depois sortear 10 daqueles mesmos clientes, podendo repetir, mil vezes. Se o pão novo ganha quase sempre, a preferência não foi sorte de quem foi perguntado.',
          ] },
        ] },
        { h: 'Dados e protocolo', blocks: [
          { list: [
            'MovieLens 1M (GroupLens): 1.000.209 notas de 6.040 pessoas para 3.706 filmes com nota.',
            'Teste: o último filme que cada pessoa avaliou (leave-last-out); todo o resto é treino. Os empates no último segundo foram registrados.',
            'Validação: o penúltimo filme de cada pessoa, tirado do treino. As configurações são escolhidas nela, e o teste é aberto uma vez só, no fim.',
            'Avaliação ordenando todos os filmes, sem amostrar negativos, e tirando das sugestões o que a pessoa já viu no treino.',
          ] },
        ] },
        { h: 'Métricas', blocks: [
          { list: [
            '**recall@10**: em quantas pessoas o filme escondido aparece entre as 10 sugestões.',
            '**NDCG@10**: como o recall, mas vale mais acertar no topo da lista. Com um único item escondido, o ganho é `1 / log2(posição + 1)` e o ideal (IDCG) é 1.',
          ] },
        ] },
        { h: 'Resultados no teste', blocks: [
          { table: { head: ['Exp', 'Modelo', 'recall@10', 'NDCG@10', 'Filmes diferentes'], rows: [['01', 'Mais populares', '0,0353', '0,0174', '198'], ['02', 'Quem viu isto também viu (÷ raiz da popularidade)', '0,0588', '0,0304', '367'], ['03', 'Fatoração de matrizes (NumPy, 128 fatores)', '0,0919', '0,0462', '1.443'], ['03', 'Fatoração com BPR (PyTorch, 128 fatores)', '0,0803', '0,0390', '2.472']] } },
          { p: 'A fatoração pôs o filme escondido entre as 10 sugestões de 555 das 6.040 pessoas: 56% acima do modelo de pares e 2,6 vezes a base de popularidade, recomendando sete vezes mais filmes diferentes. O número do teste foi conferido com uma segunda implementação, feita por fora.' },
          { p: 'Implementei o BPR em PyTorch esperando que ele vencesse, e ele perdeu para a fatoração mais simples: 0,080 contra 0,092 de recall@10. Em troca, sugeriu 71% mais filmes diferentes. Testei três formas de sortear os filmes negativos e a força da regularização, sempre na validação, e abri o teste uma vez. A conclusão certa é "perdeu nestes dados e com estes ajustes", não "o BPR é pior".' },
          { p: 'Depois, fiz três testes no BPR, só na validação. Em 19,3% dos trios, o filme sorteado como "não visto" era um que a pessoa tinha visto: o gabarito estava errado. Tirando esses do sorteio, a média em 3 sementes foi 0,0891; com 5 negativos por filme visto, 0,0903, um ganho que não se confirmou, porque a diferença é menor que a variação entre sementes. A fatoração seguiu na frente, com 0,0965 na validação.' },
          { p: 'A vantagem da fatoração sobre os pares podia ser sorte de quais pessoas caíram no teste. Para medir isso, fiz um bootstrap: 1.000 sorteios das 6.040 pessoas, com repetição, medindo os dois modelos nas mesmas pessoas. A diferença média foi de 0,0330, com faixa de 95% de 0,0253 a 0,0406, e os pares não ganharam em nenhum dos 1.000 sorteios.' },
          { p: 'Cuidados ao ler: 9,2% é a parte das pessoas acertadas, não a precisão das sugestões; é um estudo com dados públicos, medido fora de um produto real. No exp02, a forma de descontar a popularidade foi escolhida olhando o teste, então aquele número é um pouco otimista; a validação, criada depois, confirmou a escolha. A fatoração foi treinada com uma semente só, então o bootstrap não mede a sorte do treino. E a base mede a próxima nota dada no site, não o próximo filme visto: muita gente avaliou vários filmes de uma vez.' },
          { p: 'No exp01, a base acertou o próximo filme de 213 das 6.040 pessoas. Como dá a mesma lista para todo mundo, recomenda só cerca de 200 filmes diferentes. Tirar das sugestões o que a pessoa já viu dobra o acerto: sem essa exclusão, o recall@10 cai para 0,0164. O resultado foi conferido com uma segunda implementação, feita por fora.' },
        ] },
        { h: 'Markov: o número alto demais', blocks: [
          { p: 'O exp04 foi o primeiro modelo que olha a ordem: ele recomenda os filmes que mais vezes vieram logo depois do último filme da pessoa. Na validação (o teste não foi aberto para ele), acertou 0,2291, mais que o dobro da fatoração (0,0965). Desconfiei e separei as pessoas pelo tempo entre a última nota e a nota do filme escondido:' },
          { table: { head: ['Tempo entre as duas notas', 'Pessoas', 'recall@10 (validação)'], rows: [['Mesmo segundo', '2.483', '0,3842'], ['Até 1 minuto', '2.213', '0,1577'], ['De 1 minuto a 1 hora', '921', '0,0630'], ['Mais de 1 hora', '423', '0,0544']] } },
          { p: 'Quanto maior o intervalo, menor o acerto. O modelo aprendeu principalmente a sequência de avaliação no site, e não o que a pessoa quer ver depois. A lista em que o site mostrava os filmes é a explicação mais provável, mas a base não traz essa informação, então não é uma prova. O grupo de mais de 1 hora tem só 423 pessoas; nele, a fatoração ficou na frente (0,0827 contra 0,0544), mas, com tão poucas pessoas, não dá para cravar a ordem.' },
        ] },
        { h: 'O que eu aprendi', blocks: [
          { p: 'Comecei este projeto porque não soube explicar sistemas de recomendação numa entrevista. Hoje eu explico assim:' },
          { list: [
            '**Como um recomendador funciona.** Ele dá uma nota para cada filme, tira o que a pessoa já viu e mostra os 10 primeiros. O que muda de um modelo para outro é de onde vem a nota: da popularidade, dos filmes vistos juntos, do último filme ou de uma ficha de gostos que o modelo aprende sozinho.',
            '**O maior número nem sempre é o melhor modelo.** O Markov acertou 22,9% na validação, mais que o dobro da fatoração. Quando separei pelo tempo entre as notas, vi que ele tinha aprendido principalmente a ordem em que as pessoas avaliavam no site. Se alguém avalia O Poderoso Chefão e logo depois a parte 2, isso não quer dizer que ela viu um depois do outro.',
            '**Um resultado bom pode ser sorte.** No BPR, usar 5 negativos parecia um ganho claro. Rodei com mais duas sementes, e a diferença sumiu no meio da variação. Já a vantagem da fatoração sobre os pares se manteve em mil sorteios.',
            '**O modelo mais moderno não ganha sempre.** Eu esperava que o BPR em PyTorch vencesse, e ele perdeu para a fatoração mais simples, com o gradiente escrito à mão.',
            '**Entender os dados vem antes do modelo.** O horário da base é de quando a pessoa deu a nota, e não de quando viu o filme. Saber disso me fez desconfiar do Markov antes mesmo de treinar.',
          ] },
        ] },
        { h: 'Detalhes técnicos do exp03', blocks: [
          { p: 'Na fatoração em NumPy:' },
          { list: [
            '**Gradiente à mão:** cada pessoa e cada filme viram 128 números sorteados. A nota é o produto escalar das duas listas, e o treino ajusta os números na direção que diminui o erro, com a derivada escrita à mão em NumPy, sem biblioteca de treino.',
            '**Overfitting na prática:** com 256 fatores, o erro no treino foi o menor de todos, mas o acerto na validação ficou abaixo do de 128 em todas as medições. O modelo usou o espaço a mais para decorar.',
            '**Um erro que não dava mensagem:** uma linha reaproveitada do exp02 buscava as pessoas usando números de filmes. O código rodava, e o acerto saía pela metade. Achei comparando o resultado com valores conhecidos, como o erro de prever zero para todo mundo.',
          ] },
          { p: 'No BPR, em PyTorch:' },
          { list: [
            '**Treinar pela ordem:** cada exemplo é um trio (pessoa, filme visto, filme não visto), e a perda só cobra que o visto fique com nota maior. O PyTorch calcula o gradiente sozinho e o treino roda na GPU.',
            '**Regularização:** sem freio e com o sorteio igual para todos, o acerto parou de subir perto de 0,075, mas não caiu. Com o sorteio pela popularidade, a perda caiu sempre e o acerto caiu junto, de 0,0487 para perto de 0,038: aí o modelo decorou. Com freio demais, o modelo virava quase a lista dos mais populares.',
            '**Como sortear os negativos importa:** sortear pela popularidade derrubou o acerto, porque o filme escondido costuma ser popular e o modelo aprendia a empurrar os famosos para baixo. Pela raiz da popularidade, ganhou por pouco.',
            '**Ruído:** o acerto balança uns 0,003 entre medições. Passei a comparar a média de várias medições, nunca o pico.',
          ] },
        ] },
        { h: 'Decisões e o porquê', blocks: [
          { decisions: [
            ['Escolher na validação, medir no teste uma vez', 'Quem escolhe a configuração olhando o teste fica com um número otimista. Número de fatores, passo e voltas foram escolhidos no penúltimo filme; o teste foi aberto só no fim.'],
            ['Descontar a popularidade pela raiz', 'Contando pares de filmes, os sucessos aparecem para todo mundo. Dividir pela popularidade inteira zerou o acerto; dividir pela raiz equilibrou e venceu a base.'],
            ['Começar pela popularidade', 'É a base que todo recomendador precisa vencer. Se um modelo complexo não supera "os mais vistos", ele não aprendeu nada útil sobre cada pessoa.'],
            ['Uma régua só para todos os modelos', 'Mesma divisão, mesmas métricas e todos os filmes como candidatos. Só assim a comparação entre modelos é justa.'],
            ['Ordenar todos os filmes, sem amostragem', 'Medir contra uma amostra de 100 filmes aleatórios infla os números e pode mudar a ordem entre modelos. Ordenar o catálogo inteiro é mais caro, mas é o número honesto.'],
            ['Tirar o que a pessoa já viu', 'Recomendar um filme já assistido não ajuda ninguém. Medido: só essa regra dobra o acerto da base.'],
            ['Uma base pronta antes de dados próprios', 'O MovieLens é público, limpo e muito usado em estudos, o que ajuda a achar erros de código cedo, antes de lidar com dados bagunçados.'],
          ] },
        ] },
        { h: 'Notebooks (abrem no Colab)', blocks: [
          { p: 'Cada experimento é um notebook. Os que terminam em "organizado" são cópias com títulos e comentários, com a mesma lógica e as mesmas saídas do original. O código completo está no [repositório no GitHub](https://github.com/LucasLeitePereira/estudo-recomendador-filmes).' },
          { list: [
            '[exp00: conhecer e separar os dados](https://colab.research.google.com/github/LucasLeitePereira/estudo-recomendador-filmes/blob/main/notebooks/exp00_dados.ipynb)',
            '[exp01: os mais populares](https://colab.research.google.com/github/LucasLeitePereira/estudo-recomendador-filmes/blob/main/notebooks/exp01_populares.ipynb)',
            '[exp02: quem viu isto também viu](https://colab.research.google.com/github/LucasLeitePereira/estudo-recomendador-filmes/blob/main/notebooks/exp02_pares_organizado.ipynb)',
            '[exp03: fatoração de matrizes em NumPy](https://colab.research.google.com/github/LucasLeitePereira/estudo-recomendador-filmes/blob/main/notebooks/exp03_fatoracao.ipynb)',
            '[exp03: BPR em PyTorch, com os três testes](https://colab.research.google.com/github/LucasLeitePereira/estudo-recomendador-filmes/blob/main/notebooks/exp03_bpr_organizado.ipynb)',
            '[exp04: Markov](https://colab.research.google.com/github/LucasLeitePereira/estudo-recomendador-filmes/blob/main/notebooks/exp04_markov_organizado.ipynb)',
            '[exp05: bootstrap](https://colab.research.google.com/github/LucasLeitePereira/estudo-recomendador-filmes/blob/main/notebooks/exp05_bootstrap_organizado.ipynb)',
          ] },
        ] },
        { h: 'Próximos passos', blocks: [
          { list: [
            'Repetir a ideia numa base de música, em que o horário é de quando a pessoa ouviu: ali a ordem é real, e o Markov pode ser testado de forma justa.',
            'O próximo modelo que vou treinar é para o tradutor de mangá.',
          ] },
        ] },
      ],
      stack: ['Python', 'pandas', 'NumPy', 'PyTorch', 'Google Colab', 'MovieLens 1M'],
    },
    en: {
      title: 'Movie recommender',
      status: 'Completed',
      tagline: "The first model I train from scratch: recommending each person's next 10 movies on MovieLens 1M, from a popularity baseline to matrix factorization and a first sequence model, all measured with the same yardstick.",
      facts: [['Data', 'MovieLens 1M'], ['Task', 'top-10 next movie'], ['Metrics', 'recall@10 and NDCG@10'], ['Environment', 'Google Colab']],
      sections: [
        { h: 'Goal', blocks: [
          { p: 'Two reasons led me to this study: in a job interview, I could not properly explain how recommender systems work; and to compete for AI jobs, I needed to have trained at least one model.' },
          { p: 'To learn, hands on, the full cycle of training a model: preparing data, splitting train and test without leakage, choosing a metric, training, measuring and comparing. Movie recommendation is the practice problem; the next step is training another model, for the manga translator.' },
          { p: 'I write the code with AI guidance and can explain every part. The project moved one experiment at a time, each in its own notebook, and a model was only accepted if it beat the previous one.' },
        ] },
        { h: 'In plain words', blocks: [
          { p: 'For readers outside the field, the main ideas with everyday comparisons:' },
          { list: [
            '**Recommending:** like a video rental clerk who knows everything you have rented and suggests 10 movies. The hit rate (recall@10) is the share of people whose next movie was among those 10.',
            '**Validation and test:** tuning the model by looking at the test is like retaking an exam until you pass. Validation is a mock exam: I choose the settings on it and open the real exam only once.',
            '**Factorization:** each person and each movie get a taste profile of 128 numbers. The model learns these profiles on its own and recommends the movies whose profile best matches the person.',
            '**Regularization (the brake):** like a student with little room on a cheat sheet: they only write down what always comes up, instead of memorizing last year\'s exam. Too much brake is riding a bike with the brakes on.',
            '**Sampling negatives:** a raffle where each movie gets one ticket per person who watched it. Famous movies come up more often as examples of "this person did not watch it".',
            '**Variation between measurements:** the hit rate goes up and down a little without the model changing, like a pharmacy scale. That is why I compare the average of several measurements, never the peak.',
            '**Markov:** Bia ordered coffee at the bakery; of everyone who ordered coffee, what came right after? The model looks only at the last order and forgets the rest.',
            '**Bootstrap:** asking 10 customers whether they prefer the new bread, then drawing 10 of those same customers, repeats allowed, a thousand times. If the new bread almost always wins, the preference was not luck in who was asked.',
          ] },
        ] },
        { h: 'Data and protocol', blocks: [
          { list: [
            'MovieLens 1M (GroupLens): 1,000,209 ratings from 6,040 people on 3,706 rated movies.',
            'Test: the last movie each person rated (leave-last-out); everything else is training. Ties in the last second were recorded.',
            "Validation: each person's second-to-last movie, taken out of training. Settings are chosen on it, and the test is opened only once, at the end.",
            "Evaluation ranks every movie, with no negative sampling, and removes from the suggestions what the person already watched in training.",
          ] },
        ] },
        { h: 'Metrics', blocks: [
          { list: [
            '**recall@10**: for how many people the hidden movie shows up among the 10 suggestions.',
            '**NDCG@10**: like recall, but hits near the top count more. With a single hidden item, the gain is `1 / log2(position + 1)` and the ideal (IDCG) is 1.',
          ] },
        ] },
        { h: 'Results on the test set', blocks: [
          { table: { head: ['Exp', 'Model', 'recall@10', 'NDCG@10', 'Distinct movies'], rows: [['01', 'Most popular', '0.0353', '0.0174', '198'], ['02', 'People who watched this also watched (÷ square root of popularity)', '0.0588', '0.0304', '367'], ['03', 'Matrix factorization (NumPy, 128 factors)', '0.0919', '0.0462', '1,443'], ['03', 'Factorization with BPR (PyTorch, 128 factors)', '0.0803', '0.0390', '2,472']] } },
          { p: 'Matrix factorization put the hidden movie among the 10 suggestions for 555 of 6,040 people: 56% above the pairs model and 2.6 times the popularity baseline, while recommending seven times as many distinct movies. The test number was checked against a second, independent implementation.' },
          { p: 'I implemented BPR in PyTorch expecting it to win, and it lost to the simpler factorization: 0.080 versus 0.092 recall@10. In exchange, it suggested 71% more distinct movies. I tried three ways of sampling negative movies and the strength of regularization, always on validation, and opened the test once. The right conclusion is "it lost on this data with these settings", not "BPR is worse".' },
          { p: 'Then I ran three tests on BPR, on validation only. In 19.3% of the triples, the movie sampled as "unwatched" was one the person had watched: the label was wrong. Removing those from sampling, the average over 3 seeds was 0.0891; with 5 negatives per watched movie, 0.0903, a gain that did not hold up, because the difference is smaller than the variation between seeds. Factorization stayed ahead, with 0.0965 on validation.' },
          { p: 'The lead of factorization over the pairs model could be luck in which people ended up in the test set. To measure that, I ran a bootstrap: 1,000 resamples of the 6,040 people, with replacement, measuring both models on the same people. The mean difference was 0.0330, with a 95% range of 0.0253 to 0.0406, and the pairs model did not win in any of the 1,000 resamples.' },
          { p: 'Reading notes: 9.2% is the share of people hit, not the precision of the suggestions; this is a study on public data, measured outside a real product. In exp 02 the way to discount popularity was chosen by looking at the test, so that number is slightly optimistic; the validation set, created later, confirmed the choice. Factorization was trained with a single seed, so the bootstrap does not measure training luck. And the dataset measures the next rating given on the site, not the next movie watched: many people rated several movies at once.' },
          { p: 'In exp 01, the baseline got the next movie right for 213 of 6,040 people. Since it gives everyone the same list, it recommends only about 200 distinct movies. Removing what the person already watched doubles the hit rate: without that rule, recall@10 drops to 0.0164. The result was checked against a second, independent implementation.' },
        ] },
        { h: 'Markov: the number that was too high', blocks: [
          { p: 'Exp 04 was the first model that looks at order: it recommends the movies that most often came right after the person\'s last movie. On validation (the test set was not opened for it), it scored 0.2291, more than twice the factorization (0.0965). I got suspicious and split people by the time between their last rating and the rating of the hidden movie:' },
          { table: { head: ['Time between the two ratings', 'People', 'recall@10 (validation)'], rows: [['Same second', '2,483', '0.3842'], ['Up to 1 minute', '2,213', '0.1577'], ['1 minute to 1 hour', '921', '0.0630'], ['More than 1 hour', '423', '0.0544']] } },
          { p: 'The longer the gap, the lower the hit rate. The model mostly learned the sequence in which people rated movies on the site, not what they want to watch next. The list in which the site showed the movies is the most likely explanation, but the dataset does not include that information, so it is not proof. The more-than-1-hour group has only 423 people; there, factorization came out ahead (0.0827 versus 0.0544), but with so few people the ranking cannot be settled.' },
        ] },
        { h: 'What I learned', blocks: [
          { p: "I started this project because I could not explain recommender systems in a job interview. Today, this is how I explain them:" },
          { list: [
            "**How a recommender works.** It gives each movie a score, removes what the person has already watched and shows the top 10. What changes from one model to another is where the score comes from: popularity, movies watched together, the last movie, or a taste profile the model learns on its own.",
            "**The biggest number is not always the best model.** Markov got 22.9% right on validation, more than twice the factorization. When I split people by the time between ratings, I saw it had mostly learned the order in which people rated movies on the site. If someone rates The Godfather and right after that Part II, it does not mean they watched one after the other.",
            "**A good result can be luck.** In BPR, using 5 negatives looked like a clear gain. I ran it with two more seeds, and the difference disappeared into the variation. The lead of factorization over the pairs model, on the other hand, held up across a thousand resamples.",
            "**The most modern model does not always win.** I expected BPR in PyTorch to win, and it lost to the simpler factorization, with the gradient written by hand.",
            "**Understanding the data comes before the model.** The timestamps in the dataset are from when the person gave the rating, not from when they watched the movie. Knowing that made me suspicious of Markov even before training it.",
          ] },
        ] },
        { h: 'Technical details of exp 03', blocks: [
          { p: 'In the NumPy factorization:' },
          { list: [
            '**Gradient by hand:** every person and every movie becomes 128 random numbers. The score is the dot product of the two lists, and training nudges the numbers in the direction that lowers the error, with the derivative written by hand in NumPy, no training library.',
            '**Overfitting in practice:** with 256 factors, the training error was the lowest of all, but the validation hit rate stayed below the 128-factor one in every measurement. The model used the extra room to memorize.',
            '**A bug with no error message:** a line reused from exp 02 looked people up using movie IDs. The code ran, and the hit rate came out halved. I found it by comparing the result with known values, such as the error of predicting zero for everyone.',
          ] },
          { p: 'In BPR, with PyTorch:' },
          { list: [
            '**Training on order:** each example is a triple (person, watched movie, unwatched movie), and the loss only asks that the watched one scores higher. PyTorch computes the gradient automatically and training runs on the GPU.',
            '**Regularization:** without it and with uniform sampling, the hit rate stopped rising near 0.075, but did not fall. With sampling by popularity, the loss kept falling and the hit rate fell with it, from 0.0487 to about 0.038: that is where the model memorized. With too much, the model became almost the most-popular list.',
            '**How negatives are sampled matters:** sampling by popularity hurt the hit rate, because the hidden movie is usually popular and the model learned to push famous movies down. Sampling by the square root of popularity won by a small margin.',
            '**Noise:** the hit rate swings about 0.003 between measurements. I started comparing the average of several measurements, never the peak.',
          ] },
        ] },
        { h: 'Decisions and why', blocks: [
          { decisions: [
            ['Choose on validation, measure on test once', 'Choosing settings by looking at the test gives an optimistic number. Number of factors, step size and iterations were chosen on the second-to-last movie; the test was opened only at the end.'],
            ['Discount popularity by its square root', 'When counting movie pairs, hits show up for everyone. Dividing by the full popularity wiped out the hit rate; dividing by its square root balanced it and beat the baseline.'],
            ['Start with popularity', 'It is the baseline every recommender must beat. If a complex model cannot outperform "the most watched", it has learned nothing useful about each person.'],
            ['One yardstick for every model', 'Same split, same metrics and every movie as a candidate. Only then is the comparison between models fair.'],
            ['Rank every movie, no sampling', 'Measuring against a sample of 100 random movies inflates the numbers and can change the order between models. Ranking the whole catalog costs more, but it is the honest number.'],
            ['Remove what the person already watched', 'Recommending a movie someone has already seen helps no one. Measured: this rule alone doubles the baseline hit rate.'],
            ['A ready-made dataset before my own data', 'MovieLens is public, clean and widely used in research, which helps catch code bugs early, before dealing with messy data.'],
          ] },
        ] },
        { h: 'Notebooks (open in Colab)', blocks: [
          { p: 'Each experiment is a notebook. The ones ending in "organizado" are copies with headings and comments, with the same logic and outputs as the original. The full code is in the [GitHub repository](https://github.com/LucasLeitePereira/estudo-recomendador-filmes).' },
          { list: [
            '[exp00: getting to know and splitting the data](https://colab.research.google.com/github/LucasLeitePereira/estudo-recomendador-filmes/blob/main/notebooks/exp00_dados.ipynb)',
            '[exp01: most popular](https://colab.research.google.com/github/LucasLeitePereira/estudo-recomendador-filmes/blob/main/notebooks/exp01_populares.ipynb)',
            '[exp02: people who watched this also watched](https://colab.research.google.com/github/LucasLeitePereira/estudo-recomendador-filmes/blob/main/notebooks/exp02_pares_organizado.ipynb)',
            '[exp03: matrix factorization in NumPy](https://colab.research.google.com/github/LucasLeitePereira/estudo-recomendador-filmes/blob/main/notebooks/exp03_fatoracao.ipynb)',
            '[exp03: BPR in PyTorch, with the three tests](https://colab.research.google.com/github/LucasLeitePereira/estudo-recomendador-filmes/blob/main/notebooks/exp03_bpr_organizado.ipynb)',
            '[exp04: Markov](https://colab.research.google.com/github/LucasLeitePereira/estudo-recomendador-filmes/blob/main/notebooks/exp04_markov_organizado.ipynb)',
            '[exp05: bootstrap](https://colab.research.google.com/github/LucasLeitePereira/estudo-recomendador-filmes/blob/main/notebooks/exp05_bootstrap_organizado.ipynb)',
          ] },
        ] },
        { h: 'Next steps', blocks: [
          { list: [
            'Repeat the idea on a music dataset, where the timestamp is when the person listened: there the order is real, and Markov can be tested fairly.',
            'The next model I will train is for the manga translator.',
          ] },
        ] },
      ],
      stack: ['Python', 'pandas', 'NumPy', 'PyTorch', 'Google Colab', 'MovieLens 1M'],
    },
  },
};
