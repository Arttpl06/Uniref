import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiFetch } from '../services/api.js';
import styles from './biblioteca.module.css';

const nomes = {
  tituloPeriodico: 'Título do periódico', subtituloPeriodico: 'Subtítulo do periódico', paginas: 'Páginas (ex.: 12-19)',
  elocalizacao: 'Localização eletrônica (ex.: e1234)', periodo: 'Dia, mês ou período conforme a publicação (sem o ano)',
  grau: 'Grau (ex.: Doutorado)', curso: 'Curso', instituicao: 'Instituição', departamento: 'Unidade acadêmica',
  anoDeposito: 'Ano de depósito', dataDefesa: 'Data de defesa ou apresentação conforme a obra',
  titulo: 'Título', subtitulo: 'Subtítulo', localPublicacao: 'Local de publicação', editora: 'Editora',
  issn: 'ISSN', anoInicio: 'Ano inicial da coleção', anoFim: 'Ano de encerramento',
  anoInicioConsultado: 'Primeiro ano consultado', anoFimConsultado: 'Último ano consultado',
  periodicidade: 'Periodicidade', doi: 'DOI', numeracaoAno: 'Numeração do ano', volume: 'Volume',
  numero: 'Número', tomo: 'Tomo', parte: 'Parte', dataPublicacao: 'Data de publicação (ex.: mar. 2024)',
  identificacaoEspecial: 'Identificação especial', jurisdicao: 'Jurisdição', tribunal: 'Tribunal',
  orgaoJulgador: 'Órgão julgador', tipoDocumento: 'Tipo de decisão', numeroProcesso: 'Número do processo',
  vara: 'Vara', partes: 'Partes envolvidas', relator: 'Relator(a)', dataJulgamento: 'Data do julgamento',
  tituloPublicacao: 'Título da publicação', subtituloPublicacao: 'Subtítulo da publicação', volumeAno: 'Volume ou ano',
  numeroPublicacao: 'Número da publicação', paginaInicial: 'Página inicial', paginaFinal: 'Página final',
  url: 'Endereço eletrônico', dataAcesso: 'Data de acesso', notas: 'Notas',
  anoPublicacao: 'Ano de publicação', edicao: 'Edição', serie: 'Série', outraResponsabilidade: 'Outra responsabilidade',
};
const modalidades = { colecaoCompleta: 'Coleção completa', parteColecao: 'Parte da coleção', fasciculoCompleto: 'Fascículo completo' };
export const tipos = { livro: 'Livro', revista: 'Revista', jurisprudencia: 'Jurisprudência', dicionario: 'Dicionário completo', artigoPeriodico: 'Artigo de periódico', trabalhoAcademico: 'Trabalho acadêmico' };

