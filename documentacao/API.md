# Contrato proposto da API

Base: `/api/v1`. JSON UTF-8. Autenticação por Bearer token (Firebase Auth). Este é um contrato textual para implementação; converter em OpenAPI quando as rotas forem iniciadas.

## Rotas

| Método e rota | Acesso | Entrada / comportamento | Sucesso |
|---|---|---|---|
| GET /health | Público | Estado mínimo do processo, sem segredos | 200 |
| POST /auth/sync | Token Firebase válido | Bearer token; valida os domínios @edu.unifor.br e @unifor.br e faz upsert do usuário no MySQL | 200 |
| GET /auth/me | Autenticado | Usuário atual sem dados sensíveis | 200 |
| POST /references/preview | Público | Documento bibliográfico, sem persistência | 200 |
| POST /citations/preview | Público | Documento bibliográfico; chamada autor-data, sem persistência | 200 |
| POST /references | Autenticado | Documento; header Idempotency-Key UUID | 201 ou 200 em repetição |
| GET /references | Autenticado | page, pageSize, type e q; título no filtro q | 200 |
| GET /references/:id | Autenticado | Consulta por id e usuário autenticado | 200 |
| PUT /references/:id | Autenticado | Documento completo e version atual | 200 |
| DELETE /references/:id | Autenticado | Remove somente registro próprio | 204 |

Firebase Auth no frontend retorna um ID token (JWT) após login. O frontend envia `Authorization: Bearer <idToken>` nas rotas autenticadas. O backend verifica a assinatura via `firebase-admin` e extrai `uid` e `email`. Sem cookie de sessão, o mecanismo CSRF não é necessário. POST /auth/sync é chamado após o login no Firebase: o backend valida o e-mail contra a lista `ALLOWED_EMAIL_DOMAINS` e grava/atualiza users por firebaseUid. E-mail fora dos domínios permitidos retorna 403 e nenhum registro é criado no MySQL.

## Entrada de livro

```json
{
  "tipo": "livro",
  "autoria": "conhecida",
  "quantidadeAutores": 2,
  "responsabilidade": "Autor da Obra",
  "abreviacao": false,
  "autores": [
    { "tipo": "pessoa", "nome": "Ana Silva" },
    { "tipo": "pessoa", "nome": "Bruno Costa" }
  ],
  "titulo": "Introdução à pesquisa",
  "subtitulo": null,
  "outraResponsabilidade": null,
  "serie": null,
  "edicao": "2",
  "localPublicacao": "Fortaleza",
  "editora": "Editora Exemplo",
  "anoPublicacao": "2025",
  "notas": null,
  "online": false,
  "url": null,
  "dataAcesso": null,
  "numeracaoPaginas": null,
  "suporteFisico": null
}
```

Exemplo fictício. Perfil normativo é fixado pelo servidor no escopo final; usuário não pode enviar versões arbitrárias. Schemas estritos rejeitam userId, textoPuro, campos extras e valores de tipo desconhecidos. Limites propostos: body 64 KiB; título 1.000 caracteres; até 10 autores por referência (`quantidadeAutores`); URL até 2.048 caracteres. São limites técnicos, não regras ABNT.

### Regras de consistência do livro (422 quando violadas)

- `quantidadeAutores` (1 a 10) é obrigatório quando `autoria = "conhecida"` e proibido quando `"desconhecida"`.
- `abreviacao = false` exige um nome por autor: `autores.length === quantidadeAutores`.
- `abreviacao = true` exige `quantidadeAutores ≥ 4` e apenas o primeiro autor na lista (o formulário de livros esconde os demais campos nesse caso).
- Autoria `conhecida` exige ao menos um autor; `desconhecida` exige lista vazia.
- Todos os autores de uma referência são do mesmo `tipo` (só pessoas ou só instituições), como o formulário impede.
- `url` aceita somente `http`/`https` (`ftp:`, `mailto:`, `javascript:` são rejeitados).
- `online = true` exige `url` e `dataAcesso` (ISO `AAAA-MM-DD`); com `online = false` os dois devem ser `null`.
- Campos opcionais vazios (`""`, espaços) são normalizados para `null`: `subtitulo`, `outraResponsabilidade`, `serie`, `edicao`, `notas`, `url`, `dataAcesso`, `subordinacao`.

