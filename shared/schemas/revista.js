import { z } from "zod";
import { campoOpcional, notasSchema, urlSchema, LIMITES } from "./common.js";

// Proposta de contrato: não registrar no schema central antes do aceite.
const texto = (max) => z.string().trim().min(1).max(max);
const opcional = (max) => campoOpcional(texto(max));
const ano = z.string().trim().regex(/^[1-9]\d{3}$/, "Informe um ano de quatro dígitos.");
const meses = ["jan.", "fev.", "mar.", "abr.", "maio", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
const mes = meses.map(m => m.replace(".", "\\.")).join("|");
// Cobertura inicial explícita: ano, mês, dia ou intervalo de meses em português.
const dataPublicacao = texto(50).superRefine((s, ctx) => {
  const m = s.match(new RegExp(`^(?:(?:(\\d{1,2}) )?(${mes})(?:/(${mes}))? )?([1-9]\\d{3})$`));
  const erro = () => ctx.addIssue({ code: "custom", message: "Use ano, mês abreviado e ano, dia mês ano ou intervalo de meses no mesmo ano." });
  if (!m) return erro();
  const [, dia, inicio, fim, a] = m;
  if (fim && (dia || meses.indexOf(fim) < meses.indexOf(inicio))) return erro();
  if (dia) {
    const d = Number(dia);
    const max = new Date(Date.UTC(Number(a), meses.indexOf(inicio) + 1, 0)).getUTCDate();
    if (d < 1 || d > max || String(d) !== dia) erro();
  }
});
const base = {
  tipo: z.literal("revista"),
  titulo: texto(LIMITES.titulo),
  subtitulo: opcional(LIMITES.titulo),
  localPublicacao: texto(200),
  editora: texto(200),
  issn: campoOpcional(z.string().trim().regex(/^\d{4}-\d{3}[\dX]$/, "Use o formato 0000-0000 ou 0000-000X.")),
  notas: notasSchema,
  online: z.boolean().default(false),
  url: campoOpcional(urlSchema.max(LIMITES.url)),
  dataAcesso: campoOpcional(z.iso.date({ error: "Data de acesso inválida (use AAAA-MM-DD)." })),
};
const colecao = {
  anoInicio: ano,
  encerrada: z.boolean(),
  anoFim: campoOpcional(ano),
  periodicidade: opcional(100),
};
// DOI na coleção eletrônica: cobertura explicitamente descrita em 7.7.2.
const schemaColecao = z.strictObject({ ...base, ...colecao,
  modalidade: z.literal("colecaoCompleta"),
  doi: campoOpcional(z.string().trim().max(500).regex(/^10\.\d{4,9}\/\S+$/, "Informe o DOI sem https://doi.org/.")),
});
const schemaParte = z.strictObject({ ...base, ...colecao,
  modalidade: z.literal("parteColecao"),
  anoInicioConsultado: ano,
  anoFimConsultado: ano,
});
const schemaFasciculo = z.strictObject({ ...base,
  modalidade: z.literal("fasciculoCompleto"),
  numeracaoAno: opcional(100),
  volume: opcional(100),
  numero: opcional(100),
  tomo: opcional(100),
  parte: opcional(100),
  dataPublicacao,
  identificacaoEspecial: opcional(300),
});
export const documentoRevistaSchema = z.discriminatedUnion("modalidade", [schemaColecao, schemaParte, schemaFasciculo])
  .superRefine((d, ctx) => {
    const erro = (campo, message) => ctx.addIssue({ code: "custom", path: [campo], message });
    if (d.online) {
      if (!d.url) erro("url", "URL obrigatória para publicação online.");
      if (!d.dataAcesso) erro("dataAcesso", "Data de acesso obrigatória para publicação online.");
    } else if (d.url || d.dataAcesso || d.doi) erro("online", "URL, acesso e DOI desta cobertura são exclusivos de publicação online.");
    if (d.modalidade !== "fasciculoCompleto") {
      if (d.encerrada && !d.anoFim) erro("anoFim", "Informe o ano de encerramento.");
      if (!d.encerrada && d.anoFim) erro("anoFim", "Coleção em circulação não tem ano de encerramento.");
      if (d.anoFim && d.anoFim < d.anoInicio) erro("anoFim", "O encerramento não pode anteceder o início.");
    }
    if (d.modalidade === "parteColecao") {
      if (d.anoInicioConsultado < d.anoInicio) erro("anoInicioConsultado", "O período não pode anteceder a coleção.");
      if (d.anoFimConsultado < d.anoInicioConsultado) erro("anoFimConsultado", "O final não pode anteceder o início consultado.");
      if (d.anoFim && d.anoFimConsultado > d.anoFim) erro("anoFimConsultado", "O período não pode ultrapassar o encerramento.");
    }
  });