export default function FormularioObra({ tipo, registro, cancelar, aoSalvar }) {
  const navigate = useNavigate();
  const [dados, setDados] = useState(() => registro?.documento || (tipo === 'revista'
    ? { tipo, modalidade: 'colecaoCompleta', encerrada: false }
    : ['artigoPeriodico','trabalhoAcademico','dicionario'].includes(tipo)
      ? { tipo, autoria: 'conhecida', autores: [{ tipo: 'pessoa' }], quantidadeAutores: 1, abreviacao: false }
      : { tipo }));
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const mudar = (chave, valor) => setDados(d => ({ ...d, [chave]: valor }));
  function campo(chave, obrigatorio = false) {
    const inputTipo = { dataAcesso: 'date', url: 'url' }[chave] || 'text';
    return <label key={chave}>{nomes[chave]}{obrigatorio && ' *'}
      <input name={chave} type={inputTipo} required={obrigatorio} value={dados[chave] ?? ''} onChange={e => mudar(chave, e.target.value)} />
    </label>;
  }
  function campos(...chaves) { return chaves.map(chave => campo(chave)); }
  function caixa(chave, nome) {
    return <label><input type="checkbox" checked={!!dados[chave]} onChange={e => mudar(chave, e.target.checked)} />{nome}</label>;
  }
  function documentoFormulario(form) {
    const valores = Object.fromEntries(new FormData(form));
    if (['livro','dicionario','artigoPeriodico','trabalhoAcademico'].includes(tipo)) {
      // Os metadados opcionais normalizados pelo banco podem conter defaults nulos.
      const obra = { ...dados, ...valores };
      if (!obra.numeracaoPaginas) delete obra.numeracaoPaginas;
      if (!obra.suporteFisico) delete obra.suporteFisico;
      else obra.suporteFisico = Object.fromEntries(Object.entries(obra.suporteFisico).filter(([, v]) => v != null));
      if (!obra.online) { delete obra.url; delete obra.dataAcesso; }
      return obra;
    }
    const doc = { ...valores, tipo, online: !!dados.online };
    if (tipo === 'revista') {
      doc.modalidade = dados.modalidade;
      if (dados.modalidade !== 'fasciculoCompleto') doc.encerrada = !!dados.encerrada;
    } else {
      doc.ementa = dados.ementa?.inclusao && dados.ementa.inclusao !== 'nao' ? dados.ementa : { inclusao: 'nao' };
      if (Object.values(dados.dataPublicacao || {}).some(Boolean)) doc.dataPublicacao = dados.dataPublicacao;
    }
    return doc;
  }
  async function enviar(e) {
    e.preventDefault();
    const documento = documentoFormulario(e.currentTarget);
    setOcupado(true);
    setErro('');
    try {
      if (registro) {
        await apiFetch('/references/' + registro.id, { method: 'PUT', body: { ...documento, version: registro.version } });
        aoSalvar();
      } else {
        const [referencia, citacao] = await Promise.all([
          apiFetch('/references/preview', { method: 'POST', body: documento, authenticated: false }),
          apiFetch('/citations/preview', { method: 'POST', body: { fonte: { documento } }, authenticated: false }),
        ]);
        navigate('/Ref', { state: { documento, referencia: referencia.data, citacao: citacao.data, chave: crypto.randomUUID() } });
      }
    } catch (error) {
      setErro(error.fields?.map(f => (nomes[f.path] || f.path) + ' — ' + f.message).join('\n') || error.message);
    } finally { setOcupado(false); }
  }
  return <main className={styles.painel}>
    <h1>{registro ? 'Editar referência' : 'Nova referência'} · {tipos[tipo]}</h1>
    <form onSubmit={enviar}><fieldset disabled={ocupado}>
      <legend>Dados da obra</legend><p>Os campos com * são obrigatórios.</p>
      {tipo === 'revista' && <>
        <label>Modalidade<select value={dados.modalidade} onChange={e => mudar('modalidade', e.target.value)}>
          {Object.entries(modalidades).map(([v,n]) => <option key={v} value={v}>{n}</option>)}
        </select></label>
        {campo('titulo', true)}{campo('subtitulo')}{campo('localPublicacao', true)}{campo('editora', true)}
        {dados.modalidade === 'fasciculoCompleto' ? <>
          {campos('numeracaoAno','volume','numero','tomo','parte')}{campo('dataPublicacao', true)}{campo('identificacaoEspecial')}
        </> : <>
          {campo('anoInicio', true)}{caixa('encerrada','Coleção encerrada')}{dados.encerrada && campo('anoFim', true)}
          {campo('periodicidade')}{dados.modalidade === 'parteColecao' && <>{campo('anoInicioConsultado', true)}{campo('anoFimConsultado', true)}</>}
        </>}
        {campo('issn')}
      </>}
      {tipo === 'jurisprudencia' && <>
        {campo('jurisdicao', true)}{campo('tribunal', true)}{campo('orgaoJulgador')}{campo('tipoDocumento', true)}{campo('numeroProcesso', true)}
        <label>Ementa<select value={dados.ementa?.inclusao || 'nao'} onChange={e => mudar('ementa', { ...dados.ementa, inclusao: e.target.value })}>
          <option value="nao">Sem ementa</option><option value="completa">Completa</option><option value="resumida">Resumida</option></select></label>
        {['completa','resumida'].includes(dados.ementa?.inclusao) && <label>Texto da ementa *<textarea required value={dados.ementa.texto || ''} onChange={e => mudar('ementa', { ...dados.ementa, texto: e.target.value })} /></label>}
        {campos('vara','partes','relator','dataJulgamento','tituloPublicacao','subtituloPublicacao','localPublicacao','editora','volumeAno','numeroPublicacao','paginaInicial','paginaFinal')}
        <fieldset><legend>Data de publicação</legend>{Object.entries({dia:'Dia', mes:'Mês', ano:'Ano'}).map(([k,n]) =>
          <label key={k}>{n}<input value={dados.dataPublicacao?.[k] || ''} onChange={e => mudar('dataPublicacao', { ...dados.dataPublicacao, [k]: e.target.value })} /></label>)}</fieldset>
      </>}
      {(tipo === 'livro' || tipo === 'dicionario') && <>
        {campo('titulo', true)}{campo('subtitulo')}{campo('localPublicacao', true)}{campo('editora', true)}{campo('anoPublicacao', true)}
        {campos('edicao','serie','outraResponsabilidade')}
        <CamposLivro dados={dados} mudar={mudar} />
      </>}
      {tipo === 'artigoPeriodico' && <>
        {campo('titulo', true)}{campo('subtitulo')}{campo('tituloPeriodico', true)}{campo('subtituloPeriodico')}
        {campo('localPublicacao', true)}{campos('numeracaoAno','volume','numero','tomo','paginas','elocalizacao','periodo')}
        {campo('anoPublicacao', true)}{campo('doi')}
        <CamposAutoria dados={dados} mudar={mudar} />
      </>}
      {tipo === 'trabalhoAcademico' && <>
        <label>Tipo de trabalho *<select name="natureza" required value={dados.natureza || ''} onChange={e => mudar('natureza', e.target.value)}>
          <option value="">Selecione</option>{['Tese','Dissertação','Monografia','Trabalho de Conclusão de Curso'].map(n => <option key={n}>{n}</option>)}
        </select></label>
        {campo('titulo', true)}{campo('subtitulo')}{campo('anoDeposito', true)}{campo('grau', true)}{campo('curso', true)}
        {campo('departamento')}{campo('instituicao', true)}{campo('localPublicacao', true)}{campo('dataDefesa', true)}
        <CamposAutoria dados={dados} mudar={mudar} conhecida />
        <CampoNumeracao dados={dados} mudar={mudar} />
      </>}
      {(tipo === 'dicionario' || tipo === 'trabalhoAcademico') && campo('doi')}
      {caixa('online', 'Consultado online')}
      {dados.online && <>{campo('url', true)}{campo('dataAcesso', true)}{dados.modalidade === 'colecaoCompleta' && campo('doi')}</>}
      {campo('notas')}
      <button>{ocupado ? 'Aguarde…' : registro ? 'Salvar alterações' : 'Gerar referência'}</button>
      {registro ? <button type="button" onClick={cancelar}>Cancelar</button> : <Link to="/InicioPage">Voltar</Link>}
    </fieldset>{erro && <p role="alert">{erro}</p>}</form>
  </main>;
}