O motor de livro está em `backend/src/domain/formatters/` (`livro.js`, `helpers.js`, `index.js`, `version.js`). Ele recebe o documento já validado e devolve `{textoPuro, segmentos, avisos, versaoNorma, versaoFormatador, perfilInstitucional}`. A concatenação de `segmentos[].texto` é exatamente `textoPuro`. Apenas o título recebe `destaque: "negrito"`; na entrada pelo título (autoria desconhecida), todos os segmentos usam `destaque: "nenhum"`.

## Entrada de jurisprudência

```json
{
  "tipo": "jurisprudencia",
  "jurisdicao": "BRASIL",
  "tribunal": "Supremo Tribunal Federal",
  "orgaoJulgador": "2. Turma",
  "tipoDocumento": "Recurso Extraordinário",
  "numeroProcesso": "313060/SP",
  "ementa": {
    "inclusao": "resumida",
    "texto": "Leis 10.927/91 e 11.262 do município de São Paulo"
  },
  "vara": null,
  "partes": "Recorrente: Banco do Estado de São Paulo S/A – BANESPA. Recorrido: Município de São Paulo",
  "relator": "Relatora: Min. Ellen Gracie",
  "dataJulgamento": "julgado em 29 nov. 2005",
  "tituloPublicacao": "Lex",
  "subtituloPublicacao": "jurisprudência do Supremo Tribunal Federal",
  "localPublicacao": "São Paulo",
  "editora": null,
  "volumeAno": "28",
  "numeroPublicacao": "327",
  "paginaInicial": "226",
  "paginaFinal": "230",
  "dataPublicacao": { "dia": null, "mes": null, "ano": "2006" },
  "online": false,
  "url": null,
  "dataAcesso": null,
  "notas": null
}
```

Obrigatórios: `jurisdicao`, `tribunal`, `tipoDocumento` e `numeroProcesso`. Os demais são opcionais e aceitos como `null` ou string vazia. `tituloPublicacao` é opcional porque a norma admite a forma `local: editora, ano` sem veículo (ex.: `Brasília, DF: Superior Tribunal de Justiça, [2007]`).

### Regras de consistência da jurisprudência (422 quando violadas)

- `ementa.inclusao`: `nao` (sem ementa), `completa` (transcrita sem colchetes) ou `resumida` (o motor acrescenta `[...]`). Com `completa` ou `resumida`, `texto` é obrigatório; com `nao`, deve ser `null`.
- `dataPublicacao` tem três campos de escrita independentes: `dia`, `mes` e `ano`. `ano` é obrigatório se `dia` ou `mes` forem preenchidos; `mes` é obrigatório se `dia` for preenchido. Mês 1–12, dia 1–31 e data real válida quando os três estão presentes. O ano aceita texto livre normativo (`2006`, `[2007]`, `[1969?]`, `[197-]`, `[18--]`, `c1993`).
- `dataJulgamento` é texto livre com a expressão introdutória escolhida pelo usuário. A NBR 6023:2025, 7.11.3, exige `julgado em` (minúsculo, sem dois-pontos) e os exemplos da norma ligam relator e data por **vírgula**: `Relatora: Min. Ellen Gracie, julgado em 29 nov. 2005.` O motor preserva o texto digitado e insere essa vírgula quando ambos os campos existem. O ano da citação é extraído dele, com fallback para `dataPublicacao.ano`.
- `url` aceita somente `http`/`https`. `online = true` exige `url` e `dataAcesso` (ISO `AAAA-MM-DD`); com `online = false`, ambos devem ser `null`.
- Rótulos de publicação (`v.`, `n.`, `p.`) são acrescentados pelo motor quando o usuário informa só número (`28` → `v. 28`, `327` → `n. 327`). Rótulos já escritos na forma normativa (`ano 82`, `n. 327`, `p. 226`) são preservados, sem duplicação. O Anexo B da norma registra `n.` como abreviatura de número; `nº` é reservado ao número do processo, como em `Súmula n° 333`.

