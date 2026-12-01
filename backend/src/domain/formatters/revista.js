import { comPonto, joinSegmentos, formatOnline, normalizarLocal,
  normalizarEditora, stripNaturezaJuridica } from "./helpers.js";
import { VERSAO_NORMA } from "./version.js";

// Versão candidata isolada; alinhar o release global antes de registrar.
const VERSAO_CANDIDATA = "0.3.0-dev";

function publicacao(d) {
  const local = normalizarLocal(d.localPublicacao);
  const editora = stripNaturezaJuridica(normalizarEditora(d.editora));
  return local === "[S. l.]" && editora === "[s. n.]"
    ? "[S. l.: s. n.]" : `${local}: ${editora}`;
}
function rotulo(prefixo, valor) {
  if (!valor) return null;
  return valor.toLowerCase().startsWith(prefixo.toLowerCase() + " ") ? valor : `${prefixo} ${valor}`;
}

// NBR 6023:2025, 7.7.1–7.7.4 e 8.2.4. Recebe entrada normalizada pelo schema.
export function formatRevista(d, perfil = {}) {
  const avisos = [];
  const titulo = d.titulo.toLocaleUpperCase("pt-BR") + (d.subtitulo ? `: ${d.subtitulo}` : "");
  const elementos = [comPonto(titulo)];
  if (d.modalidade === "fasciculoCompleto") {
    const identificadores = [rotulo("ano", d.numeracaoAno), rotulo("v.", d.volume),
      rotulo("n.", d.numero), rotulo("t.", d.tomo), rotulo("pt.", d.parte)].filter(Boolean);
    elementos.push(comPonto([publicacao(d), ...identificadores, d.dataPublicacao].join(", ")));
    if (d.identificacaoEspecial) elementos.push(comPonto(d.identificacaoEspecial));
  } else {
    // 8.6.1.5: o espaço depois do hífen precede o ponto.
    const intervalo = d.encerrada ? `${d.anoInicio}-${d.anoFim}.` : `${d.anoInicio}- .`;
    elementos.push(`${publicacao(d)}, ${intervalo}`);
    if (d.modalidade === "parteColecao") {
      const periodo = d.anoInicioConsultado === d.anoFimConsultado
        ? d.anoInicioConsultado : `${d.anoInicioConsultado}-${d.anoFimConsultado}`;
      elementos.push(comPonto(periodo));
    }
  }
  if (d.issn) elementos.push(comPonto(`ISSN ${d.issn}`));
  if (d.periodicidade) elementos.push(comPonto(d.periodicidade));
  if (d.notas) elementos.push(comPonto(d.notas));
  if (d.doi) elementos.push(comPonto(`DOI: ${d.doi}`));
  if (d.online && (!d.url || !d.dataAcesso)) avisos.push({ codigo: "ONLINE_INCOMPLETO", campo: "online", mensagem: "Informe URL e data de acesso." });
  elementos.push(formatOnline(d));
  const segmentos = joinSegmentos(elementos);
  return {
    textoPuro: segmentos.map(s => s.texto).join(""), segmentos, avisos,
    versaoNorma: VERSAO_NORMA, versaoFormatador: VERSAO_CANDIDATA,
    perfilInstitucional: perfil?.perfilInstitucional ?? null,
  };
}
