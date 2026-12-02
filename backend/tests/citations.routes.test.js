import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import citationsRoutes from "../src/modules/citations/routes.js";

const app = express();
app.use(express.json({ limit: "64kb" }));
app.use("/api/v1/citations", citationsRoutes);

const livroValido = {
  tipo: "livro",
  autoria: "conhecida",
  quantidadeAutores: 1,
  autores: [{ tipo: "pessoa", nome: "Ana Silva" }],
  titulo: "Introdução à pesquisa",
  localPublicacao: "Fortaleza",
  editora: "Editora Exemplo",
  anoPublicacao: "2025",
};

// teste 1
test("responde 200 com chamada parentética para documento válido", async () => {
  const response = await request(app)
    .post("/api/v1/citations/preview")
    .send({ fonte: { documento: livroValido } });

  assert.equal(response.status, 200);
  assert.equal(response.body.data.chamada.texto, "(Silva, 2025)");
  assert.equal(response.body.data.versaoNorma, "ABNT NBR 10520:2023");
});

// teste 2
test("responde 200 e abrevia conforme o campo abreviacao do documento", async () => {
  const response = await request(app)
    .post("/api/v1/citations/preview")
    .send({
      fonte: {
        documento: {
          ...livroValido,
          quantidadeAutores: 4,
          abreviacao: true,
          autores: [{ tipo: "pessoa", nome: "Maciel" }],
          anoPublicacao: "2019",
        },
      },
    });

  assert.equal(response.status, 200);
  assert.equal(response.body.data.chamada.texto, "(Maciel et al., 2019)");
});

// teste 3
test("responde 422 quando a fonte está ausente", async () => {
  const response = await request(app)
    .post("/api/v1/citations/preview")
    .send({});

  assert.equal(response.status, 422);
  assert.equal(response.body.error.code, "VALIDATION_ERROR");
  assert.ok(
    response.body.error.fields.some((field) => field.path === "fonte")
  );
});

// teste 4
test("responde 422 quando documento e referenciaId são enviados juntos", async () => {
  const response = await request(app)
    .post("/api/v1/citations/preview")
    .send({
      fonte: {
        documento: livroValido,
        referenciaId: "6f21cf49-b00a-438d-971d-1e9f6ba47b06",
      },
    });

  assert.equal(response.status, 422);
  assert.equal(response.body.error.code, "VALIDATION_ERROR");
});

// teste 5
test("responde 422 quando somente referenciaId é enviado (não suportado)", async () => {
  const response = await request(app)
    .post("/api/v1/citations/preview")
    .send({
      fonte: {
        referenciaId: "6f21cf49-b00a-438d-971d-1e9f6ba47b06",
      },
    });

  assert.equal(response.status, 422);
  assert.equal(response.body.error.code, "FONTE_NAO_SUPORTADA");
  assert.ok(
    response.body.error.fields.some((field) => field.path === "fonte")
  );
});

// teste 6
test("responde 422 quando o documento não passa no schema de referência", async () => {
  const response = await request(app)
    .post("/api/v1/citations/preview")
    .send({ fonte: { documento: { tipo: "livro", titulo: "Sem os demais campos" } } });

  assert.equal(response.status, 422);
  assert.equal(response.body.error.code, "VALIDATION_ERROR");
});

// teste 7
test("responde 200 com chamada da jurisprudência pela jurisdição", async () => {
  const response = await request(app)
    .post("/api/v1/citations/preview")
    .send({
      fonte: {
        documento: {
          tipo: "jurisprudencia",
          jurisdicao: "BRASIL",
          tribunal: "Supremo Tribunal Federal",
          tipoDocumento: "Recurso Extraordinário",
          numeroProcesso: "313060/SP",
          dataJulgamento: "julgado em 29 nov. 2005",
          dataPublicacao: { ano: "2006" },
        },
      },
    });

  assert.equal(response.status, 200);
  assert.equal(response.body.data.chamada.texto, "(Brasil, 2005)");
  assert.equal(response.body.data.versaoNorma, "ABNT NBR 10520:2023");
});