function CamposAutoria({ dados, mudar, conhecida = false }) {
  const autores = dados.autores || [];
  function ajustarAutores(tipo, quantidade, abreviar) {
    const tamanho = abreviar ? 1 : quantidade;
    mudar('autoria', quantidade ? 'conhecida' : 'desconhecida');
    mudar('quantidadeAutores', quantidade || null);
    mudar('abreviacao', abreviar);
    mudar('autores', Array.from({ length: tamanho }, (_, i) => autores[i]?.tipo === tipo ? autores[i] : { tipo }));
  }
  const tipo = autores[0]?.tipo || 'desconhecida';
  return <>
    <label>Autoria<select value={tipo} onChange={e => ajustarAutores(e.target.value, e.target.value === 'desconhecida' ? 0 : 1, false)}>
      {!conhecida && <option value="desconhecida">Desconhecida</option>}<option value="pessoa">Pessoa física</option><option value="instituicao">Instituição</option></select></label>
    {tipo !== 'desconhecida' && <>
      <label>Quantidade de autores<select value={dados.quantidadeAutores} onChange={e => ajustarAutores(tipo, Number(e.target.value), Number(e.target.value) >= 4 && dados.abreviacao)}>
        {Array.from({length:10}, (_, i) => <option key={i}>{i+1}</option>)}</select></label>
      {dados.quantidadeAutores >= 4 && <label><input type="checkbox" checked={dados.abreviacao} onChange={e => ajustarAutores(tipo, dados.quantidadeAutores, e.target.checked)} />Abreviar com et al.</label>}
      {autores.map((autor,i) => (tipo === 'pessoa' ? [['nome','Nome completo']] : [['nomeInstituicao','Instituição'],['subordinacao','Órgão subordinado']]).map(([k,n]) =>
        <label key={i+k}>{n} · autor {i+1}<input required={k !== 'subordinacao'} value={autor[k] || ''} onChange={e => mudar('autores', autores.map((a,j) => i === j ? {...a,[k]:e.target.value} : a))} /></label>))}
    </>}
  </>;
}

function CamposLivro({ dados, mudar }) {
  const suporte = dados.suporteFisico || { meio: 'nenhum' };
  return <>
    <CamposAutoria dados={dados} mudar={mudar} />
    <label>Responsabilidade<select value={dados.responsabilidade} onChange={e => mudar('responsabilidade',e.target.value)}>
      {['Autor da Obra','Editor','Organizador','Compilador'].map(r => <option key={r}>{r}</option>)}</select></label>
    <CampoNumeracao dados={dados} mudar={mudar} />
    <label>Suporte físico<select value={suporte.meio} onChange={e => mudar('suporteFisico',{ meio:e.target.value })}>
      {Object.entries({nenhum:'Nenhum',cdrom:'CD-ROM',dvd:'DVD',ebook:'E-book',blu_ray:'Blu-ray',outro:'Outro'}).map(([k,n]) => <option key={k} value={k}>{n}</option>)}</select></label>
    {!['ebook','nenhum'].includes(suporte.meio) && <label>Quantidade de suportes *<input required value={suporte.quantidade || ''} onChange={e => mudar('suporteFisico',{...suporte,quantidade:e.target.value})} /></label>}
    {suporte.meio === 'outro' && <label>Descrição do suporte *<input required value={suporte.outroMeio || ''} onChange={e => mudar('suporteFisico',{...suporte,outroMeio:e.target.value})} /></label>}
  </>;
}

function CampoNumeracao({ dados, mudar }) {
  return <>
    <label>Numeração<select value={dados.numeracaoPaginas?.tipo || ''} onChange={e => mudar('numeracaoPaginas', e.target.value ? {tipo:e.target.value, valor:dados.numeracaoPaginas?.valor || ''} : null)}>
      <option value="">Sem numeração</option><option value="paginas">Páginas</option><option value="volumes">Volumes</option><option value="folhas">Folhas</option></select></label>
    {dados.numeracaoPaginas && <label>Quantidade *<input required value={dados.numeracaoPaginas.valor} onChange={e => mudar('numeracaoPaginas',{...dados.numeracaoPaginas,valor:e.target.value})} /></label>}
  </>;
}