### Mapeamento do formulário de jurisprudência (`documentacao/formularios/jurisprudencia.md`)

| Campo do formulário | Valor enviado |
|---|---|
| Jurisdição | `jurisdicao` |
| Nome da corte ou tribunal + Órgão julgador | `tribunal` + `orgaoJulgador` (o motor monta `Tribunal (Órgão).`) |
| Tipo de documento jurídico | `tipoDocumento` |
| Número do processo | `numeroProcesso` |
| Incluir Ementa? | `ementa: { inclusao: "nao" \| "completa" \| "resumida", texto }` |
| Vara / Partes / Relator | `vara`, `partes`, `relator` |
| Data de julgamento | `dataJulgamento` (texto livre com a expressão) |
| Título / Subtítulo / Local / Editora da Publicação | `tituloPublicacao`, `subtituloPublicacao`, `localPublicacao`, `editora` |
| Volume/Ano / Nº da Publicação / Página Inicial / Página Final | `volumeAno`, `numeroPublicacao`, `paginaInicial`, `paginaFinal` (texto livre) |
| Data da Publicação (Dia/Mês/Ano) | `dataPublicacao: { dia, mes, ano }` (strings) |
| On-Line? / Endereço (URL) / Data do acesso | `online`, `url`, `dataAcesso` |
| Notas complementares | `notas` |

### Saída de prévia da jurisprudência

```json
{
  "data": {
    "textoPuro": "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP. Leis 10.927/91 e 11.262 do município de São Paulo [...]. Recorrente: Banco do Estado de São Paulo S/A – BANESPA. Recorrido: Município de São Paulo. Relatora: Min. Ellen Gracie, julgado em 29 nov. 2005. Lex: jurisprudência do Supremo Tribunal Federal, São Paulo, v. 28, n. 327, p. 226-230, 2006.",
    "segmentos": [
      { "texto": "BRASIL.", "destaque": "negrito" },
      { "texto": " ", "destaque": "nenhum" },
      { "texto": "Supremo Tribunal Federal (2. Turma).", "destaque": "negrito" },
      { "texto": " ", "destaque": "nenhum" },
      { "texto": "Recurso Extraordinário", "destaque": "nenhum" }
    ],
    "avisos": [],
    "versaoNorma": "ABNT NBR 6023:2025",
    "versaoFormatador": "0.2.0",
    "perfilInstitucional": null
  }
}
```

Diferente do livro, o negrito recai sobre **jurisdição, tribunal/órgão julgador e número do processo** (quadro 22 do Guia de Mudanças), não sobre o título da publicação. Cada segmento traz `{ texto, destaque }`, com `destaque` limitado a `negrito` ou `nenhum`; a concatenação de **todos** os segmentos é exatamente `textoPuro` (a lista acima é ilustrativa).

### Mapeamento do formulário de livros (`frontend/src/pages/livros.jsx`) para o contrato

