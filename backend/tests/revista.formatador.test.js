import test from "node:test";
import assert from "node:assert/strict";
import { documentoRevistaSchema as schema } from "../../shared/schemas/revista.js";
import { formatRevista } from "../src/domain/formatters/revista.js";

const base = { tipo: "revista", titulo: "Revista de Tecnologia", localPublicacao: "Fortaleza", editora: "Editora Exemplo" };
const colecao = { ...base, modalidade: "colecaoCompleta", anoInicio: "2010", encerrada: false };
const parte = { ...base, modalidade: "parteColecao", anoInicio: "2010", encerrada: false, anoInicioConsultado: "2015", anoFimConsultado: "2020" };
const fasciculo = { ...base, modalidade: "fasciculoCompleto", volume: "12", numero: "3", dataPublicacao: "mar. 2025" };
const prefixo = "REVISTA DE TECNOLOGIA. Fortaleza: Editora Exemplo, ";
// Exemplos fictícios; revisão independente pela equipe ainda necessária.
const casos = [
  ["coleção em circulação", colecao, prefixo + "2010- ."],
  ["coleção encerrada", {...colecao, encerrada: true, anoFim: "2024"}, prefixo + "2010-2024."],
  ["parte em circulação", parte, prefixo + "2010- . 2015-2020."],
  ["parte encerrada", {...parte, encerrada: true, anoFim: "2024"}, prefixo + "2010-2024. 2015-2020."],
  ["parte de um único ano", {...parte, anoFimConsultado: "2015"}, prefixo + "2010- . 2015."],
  ["fascículo", fasciculo, prefixo + "v. 12, n. 3, mar. 2025."],
  ["fascículo sem numeração", {...base, modalidade: "fasciculoCompleto", dataPublicacao: "2025"}, prefixo + "2025."],
  ["tomo e parte", {...base, modalidade: "fasciculoCompleto", tomo: "2", parte: "1", dataPublicacao: "2025"}, prefixo + "t. 2, pt. 1, 2025."],
  ["suplemento", {...fasciculo, identificacaoEspecial: "Suplemento 2"}, prefixo + "v. 12, n. 3, mar. 2025. Suplemento 2."],
  ["numeração conjunta e intervalo", {...fasciculo, numeracaoAno: "14", dataPublicacao: "jan./mar. 2025"}, prefixo + "ano 14, v. 12, n. 3, jan./mar. 2025."],
  ["dia e subtítulo", {...fasciculo, subtitulo: "ciência e inovação", dataPublicacao: "15 mar. 2025"}, "REVISTA DE TECNOLOGIA: ciência e inovação. Fortaleza: Editora Exemplo, v. 12, n. 3, 15 mar. 2025."],
  ["elementos complementares", {...colecao, issn: "1234-5679", periodicidade: "Mensal", notas: "Edição impressa"}, prefixo + "2010- . ISSN 1234-5679. Mensal. Edição impressa."],
  ["coleção online", {...colecao, online: true, doi: "10.1234/exemplo", url: "https://example.org/revista", dataAcesso: "2026-12-01"}, prefixo + "2010- . DOI: 10.1234/exemplo. Disponível em: https://example.org/revista. Acesso em: 1 dez. 2026."],
  ["parte online", {...parte, online: true, url: "https://example.org/revista", dataAcesso: "2026-12-01"}, prefixo + "2010- . 2015-2020. Disponível em: https://example.org/revista. Acesso em: 1 dez. 2026."],
  ["fascículo online", {...fasciculo, online: true, url: "https://example.org/revista", dataAcesso: "2026-12-01"}, prefixo + "v. 12, n. 3, mar. 2025. Disponível em: https://example.org/revista. Acesso em: 1 dez. 2026."],
  ["local e editora desconhecidos", {...colecao, localPublicacao: "[S. l.]", editora: "[s. n.]"}, "REVISTA DE TECNOLOGIA. [S. l.: s. n.], 2010- ."],
  ["natureza jurídica", {...colecao, editora: "Editora Exemplo Ltda."}, prefixo + "2010- ."],
];
for (const [nome, entrada, esperado] of casos) test(nome, () => {
  const d = schema.parse(entrada);
  const r = formatRevista(d);
  assert.equal(r.textoPuro, esperado);
  assert.equal(r.segmentos.map(s=>s.texto).join(""), esperado);
  assert.ok(r.segmentos.every(s=>s.destaque === "nenhum"));
  assert.equal(r.versaoNorma, "ABNT NBR 6023:2025");
  assert.deepEqual(r, formatRevista(d));
});
