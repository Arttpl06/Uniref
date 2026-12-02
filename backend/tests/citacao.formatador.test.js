import test from "node:test";
import assert from "node:assert/strict";
import {
  formatarCitacao,
  FonteNaoSuportadaError,
} from "../src/domain/citations/index.js";

// Base válida para os testes do formatador de citação. Cada teste muda só o necessário.
function citacao(overrides = {}) {
  return {
    tipo: "livro",
    autoria: "conhecida",
    quantidadeAutores: 1,
    abreviacao: false,
    autores: [{ tipo: "pessoa", nome: "Ana Silva" }],
    titulo: "Introdução à pesquisa",
    localPublicacao: "Fortaleza",
    editora: "Editora Exemplo",
    anoPublicacao: "2025",
    ...overrides,
  };
}

function assertCitacao(document, expected) {
  const result = formatarCitacao(document);

  assert.equal(result.chamada.texto, expected);
  assert.equal(
    result.chamada.segmentos.map((segmento) => segmento.texto).join(""),
    expected
  );

  for (const segmento of result.chamada.segmentos) {
    assert.ok(
      segmento.destaque === "nenhum" || segmento.destaque === "italico",
      `destaque inesperado: ${segmento.destaque}`
    );
  }

  return result;
}

// teste 1
test("uma autoria, chamada parentética (6.1.3)", () => {
  assertCitacao(
    citacao(),
    "(Silva, 2025)"
  );
});

// teste 2
test("duas autorias separadas por ponto e vírgula (6.1.3 EXEMPLO 1)", () => {
  assertCitacao(
    citacao({
      autores: [
        { tipo: "pessoa", nome: "Clarac" },
        { tipo: "pessoa", nome: "Bonnin" },
      ],
      quantidadeAutores: 2,
      anoPublicacao: "1985",
    }),
        // gabarito adaptado da NBR 10520:2023: 6.1.3 EXEMPLO 1 (p. 7), sem a página
    "(Clarac; Bonnin, 1985)"
  );
});

// teste 3
test("três autorias separadas por ponto e vírgula", () => {
  assertCitacao(
    citacao({
      autores: [
        { tipo: "pessoa", nome: "Cruz" },
        { tipo: "pessoa", nome: "Correa" },
        { tipo: "pessoa", nome: "Costa" },
      ],
      quantidadeAutores: 3,
      anoPublicacao: "1998",
    }),
        // gabarito literal da NBR 10520:2023: 6.1.8 EXEMPLO 3 (p. 9), sem a página
    "(Cruz; Correa; Costa, 1998)"
  );
});

// teste 4
test("quatro ou mais autorias com abreviação usa et al. itálico (6.1.2 EXEMPLO 1)", () => {
  const result = assertCitacao(
    citacao({
      autores: [{ tipo: "pessoa", nome: "Maciel" }],
      quantidadeAutores: 4,
      abreviacao: true,
      anoPublicacao: "2019",
    }),
        // gabarito literal da NBR 10520:2023: 6.1.8 EXEMPLO 3 (p. 9), sem a página
    "(Maciel et al., 2019)"
  );

  // A norma grafa a expressão latina em itálico (6.1.2).
  const etAl = result.chamada.segmentos.find(
    (segmento) => segmento.texto === "et al."
  );
  assert.equal(etAl.destaque, "italico");
});

// teste 5
test("quatro ou mais autorias sem abreviação lista todas (6.1.2 EXEMPLO 2)", () => {
  assertCitacao(
    citacao({
      autores: [
        { tipo: "pessoa", nome: "Maciel" },
        { tipo: "pessoa", nome: "Brum" },
        { tipo: "pessoa", nome: "Del Bianco" },
        { tipo: "pessoa", nome: "Costa" },
      ],
      quantidadeAutores: 4,
      abreviacao: false,
      anoPublicacao: "2019",
    }),
        // gabarito adaptado da NBR 10520:2023: 6.1.2 EXEMPLO 2 (p. 7), sem a página
    "(Maciel; Brum; Del Bianco; Costa, 2019)"
  );
});

// teste 6
test("sobrenome composto preserva a grafia (Assaf Neto)", () => {
  assertCitacao(
    citacao({
      autores: [{ tipo: "pessoa", nome: "Eduardo Assaf Neto" }],
    }),
        // mesma extração da NBR 6023:2025, 8.1.1.3 b
    "(Assaf Neto, 2025)"
  );
});

// teste 7
test("partícula de sobrenome preserva a grafia (La Torre)", () => {
  assertCitacao(
    citacao({
      autores: [{ tipo: "pessoa", nome: "Carlos La Torre" }],
      anoPublicacao: "2020",
    }),
        // mesma extração da NBR 6023:2025, 8.1.1.3 d
    "(La Torre, 2020)"
  );
});

