import { comPonto, formatAutores, formatEntradaTitulo, formatNumeracaoPaginas, formatOnline, joinSegmentos } from "./helpers.js";
import { formatTitulo } from "./livro.js";
import { VERSAO_FORMATADOR, VERSAO_NORMA } from "./version.js";

function resultado(documento, perfil, elementos) {
  const avisos = [];
  const segmentos = joinSegmentos([
    formatAutores(documento, avisos), ...elementos, formatOnline(documento), comPonto(documento.notas),
  ]);
  return {
    textoPuro: segmentos.map(s => s.texto).join(""), segmentos, avisos,
    versaoNorma: VERSAO_NORMA, versaoFormatador: VERSAO_FORMATADOR,
    perfilInstitucional: perfil?.perfilInstitucional ?? null,
  };
}

function rotular(valor, rotulo) {
  if (!valor) return null;
  return valor.startsWith(rotulo + " ") ? valor : rotulo + " " + valor;
}

export function formatArtigo(d, perfil) {
  const titulo = d.autoria === "desconhecida" ? formatEntradaTitulo(d.titulo) : d.titulo;
  const detalhes = [
    d.localPublicacao, rotular(d.numeracaoAno, "ano"), rotular(d.volume, "v."),
    rotular(d.numero, "n."), rotular(d.tomo, "t."), rotular(d.paginas, "p."), d.elocalizacao,
    [d.periodo, d.anoPublicacao].filter(Boolean).join(" "),
  ].filter(Boolean).join(", ");
  const complemento = (d.subtituloPeriodico ? ": " + d.subtituloPeriodico : "") + ", " + detalhes;
  return resultado(d, perfil, [
    comPonto([titulo, d.subtitulo].filter(Boolean).join(": ")),
    [{ texto: d.tituloPeriodico, destaque: "negrito" }, { texto: comPonto(complemento), destaque: "nenhum" }],
    d.doi && comPonto("DOI: " + d.doi),
  ]);
}

export function formatTrabalho(d, perfil) {
  const vinculacao = [d.departamento, d.instituicao, d.localPublicacao, d.dataDefesa].filter(Boolean).join(", ");
  return resultado(d, perfil, [
    formatTitulo(d), comPonto(d.anoDeposito), formatNumeracaoPaginas(d.numeracaoPaginas),
    comPonto(d.natureza + " (" + d.grau + " em " + d.curso + ") – " + vinculacao),
    d.doi && comPonto("DOI: " + d.doi),
  ]);
}
