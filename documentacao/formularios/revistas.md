# Formulário — Revistas completas

**Estado:** proposta de implementação para revisão. A equipe aprovou as três modalidades. A ampliação dos contratos e o release ainda precisam ser registrados e homologados. Não inclui artigos individuais.

Base: NBR 6023:2025, 7.7.1–7.7.4, 8.2.4, 8.4–8.6 e 6.6. Segue a organização de `formularios/livros.md`. Os exemplos são fictícios. Os nomes em código correspondem ao schema candidato.

---
### (Campo de escolha obrigatório)

**O que deseja referenciar?** (`modalidade`)
- Coleção completa (`colecaoCompleta`) {default proposto}
- Parte de coleção (`parteColecao`)
- Fascículo completo (`fasciculoCompleto`)

O tipo do documento é `revista` (proposta). Não mostrar os campos de autoria dos livros: a entrada é pelo título da publicação. Ao mudar de modalidade, remover do JSON os campos exclusivos da modalidade anterior.

---
### (Campo de escrita obrigatório)

**Título** (`titulo`)

[Ex: Revista de Tecnologia]

Transcrever o título; o motor produz a entrada em maiúsculas, sem negrito. Títulos genéricos que dependam da identificação de entidade (8.2.5) exigem revisão específica antes de liberar esse caso.

---
### (Campo de escrita opcional)

**Subtítulo** (`subtitulo`)

[Ex: ciência e inovação]

Manter a grafia original. O motor acrescenta dois-pontos apenas quando informado.

---
### (Campo de escrita obrigatório)

**Local (Cidade)** (`localPublicacao`)

[Ex: Fortaleza]

Se não identificável, usar `[S. l.]`. Local identificado por outra fonte deve ser indicado entre colchetes. Não preencher com a cidade do usuário.

---
### (Campo de escrita obrigatório)

**Editora** (`editora`)

[Ex: Editora Exemplo]

Se não identificável, usar `[s. n.]`. O motor reaproveita a normalização de local, editora e natureza jurídica. Casos com múltiplas editoras ou editor omitido por regra especial ainda precisam de fixtures próprias.

---
## Coleção completa e parte de coleção

### (Campo de escrita obrigatório)

**Ano de início da publicação** (`anoInicio`)

[Ex: 2010]

### (Campo de escolha obrigatório)

**A revista encerrou suas publicações?** (`encerrada`)
- Sim (`true`)
- Não (`false`) {default de interface proposto}

### (Campo de escrita obrigatório condicional)

**Ano de encerramento** (`anoFim`)

[Ex: 2024]

Apenas quando encerrada. Caso contrário omitir ou enviar `null`. Não confundir com o último ano consultado. Anos de início e encerramento são strings de quatro dígitos nesta cobertura inicial, sem inferir ano atual. O final não pode anteceder o início.

---
## Somente parte de coleção

### (Campos de escrita obrigatórios)

**Ano inicial consultado** (`anoInicioConsultado`)

[Ex: 2015]

**Ano final consultado** (`anoFimConsultado`)

[Ex: 2020]

Os dois anos podem ser iguais para um período de um único ano. O intervalo precisa estar dentro do período de existência da publicação. A saída é o intervalo com hífen, ou um ano isolado se iguais. Campos de período mais precisos são pendentes de revisão.

---
## Somente fascículo completo

### (Campos de escrita opcionais, quando constarem na fonte)

**Numeração do ano** (`numeracaoAno`) [Ex: 14]

**Volume** (`volume`) [Ex: 12]

**Número do fascículo** (`numero`) [Ex: 3 ou 3/4]

**Tomo** (`tomo`) [Ex: 2]

**Parte** (`parte`) [Ex: 1]

Numeração do ano não é o ano civil. Ano e volume podem coexistir. Informar o identificador sem o rótulo: o motor acrescenta `ano`, `v.`, `n.`, `t.` ou `pt.`. Nenhum campo é exigido se a edição não o possui.

### (Campo de escrita obrigatório)

**Data de publicação** (`dataPublicacao`)

[Ex: 2025; mar. 2025; 15 mar. 2025; jan./mar. 2025]

