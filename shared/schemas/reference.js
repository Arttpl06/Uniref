import { z } from "zod";
import { documentoArtigoSchema, documentoTrabalhoSchema } from "./obras.js";
import { documentoLivroSchema, documentoDicionarioSchema } from "./livro.js";
import { documentoJurisprudenciaSchema } from "./jurisprudencia.js";
import {documentoRevistaSchema} from './revista.js'

// Registro central: escolhe o schema pelo campo "tipo".
export const documentoReferenciaSchema = z.discriminatedUnion("tipo", [
  documentoLivroSchema, documentoDicionarioSchema, documentoArtigoSchema, documentoTrabalhoSchema,
  documentoJurisprudenciaSchema,
  documentoRevistaSchema
]);
