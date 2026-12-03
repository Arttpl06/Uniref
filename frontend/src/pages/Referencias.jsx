import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../services/api.js';
import FormularioObra from './FormularioObra.jsx';
import styles from './biblioteca.module.css';

const tipos = { livro: 'Livro', revista: 'Revista', jurisprudencia: 'Jurisprudência' };
const tamanho = 10;

export default function Referencias() {
  const [params, setParams] = useSearchParams();
  const local = useLocation();
  const busca = params.get('q') || '';
  const tipo = params.get('type') || '';
  const pagina = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const [texto, setTexto] = useState(busca);
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState(local.state?.mensagem || '');
  const [editar, setEditar] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [revisao, setRevisao] = useState(0);
  useEffect(() => { setTexto(busca); }, [busca]);
  useEffect(() => {
    let atual = true;
    setLista(null);
    setErro('');
    setEditar(null);
    const consulta = new URLSearchParams({ page: pagina, pageSize: tamanho });
    if (tipo) consulta.set('type', tipo);
    if (busca) consulta.set('q', busca);
    apiFetch('/references?' + consulta).then(res => {
      if (atual) setLista(res);
    }).catch(error => { if (atual) setErro(error.message); });
    return () => { atual = false; };
  }, [busca, tipo, pagina, revisao, local.key]);
  function filtrar(q, filtro, page = 1) {
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (filtro) p.set('type', filtro);
    if (page > 1) p.set('page', page);
    setMensagem('');
    setParams(p);
  }
  async function abrir(id) {
    setErro('');
    setOcupado(true);
    try { setEditar((await apiFetch('/references/' + id)).data); }
    catch (error) { setErro(error.message); }
    finally { setOcupado(false); }
  }
  async function excluir(ref) {
    if (!window.confirm('Excluir a referência “' + ref.titulo + '”?')) return;
    setOcupado(true);
    setErro('');
    try {
      await apiFetch('/references/' + ref.id, { method: 'DELETE' });
      if (pagina > 1 && lista.data.length === 1) filtrar(busca, tipo, pagina - 1);
      else setRevisao(r => r + 1);
      setMensagem('Referência excluída.');
    } catch (error) { setErro(error.message); }
    finally { setOcupado(false); }
  }
  if (editar) return <FormularioObra tipo={editar.tipo} registro={editar} cancelar={() => setEditar(null)}
    aoSalvar={() => { setEditar(null); setMensagem('Alterações salvas.'); setRevisao(r => r + 1); }} />;
  return <main className={styles.painel}><h1>Gerenciar referências</h1>
    <form onSubmit={e => { e.preventDefault(); filtrar(texto.trim(),tipo); }}>
      <label>Buscar por título<input type="search" maxLength={1000} value={texto} onChange={e => setTexto(e.target.value)} /></label>
      <label>Tipo de obra<select value={tipo} onChange={e => filtrar(texto.trim(),e.target.value)}>
        <option value="">Todos os tipos</option>{Object.entries(tipos).map(([v,n]) => <option key={v} value={v}>{n}</option>)}
      </select></label><button>Buscar</button>
    </form>
    {mensagem && <p role="status">{mensagem}</p>}
    {erro && <p role="alert">{erro} <button onClick={() => setRevisao(r => r + 1)}>Tentar novamente</button></p>}
    {!lista && !erro && <p role="status">Carregando referências…</p>}
    {lista && <>
      {lista.data.length === 0 && <p>{busca || tipo ? 'Nenhuma referência corresponde à busca.' : 'Você ainda não tem referências nesta página.'} <Link to="/InicioPage">Criar uma referência</Link></p>}
      {lista.data.map(ref => <article key={ref.id}>
        <small>{tipos[ref.tipo] || ref.tipo}</small><h2>{ref.titulo}</h2><p>{ref.textoPuro}</p>
        <small>{ref.versaoNorma} · Motor {ref.versaoFormatador}</small>
        <div>{tipos[ref.tipo] && <button disabled={ocupado} onClick={() => abrir(ref.id)}>Editar</button>}
        <button disabled={ocupado} onClick={() => excluir(ref)}>Excluir</button></div>
      </article>)}
      {(pagina > 1 || lista.pagination.total > tamanho) && <nav aria-label="Páginas de referências">
        <button disabled={pagina === 1} onClick={() => filtrar(busca,tipo,pagina - 1)}>Anterior</button>
        <span>Página {pagina} </span>
        <button disabled={pagina * tamanho >= lista.pagination.total} onClick={() => filtrar(busca,tipo,pagina + 1)}>Próxima</button>
      </nav>}
    </>}
  </main>;
}
