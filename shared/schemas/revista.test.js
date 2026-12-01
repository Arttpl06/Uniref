import test from "node:test";
import assert from "node:assert/strict";
import { documentoRevistaSchema as schema } from "./revista.js";
const base = { tipo: "revista", titulo: "Revista de Tecnologia", localPublicacao: "Fortaleza", editora: "Editora Exemplo" };
const c = { ...base, modalidade: "colecaoCompleta", anoInicio: "2010", encerrada: false };
const p = { ...base, modalidade: "parteColecao", anoInicio: "2010", encerrada: true, anoFim: "2024", anoInicioConsultado: "2015", anoFimConsultado: "2020" };
const f = { ...base, modalidade: "fasciculoCompleto", dataPublicacao: "mar. 2025" };
for (const [nome, d] of Object.entries({colecao:c, parte:p, fasciculo:f})) test("aceita " + nome, () => assert.equal(schema.safeParse(d).success,true));
test("normaliza opcionais e espaços",()=>{const d=schema.parse({...c,titulo:"  Revista  ",subtitulo:"  ",notas:""});assert.equal(d.titulo,"Revista");assert.equal(d.subtitulo,null);assert.equal(d.notas,null);});
for (const [nome, entrada] of [
 ["título vazio", {...c,titulo:" "}], ["editora vazia", {...c,editora:""}], ["local ausente", {...c,localPublicacao:undefined}],
 ["modalidade desconhecida", {...c,modalidade:"outra"}], ["autores não aplicáveis", {...c,autores:[]}], ["campo de outra modalidade", {...c,volume:"1"}],
 ["fim obrigatório", {...c,encerrada:true}], ["fim em coleção aberta", {...c,anoFim:"2024"}], ["fim anterior ao início", {...c,encerrada:true,anoFim:"2000"}],
 ["consulta anterior à coleção", {...p,anoInicioConsultado:"2000"}], ["consulta posterior ao encerramento", {...p,anoFimConsultado:"2025"}], ["consulta invertida", {...p,anoFimConsultado:"2014"}],
 ["online incompleto", {...c,online:true}], ["URL inválida", {...c,online:true,url:"ftp://example.org",dataAcesso:"2026-12-01"}],
 ["acesso impossível", {...c,online:true,url:"https://example.org",dataAcesso:"2026-02-30"}], ["URL em impresso", {...c,url:"https://example.org"}],
 ["ISSN malformado", {...c,issn:"abcd"}], ["DOI em impresso", {...c,doi:"10.1234/exemplo"}],
 ["dia inexistente", {...f,dataPublicacao:"31 fev. 2025"}], ["mês não abreviado", {...f,dataPublicacao:"março 2025"}], ["data vazia", {...f,dataPublicacao:""}], ["intervalo invertido", {...f,dataPublicacao:"mar./jan. 2025"}],
 ["ano de coleção incerto ainda não suportado", {...c,anoInicio:"[2010?]"}], ["suporte físico não homologado", {...c,suporteFisico:{meio:"cdrom"}}],
]) test("rejeita " + nome, ()=>assert.equal(schema.safeParse(entrada).success,false));
