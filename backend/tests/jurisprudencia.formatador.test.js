import test from "node:test";
import assert from "node:assert/strict";
import {
  formatReferencia,
  TipoDeReferenciaNaoSuportadoError,
} from "../src/domain/formatters/index.js";
import { documentoJurisprudenciaSchema } from "../../shared/schemas/jurisprudencia.js";

// Base válida para os testes do formatter. Cada teste muda só o necessário.
function jurisprudencia(overrides = {}) {
  return {
    tipo: "jurisprudencia",
    jurisdicao: "BRASIL",
    tribunal: "Supremo Tribunal Federal",
    orgaoJulgador: "2. Turma",
    tipoDocumento: "Recurso Extraordinário",
    numeroProcesso: "313060/SP",
    ementa: { inclusao: "nao", texto: null },
    vara: null,
    partes: null,
    relator: null,
    dataJulgamento: null,
    tituloPublicacao: null,
    subtituloPublicacao: null,
    localPublicacao: null,
    editora: null,
    volumeAno: null,
    numeroPublicacao: null,
    paginaInicial: null,
    paginaFinal: null,
    dataPublicacao: null,
    online: false,
    url: null,
    dataAcesso: null,
    notas: null,
    ...overrides,
  };
}

function assertJurisprudencia(document, expected, profile) {
  const result = formatReferencia(document, profile);

  assert.equal(result.textoPuro, expected);
  assert.equal(
    result.segmentos.map((segmento) => segmento.texto).join(""),
    expected
  );

  for (const segmento of result.segmentos) {
    assert.ok(
      segmento.destaque === "nenhum" || segmento.destaque === "negrito",
      `destaque inesperado: ${segmento.destaque}`
    );
  }

  return result;
}

// teste 1
test("formata decisão mínima com os elementos essenciais", () => {
  const result = assertJurisprudencia(
    jurisprudencia(),
    "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP."
  );

  const destaques = result.segmentos
    .filter((segmento) => segmento.destaque === "negrito")
    .map((segmento) => segmento.texto);

  assert.deepEqual(destaques, [
    "BRASIL.",
    "Supremo Tribunal Federal (2. Turma).",
    "313060/SP",
  ]);
});

// teste 2
test("formata súmula impressa com o número do processo em negrito", () => {
  const result = assertJurisprudencia(
    jurisprudencia({
      tribunal: "Superior Tribunal de Justiça",
      orgaoJulgador: "1. Seção",
      tipoDocumento: "Súmula",
      numeroProcesso: "nº 333",
      ementa: {
        inclusao: "completa",
        texto:
          "Cabe mandado de segurança contra ato praticado em licitação promovida por sociedade de economia mista ou empresa pública",
      },
      tituloPublicacao: "Diário da Justiça",
      subtituloPublicacao: "seção 1",
      localPublicacao: "Brasília, DF",
      volumeAno: "ano 82",
      numeroPublicacao: "32",
      paginaInicial: "246",
      dataPublicacao: { dia: "14", mes: "02", ano: "2007" },
    }),
    "BRASIL. Superior Tribunal de Justiça (1. Seção). Súmula nº 333. Cabe mandado de segurança contra ato praticado em licitação promovida por sociedade de economia mista ou empresa pública. Diário da Justiça: seção 1, Brasília, DF, ano 82, n. 32, p. 246, 14 fev. 2007."
  );

  assert.equal(
    result.segmentos.find((segmento) => segmento.texto === "nº 333")?.destaque,
    "negrito"
  );
});

// teste 3
test("formata súmula online de repositório oficial, sem título de veículo", () => {
  assertJurisprudencia(
    jurisprudencia({
      tribunal: "Superior Tribunal de Justiça",
      orgaoJulgador: "1. Seção",
      tipoDocumento: "Súmula",
      numeroProcesso: "nº 333",
      ementa: {
        inclusao: "completa",
        texto:
          "Cabe mandado de segurança contra ato praticado em licitação promovida por sociedade de economia mista ou empresa pública",
      },
      tituloPublicacao: null,
      localPublicacao: "Brasília, DF",
      editora: "Superior Tribunal de Justiça",
      dataPublicacao: { ano: "[2007]" },
      online: true,
      url: "http://www.stj.jus.br/SCON/sumanot/toc.jsp?&b=TEMA&p=true&t=&l=10&i=340#TIT333TEMA0",
      dataAcesso: "2011-08-19",
    }),
    "BRASIL. Superior Tribunal de Justiça (1. Seção). Súmula nº 333. Cabe mandado de segurança contra ato praticado em licitação promovida por sociedade de economia mista ou empresa pública. Brasília, DF: Superior Tribunal de Justiça, [2007]. Disponível em: http://www.stj.jus.br/SCON/sumanot/toc.jsp?&b=TEMA&p=true&t=&l=10&i=340#TIT333TEMA0. Acesso em: 19 ago. 2011."
  );
});

