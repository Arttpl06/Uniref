import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';

import { randomUUID } from 'node:crypto';

process.env.ALLOWED_EMAIL_DOMAINS = '@edu.unifor.br,@unifor.br';

const registros = new Map();
const usuarios = { a: randomUUID(), b: randomUUID() };

const verifyIdToken = jest.fn(async token => {
  if (!usuarios[token] && token !== 'externo') {
    throw new Error('Token inválido');
  }

  return {
    uid: token,
    email: token === 'externo'
      ? 'teste@example.com'
      : `${token}@edu.unifor.br`,
    email_verified: true
  };
});

jest.unstable_mockModule('../src/config/firebase.js', () => ({
  firebaseAuth: { verifyIdToken }
}));

jest.unstable_mockModule('../src/modules/users/users.repository.js', () => ({
  findByFirebaseUid: async uid => usuarios[uid]
    ? { id: usuarios[uid] }
    : null,

  createUser: jest.fn(),
  updateUser: jest.fn()
}));

const dono = (uid, id) => {
  const ref = registros.get(id);
  return ref?.usuarioId === uid ? ref : null;
};

const repository = {
  findByIdempotencyKey: jest.fn(async (uid, key) =>
    [...registros.values()].find(
      r => r.usuarioId === uid && r.idempotencyKey === key
    ) ?? null
  ),

  createReferenceWithAuthors: jest.fn(async (dados, autores) => {
    const ref = {
      ...dados,
      id: randomUUID(),
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      autores: autores.map((a, i) => ({
        ...a,
        posicao: i + 1
      }))
    };

    registros.set(ref.id, ref);

    return ref;
  }),

  listReferences: jest.fn(async (uid, { type, q, offset, limit }) => {
    const rows = [...registros.values()].filter(
      r => r.usuarioId === uid &&
        (!type || r.tipo === type) &&
        (!q || r.titulo.includes(q))
    );

    return {
      rows: rows.slice(offset, offset + limit),
      count: rows.length
    };
  }),

  findReferenceById: jest.fn(async (uid, id) => dono(uid, id)),

  updateReferenceWithAuthors: jest.fn(
    async (uid, id, version, dados, autores) => {
      const ref = dono(uid, id);

      if (!ref) return { status: 404 };

      if (ref.version !== version) {
        return { status: 409 };
      }

      Object.assign(ref, dados, {
        version: version + 1,
        autores: autores.map((a, i) => ({
          ...a,
          posicao: i + 1
        }))
      });

      return { status: 200, ref };
    }
  ),

  deleteReference: jest.fn(async (uid, id) =>
    dono(uid, id) && registros.delete(id) ? 1 : 0
  )
};

jest.unstable_mockModule(
  '../src/modules/references/references.repository.js',
  () => repository
);

const { default: referencesRoutes } = await import(
  '../src/modules/references/routes.js'
);

beforeEach(() => {
  registros.clear();
  jest.clearAllMocks();
});

// Criar uma aplicação Express somente para os testes
const app = express();

app.use(express.json());
app.use('/api/v1/references', referencesRoutes);

// Dados de um livro válido
const livroValido = {
  tipo: 'livro',
  autoria: 'conhecida',
  quantidadeAutores: 2,
  responsabilidade: 'Autor da Obra',
  abreviacao: false,
  autores: [
    { tipo: 'pessoa', nome: 'Ana Silva' },
    { tipo: 'pessoa', nome: 'Bruno Costa' }
  ],
  titulo: 'Introdução à pesquisa',
  subtitulo: null,
  outraResponsabilidade: null,
  serie: null,
  edicao: '2',
  localPublicacao: 'Fortaleza',
  editora: 'Editora Exemplo',
  anoPublicacao: '2025',
  notas: null,
  online: false,
  url: null,
  dataAcesso: null
};

