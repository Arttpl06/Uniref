import {
  comPonto,
  formatDataPublicacao,
  formatMesAno,
  formatOnline,
  joinSegmentos,
  maiusculasForaDosParenteses,
} from "./helpers.js";
import { VERSAO_FORMATADOR, VERSAO_NORMA } from "./version.js";

// Rótulos dos dados de publicação periódica conforme os exemplos normativos
// (7.11.3): "v. 28", "n. 327", "p. 226-230". A ordem é rótulo antes do valor,
// diferente da descrição física de livro ("326 p."), conforme 8.7.2.
const ROTULOS = {
  volume: ["v.", "ano"],
  numero: ["n."],
  pagina: ["p."],
};

function texto(valor) {
  return String(valor ?? "").trim();
}

// Comparação sem acento nem caixa: reconhece "ano", "nº" e "n." como rótulos
// já presentes, para não duplicá-los (mesma regra de formatNumeracaoPaginas).
function normalizar(valor) {
  return valor
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[º°]/g, "o");
}

function temRotulo(valor, rotulos) {
  const alvo = `${normalizar(valor)} `;

  return rotulos.some((rotulo) => {
    const marcador = normalizar(rotulo).replace(/\./g, "").trim();
    return new RegExp(`(?:^|\\s)${marcador}\\.?\\s`).test(alvo);
  });
}

// Mantém o que o usuário escreveu quando o rótulo já está presente; caso
// contrário, anexa o rótulo normativo na frente do valor.
function comRotulo(valor, rotulos) {
  const conteudo = texto(valor);
  if (!conteudo) return null;
  if (temRotulo(conteudo, rotulos)) return conteudo;
  return `${rotulos[0]} ${conteudo}`;
}

// Página inicial e final formam um único elemento: "p. 246" ou "p. 226-230".
// Quando inicial e final são a mesma página, imprime apenas uma (7.11.3,
// EXEMPLO 2: "p. 246"), sem o hífen repetido.
function formatPaginas(inicial, final) {
  const inicio = texto(inicial);
  const fim = texto(final);

  if (!inicio && !fim) return null;

  const semRotulo = (valor) => valor.replace(/^p\.?\s*/i, "").trim();
  const mesmaPagina = inicio && fim && semRotulo(inicio) === semRotulo(fim);

  const valor = mesmaPagina
    ? inicio || fim
    : inicio && fim
      ? `${inicio}-${fim}`
      : inicio || fim;

  return comRotulo(valor, ROTULOS.pagina);
}

// Dia, mês e ano são campos independentes. Formas aceitas:
// - dia + mês + ano -> "14 fev. 2007" (Anexo A)
// - mês + ano      -> "fev. 2007"
// - somente ano    -> "2006" ou "[2007]"
function formatDataPublicacaoParcial(data) {
  if (!data) return null;

  const ano = texto(data.ano);
  const mes = texto(data.mes);
  const dia = texto(data.dia);

  if (!ano && !mes && !dia) return null;

  if (ano && mes && dia) {
    const completa = formatDataPublicacao(
      `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`
    );
    if (completa) return completa;

    // Ano entre colchetes ("[2007]") não forma uma ISO date, mas ainda
    // deve imprimir o mês abreviado: "14 fev. [2007]".
    const mesAno = formatMesAno(mes, ano);
    return mesAno ? `${dia} ${mesAno}` : `${dia} ${mes}. ${ano}`;
  }

  if (ano && mes) return formatMesAno(mes, ano);

  return ano || null;
}

// Bloco de "dados da publicação" (7.11.3). Pode vir como periódico
// ("Lex: ..., São Paulo, v. 28, n. 327, p. 226-230, 2006.") ou como
// repositório oficial da corte ("Brasília, DF: STJ, [2007]."), sem título.
export function formatPublicacaoJurisprudencia(documento) {
  const partes = [];

  const titulo = texto(documento.tituloPublicacao);
  const subtitulo = texto(documento.subtituloPublicacao);

  if (titulo) {
    partes.push(subtitulo ? `${titulo}: ${subtitulo}` : titulo);
  }

  const local = texto(documento.localPublicacao);
  const editora = texto(documento.editora);

  if (local && editora) {
    partes.push(`${local}: ${editora}`);
  } else if (local || editora) {
    partes.push(local || editora);
  }

  const volume = comRotulo(documento.volumeAno, ROTULOS.volume);
  const numero = comRotulo(documento.numeroPublicacao, ROTULOS.numero);
  const paginas = formatPaginas(documento.paginaInicial, documento.paginaFinal);
  const data = formatDataPublicacaoParcial(documento.dataPublicacao);

  for (const parte of [volume, numero, paginas, data]) {
    if (parte) partes.push(parte);
  }

  if (partes.length === 0) return null;
  return comPonto(partes.join(", "));
}

