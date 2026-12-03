'use strict';

const anteriores = "'livro','artigoPeriodico','paginaWeb','trabalhoAcademico','revista'";
function alterar(queryInterface, tipos) {
  return queryInterface.sequelize.query(
    'ALTER TABLE referencias_bibliograficas MODIFY COLUMN tipo ENUM(' + tipos + ') NOT NULL'
  );
}

module.exports = {
  up(queryInterface) {
    return alterar(queryInterface, anteriores + ",'jurisprudencia'");
  },
  async down(queryInterface) {
    const [rows] = await queryInterface.sequelize.query(
      "SELECT id FROM referencias_bibliograficas WHERE tipo = 'jurisprudencia' LIMIT 1"
    );
    if (rows.length) throw new Error('Existem referências de jurisprudência salvas.');
    await alterar(queryInterface, anteriores);
  }
};
