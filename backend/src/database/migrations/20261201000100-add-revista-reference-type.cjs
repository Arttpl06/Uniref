'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE referencias_bibliograficas
      MODIFY COLUMN tipo ENUM(
        'livro',
        'artigoPeriodico',
        'paginaWeb',
        'trabalhoAcademico',
        'revista'
      ) NOT NULL,
      MODIFY COLUMN autoria ENUM(
        'conhecida',
        'desconhecida',
        'naoAplicavel'
      ) NOT NULL
    `);
  },

  async down(queryInterface) {
    const [registros] = await queryInterface.sequelize.query(`
      SELECT id
      FROM referencias_bibliograficas
      WHERE tipo = 'revista'
         OR autoria = 'naoAplicavel'
      LIMIT 1
    `);

    if (registros.length > 0) {
      throw new Error(
        'Não é possível reverter a migration enquanto existirem referências incompatíveis com o enum anterior.'
      );
    }

    await queryInterface.sequelize.query(`
      ALTER TABLE referencias_bibliograficas
      MODIFY COLUMN tipo ENUM(
        'livro',
        'artigoPeriodico',
        'paginaWeb',
        'trabalhoAcademico'
      ) NOT NULL,
      MODIFY COLUMN autoria ENUM(
        'conhecida',
        'desconhecida'
      ) NOT NULL
    `);
  }
};