| Campo do formulário | Valor enviado |
|---|---|
| Tipo do Autor: "Desconhecido" | `autoria: "desconhecida"`, `autores: []`, sem `quantidadeAutores` |
| Tipo do Autor: "Pessoa(s) Física(s)" | `autoria: "conhecida"`, `autores: [{ tipo: "pessoa", nome: "<Nome Completo>" }]` (um objeto por campo de autor) |
| Tipo do Autor: "Pessoa(s) Jurídica(s)" | `autores: [{ tipo: "instituicao", nomeInstituicao: "<Autor>", subordinacao: <Subordinação> \|\| null }]` |
| Quantidade de Autores (select 1–10) | `quantidadeAutores: Number(quantidadeAutores)` |
| Forma Abreviada: "Sim"/"Não" | `abreviacao: true/false` |
| Responsabilidade Intelectual | `responsabilidade`: "Autor da Obra" (igual ao schema), "Organizador", "Editor", "Compilador" |
| Nº de páginas/volumes/folhas | `numeracaoPaginas: { tipo: "paginas" \| "volumes" \| "folhas", valor: String(quantidadePaginas) }`; vazio → `null` |
| Descrição Física do Suporte | `suporteFisico`: "Nenhum"→`meio: "nenhum"`; "CD-ROM"→`"cdrom"`; "DVD"→`"dvd"`; "E-Book"→`"ebook"`; "Blu-ray"→`"blu_ray"`; "Outro"→`"outro"` + `outroMeio: outroSuporteFisico`; `quantidade` = qtdSuporteFisico (omitir em E-Book) |
| On-Line?: "Sim"/"Não" | `online: true/false` |
| Endereço (URL), data do acesso | `url`, `dataAcesso` (`type="date"` já produz `AAAA-MM-DD`; vazio → `null`) |
| Ano(aaaa) | `anoPublicacao` — deve ser campo de texto livre (formulário atual usa `type="number"`, que bloqueia formas normativas como `[1969?]`, `c1993`) |
| Nº da Edição | `edicao: String(edicao)` → `3. ed.` |
| Título, Subtítulo, Local, Editora, Série, Notas, Outro tipo de responsabilidade, Subordinação | Envio direto (`titulo`, `subtitulo`, `localPublicacao`, `editora`, `serie`, `notas`, `outraResponsabilidade`, `subordinacao`); vazios → `null` |

## Saída de prévia

```json
{
  "data": {
    "textoPuro": "SILVA, Ana. Introdução à pesquisa. 2. ed. Fortaleza: Editora Exemplo, 2025.",
    "segmentos": [
      { "texto": "SILVA, Ana.", "destaque": "nenhum" },
      { "texto": " ", "destaque": "nenhum" },
      { "texto": "Introdução à pesquisa", "destaque": "negrito" },
      { "texto": ".", "destaque": "nenhum" },
      { "texto": " ", "destaque": "nenhum" },
      { "texto": "2. ed.", "destaque": "nenhum" },
      { "texto": " ", "destaque": "nenhum" },
      { "texto": "Fortaleza: Editora Exemplo, 2025.", "destaque": "nenhum" }
    ],
    "avisos": [],
    "versaoNorma": "ABNT NBR 6023:2025",
    "versaoFormatador": "0.2.0",
    "perfilInstitucional": null
  }
}
```

Saída atual do motor de livro. A concatenação de segmentos[].texto é igual a textoPuro. Segmentos permitem copiar com destaque sem receber HTML arbitrário. Renderizar texto com React e aplicar strong/em conforme o enum controlado `destaque` ("negrito"/"nenhum"). Para clipboard rico, gerar HTML escapado exclusivamente desses segmentos.

### Exemplos de saídas do motor (ABNT NBR 6023:2025)

| Entrada | Saída |
|---|---|
| Pessoa, 2 autores | `SILVA, Ana; COSTA, Bruno. Introdução à pesquisa. Fortaleza: Editora Exemplo, 2025.` |
| 4 autores abreviados (`quantidadeAutores: 4`, 1 nome) | `TAYLOR, Robert et al. Reabilitação... São Paulo: Roca, 2008.` |
| Instituição com órgão subordinado | `BRASIL. Ministério da Justiça. Relatório de atividades. Brasília, DF: Ministério da Justiça, 1993.` |
| `São Paulo (Estado)` + subordinação | `SÃO PAULO (Estado). Secretaria do Meio Ambiente. ... 1993.` |
| E-book com páginas | `... Porto Alegre: EDIPUCRS, 2011. E-book (213 p.).` |
| CD-ROM com faixa de páginas | `... 2007. 1 CD-ROM (p. 1-90).` |
| Volumes compostos | `... 1996. 5 v. em 3.` |
| `[S. l.]` + `[s. n.]` | `GONÇALVES, F. B. A história de Mirador. [S. l.: s. n.], 1993.` |

Avisos possíveis hoje: `AUTORES_AUSENTES`, `ABREVIACAO_IGNORADA`, `EBOOK_QUANTIDADE_IGNORADA`, `ONLINE_INCOMPLETO`, `AUTORES_IGNORADOS_DESCONHECIDA`, `RESPONSABILIDADE_IGNORADA_DESCONHECIDA`. Cada aviso tem `{codigo, campo, mensagem}`. O schema já bloqueia as combinações que os geram; os avisos protegem chamadas diretas ao motor.

