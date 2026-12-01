import test from "node:test";
import assert from "node:assert/strict";
import { documentoJurisprudenciaSchema } from "./jurisprudencia.js";
import { LIMITES } from "./common.js";

// Base válida: cada teste muda só o que está sendo testado.
function jurisprudenciaValida(overrides = {}) {
  return {
    tipo: "jurisprudencia",
    jurisdicao: "BRASIL",
    tribunal: "Supremo Tribunal Federal",
    tipoDocumento: "Recurso Extraordinário",
    numeroProcesso: "313060/SP",
    ...overrides,
  };
}

// teste 1
test("aceita jurisprudência mínima válida e aplica defaults", () => {
  const result = documentoJurisprudenciaSchema.safeParse(jurisprudenciaValida());

  assert.equal(result.success, true);
  assert.equal(result.data.orgaoJulgador, null);
  assert.equal(result.data.ementa.inclusao, "nao");
  assert.equal(result.data.ementa.texto, null);
  assert.equal(result.data.online, false);
  assert.equal(result.data.url, null);
  assert.equal(result.data.dataAcesso, null);
  assert.equal(result.data.dataPublicacao, null);
});

// teste 2
test("aceita o exemplo essencial da NBR 6023:2025, 7.11.3", () => {
  const result = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({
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
    })
  );

  assert.equal(result.success, true);
});

// teste 3
test("exige jurisdição, tribunal, tipo de documento e número do processo", () => {
  for (const campo of [
    "jurisdicao",
    "tribunal",
    "tipoDocumento",
    "numeroProcesso",
  ]) {
    const result = documentoJurisprudenciaSchema.safeParse(
      jurisprudenciaValida({ [campo]: undefined })
    );
    assert.equal(result.success, false, `${campo} deveria ser obrigatório`);
  }
});

// teste 4
test("rejeita campos essenciais em branco", () => {
  for (const campo of [
    "jurisdicao",
    "tribunal",
    "tipoDocumento",
    "numeroProcesso",
  ]) {
    const result = documentoJurisprudenciaSchema.safeParse(
      jurisprudenciaValida({ [campo]: "   " })
    );
    assert.equal(result.success, false, `${campo} não deveria aceitar branco`);
  }
});

// teste 5
test("rejeita campo extra", () => {
  const result = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({ userId: "abc" })
  );

  assert.equal(result.success, false);
});

// teste 6
test("normaliza campos opcionais vazios para null", () => {
  const result = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({
      orgaoJulgador: "",
      vara: "   ",
      partes: "",
      relator: " ",
      dataJulgamento: "",
      tituloPublicacao: "",
      subtituloPublicacao: " ",
      localPublicacao: "",
      editora: "",
      volumeAno: "",
      numeroPublicacao: " ",
      paginaInicial: "",
      paginaFinal: "",
      notas: "",
    })
  );

  assert.equal(result.success, true);
  assert.equal(result.data.orgaoJulgador, null);
  assert.equal(result.data.dataJulgamento, null);
  assert.equal(result.data.tituloPublicacao, null);
  assert.equal(result.data.notas, null);
});

// teste 7
test("aceita ementa completa e resumida, mas exige texto", () => {
  for (const inclusao of ["completa", "resumida"]) {
    const result = documentoJurisprudenciaSchema.safeParse(
      jurisprudenciaValida({
        ementa: { inclusao, texto: "Síntese do julgado" },
      })
    );
    assert.equal(result.success, true, `${inclusao} deveria ser aceita`);
  }

  const semTexto = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({ ementa: { inclusao: "resumida", texto: null } })
  );
  assert.equal(semTexto.success, false);

  const comTextoSemMarcacao = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({ ementa: { inclusao: "nao", texto: "Síntese" } })
  );
  assert.equal(comTextoSemMarcacao.success, false);
});

// teste 8
test("aceita data de publicação somente com ano", () => {
  const result = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({ dataPublicacao: { ano: "2006" } })
  );

  assert.equal(result.success, true);
  assert.deepEqual(result.data.dataPublicacao, {
    dia: null,
    mes: null,
    ano: "2006",
  });
});

// teste 9
test("aceita ano entre colchetes da NBR 6023:2025, 8.6.1.3", () => {
  for (const ano of ["[2007]", "[1969?]", "[197-]"]) {
    const result = documentoJurisprudenciaSchema.safeParse(
      jurisprudenciaValida({ dataPublicacao: { ano } })
    );
    assert.equal(result.success, true, `deveria aceitar ${ano}`);
  }
});

// teste 10
test("aceita mês e ano sem dia", () => {
  const result = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({ dataPublicacao: { mes: "02", ano: "2007" } })
  );

  assert.equal(result.success, true);
});

// teste 11
test("rejeita dia sem mês", () => {
  const result = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({ dataPublicacao: { dia: "14", ano: "2007" } })
  );

  assert.equal(result.success, false);
});

// teste 12
test("rejeita dia ou mês sem ano", () => {
  for (const data of [{ dia: "14", mes: "02" }, { mes: "02" }, { dia: "14" }]) {
    const result = documentoJurisprudenciaSchema.safeParse(
      jurisprudenciaValida({ dataPublicacao: data })
    );
    assert.equal(result.success, false);
  }
});

