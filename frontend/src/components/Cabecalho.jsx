import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import logo from '../assets/logoUniforBranca.png';
import styles from '../pages/fundoSite.module.css';

function Barra() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { search } = useLocation();
  const [aberto, setAberto] = useState(false);
  const [termo, setTermo] = useState(new URLSearchParams(search).get('q') || '');
  function pesquisar(event) {
    event.preventDefault();
    setAberto(false);
    navigate('/Referencias?' + new URLSearchParams({ q: termo.trim() }));
  }
  return <header className={styles.cabecalho}>
    <Link to="/InicioPage" aria-label="UniRef — início"><img className={styles.logo} src={logo} alt="" /></Link>
    <nav className={styles.navegacao} aria-label="Navegação principal">
      {Object.entries({ InicioPage: 'Início', Ajuda: 'Ajuda', Sobre: 'Sobre', Contato: 'Contato' }).map(([rota, nome]) =>
        <NavLink key={rota} to={'/' + rota} className={({ isActive }) => isActive ? styles.ativo : undefined}>{nome}</NavLink>)}
    </nav>
    <form role="search" className={styles.pesquisa} onSubmit={pesquisar}>
      <input type="search" aria-label="Pesquisar referências por título" placeholder="Pesquisar referências" maxLength={1000} value={termo} onChange={e => setTermo(e.target.value)} />
      <button aria-label="Pesquisar"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></svg></button>
    </form>
    <div className={styles.perfilContainer} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setAberto(false); }}
      onKeyDown={e => { if (e.key === 'Escape') { setAberto(false); e.currentTarget.querySelector('button').focus(); } }}>
      <button className={styles.perfilBotao} aria-label="Menu do perfil" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        <span className={styles.avatar}>{(user.displayName || user.email || '').slice(0,1).toLocaleUpperCase('pt-BR')}</span>
        <span className={styles.setaPerfil} aria-hidden="true">⌄</span>
      </button>
      {aberto && <div className={styles.menuPerfil}>
        <div className={styles.usuario}><span>Você acessou como</span><strong>{user.displayName || user.email}</strong></div>
        <Link to="/Referencias">Gerenciar referências</Link>
        <Link to="/Perfil">Atualizar perfil</Link>
        <div className={styles.areaSair}><button onClick={logout}>Sair</button></div>
      </div>}
    </div>
  </header>;
}

export default function Cabecalho() {
  const location = useLocation();
  return <div className={styles.pagina}><Barra key={location.key} /><Outlet /></div>;
}
