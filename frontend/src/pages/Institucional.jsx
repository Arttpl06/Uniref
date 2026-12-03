import { Link } from 'react-router-dom';
import styles from './biblioteca.module.css';

// Substitua os textos entre colchetes pelos dados oficiais da biblioteca.
const biblioteca = {
  nome: '[Nome da biblioteca]',
  apresentacao: '[Apresente aqui a biblioteca, o público que atende e seus serviços.]',
  orientacao: '[Informe como solicitar orientação bibliográfica.]',
  email: '[E-mail da biblioteca]',
  telefone: '[Telefone ou ramal]',
  local: '[Campus, bloco e sala]',
  horario: '[Dias e horários de atendimento]',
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