Salvamento acrescenta id, version, createdAt e updatedAt. GET individual retorna também os dados originais. Listagem retorna `{data: [...], pagination: {page, pageSize, total}}`; itens contêm id, tipo, titulo, textoPuro, versões e datas. Não retornar tokens, e-mails ou dados de outros usuários.

## Erros

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Revise os campos indicados.",
    "fields": [
      { "path": "dataAcesso", "message": "Informe uma data de acesso válida." }
    ],
    "requestId": "identificador-de-correlacao"
  }
}
```

400 = JSON malformado; 401 = token ausente/inválido/expirado; 403 = domínio não permitido; 404 = registro inexistente ou de outro usuário; 409 = e-mail duplicado, conflito de versão ou chave de idempotência com outro conteúdo; 413 = corpo excessivo; 422 = dados semanticamente inválidos ou caso normativo não suportado; 429 = limite excedido; 500 = falha interna; 503 = dependência temporariamente indisponível.

Não expor stack trace, SQL, hash ou senha. A criação de conta e o login ocorrem no Firebase Auth, que aplica mensagens genéricas e bloqueio de tentativas; o backend não valida credenciais. Em /auth/sync o usuário já está autenticado, portanto não há enumeração de e-mails.

## Comunicação frontend/backend

Usar fetch centralizado, header `Authorization: Bearer <idToken>` nas rotas autenticadas, timeout via AbortController e tratamento de respostas não JSON. Não chamar response.json() em 204. Diferenciar erro de campo, autenticação e rede.

Em desenvolvimento, configurar proxy Vite de /api para a API local. Em produção, servir SPA e API sob a mesma origem via proxy reverso. Se forem origens separadas, permitir apenas a origem explícita; nunca CORS `*`. O ID token do Firebase é gerenciado pelo SDK no cliente.

## Citações: chamada autor-data

`POST /api/v1/citations/preview`, público como a prévia de referências: gera a chamada da citação sem persistir. A fonte é o documento estruturado do contrato de referências (`fonte.documento`). `fonte.referenciaId` existe para a persistência futura e hoje responde 422 `FONTE_NAO_SUPORTADA`.

```json
{
  "fonte": {
    "documento": { "tipo": "livro", "...": "..." }
  }
}
```

A chamada é sempre indireta, no sistema autor-data, com o autor entre parênteses (NBR 10520:2023, 7.2 e 6.1.3): `(Silva, 2025)`. Na citação indireta a localização é opcional e não é solicitada. A abreviação com `et al.` é a do próprio documento (campo `abreviacao` do formulário), para não haver duas fontes de verdade.

Resposta: `{data: {chamada, avisos, versaoNorma, versaoFormatador}}`, com `chamada: {texto, segmentos}`. Norma: `ABNT NBR 10520:2023`. `segmentos` preserva os destaques tipográficos (`nenhum` ou `italico`); só `et al.` recebe itálico, como manda a 6.1.2. A concatenação dos segmentos é exatamente `chamada.texto`.

Regras aplicadas (6.1.1 a 6.1.4):

- pessoa física: sobrenome em maiúsculas e minúsculas (6.1.1.1);
- pessoa jurídica: nome completo ou sigla, como digitado (6.1.1.2);
- instituição governamental: órgão superior ou jurisdição, ignorando a subordinação (6.1.1.3);
- fonte sem autoria: entrada pelo título, com a supressão indicada por `[...]` (6.1.1.4);
- dois ou três autores separados por `;`; quatro ou mais usam `et al.` quando o documento traz `abreviacao: true`, ou listam todos os autores (6.1.2);
- ano de publicação preservado como informado (`[1969?]`, `c1993`).

Erros: 422 `VALIDATION_ERROR` com `fields` para documento inválido, documento e `referenciaId` juntos (ou nenhum) e campos extras; 422 `FONTE_NAO_SUPORTADA` para `referenciaId`. Demais falhas: `INTERNAL` 500. O corpo total é limitado a 64 KiB.