describe('POST /api/v1/references/preview', () => {

  test('retorna 200 para um livro válido', async () => {
    const resposta = await request(app)
      .post('/api/v1/references/preview')
      .send(livroValido);

    expect(resposta.status).toBe(200);

    expect(resposta.body.data.textoPuro)
      .toContain('SILVA, Ana; COSTA, Bruno.');

    expect(resposta.body.data.segmentos)
      .toBeInstanceOf(Array);
  });

  test('retorna 422 quando o título não é informado', async () => {
    const { titulo, ...livroSemTitulo } = livroValido;

    const resposta = await request(app)
      .post('/api/v1/references/preview')
      .send(livroSemTitulo);

    expect(resposta.status).toBe(422);

    expect(resposta.body.error.code)
      .toBe('VALIDATION_ERROR');

    expect(resposta.body.error.fields)
      .toEqual(
        expect.arrayContaining([
          expect.objectContaining({ path: 'titulo' })
        ])
      );
  });

  test('retorna 422 para um tipo não suportado', async () => {
    const resposta = await request(app)
      .post('/api/v1/references/preview')
      .send({ ...livroValido, tipo: 'artigo' });

    expect(resposta.status).toBe(422);

    expect(resposta.body.error.code)
      .toBe('VALIDATION_ERROR');
  });

});

const jurisprudenciaValida = {
  tipo: 'jurisprudencia',
  jurisdicao: 'BRASIL',
  tribunal: 'Supremo Tribunal Federal',
  orgaoJulgador: '2. Turma',
  tipoDocumento: 'Recurso Extraordinário',
  numeroProcesso: '313060/SP',
  ementa: { inclusao: 'nao', texto: null },
  dataJulgamento: 'julgado em 29 nov. 2005',
  tituloPublicacao: 'Lex',
  subtituloPublicacao: 'jurisprudência do Supremo Tribunal Federal',
  localPublicacao: 'São Paulo',
  volumeAno: '28',
  numeroPublicacao: '327',
  paginaInicial: '226',
  paginaFinal: '230',
  dataPublicacao: { ano: '2006' }
};

describe('POST /api/v1/references/preview - jurisprudência', () => {

  test('retorna 200 para uma jurisprudência válida', async () => {
    const resposta = await request(app)
      .post('/api/v1/references/preview')
      .send(jurisprudenciaValida);

    expect(resposta.status).toBe(200);
    expect(resposta.body.data.textoPuro)
      .toContain('Recurso Extraordinário 313060/SP.');
    expect(resposta.body.data.textoPuro)
      .toContain('v. 28, n. 327, p. 226-230, 2006.');
  });

  test('retorna 422 quando o tribunal não é informado', async () => {
    const { tribunal, ...semTribunal } = jurisprudenciaValida;

    const resposta = await request(app)
      .post('/api/v1/references/preview')
      .send(semTribunal);

    expect(resposta.status).toBe(422);
    expect(resposta.body.error.code).toBe('VALIDATION_ERROR');
    expect(resposta.body.error.fields)
      .toEqual(expect.arrayContaining([
        expect.objectContaining({ path: 'tribunal' })
      ]));
  });

  test('retorna 422 para data de publicação incoerente', async () => {
    const resposta = await request(app)
      .post('/api/v1/references/preview')
      .send({
        ...jurisprudenciaValida,
        dataPublicacao: { dia: '14', ano: '2007' }
      });

    expect(resposta.status).toBe(422);
    expect(resposta.body.error.fields)
      .toEqual(expect.arrayContaining([
        expect.objectContaining({ path: 'dataPublicacao.mes' })
      ]));
  });

});

const base = '/api/v1/references';

const auth = (method, path = '', token = 'a') =>
  request(app)[method](base + path)
    .set('Authorization', `Bearer ${token}`);

const salvar = (
  key = randomUUID(),
  documento = livroValido,
  token = 'a'
) =>
  auth('post', '', token)
    .set('Idempotency-Key', key)
    .send(documento);

