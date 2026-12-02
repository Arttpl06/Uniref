import {
  ehArtigoInicial,
  splitNomePessoa,
} from "../formatters/helpers.js";

// Conta grupos vocálicos (sequências de vogais) para reconhecer monossílabos
// na entrada pelo título (6.1.1.4 d): "Nos canaviais [...]".
function ehMonossilabo(palavra) {
  const grupos =
    String(palavra ?? "")
      .toLocaleLowerCase("pt-BR")
      .match(/[aeiouáéíóúâêîôûãõäëïöü]+/g) ?? [];
  return grupos.length === 1;
}

// Extrai a chamada de responsabilidade do título quando não há autoria (6.1.1.4).
// a) título de uma palavra: a própria palavra.
// b) título de mais de uma palavra: primeira palavra + [...].
// c) título iniciado por artigo: artigo + palavra seguinte + [...].
// d) título iniciado por monossílabo: monossílabo + palavra seguinte + [...].
// A pontuação que separa título e subtítulo fica fora da chamada
// (exemplos da norma: "Inglês", "Nos canaviais [...]").
export function formatarEntradaTitulo(titulo) {
  const palavras = String(titulo ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((palavra) => palavra.replace(/[,;:]+$/, ""))
    .filter(Boolean);

  if (palavras.length === 0) return "";

  if (palavras.length === 1) return palavras[0];

  const primeira = palavras[0];

  if (ehArtigoInicial(primeira) || ehMonossilabo(primeira)) {
    return `${primeira} ${palavras[1]} [...]`;
  }

  return `${primeira} [...]`;
}

// A referência exige a jurisdição em letras maiúsculas (7.11.3), mas a
// chamada da citação usa letras maiúsculas e minúsculas (6.1.1.2):
// "(Brasil, 1995)" no exemplo de 6.1.1.3 — não "(BRASIL, 1995)".
// O campo é normalizado pelo formatador, então converte sempre — inclusive
// quando o usuário digita "SÃO PAULO (Estado)", que tem minúsculas dentro
// dos parênteses e antes passava intacto para a chamada.
// Palavras que permanecem em minúsculas no meio do nome (artigos e
// preposições), para não gerar "Rio Grande Do Sul" (6.1.1.2).
const PALAVRAS_MINUSCULAS = new Set([
  "a", "as", "o", "os", "de", "do", "da", "dos", "das", "e", "em", "no", "na",
  "nos", "nas", "por", "para", "com",
]);

function entradaJurisdicao(valor) {
  const texto = String(valor ?? "").trim();
  if (!texto) return "";

  const minusculas = texto.toLocaleLowerCase("pt-BR");

  return minusculas
    .split(" ")
    .map((palavra, indice) => {
      const nucleo = palavra.replace(/[()]/g, "");
      if (indice > 0 && PALAVRAS_MINUSCULAS.has(nucleo)) return palavra;

      // "(estado)" deve virar "(Estado)" — a caixa corrente se aplica
      // também ao conteúdo dos parênteses na chamada.
      return palavra.replace(/[a-zà-ÿ]/g, (letra) =>
        letra === palavra.match(/[a-zà-ÿ]/)?.[0]
          ? letra.toLocaleUpperCase("pt-BR")
          : letra
      );
    })
    .join(" ");
}

// Extrai o ano de julgamento de um campo de texto livre como
// "Julgado em: 15 mar. 2017" ou "julgado em 29 nov. 2005". Usa o último
// grupo de quatro dígitos para não confundir com o dia.
export function extrairAnoJulgamento(valor) {
  const anos = String(valor ?? "").match(/\b\d{4}\b/g);
  return anos?.at(-1) ?? null;
}

// A decisão judicial entra na chamada pela jurisdição, com o ano do julgamento.
// O ano da publicação é usado como fallback e a notação entre colchetes
// de 8.6.1.3 é preservada, como em 5.1 EXEMPLO 3 da própria NBR 10520.
export function extrairFonteJurisprudencia(documento) {
  const jurisdicao = String(documento.jurisdicao ?? "").trim();
  const anoPublicacao = String(documento.dataPublicacao?.ano ?? "").trim();
  const anoPresumido = anoPublicacao.match(/\[\s*\d{4}[^\]]*\]/)?.[0] ?? null;
  const anoSimples = anoPublicacao.match(/\d{4}/)?.[0] ?? null;

  return {
    entradas: jurisdicao
      ? [{ texto: entradaJurisdicao(jurisdicao), tipo: "instituicao" }]
      : [],
    ano: extrairAnoJulgamento(documento.dataJulgamento) ?? anoPresumido ?? anoSimples ?? "",
    titulo:
      String(documento.tituloPublicacao ?? "").trim() ||
      String(documento.tipoDocumento ?? "").trim(),
    quantidadeAutores: null,
    abreviacao: false,
  };
}

// Extrai metadados de um livro para a chamada da citação (6.1.1).
// 6.1.1.1: pessoa física — sobrenome na grafia original (maiúsculas e minúsculas).
// 6.1.1.2: pessoa jurídica — nome completo ou sigla, como digitado.
// 6.1.1.3: instituição governamental — órgão superior ou jurisdição, ignora subordinacao.
export function extrairFonteLivro(documento) {
  const entradas = [];

  if (documento.autoria === "conhecida" && Array.isArray(documento.autores)) {
    for (const autor of documento.autores) {
      if (autor.tipo === "pessoa") {
        const { sobrenome } = splitNomePessoa(autor.nome);
        if (sobrenome) {
          entradas.push({ texto: sobrenome, tipo: "pessoa" });
        }
      } else {
        const nomeInstituicao = String(autor.nomeInstituicao ?? "").trim();
        if (nomeInstituicao) {
          entradas.push({ texto: nomeInstituicao, tipo: "instituicao" });
        }
      }
    }
  }


  return {
    entradas,
    ano: String(documento.anoPublicacao ?? "").trim(),
    titulo: String(documento.titulo ?? "").trim(),
    quantidadeAutores: documento.quantidadeAutores,
    abreviacao: documento.abreviacao === true,
  };
}

export function extrairFonteRevista(documento) {
  let ano;

  switch (documento.modalidade) {

    case "colecaoCompleta":
      ano = documento.encerrada
        ? `${documento.anoInicio}-${documento.anoFim}`
        : `${documento.anoInicio}-`;
      break;

    case "parteColecao":
      ano =
        documento.anoInicioConsultado === documento.anoFimConsultado
          ? documento.anoInicioConsultado
          : `${documento.anoInicioConsultado}-${documento.anoFimConsultado}`;
      break;

    case "fasciculoCompleto":
      ano = documento.dataPublicacao.match(/[1-9]\d{3}$/)?.[0];
      break;

    default:
      throw new Error("Modalidade de revista não suportada.");
  }

  return {
    entradas: [],
    ano,
    titulo: documento.titulo.trim(),
    quantidadeAutores: null,
    abreviacao: false
  };
}
