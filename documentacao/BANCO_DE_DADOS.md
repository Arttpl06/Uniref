# Modelo de dados

## Estratégia

Usar MySQL com InnoDB, utf8mb4 e conexão configurada para UTC. Instantes de criação são UTC; datas bibliográficas sem horário são strings/DATE independentes de fuso. Não converter data de acesso em meia-noite UTC para depois exibir em outro fuso.

Separar usuário e referência; manter autores como itens próprios e ordenados, sem catálogo global de autores. Assim, editar “Ana Silva” em uma referência não muda outras. Campos específicos por tipo ficam em JSON validado pelo backend, com schemaVersion. Colunas de busca frequente ficam fora do JSON.

A identidade de acesso é gerenciada pelo Firebase Auth: a tabela users espelha a conta (firebaseUid, e-mail, name) e o id interno CHAR(36) é o vínculo usado pelas demais tabelas. O e-mail e o domínio são validados pelo backend no POST /auth/sync.

```mermaid
erDiagram
    USER ||--o{ REFERENCE : possui
    REFERENCE ||--o{ REFERENCE_AUTHOR : ordena
    USER {
        uuid id PK
        string firebaseUid UK
        string email UK
    }
    REFERENCIA {
        uuid id PK
        uuid usuarioId FK
        string tipo
        string titulo
        json metadata
        int version
    }
    AUTOR_REFERENCIA {
        uuid id PK
        uuid referenciaId FK
        int posicao
        string tipo
    }
```

## Dicionário

| Tabela | Campos e restrições |
|---|---|
| usuarios | id CHAR(36) PK; firebaseUid VARCHAR(128) UNIQUE NOT NULL; name VARCHAR(120) NOT NULL; email VARCHAR(254) UNIQUE NOT NULL, normalizado com trim e lowercase; createdAt/updatedAt DATETIME(3) |
| referencias_bibliograficas | id CHAR(36) PK; usuarioId CHAR(36) FK NOT NULL; tipo VARCHAR(32); titulo VARCHAR(1000); metadata JSON; autoria VARCHAR(20); quantidadeAutores INT NULL (quantidade declarada de autores); textoPuro TEXT; segmentos JSON; avisos JSON; versaoNorma VARCHAR(30); versaoFormatador VARCHAR(30); perfilInstitucional VARCHAR(40) NULL; schemaVersion INT; version INT padrão 1; idempotencyKey CHAR(36); requestHash CHAR(64); createdAt/updatedAt DATETIME(3) |
| autores_referencia | id CHAR(36) PK; referenciaId CHAR(36) FK NOT NULL; posicao INT NOT NULL; tipo VARCHAR(20); nome VARCHAR(300) NULL; nomeInstituicao VARCHAR(500) NULL; subordinacao VARCHAR(500) NULL |

Campos de referência são obrigatórios salvo indicação contrária. `perfilInstitucional = null` significa que só o perfil ABNT está sendo aplicado. Valores de tipo: livro, artigoPeriodico, paginaWeb, trabalhoAcademico. `autoria`: conhecida ou desconhecida. Validar enum tanto na aplicação quanto nas migrations com restrições compatíveis.

`metadata` guarda somente campos específicos: subtitulo, publicação, acesso, periódico, grau etc. Não duplicar título e autores no JSON. A saída da API reconstitui o objeto completo. `schemaVersion` controla o formato desses dados; `versaoFormatador` controla o algoritmo; `versaoNorma` identifica a norma. São conceitos diferentes.

## Integridade

- UNIQUE(usuarioId, idempotencyKey) evita duplicação de um salvamento repetido. A chave se mantém durante novas tentativas da mesma ação; um novo salvamento usa outra chave. requestHash identifica o conteúdo original: mesma chave com conteúdo diferente retorna 409.
- UNIQUE(referenciaId, posicao) preserva posições sem repetição. Exigir posições contíguas no service.
- Autor pessoal exige `nome` (nome completo; o motor extrai o sobrenome); institucional exige `nomeInstituicao`, com `subordinacao` opcional. Atributos incompatíveis ficam nulos. Autoria desconhecida exige zero autores. `referencias_bibliograficas` guarda `quantidadeAutores` para reconstruir a lista e a abreviação com "et al.".
- FK referência → usuário com ON DELETE CASCADE; FK autor → referência com ON DELETE CASCADE. Exclusão de conta não faz parte da interface inicial, mas deve existir procedimento operacional documentado antes do uso público.
- Índice (usuarioId, createdAt, id) para histórico; (usuarioId, tipo, createdAt) para filtro. Busca inicial por título pode usar LIKE parametrizado; avaliar índice textual só com volume real.
- Listagem ordenada por createdAt DESC e id DESC para desempate. page começa em 1; pageSize padrão 20, máximo 100.
-Referências do tipo revista possuem autoria naoAplicavel, quantidadeAutores nula e nenhumregistro associado na tabela autores_referencia.

## Transações e concorrência

Salvar referência e autores na mesma transação. A prévia não abre transação e não grava no banco.

Editar com `UPDATE ... WHERE id = ? AND usuarioId = ? AND version = ?`, incrementando version. Se nenhuma linha mudar, verificar a existência no escopo do usuário para diferenciar 404 de 409. Atualização dos autores e resultado participa da mesma transação. Não permitir atualização parcial em que texto corresponda a dados antigos.

Na repetição de POST, consultar o registro pela chave do usuário antes de reformatar: uma atualização do motor não deve mudar o retorno de uma operação já concluída. Se houver corrida de inserção, tratar a restrição UNIQUE e retornar o registro existente com conteúdo equivalente.

## ORM e migrations

Model descreve a tabela para o código; migration registra como criá-la ou alterá-la. Mudança em model não é migration automática. Usar arquivos numerados e versionados, revisar SQL e testar upgrade/rollback em banco de desenvolvimento.

Ordem inicial: users; bibliography_references; reference_authors e seus índices. Não usar `sync({ force: true })` ou `sync({ alter: true })` em dados reais.

Se o backend usar ES Modules, manter arquivos do sequelize-cli em um escopo CommonJS explícito (package.json local com type commonjs) ou escolher uma configuração documentada compatível. Evitar misturar require e import no mesmo escopo sem decisão.

## Exemplo de metadata de livro

```json
{
  "subtitulo": null,
  "edicao": "2",
  "localPublicacao": "Fortaleza",
  "editora": "Editora Exemplo",
  "anoPublicacao": "2025",
  "online": false
}
```

Os dados são fictícios. Campos bibliográficos como ano aproximado precisam de representação explícita; não colocar tudo em um INTEGER year nem usar ano atual como preenchimento automático.

## Citações na entrega final

Não criar tabela de citações neste escopo. Trecho, modalidade, localizador e posição são opções transitórias do gerador. Fontes salvas fornecem autores e data para gerar quantas citações forem necessárias; cada resultado informa sua própria norma e versão de motor, independentemente da norma da referência.

Histórico continua sendo histórico de referências salvas. A interface deve explicar que a citação gerada não é persistida. Um futuro histórico de citações exigiria requisito específico, FK para a fonte e política para preservar a versão de metadados usada; não faz parte desta proposta.