describe('CRUD de referências (repository e Firebase simulados)', () => {

  test('prévia não grava nem autentica', async () => {
    expect(
      (await request(app)
        .post(base + '/preview')
        .send(livroValido)).status
    ).toBe(200);

    expect(repository.createReferenceWithAuthors)
      .not.toHaveBeenCalled();

    expect(verifyIdToken).not.toHaveBeenCalled();
  });

  test('protege todas as rotas e bloqueia domínio externo', async () => {
    const id = '/' + randomUUID();

    for (const [method, path] of [
      ['post', ''],
      ['get', ''],
      ['get', id],
      ['put', id],
      ['delete', id]
    ]) {
      expect(
        (await request(app)[method](base + path)).status
      ).toBe(401);
    }

    expect(
      (await auth('get', '', 'externo')).status
    ).toBe(403);

    expect(
      (await auth('get', '', 'invalido')).status
    ).toBe(401);
  });

  test('salva, repete chave sem duplicar e rejeita conteúdo diferente', async () => {
    const key = randomUUID();

    const primeira = await salvar(key);

    expect(primeira.status).toBe(201);

    expect(primeira.body.data.version).toBe(1);

    expect(primeira.body.data)
      .not.toHaveProperty('requestHash');

    expect(primeira.body.data)
      .not.toHaveProperty('usuarioId');

    const segunda = await salvar(key);

    expect(segunda.status).toBe(200);

    expect(segunda.body.data)
      .toEqual(primeira.body.data);

    expect(
      (await salvar(key, {
        ...livroValido,
        titulo: 'Outro'
      })).status
    ).toBe(409);

    expect(repository.createReferenceWithAuthors)
      .toHaveBeenCalledTimes(1);

    expect(
      (await salvar(key, livroValido, 'b')).status
    ).toBe(201);

    const ref = [...registros.values()][0];

    expect(ref.metadata).not.toHaveProperty('titulo');

    expect(ref.metadata).not.toHaveProperty('autores');
  });

  test('valida header, corpo e filtros', async () => {
    expect(
      (await salvar('invalido')).status
    ).toBe(422);

    expect(
      (await salvar(randomUUID(), {
        ...livroValido,
        userId: usuarios.b
      })).status
    ).toBe(422);

    expect(
      (await salvar(randomUUID(), {
        ...livroValido,
        textoPuro: 'forjado'
      })).status
    ).toBe(422);

    for (const q of [
      '?page=0',
      '?pageSize=101',
      '?type=outro',
      '?userId=x',
      '?page=1&page=2'
    ]) {
      expect(
        (await auth('get', q)).status
      ).toBe(422);
    }
  });

  test('lista apenas próprias, busca por título, consulta dados originais', async () => {
    const { body } = await salvar();

    await salvar(randomUUID(), {
      ...livroValido,
      titulo: 'Outro'
    }, 'b');

    const r = await auth(
      'get',
      '?page=1&pageSize=20&type=livro&q=pesquisa'
    );

    expect(r.status).toBe(200);

    expect(r.body.pagination).toEqual({
      page: 1,
      pageSize: 20,
      total: 1
    });

    expect(r.body.data[0].id)
      .toBe(body.data.id);

    expect(
      (await auth('get')).body.pagination.total
    ).toBe(1);

    const detalhe = await auth(
      'get',
      '/' + body.data.id
    );

    expect(detalhe.body.data.documento.autores)
      .toEqual(livroValido.autores);

    expect(detalhe.body.data.documento.titulo)
      .toBe(livroValido.titulo);
  });

  test('edita com version, rejeita edição concorrente e isola o proprietário', async () => {
    const { body } = await salvar();

    const path = '/' + body.data.id;

    const novos = {
      ...livroValido,
      titulo: 'Título atualizado',
      version: 1
    };

    expect(
      (await auth('get', path, 'b')).status
    ).toBe(404);

    expect(
      (await auth('put', path, 'b').send(novos)).status
    ).toBe(404);

    expect(
      (await auth('delete', path, 'b')).status
    ).toBe(404);

    expect(
      (await auth('put', path).send(livroValido)).status
    ).toBe(422);

    const editada = await auth('put', path)
      .send(novos);

    expect(editada.status).toBe(200);

    expect(editada.body.data.version).toBe(2);

    expect(editada.body.data.textoPuro)
      .toContain('Título atualizado');

    expect(
      (await auth('put', path).send(novos)).status
    ).toBe(409);

    const excluida = await auth('delete', path);

    expect(excluida.status).toBe(204);

    expect(excluida.text).toBe('');

    expect(
      (await auth('get', path)).status
    ).toBe(404);
  });

});

const revistaBase = {
  tipo: 'revista',
  titulo: 'Revista de Tecnologia',
  localPublicacao: 'Fortaleza',
  editora: 'Editora Exemplo'
};

const colecaoCompleta = {
  ...revistaBase,
  modalidade: 'colecaoCompleta',
  anoInicio: '2010',
  encerrada: false
};

const parteColecao = {
  ...revistaBase,
  modalidade: 'parteColecao',
  anoInicio: '2010',
  encerrada: false,
  anoInicioConsultado: '2015',
  anoFimConsultado: '2020'
};

const fasciculoCompleto = {
  ...revistaBase,
  modalidade: 'fasciculoCompleto',
  volume: '12',
  numero: '3',
  dataPublicacao: 'mar. 2025'
};

const revistas = [
  colecaoCompleta,
  parteColecao,
  fasciculoCompleto
];