// teste 8
test("responde 422 quando o corpo tem campo extra (strict)", async () => {
  const response = await request(app)
    .post("/api/v1/citations/preview")
    .send({
      fonte: { documento: livroValido },
      campoInexistente: true,
    });

  assert.equal(response.status, 422);
  assert.equal(response.body.error.code, "VALIDATION_ERROR");
});


const revistaValida = {
  tipo: "revista",
  modalidade: "fasciculoCompleto",
  titulo: "Revista de Tecnologia",
  localPublicacao: "Fortaleza",
  editora: "Editora Exemplo",
  volume: "12",
  numero: "3",
  dataPublicacao: "mar. 2025",
};

test("responde 200 para citação de fascículo completo", async () => {
  const response = await request(app)
    .post("/api/v1/citations/preview")
    .send({
      fonte: {
        documento: revistaValida,
      },
    });

  assert.equal(response.status, 200);

  assert.equal(
    response.body.data.chamada.texto,
    "(Revista [...], 2025)"
  );

  assert.equal(
    response.body.data.versaoNorma,
    "ABNT NBR 10520:2023"
  );
});

test("responde 422 para revista com dados inválidos", async () => {
  const response = await request(app)
    .post("/api/v1/citations/preview")
    .send({
      fonte: {
        documento: {
          ...revistaValida,
          dataPublicacao: "",
        },
      },
    });

  assert.equal(response.status, 422);

  assert.equal(
    response.body.error.code,
    "VALIDATION_ERROR"
  );
});

const colecaoRevista = {
  tipo: "revista",
  modalidade: "colecaoCompleta",
  titulo: "Revista de Tecnologia",
  localPublicacao: "Fortaleza",
  editora: "Editora Exemplo",
  anoInicio: "2010",
  encerrada: false
};

const casosColecao = [
  {
    nome: "coleção em circulação",
    documento: colecaoRevista,
    esperado: "(Revista [...], 2010-)"
  },
  {
    nome: "coleção encerrada",
    documento: {
      ...colecaoRevista,
      encerrada: true,
      anoFim: "2024"
    },
    esperado: "(Revista [...], 2010-2024)"
  },
  {
    nome: "parte de coleção",
    documento: {
      ...colecaoRevista,
      modalidade: "parteColecao",
      anoInicioConsultado: "2015",
      anoFimConsultado: "2020"
    },
    esperado: "(Revista [...], 2015-2020)"
  },
  {
    nome: "parte de coleção de um único ano",
    documento: {
      ...colecaoRevista,
      modalidade: "parteColecao",
      anoInicioConsultado: "2015",
      anoFimConsultado: "2015"
    },
    esperado: "(Revista [...], 2015)"
  }
];

for (const caso of casosColecao) {
  test(`responde 200 para ${caso.nome}`, async () => {
    const response = await request(app)
      .post("/api/v1/citations/preview")
      .send({
        fonte: {
          documento: caso.documento
        }
      });

    assert.equal(response.status, 200);

    assert.equal(
      response.body.data.chamada.texto,
      caso.esperado
    );

    assert.equal(
      response.body.data.versaoNorma,
      "ABNT NBR 10520:2023"
    );
  });
}

test("rejeita coleção encerrada sem ano final", async () => {
  const response = await request(app)
    .post("/api/v1/citations/preview")
    .send({
      fonte: {
        documento: {
          ...colecaoRevista,
          encerrada: true
        }
      }
    });

  assert.equal(response.status, 422);
  assert.equal(
    response.body.error.code,
    "VALIDATION_ERROR"
  );
});

test("rejeita parte de coleção com período invertido", async () => {
  const response = await request(app)
    .post("/api/v1/citations/preview")
    .send({
      fonte: {
        documento: {
          ...colecaoRevista,
          modalidade: "parteColecao",
          anoInicioConsultado: "2020",
          anoFimConsultado: "2015"
        }
      }
    });

  assert.equal(response.status, 422);
  assert.equal(
    response.body.error.code,
    "VALIDATION_ERROR"
  );
});