// teste 8
test("sobrenome em maiúsculas e minúsculas, nunca caixa alta (6.1.1.1)", () => {
  assertCitacao(
    citacao({
      autores: [{ tipo: "pessoa", nome: "Ana da Silva" }],
    }),
        // respaldo: NBR 10520:2023, 5.1 EXEMPLO 1 (p. 2), referência SILVA, Antônio Augusto Moura da
    "(Silva, 2025)"
  );
});

// teste 9
test("pessoa jurídica pelo nome completo ou sigla (6.1.1.2)", () => {
  assertCitacao(
    citacao({
      autores: [
        { tipo: "instituicao", nomeInstituicao: "IBGE", subordinacao: null },
      ],
      anoPublicacao: "2011",
    }),
        // gabarito literal NBR 10520:2023: 6.1.1.2 EXEMPLO 2 (p. 5), sem a página
    "(IBGE, 2011)"
  );
});

// teste 10
test("instituição governamental ignora a subordinação (6.1.1.3)", () => {
  assertCitacao(
    citacao({
      autores: [
        {
          tipo: "instituicao",
          nomeInstituicao: "Brasil",
          subordinacao: "Ministério da Administração Federal e da Reforma do Estado",
        },
      ],
      anoPublicacao: "1995",
    }),
        // gabarito literal NBR 10520:2023: 6.1.1.3 (p. 5)
    "(Brasil, 1995)"
  );
});

// teste 11
test("autoria desconhecida, título de uma palavra (6.1.1.4 a)", () => {
  assertCitacao(
    citacao({
      autoria: "desconhecida",
      autores: [],
      quantidadeAutores: null,
      titulo: "Inglês",
      anoPublicacao: "2012",
    }),
        // gabarito literal NBR 10520:2023: 6.1.1.4 a) (p. 5), sem a página
    "(Inglês, 2012)"
  );
});

// teste 12
test("autoria desconhecida, título de mais de uma palavra com supressão (6.1.1.4 b)", () => {
  assertCitacao(
    citacao({
      autoria: "desconhecida",
      autores: [],
      quantidadeAutores: null,
      titulo: "Anteprojeto de lei",
      anoPublicacao: "1987",
    }),
        // gabarito literal NBR 10520:2023: 6.1.1.4 b) (p. 6), sem a página
    "(Anteprojeto [...], 1987)"
  );
});

// teste 13
test("autoria desconhecida, título iniciado por artigo (6.1.1.4 c)", () => {
  assertCitacao(
    citacao({
      autoria: "desconhecida",
      autores: [],
      quantidadeAutores: null,
      titulo: "A flor prometida",
      anoPublicacao: "1995",
    }),
        // gabarito literal NBR 10520:2023: 6.1.1.4 c) (p. 6), sem a página
    "(A flor [...], 1995)"
  );
});

// teste 14
test("autoria desconhecida, título iniciado por monossílabo (6.1.1.4 d)", () => {
  assertCitacao(
    citacao({
      autoria: "desconhecida",
      autores: [],
      quantidadeAutores: null,
      titulo: "Nos canaviais, mutilações em vez de lazer e escola",
      anoPublicacao: "1995",
    }),
        // gabarito literal NBR 10520:2023: 6.1.1.4 d) (p. 6), sem a página
    "(Nos canaviais [...], 1995)"
  );
});

// teste 15
test("ano de publicação como texto livre preservado ([1969?])", () => {
  assertCitacao(
    citacao({
      anoPublicacao: "[1969?]",
    }),
    "(Silva, [1969?])"
  );
});

// teste 16
test("ano de publicação como texto livre preservado (c1993)", () => {
  assertCitacao(
    citacao({
      anoPublicacao: "c1993",
    }),
    "(Silva, c1993)"
  );
});

// teste 17
test("segmentos recriam exatamente o texto da chamada (6.1.3 EXEMPLO 4)", () => {
  assertCitacao(
    citacao({
      autores: [
        { tipo: "pessoa", nome: "Jossua" },
        { tipo: "pessoa", nome: "Metz" },
      ],
      quantidadeAutores: 2,
      anoPublicacao: "1976",
    }),
        // gabarito literal NBR 10520:2023: 6.1.3 EXEMPLO 4 (p. 7)
    "(Jossua; Metz, 1976)"
  );
});

// teste 18
test("rejeita tipo de documento sem extrator de citação", () => {
  assert.throws(
    () => formatarCitacao({ tipo: "tipo_inexistente" }),
    FonteNaoSuportadaError
  );
});

// teste 19
test("jurisprudência entra pela jurisdição e pelo ano do julgamento (6.1.1.3)", () => {
  assertCitacao(
    {
      tipo: "jurisprudencia",
      jurisdicao: "BRASIL",
      tribunal: "Supremo Tribunal Federal",
      tipoDocumento: "Recurso Extraordinário",
      numeroProcesso: "313060/SP",
      dataJulgamento: "julgado em 29 nov. 2005",
      tituloPublicacao: "Lex",
      dataPublicacao: { ano: "2006" },
    },
    "(Brasil, 2005)"
  );
});