describe('CRUD de revistas', () => {

  test.each(revistas)(
    'gera prévia de $modalidade',
    async (revista) => {
      const resposta = await request(app)
        .post(base + '/preview')
        .send(revista);

      expect(resposta.status).toBe(200);

      expect(resposta.body.data.textoPuro)
        .toContain('REVISTA DE TECNOLOGIA');

      expect(repository.createReferenceWithAuthors)
        .not.toHaveBeenCalled();

      expect(verifyIdToken)
        .not.toHaveBeenCalled();
    }
  );

  test.each(revistas)(
    'realiza o CRUD de $modalidade',
    async (revista) => {

      // Salvar
      const criada = await salvar(randomUUID(), revista);

      expect(criada.status).toBe(201);
      expect(criada.body.data.tipo).toBe('revista');
      expect(criada.body.data.version).toBe(1);

      const id = criada.body.data.id;
      const path = '/' + id;

      // Verificar a persistência
      const registro = registros.get(id);

      expect(registro.autoria).toBe('naoAplicavel');
      expect(registro.quantidadeAutores).toBeNull();
      expect(registro.autores).toEqual([]);

      // Consultar
      const consulta = await auth('get', path);

      expect(consulta.status).toBe(200);

      const documento = consulta.body.data.documento;

      expect(documento.modalidade)
        .toBe(revista.modalidade);

      expect(documento).not.toHaveProperty('autoria');
      expect(documento).not.toHaveProperty('autores');
      expect(documento).not.toHaveProperty('quantidadeAutores');

      // Editar
      const editada = await auth('put', path).send({
        ...documento,
        titulo: 'Revista Atualizada',
        version: 1
      });

      expect(editada.status).toBe(200);
      expect(editada.body.data.version).toBe(2);

      expect(editada.body.data.textoPuro)
        .toContain('REVISTA ATUALIZADA');

      // Conflito de versão
      const conflito = await auth('put', path).send({
        ...documento,
        version: 1
      });

      expect(conflito.status).toBe(409);

      // Excluir
      const excluida = await auth('delete', path);

      expect(excluida.status).toBe(204);

      // Confirmar exclusão
      expect(
        (await auth('get', path)).status
      ).toBe(404);
    }
  );

  test('filtra revistas sem retornar livros', async () => {
    await salvar(randomUUID(), livroValido);

    for (const revista of revistas) {
      expect(
        (await salvar(randomUUID(), revista)).status
      ).toBe(201);
    }

    const resposta = await auth(
      'get',
      '?type=revista'
    );

    expect(resposta.status).toBe(200);

    expect(resposta.body.pagination.total).toBe(3);

    expect(
      resposta.body.data.every(
        referencia => referencia.tipo === 'revista'
      )
    ).toBe(true);
  });

  test('respeita o isolamento entre usuários', async () => {
    const criada = await salvar(
      randomUUID(),
      colecaoCompleta
    );

    expect(criada.status).toBe(201);

    const path = '/' + criada.body.data.id;

    expect(
      (await auth('get', path, 'b')).status
    ).toBe(404);

    expect(
      (await auth('put', path, 'b').send({
        ...colecaoCompleta,
        version: 1
      })).status
    ).toBe(404);

    expect(
      (await auth('delete', path, 'b')).status
    ).toBe(404);
  });

  test('respeita a idempotência das revistas', async () => {
    const chave = randomUUID();

    const primeira = await salvar(
      chave,
      colecaoCompleta
    );

    expect(primeira.status).toBe(201);

    const segunda = await salvar(
      chave,
      colecaoCompleta
    );

    expect(segunda.status).toBe(200);

    expect(segunda.body.data)
      .toEqual(primeira.body.data);

    const conflito = await salvar(chave, {
      ...colecaoCompleta,
      titulo: 'Outra Revista'
    });

    expect(conflito.status).toBe(409);

    expect(repository.createReferenceWithAuthors)
      .toHaveBeenCalledTimes(1);
  });

  test('rejeita campos de autoria enviados pelo cliente', async () => {
    const resposta = await salvar(randomUUID(), {
      ...colecaoCompleta,
      autoria: 'naoAplicavel',
      autores: []
    });

    expect(resposta.status).toBe(422);

    expect(repository.createReferenceWithAuthors)
      .not.toHaveBeenCalled();
  });

});
test('salva, consulta, filtra e edita jurisprudência sem incluir o título de listagem no documento', async () => {
  const criada = await salvar(randomUUID(), jurisprudenciaValida);
  expect(criada.status).toBe(201);
  const { id, titulo } = criada.body.data;
  expect(titulo).toContain(jurisprudenciaValida.numeroProcesso);
  const lista = await auth('get', '?type=jurisprudencia');
  expect(lista.body.data.map(item => item.id)).toEqual([id]);
  const consulta = await auth('get', '/' + id);
  const documento = consulta.body.data.documento;
  expect(documento).not.toHaveProperty('titulo');
  expect(documento).toMatchObject(jurisprudenciaValida);
  const alterada = await auth('put', '/' + id).send({ ...documento, numeroProcesso: '456', version: 1 });
  expect(alterada.status).toBe(200);
  expect(alterada.body.data.titulo).toContain('456');
});

