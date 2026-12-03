import { useState } from 'react';
import { Link } from 'react-router-dom';
import styles from './inicioPage.module.css';

const categorias = [
  { nome: 'Monografia no Todo', obra: 'Livros', rota: '/Livros' },
  { nome: 'Periódico no Todo', obra: 'Revistas', rota: '/Revistas' },
  { nome: 'Artigo de periódico', obra: 'Artigos', rota: '/Artigos' },
  { nome: 'Dicionário', obra: 'Dicionário completo', rota: '/Dicionários' },
  { nome: 'Trabalho acadêmico', obra: 'Teses, dissertações, monografias e TCCs', rota: "/Teses, Dissertações e TCC's" },
  { nome: 'Documento Jurídico', obra: 'Jurisprudência', rota: '/Jurisprudencia' },
];

export default function InicioPage() {
  const [aberta, setAberta] = useState(null);

  return <main className={styles.conteudo}>
    <h1>Menu de Referências ABNT</h1>
    <nav aria-label="Tipos de referência" className={styles.menuPrincipal}>
      {categorias.map(categoria => {
        const ativa = aberta === categoria;
        return <div key={categoria.rota} className={styles.categoria}>
          <button className={styles.itemMenu} aria-expanded={ativa}
            onClick={() => setAberta(ativa ? null : categoria)}>
            {categoria.nome}<span aria-hidden="true">{ativa ? '⌄' : '›'}</span>
          </button>
          {ativa && <Link className={styles.submenu} to={categoria.rota}>{categoria.obra}</Link>}
        </div>;
      })}
    </nav>
  </main>;
}