// teste 4
test("formata acórdão completo da NBR 6023:2025, 7.11.3 EXEMPLO 1", () => {
  assertJurisprudencia(
    jurisprudencia({
      ementa: {
        inclusao: "completa",
        texto:
          "Leis 10.927/91 e 11.262 do município de São Paulo. Seguro obrigatório contra furto e roubo de automóveis. Shopping centers, lojas de departamento, supermercados e empresas com estacionamento para mais de cinqüenta veículos. Inconstitucionalidade",
      },
      partes:
        "Recorrente: Banco do Estado de São Paulo S/A – BANESPA. Recorrido: Município de São Paulo",
      relator: "Relatora: Min. Ellen Gracie",
      dataJulgamento: "julgado em 29 nov. 2005",
      tituloPublicacao: "Lex",
      subtituloPublicacao: "jurisprudência do Supremo Tribunal Federal",
      localPublicacao: "São Paulo",
      volumeAno: "28",
      numeroPublicacao: "327",
      paginaInicial: "226",
      paginaFinal: "230",
      dataPublicacao: { ano: "2006" },
    }),
    "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP. Leis 10.927/91 e 11.262 do município de São Paulo. Seguro obrigatório contra furto e roubo de automóveis. Shopping centers, lojas de departamento, supermercados e empresas com estacionamento para mais de cinqüenta veículos. Inconstitucionalidade. Recorrente: Banco do Estado de São Paulo S/A – BANESPA. Recorrido: Município de São Paulo. Relatora: Min. Ellen Gracie, julgado em 29 nov. 2005. Lex: jurisprudência do Supremo Tribunal Federal, São Paulo, v. 28, n. 327, p. 226-230, 2006."
  );
});

// teste 5
test("acrescenta [...] quando a ementa está marcada como resumida", () => {
  assertJurisprudencia(
    jurisprudencia({
      ementa: { inclusao: "resumida", texto: "Inconstitucionalidade" },
    }),
    "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP. Inconstitucionalidade [...]."
  );
});

// teste 6
test("não duplica [...] quando o texto da ementa já traz a supressão", () => {
  assertJurisprudencia(
    jurisprudencia({
      ementa: {
        inclusao: "resumida",
        texto: "Leis 10.927/91 [...] Inconstitucionalidade",
      },
    }),
    "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP. Leis 10.927/91 [...] Inconstitucionalidade."
  );
});

// teste 7
test("preserva rótulos já escritos pelo usuário", () => {
  assertJurisprudencia(
    jurisprudencia({
      tituloPublicacao: "Lex",
      volumeAno: "v. 28",
      numeroPublicacao: "n. 327",
      paginaInicial: "p. 226",
      paginaFinal: "230",
      dataPublicacao: { ano: "2006" },
    }),
    "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP. Lex, v. 28, n. 327, p. 226-230, 2006."
  );
});

// teste 8
test("anexa rótulos normativos quando o usuário escreve só o número", () => {
  assertJurisprudencia(
    jurisprudencia({
      tituloPublicacao: "Diário da Justiça",
      volumeAno: "12",
      numeroPublicacao: "45",
      paginaInicial: "120",
      paginaFinal: "132",
      dataPublicacao: { dia: "20", mes: "03", ano: "2015" },
    }),
    "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP. Diário da Justiça, v. 12, n. 45, p. 120-132, 20 mar. 2015."
  );
});

// teste 9
test("formata data de publicação parcial (mês e ano)", () => {
  assertJurisprudencia(
    jurisprudencia({
      tituloPublicacao: "Diário da Justiça",
      dataPublicacao: { mes: "02", ano: "2007" },
    }),
    "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP. Diário da Justiça, fev. 2007."
  );
});

// teste 10
test("mantém mês abreviado quando o ano está entre colchetes", () => {
  assertJurisprudencia(
    jurisprudencia({
      tituloPublicacao: "Diário da Justiça",
      dataPublicacao: { dia: "14", mes: "02", ano: "[2007]" },
    }),
    "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP. Diário da Justiça, 14 fev. [2007]."
  );
});

// teste 11
test("coloca as notas depois do acesso online", () => {
  assertJurisprudencia(
    jurisprudencia({
      localPublicacao: "Brasília, DF",
      editora: "Superior Tribunal de Justiça",
      dataPublicacao: { ano: "[2006]" },
      online: true,
      url: "http://redir.stf.jus.br/paginadorpub/paginador.jsp?docTP=AC&docID=260670",
      dataAcesso: "2011-08-19",
      notas: "Decisão unânime",
    }),
    "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP. Brasília, DF: Superior Tribunal de Justiça, [2006]. Disponível em: http://redir.stf.jus.br/paginadorpub/paginador.jsp?docTP=AC&docID=260670. Acesso em: 19 ago. 2011. Decisão unânime."
  );
});

