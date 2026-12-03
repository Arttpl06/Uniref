import { z } from "zod";
import { documentoLivroSchema, validarAutoriaEAcesso } from "./livro.js";
import { campoOpcional, doiSchema } from "./common.js";

const { autoria, quantidadeAutores, autores, abreviacao, titulo, subtitulo, localPublicacao,
  anoPublicacao, online, url, dataAcesso, notas, numeracaoPaginas } = documentoLivroSchema.shape;
const base = { autoria, quantidadeAutores, autores, abreviacao, titulo, subtitulo, localPublicacao,
  online, url, dataAcesso, notas };
const texto = max => z.string().trim().min(1).max(max);
const opcional = max => campoOpcional(texto(max));

export const documentoArtigoSchema = z.strictObject({
  ...base, tipo: z.literal("artigoPeriodico"), tituloPeriodico: texto(1000),
  subtituloPeriodico: opcional(1000), numeracaoAno: opcional(50), volume: opcional(50),
  numero: opcional(50), tomo: opcional(50), paginas: opcional(100), elocalizacao: opcional(100),
  periodo: opcional(100), anoPublicacao,
  doi: doiSchema,
}).superRefine(validarAutoriaEAcesso).superRefine((d, ctx) => {
  if (!d.online && !d.paginas && !d.elocalizacao)
    ctx.addIssue({ code: "custom", path: ["paginas"], message: "Informe as páginas ou a localização eletrônica." });
});

export const documentoTrabalhoSchema = z.strictObject({
  ...base, autoria: z.literal("conhecida"), tipo: z.literal("trabalhoAcademico"),
  natureza: z.enum(["Tese", "Dissertação", "Monografia", "Trabalho de Conclusão de Curso"]),
  anoDeposito: anoPublicacao, grau: texto(100), curso: texto(300), instituicao: texto(500),
  departamento: opcional(300), dataDefesa: texto(100), doi: doiSchema, numeracaoPaginas,
}).superRefine(validarAutoriaEAcesso);
