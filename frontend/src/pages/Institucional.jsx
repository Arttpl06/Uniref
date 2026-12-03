import { Link } from 'react-router-dom';
import styles from './biblioteca.module.css';


const biblioteca = {
  nome: 'Biblioteca da Universidade de Fortaleza:',
  apresentacao: 'A Biblioteca Central da Unifor é um ecossistema acadêmico estratégico que integra acervo físico, bases digitais e capacitações especializadas em apoio ao ensino, à pesquisa e à extensão. Com mais de 5 mil m² de infraestrutura moderna, oferece cabines individuais, salas para trabalhos em grupo e um acervo com mais de 140 mil títulos e cerca de 271 mil documentos impressos e digitais.Com suporte especializado em bases de dados internacionais e metodologias científicas, a Biblioteca é a parceira fundamental para a construção de trajetórias acadêmicas brilhantes e produções científicas de relevância global.',
  orientacao: 'A orientação oficial da Biblioteca Central da Unifor é ligar pro número (85) 3477-3257 (de segunda a sexta, das 7h às 20h55) ou procurar o balcão de atendimento presencial na Praça Central, além de direcionar sua dúvida ao setor específico conforme a sua necessidade',
  email: 'bib@unifor.br',
  telefone: ' (85) 3477-3257',
  local: 'Av. Washington Soares 1321 na Universidade de Fortaleza na Praça Central do campus, bem ao lado do Centro de Convivência e da Reitoria. ',
  horario: 'Funciona de segunda a sexta-feira, das 7h às 21h55, e aos sábados, das 8h às 14h10 (com a sala de estudo coletivo funcionando até às 16h25).',
};

export default function Institucional({ pagina }) {
  return <main className={styles.painel}>
    <h1>{pagina}</h1>
    {pagina === 'Ajuda' && <>
      <h2>Como criar uma referência?</h2>
      <p>No <Link to="/InicioPage">menu de referências</Link>, escolha o tipo de obra, preencha os dados da fonte e gere a prévia. Confira o resultado e selecione <strong>Salvar referência</strong> para guardá-lo na sua conta.</p>
      <h2>Onde encontro minhas referências?</h2>
      <p>Abra <Link to="/Referencias">Gerenciar referências</Link> no menu do perfil. Você pode buscar pelo título, editar os dados da obra ou excluir uma referência.</p>
      <h2>Orientação da biblioteca</h2><p>{biblioteca.orientacao}</p>
    </>}
    {pagina === 'Sobre' && <><h2>UniRef</h2><p>O UniRef ajuda a elaborar referências e citações para trabalhos acadêmicos e a guardar as referências usadas em cada pesquisa.</p><h2>{biblioteca.nome}</h2><p>{biblioteca.apresentacao}</p></>}
    {pagina === 'Contato' && <><h2>Atendimento da biblioteca</h2><dl>
      {Object.entries({ 'E-mail': biblioteca.email, Telefone: biblioteca.telefone, Local: biblioteca.local, Horário: biblioteca.horario }).map(([nome, valor]) => <div key={nome}><dt>{nome}</dt><dd>{valor}</dd></div>)}
    </dl></>}
  </main>;
}