// teste 12
test("maiusculiza a jurisdição preservando o que está entre parênteses", () => {
  assertJurisprudencia(
    jurisprudencia({ jurisdicao: "São Paulo (Estado)" }),
    "SÃO PAULO (Estado). Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP."
  );
});

// teste 13
test("avisa quando o documento online está incompleto", () => {
  const result = assertJurisprudencia(
    jurisprudencia({ online: true }),
    "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP."
  );

  assert.equal(
    result.avisos.some((aviso) => aviso.codigo === "ONLINE_INCOMPLETO"),
    true
  );
});

// teste 14
test("avisa quando a ementa resumida não tem texto (chamada direta ao motor)", () => {
  const result = formatReferencia(
    jurisprudencia({ ementa: { inclusao: "resumida", texto: null } })
  );

  assert.equal(
    result.avisos.some((aviso) => aviso.codigo === "EMENTA_SEM_TEXTO"),
    true
  );
});

// teste 15
test("ignora campos opcionais vazios", () => {
  assertJurisprudencia(
    jurisprudencia({
      orgaoJulgador: "",
      ementa: { inclusao: "nao", texto: "" },
      vara: "",
      partes: "   ",
      relator: "",
      dataJulgamento: "",
      tituloPublicacao: "",
      subtituloPublicacao: " ",
      localPublicacao: "",
      editora: "",
      volumeAno: "",
      numeroPublicacao: "",
      paginaInicial: "",
      paginaFinal: "",
      notas: "",
    }),
    "BRASIL. Supremo Tribunal Federal. Recurso Extraordinário 313060/SP."
  );
});

// teste 16
test("devolve versões e perfil institucional", () => {
  const result = formatReferencia(jurisprudencia());

  assert.equal(result.versaoNorma, "ABNT NBR 6023:2025");
  assert.equal(result.versaoFormatador, "0.2.0");
  assert.equal(result.perfilInstitucional, null);

  const withProfile = formatReferencia(jurisprudencia(), {
    perfilInstitucional: "unifor",
  });
  assert.equal(withProfile.perfilInstitucional, "unifor");
});

// teste 17
test("aceita a saída normalizada do schema de jurisprudência", () => {
  const parsed = documentoJurisprudenciaSchema.parse({
    tipo: "jurisprudencia",
    jurisdicao: "BRASIL",
    tribunal: "Supremo Tribunal Federal",
    tipoDocumento: "Recurso Extraordinário",
    numeroProcesso: "313060/SP",
  });

  const result = formatReferencia(parsed);

  assert.equal(
    result.textoPuro,
    "BRASIL. Supremo Tribunal Federal. Recurso Extraordinário 313060/SP."
  );
});

// teste 18
test("formata data de julgamento sem relator na forma da NBR 6023:2025", () => {
  assertJurisprudencia(
    jurisprudencia({ dataJulgamento: "julgado em 15 mar. 2017" }),
    "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP. julgado em 15 mar. 2017."
  );
});

// teste 19
test("não repete a página quando inicial e final são a mesma (7.11.3 EXEMPLO 2)", () => {
  assertJurisprudencia(
    jurisprudencia({
      tituloPublicacao: "Diário da Justiça",
      localPublicacao: "Brasília, DF",
      volumeAno: "ano 82",
      numeroPublicacao: "32",
      paginaInicial: "246",
      paginaFinal: "246",
      dataPublicacao: { dia: "14", mes: "02", ano: "2007" },
    }),
    "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP. Diário da Justiça, Brasília, DF, ano 82, n. 32, p. 246, 14 fev. 2007."
  );
});

// teste 20
test("acrescenta 'Relator:' quando o usuário não escreve o prefixo", () => {
  assertJurisprudencia(
    jurisprudencia({
      relator: "Min. Marco Aurélio",
      dataJulgamento: "julgado em 15 mar. 2017",
    }),
    "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP. Relator: Min. Marco Aurélio, julgado em 15 mar. 2017."
  );
});

// teste 21
test("preserva 'Relatora:' quando o usuário escreve o prefixo", () => {
  assertJurisprudencia(
    jurisprudencia({
      relator: "Relatora: Min. Ellen Gracie",
      dataJulgamento: "julgado em 29 nov. 2005",
    }),
    "BRASIL. Supremo Tribunal Federal (2. Turma). Recurso Extraordinário 313060/SP. Relatora: Min. Ellen Gracie, julgado em 29 nov. 2005."
  );
});

// teste 22
test("rejeita tipo de referência ainda não suportado", () => {
  assert.throws(
    () => formatReferencia({ tipo: "outro" }),
    (error) =>
      error instanceof TipoDeReferenciaNaoSuportadoError &&
      error.code === "TIPO_DE_REFERENCIA_NAO_SUPORTADO"
  );
});
