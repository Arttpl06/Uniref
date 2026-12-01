import { z } from "zod";
import {
  campoOpcional,
  urlSchema,
  LIMITES,
} from "./common.js";

// Data de publicação da jurisprudência: três campos de escrita independentes
// (dia, mês e ano), como no formulário. O ano aceita também as formas
// normativas entre colchetes, conforme 8.6.1.3 da NBR 6023:2025.
const dataPublicacaoSchema = z
  .strictObject({
    dia: campoOpcional(
      z
        .string()
        .trim()
        .regex(/^(0?[1-9]|[12]\d|3[01])$/, "Dia inválido.")
    ),
    mes: campoOpcional(
      z
        .string()
        .trim()
        .regex(/^(0?[1-9]|1[0-2])$/, "Mês inválido.")
    ),
    ano: campoOpcional(
      z
        .string()
        .trim()
        .min(1, "Informe o ano da publicação.")
        .max(LIMITES.anoPublicacao)
    ),
  })
  .optional()
  .default(null)
  .superRefine((data, ctx) => {
    if (!data) return;

    if (data.dia && !data.mes) {
      ctx.addIssue({
        code: "custom",
        path: ["mes"],
        message: "Informe o mês quando o dia for preenchido.",
      });
    }

    if ((data.dia || data.mes) && !data.ano) {
      ctx.addIssue({
        code: "custom",
        path: ["ano"],
        message: "Informe o ano quando o dia ou o mês for preenchido.",
      });
    }

    // Quando os três campos estão presentes, confere se a data existe.
    if (data.dia && data.mes && data.ano && /^\d{4}$/.test(data.ano)) {
      const iso = `${data.ano}-${String(data.mes).padStart(2, "0")}-${String(data.dia).padStart(2, "0")}`;
      if (!z.iso.date().safeParse(iso).success) {
        ctx.addIssue({
          code: "custom",
          path: ["dia"],
          message: "Data de publicação inválida.",
        });
      }
    }
  });

// Ementa é um campo de escolha + escrita:
// - "nao"       -> sem ementa na referência;
// - "completa"  -> transcrita sem colchetes;
// - "resumida"  -> o motor acrescenta a indicação de supressão [...].
const ementaSchema = z
  .strictObject({
    inclusao: z.enum(["nao", "completa", "resumida"]).default("nao"),
    texto: campoOpcional(z.string().trim().max(LIMITES.ementa)),
  })
  .superRefine((ementa, ctx) => {
    if (ementa.inclusao !== "nao" && !ementa.texto) {
      ctx.addIssue({
        code: "custom",
        path: ["texto"],
        message: "Informe o texto da ementa.",
      });
    }
    if (ementa.inclusao === "nao" && ementa.texto) {
      ctx.addIssue({
        code: "custom",
        path: ["inclusao"],
        message: "Com 'Não', não informe texto de ementa.",
      });
    }
  })
  .default({ inclusao: "nao", texto: null });

// Espelha o contrato do formulário de jurisprudência:
// documentacao/formularios/jurisprudencia.md. A ordem dos campos segue a
// ordem dos elementos na referência (NBR 6023:2025, 7.11.3 e 7.11.4).
export const documentoJurisprudenciaSchema = z
  .strictObject({
    tipo: z.literal("jurisprudencia"),

    jurisdicao: z
      .string()
      .trim()
      .min(1, "Informe a jurisdição.")
      .max(500),

    tribunal: z
      .string()
      .trim()
      .min(1, "Informe o nome da corte ou tribunal.")
      .max(LIMITES.nomeInstituicao, `O tribunal deve ter no máximo ${LIMITES.nomeInstituicao} caracteres.`),

    orgaoJulgador: campoOpcional(z.string().trim().max(500)),

    tipoDocumento: z
      .string()
      .trim()
      .min(1, "Informe o tipo de documento jurídico.")
      .max(500),

    numeroProcesso: z
      .string()
      .trim()
      .min(1, "Informe o número do processo.")
      .max(300),

    ementa: ementaSchema,

    vara: campoOpcional(z.string().trim().max(LIMITES.nomeInstituicao)),
    partes: campoOpcional(z.string().trim().max(LIMITES.ementa)),
    relator: campoOpcional(z.string().trim().max(LIMITES.nomeInstituicao)),

    // Texto livre: a NBR 6023:2025, 7.11.3, usa "julgado em" (minúsculo,
    // sem dois-pontos). O campo é livre, então o motor preserva o que o
    // usuário digitar, inclusive variações como "Julgada em:".
    dataJulgamento: campoOpcional(z.string().trim().max(100)),

    tituloPublicacao: campoOpcional(z.string().trim().max(LIMITES.titulo)),
    subtituloPublicacao: campoOpcional(z.string().trim().max(LIMITES.titulo)),
    localPublicacao: campoOpcional(z.string().trim().max(200)),
    editora: campoOpcional(z.string().trim().max(200)),

    volumeAno: campoOpcional(z.string().trim().max(100)),
    numeroPublicacao: campoOpcional(z.string().trim().max(100)),
    paginaInicial: campoOpcional(z.string().trim().max(50)),
    paginaFinal: campoOpcional(z.string().trim().max(50)),

    dataPublicacao: dataPublicacaoSchema,

    online: z.boolean().default(false),
    url: campoOpcional(urlSchema.max(LIMITES.url)),
    dataAcesso: campoOpcional(
      z.iso.date({ error: "Data de acesso inválida (use AAAA-MM-DD)." })
    ),

    notas: campoOpcional(z.string().trim().max(LIMITES.notas)),
  })
  .superRefine((documento, ctx) => {
    if (documento.online && !documento.url) {
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message: "URL é obrigatória quando online = true.",
      });
    }
    if (documento.online && !documento.dataAcesso) {
      ctx.addIssue({
        code: "custom",
        path: ["dataAcesso"],
        message: "Data de acesso é obrigatória quando online = true.",
      });
    }
    if (!documento.online && (documento.url || documento.dataAcesso)) {
      ctx.addIssue({
        code: "custom",
        path: ["online"],
        message: "URL e data de acesso só valem quando online = true.",
      });
    }
  });
