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
};