const autor = { autoria: 'conhecida', quantidadeAutores: 1, autores: [{ tipo: 'pessoa', nome: 'Ana Silva' }],
  titulo: 'Pesquisa regional', localPublicacao: 'Fortaleza' };
const artigo = { ...autor, tipo: 'artigoPeriodico', tituloPeriodico: 'Revista de Estudos',
  elocalizacao: 'e2501', anoPublicacao: '2025', volume: '4' };
const trabalho = { ...autor, tipo: 'trabalhoAcademico', natureza: 'Tese', grau: 'Doutorado', curso: 'Educação',
  instituicao: 'Universidade Exemplo', anoDeposito: '2025', dataDefesa: '2024' };
const dicionario = { tipo: 'dicionario', autoria: 'desconhecida', titulo: 'Dicionário regional',
  localPublicacao: 'Fortaleza', editora: 'Editora Exemplo', anoPublicacao: '2025' };

const { gerarPreviaCitacao } = await import('../src/modules/citations/citations.service.js');
test.each([
  [artigo, 'SILVA, Ana. Pesquisa regional. Revista de Estudos, Fortaleza, v. 4, e2501, 2025.', '(Silva, 2025)', ['Revista de Estudos']],
  [trabalho, 'SILVA, Ana. Pesquisa regional. 2025. Tese (Doutorado em Educação) – Universidade Exemplo, Fortaleza, 2024.', '(Silva, 2025)', ['Pesquisa regional']],
  [dicionario, 'DICIONÁRIO regional. Fortaleza: Editora Exemplo, 2025.', '(Dicionário [...], 2025)', []],
])('gera, salva, filtra, recupera e edita %j', async (doc, texto, chamada, negrito) => {
  const salvo = await salvar(randomUUID(), doc).expect(201);
  expect(salvo.body.data.textoPuro).toBe(texto);
  expect(salvo.body.data.segmentos.filter(s => s.destaque === 'negrito').map(s => s.texto)).toEqual(negrito);
  const id = salvo.body.data.id;
  const lista = await auth('get', '?type=' + doc.tipo).expect(200);
  expect(lista.body.data.map(r => r.id)).toEqual([id]);
  const detalhe = await auth('get', '/' + id).expect(200);
  expect(detalhe.body.data.documento).toMatchObject(doc);
  expect(gerarPreviaCitacao({ fonte: { documento: doc } }).chamada.texto).toBe(chamada);
  const edicao = await auth('put', '/' + id).send({ ...doc, notas: 'Segunda consulta.', version: 1 }).expect(200);
  expect(edicao.body.data.textoPuro).toBe(texto + ' Segunda consulta.');
});

test.each([
  { ...artigo, elocalizacao: '' }, { ...artigo, online: true }, { ...trabalho, anoDeposito: '' },
  { ...trabalho, dataDefesa: '' }, { ...dicionario, autores: autor.autores },
])('rejeita entrada incompleta para $tipo', async documento => {
  await request(app).post(base + '/preview').send(documento).expect(422);
});

test('artigo online sem páginas preserva período, DOI e data de acesso', async () => {
  const documento = { ...artigo, elocalizacao: '', online: true, periodo: 'jan./mar.', doi: '10.1234/exemplo',
    url: 'https://example.org/artigo', dataAcesso: '2025-06-12' };
  const previa = await request(app).post(base + '/preview').send(documento).expect(200);
  expect(previa.body.data.textoPuro).toBe('SILVA, Ana. Pesquisa regional. Revista de Estudos, Fortaleza, v. 4, jan./mar. 2025. DOI: 10.1234/exemplo. Disponível em: https://example.org/artigo. Acesso em: 12 jun. 2025.');
});