Na implementação candidata, informar texto já abreviado conforme a norma, em português. O schema verifica o formato, o dia válido e a ordem dos meses em um intervalo dentro do mesmo ano. Não converter a data de acesso em data de publicação. A norma também contempla outros idiomas, estações, divisões do ano e datas incertas; esses casos não estão liberados neste candidato e devem ter regras e testes próprios.

### (Campo de escrita condicional à existência na publicação)

**Identificação especial** (`identificacaoEspecial`)

[Ex: Suplemento 2; Número especial: Inovação]

Transcrever a indicação da publicação, incluindo o rótulo. É colocada após a data de publicação. Não inventar o número de suplemento ou a indicação especial.

---
## Elementos complementares

### (Campo de escrita opcional)

**ISSN** (`issn`) [Ex: 1234-5679]

O campo é opcional e valida apenas o formato (não consulta a existência nem valida o dígito de controle). Usar o ISSN da versão consultada.

### (Campo de escrita opcional — coleções)

**Periodicidade** (`periodicidade`) [Ex: Mensal]

### (Campo de escrita opcional)

**Notas** (`notas`) [Ex: A versão impressa iniciou em 2005.]

---
## Acesso eletrônico

### (Campo de escolha)

**On-line?** (`online`)
- Sim (`true`)
- Não (`false`) {default}

### (Campo de escrita opcional — coleção completa online)

**DOI** (`doi`) [Ex: 10.1234/exemplo]

Informar o identificador, sem prefixo de URL, quando existir. O motor insere `DOI:`. A cobertura do DOI em outras modalidades e de suportes eletrônicos offline depende de homologação específica.

### (Campo de escrita obrigatório condicional)

**Endereço (URL)** (`url`) [Ex: https://example.org/revista]

### (Campo de data obrigatório condicional)

**Data de acesso** (`dataAcesso`) [Ex: 01/12/2026]

Ambos obrigatórios se online; ausentes ou `null` caso contrário. Enviar data como `AAAA-MM-DD`; o motor formata sem converter fuso. Apenas URL HTTP/HTTPS; não acessar a URL para gerar a referência.

---
## Contrato candidato e exemplos

Campos opcionais textuais vazios normalizam para `null`. O schema rejeita campos desconhecidos e campos de outra modalidade. `encerrada` precisa ser enviada explicitamente para coleções. Limites técnicos seguem os auxiliares compartilhados quando disponíveis. Campos sem autoria não são enviados; persistência ainda depende da decisão sobre autoria não aplicável.

| Modalidade | Exemplo de saída |
|---|---|
| Coleção em curso | REVISTA DE TECNOLOGIA. Fortaleza: Editora Exemplo, 2010- . |
| Coleção encerrada | REVISTA DE TECNOLOGIA. Fortaleza: Editora Exemplo, 2010-2024. |
| Parte de coleção | REVISTA DE TECNOLOGIA. Fortaleza: Editora Exemplo, 2010- . 2015-2020. |
| Fascículo completo | REVISTA DE TECNOLOGIA. Fortaleza: Editora Exemplo, v. 12, n. 3, mar. 2025. |
| Suplemento | REVISTA DE TECNOLOGIA. Fortaleza: Editora Exemplo, v. 12, n. 3, mar. 2025. Suplemento 2. |

Os segmentos não contêm HTML e o destaque é `nenhum`. O resultado não depende de rede, relógio ou aleatoriedade. A versão de desenvolvimento é provisória. A homologação deve ser feita por outra pessoa comparando fixtures e norma, conforme MOTOR_ABNT.md.

## Fontes

- https://github.com/Arttpl06/Uniref/blob/main/documentacao/formularios/livros.md
- https://github.com/Arttpl06/Uniref/blob/main/documentacao/MOTOR_ABNT.md
- https://github.com/Arttpl06/Uniref/blob/main/documentacao/FONTES_E_DECISOES.md
- NBR 6023:2025, itens indicados acima: https://bkpsitecpsnew.blob.core.windows.net/uploadsitecps/sites/149/2025/05/Referencias-NBR-6023-2025.pdf (cópia externa; confirmar com exemplar autorizado da equipe).