// Formata uma decisão judicial segundo a NBR 6023:2025 (7.11.3 e 7.11.4).
// Ordem dos elementos: jurisdição, corte, órgão julgador, tipo e número do
// processo, ementa, vara/unidade, partes, relator, data de julgamento, dados
// da publicação, acesso online e notas.
// Conforme o quadro 22 do Guia de Mudanças, jurisdição, tribunal, órgão
// julgador e número do processo recebem destaque em negrito.
export function formatJurisprudencia(documento, perfil = {}) {
  const avisos = [];
  const elementos = [];

  if (documento.online && (!documento.url || !documento.dataAcesso)) {
    avisos.push({
      codigo: "ONLINE_INCOMPLETO",
      campo: "online",
      mensagem: "Para documento online, informe URL e data de acesso.",
    });
  }

  const jurisdicao = maiusculasForaDosParenteses(documento.jurisdicao);
  if (jurisdicao) {
    elementos.push([{ texto: comPonto(jurisdicao), destaque: "negrito" }]);
  }

  const tribunal = texto(documento.tribunal);
  const orgao = texto(documento.orgaoJulgador);

  if (tribunal || orgao) {
    // A turma/seção/região faz parte do mesmo elemento do tribunal
    // (7.11.3): "Supremo Tribunal Federal (2. Turma)."
    let cabecalho = tribunal;
    if (orgao) {
      cabecalho = tribunal ? `${tribunal} (${orgao})` : `(${orgao})`;
    }

    elementos.push([{ texto: comPonto(cabecalho), destaque: "negrito" }]);
  }

  const tipo = texto(documento.tipoDocumento);
  const numeroProcesso = texto(documento.numeroProcesso);

  if (tipo || numeroProcesso) {
    const segmentosEpigrafe = [];

    if (tipo && numeroProcesso) {
      segmentosEpigrafe.push({ texto: tipo, destaque: "nenhum" });
      segmentosEpigrafe.push({ texto: " ", destaque: "nenhum" });
      segmentosEpigrafe.push({ texto: numeroProcesso, destaque: "negrito" });
    } else {
      segmentosEpigrafe.push({
        texto: tipo || numeroProcesso,
        destaque: tipo ? "nenhum" : "negrito",
      });
    }

    const epigrafe = `${tipo}${tipo && numeroProcesso ? " " : ""}${numeroProcesso}`;
    if (!/[.!?]$/.test(epigrafe)) {
      segmentosEpigrafe.push({ texto: ".", destaque: "nenhum" });
    }

    elementos.push(segmentosEpigrafe);
  }

  const ementa = documento.ementa ?? {};
  const textoEmenta = texto(ementa.texto);

  if (ementa.inclusao === "completa" && textoEmenta) {
    elementos.push([{ texto: comPonto(textoEmenta), destaque: "nenhum" }]);
  } else if (ementa.inclusao === "resumida") {
    if (!textoEmenta) {
      avisos.push({
        codigo: "EMENTA_SEM_TEXTO",
        campo: "ementa",
        mensagem: "Ementa resumida marcada sem texto.",
      });
    } else {
      // O motor acrescenta [...] quando o usuário marcou "resumida" e o
      // texto ainda não traz a indicação de supressão.
      const comSuppressao = /\[\s*\.\.\.\s*\]/.test(textoEmenta)
        ? textoEmenta
        : `${textoEmenta} [...]`;
      elementos.push([{ texto: comPonto(comSuppressao), destaque: "nenhum" }]);
    }
  }

  // Vara e unidade são elementos próprios.
  for (const campo of ["vara", "partes"]) {
    const valor = texto(documento[campo]);
    if (valor) {
      elementos.push([{ texto: comPonto(valor), destaque: "nenhum" }]);
    }
  }

  // Relator e data de julgamento formam UMA sentença na norma (7.11.3,
  // EXEMPLO 1): "Relatora: Min. Ellen Gracie, julgado em 29 nov. 2005."
  // O texto da data é livre — o usuário escolhe a expressão. O motor só
  // insere a vírgula e um único ponto final.
  const relator = texto(documento.relator).replace(/\.$/, "");
  const dataJulgamento = texto(documento.dataJulgamento);

  // 7.11.3: o nome do relator é "precedido da palavra Relator". O motor
  // acrescenta o prefixo quando o usuário não o escreveu; se ele digitou
  // "Relator:" ou "Relatora:", preserva a grafia escolhida.
  const relatorFormatado = /^relatora?:/i.test(relator)
    ? relator
    : relator
      ? `Relator: ${relator}`
      : "";

  if (relatorFormatado && dataJulgamento) {
    elementos.push([
      { texto: comPonto(`${relatorFormatado}, ${dataJulgamento}`), destaque: "nenhum" },
    ]);
  } else if (relatorFormatado || dataJulgamento) {
    elementos.push([
      { texto: comPonto(relatorFormatado || dataJulgamento), destaque: "nenhum" },
    ]);
  }

  const publicacao = formatPublicacaoJurisprudencia(documento);
  if (publicacao) {
    elementos.push([{ texto: publicacao, destaque: "nenhum" }]);
  }

  const online = formatOnline(documento);
  if (online) {
    elementos.push([{ texto: online, destaque: "nenhum" }]);
  }

  if (documento.notas) {
    elementos.push([{ texto: comPonto(documento.notas), destaque: "nenhum" }]);
  }

  const segmentos = joinSegmentos(elementos);

  return {
    textoPuro: segmentos.map((segmento) => segmento.texto).join(""),
    segmentos,
    avisos,
    versaoNorma: VERSAO_NORMA,
    versaoFormatador: VERSAO_FORMATADOR,
    perfilInstitucional: perfil?.perfilInstitucional ?? null,
  };
}