// teste 20
test("jurisprudência com expressão 'Julgada em:' mantém o ano do julgamento", () => {
  assertCitacao(
    {
      tipo: "jurisprudencia",
      jurisdicao: "BRASIL",
      tribunal: "Superior Tribunal de Justiça",
      tipoDocumento: "Súmula",
      numeroProcesso: "nº 333",
      dataJulgamento: "Julgada em: 30 mar. 2005",
      dataPublicacao: { dia: "14", mes: "02", ano: "2007" },
    },
    "(Brasil, 2005)"
  );
});

// teste 21
test("converte jurisdição com parênteses e caixa mista na chamada", () => {
  assertCitacao(
    {
      tipo: "jurisprudencia",
      jurisdicao: "SÃO PAULO (Estado)",
      tribunal: "Tribunal de Justiça",
      tipoDocumento: "Decisão monocrática",
      numeroProcesso: "nº 1",
      dataJulgamento: "julgado em 14 out. 2025",
    },
    "(São Paulo (Estado), 2025)"
  );
});

// teste 22
test("mantém preposições em minúsculas na chamada da jurisdição", () => {
  assertCitacao(
    {
      tipo: "jurisprudencia",
      jurisdicao: "RIO GRANDE DO SUL",
      tribunal: "Tribunal de Justiça do Estado do Rio Grande do Sul",
      tipoDocumento: "Súmula",
      numeroProcesso: "nº 123",
      dataJulgamento: "julgado em 10 mai. 2024",
    },
    "(Rio Grande do Sul, 2024)"
  );
});

// teste 21
test("jurisprudência sem data de julgamento usa o ano da publicação", () => {
  assertCitacao(
    {
      tipo: "jurisprudencia",
      jurisdicao: "BRASIL",
      tribunal: "Superior Tribunal de Justiça",
      tipoDocumento: "Súmula",
      numeroProcesso: "nº 333",
      dataJulgamento: null,
      dataPublicacao: { ano: "[2007]" },
    },
    "(Brasil, [2007])"
  );
});


const revistaCitacao = {
  tipo: "revista",
  modalidade: "fasciculoCompleto",
  titulo: "Revista de Tecnologia",
  localPublicacao: "Fortaleza",
  editora: "Editora Exemplo",
  volume: "12",
  numero: "3",
  dataPublicacao: "mar. 2025"
};

test("citação de fascículo completo", () => {
  assertCitacao(
    revistaCitacao,
    "(Revista [...], 2025)"
  );
});

test("revista com título de uma palavra", () => {
  assertCitacao(
    {
      ...revistaCitacao,
      titulo: "Veja"
    },
    "(Veja, 2025)"
  );
});

test("revista com título iniciado por artigo", () => {
  assertCitacao(
    {
      ...revistaCitacao,
      titulo: "A Ciência Moderna"
    },
    "(A Ciência [...], 2025)"
  );
});

test("revista com título iniciado por monossílabo", () => {
  assertCitacao(
    {
      ...revistaCitacao,
      titulo: "Nos Caminhos da História"
    },
    "(Nos Caminhos [...], 2025)"
  );
});

test("extrai o ano de uma data completa", () => {
  assertCitacao(
    {
      ...revistaCitacao,
      dataPublicacao: "15 mar. 2025"
    },
    "(Revista [...], 2025)"
  );
});

test("extrai o ano de um período de meses", () => {
  assertCitacao(
    {
      ...revistaCitacao,
      dataPublicacao: "jan./mar. 2025"
    },
    "(Revista [...], 2025)"
  );
});

const revistaColecao = {
  tipo: "revista",
  modalidade: "colecaoCompleta",
  titulo: "Revista de Tecnologia",
  localPublicacao: "Fortaleza",
  editora: "Editora Exemplo",
  anoInicio: "2010",
  encerrada: false
};

test("citação de coleção completa em circulação", () => {
  assertCitacao(
    revistaColecao,
    "(Revista [...], 2010-)"
  );
});

test("citação de coleção completa encerrada", () => {
  assertCitacao(
    {
      ...revistaColecao,
      encerrada: true,
      anoFim: "2024"
    },
    "(Revista [...], 2010-2024)"
  );
});

test("citação de parte de coleção", () => {
  assertCitacao(
    {
      ...revistaColecao,
      modalidade: "parteColecao",
      anoInicioConsultado: "2015",
      anoFimConsultado: "2020"
    },
    "(Revista [...], 2015-2020)"
  );
});

test("citação de parte de coleção de um único ano", () => {
  assertCitacao(
    {
      ...revistaColecao,
      modalidade: "parteColecao",
      anoInicioConsultado: "2015",
      anoFimConsultado: "2015"
    },
    "(Revista [...], 2015)"
  );
});

test("citação de parte de coleção encerrada", () => {
  assertCitacao(
    {
      ...revistaColecao,
      modalidade: "parteColecao",
      encerrada: true,
      anoFim: "2024",
      anoInicioConsultado: "2018",
      anoFimConsultado: "2022"
    },
    "(Revista [...], 2018-2022)"
  );
});