// teste 13
test("rejeita mês fora do intervalo", () => {
  for (const mes of ["00", "13", "99"]) {
    const result = documentoJurisprudenciaSchema.safeParse(
      jurisprudenciaValida({ dataPublicacao: { mes, ano: "2007" } })
    );
    assert.equal(result.success, false, `mês ${mes} deveria ser rejeitado`);
  }
});

// teste 14
test("rejeita dia fora do intervalo", () => {
  for (const dia of ["00", "32"]) {
    const result = documentoJurisprudenciaSchema.safeParse(
      jurisprudenciaValida({ dataPublicacao: { dia, mes: "02", ano: "2007" } })
    );
    assert.equal(result.success, false, `dia ${dia} deveria ser rejeitado`);
  }
});

// teste 15
test("rejeita data de publicação impossível (2007-02-30)", () => {
  const result = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({
      dataPublicacao: { dia: "30", mes: "02", ano: "2007" },
    })
  );

  assert.equal(result.success, false);
});

// teste 16
test("aceita data de publicação bissexta válida (2024-02-29)", () => {
  const result = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({
      dataPublicacao: { dia: "29", mes: "02", ano: "2024" },
    })
  );

  assert.equal(result.success, true);
});

// teste 17
test("aceita ano em texto livre como no formulário de livros", () => {
  for (const ano of ["2006", "[1969?]", "[197-]", "[18--]", "c1993"]) {
    const result = documentoJurisprudenciaSchema.safeParse(
      jurisprudenciaValida({ dataPublicacao: { ano } })
    );
    assert.equal(result.success, true, `deveria aceitar ${ano}`);
  }
});

// teste 18
test("rejeita online = true sem URL e data de acesso", () => {
  const result = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({ online: true })
  );

  assert.equal(result.success, false);
});

// teste 19
test("rejeita URL e acesso quando online = false", () => {
  const result = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({
      url: "https://example.com/decisao",
      dataAcesso: "2011-08-19",
    })
  );

  assert.equal(result.success, false);
});

// teste 20
test("aceita URL http e https e rejeita outros protocolos", () => {
  for (const url of [
    "https://example.com/decisao",
    "http://example.com/decisao",
  ]) {
    const result = documentoJurisprudenciaSchema.safeParse(
      jurisprudenciaValida({
        online: true,
        url,
        dataAcesso: "2011-08-19",
      })
    );
    assert.equal(result.success, true, `deveria aceitar ${url}`);
  }

  for (const url of ["ftp://example.com", "javascript:alert(1)"]) {
    const result = documentoJurisprudenciaSchema.safeParse(
      jurisprudenciaValida({
        online: true,
        url,
        dataAcesso: "2011-08-19",
      })
    );
    assert.equal(result.success, false, `deveria rejeitar ${url}`);
  }
});

// teste 21
test("rejeita data de acesso impossível (2011-02-30)", () => {
  const result = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({
      online: true,
      url: "https://example.com/decisao",
      dataAcesso: "2011-02-30",
    })
  );

  assert.equal(result.success, false);
});

// teste 22
test("data de julgamento é texto livre com a expressão introdutória", () => {
  for (const data of [
    "julgado em 29 nov. 2005",
    "Julgada em: 30 mar. 2005",
    "Aprovada em: 21 ago. 2008",
  ]) {
    const result = documentoJurisprudenciaSchema.safeParse(
      jurisprudenciaValida({ dataJulgamento: data })
    );
    assert.equal(result.success, true, `deveria aceitar ${data}`);
    assert.equal(result.data.dataJulgamento, data);
  }
});

// teste 23
test("rejeita ementa acima do limite", () => {
  const result = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({
      ementa: {
        inclusao: "resumida",
        texto: "a".repeat(LIMITES.ementa + 1),
      },
    })
  );

  assert.equal(result.success, false);
});

// teste 24
test("rejeita campos de texto acima dos limites técnicos", () => {
  const cases = [
    { jurisdicao: "a".repeat(501) },
    { tipoDocumento: "a".repeat(501) },
    { numeroProcesso: "a".repeat(301) },
    { dataJulgamento: "a".repeat(101) },
    { tituloPublicacao: "a".repeat(LIMITES.titulo + 1) },
  ];

  for (const campo of cases) {
    const result = documentoJurisprudenciaSchema.safeParse(
      jurisprudenciaValida(campo)
    );
    assert.equal(result.success, false, `deveria rejeitar ${Object.keys(campo)[0]}`);
  }
});

// teste 25
test("rejeita data de publicação com ano acima do limite", () => {
  const result = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({
      dataPublicacao: { ano: "a".repeat(LIMITES.anoPublicacao + 1) },
    })
  );

  assert.equal(result.success, false);
});

// teste 26
test("rejeita nota acima do limite", () => {
  const result = documentoJurisprudenciaSchema.safeParse(
    jurisprudenciaValida({ notas: "a".repeat(LIMITES.notas + 1) })
  );

  assert.equal(result.success, false);
});
