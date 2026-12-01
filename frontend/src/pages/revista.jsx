import React, { useState } from "react";
import Styles from "./fundoSite.module.css";
import styles from "./fundoRefs.module.css";
import style from "./livros.module.css";
import logoUniforBranca from "../assets/logoUniforBranca.png"
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { apiFetch } from '../services/api.js';

export default function Revista() {

  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [formulario, setFormulario] = useState({
      colecao: "não classificada",
      titulo: "",
      local: "",
      tipoPagina: "Nº de páginas",
      quantidadePaginas: "",
      online: "Não",
      ano: "",
      subtitulo: "",
      editora: "",
      serie: "",
      responsabilidade: "Autor da Obra",
      edicao: "",
      notas: "",
      tipoSuporteFisico: "Nenhum",
      qtdSuporteFisico: "",
      outroSuporteFisico: "",
      URL: "",
      Subordinação: "",
      dataAcesso: ""
  });

  const [carregando, setCarregando] = useState(false);

  const handleChange = (e) => {
      const { name, value } = e.target;

      setFormulario((anterior) => ({
          ...anterior,
          [name]: value
      }));
  };

  const campoOpcional = (valor) => {
      if (typeof valor === "string" && valor.trim() === "") return null;
      return valor;
  };

  const mapearTipoPagina = (valor) => {
      switch (valor) {
          case "Nº de páginas": return "paginas";
          case "Volumes": return "volumes";
          case "Folhas": return "folhas";
          default: return "paginas";
      }
  };

  const mapearSuporteFisico = (valor) => {
      switch (valor) {
          case "Nenhum": return "nenhum";
          case "CD-ROM": return "cdrom";
          case "DVD": return "dvd";
          case "E-Book": return "ebook";
          case "Blu-ray": return "blu_ray";
          case "Outro": return "outro";
          default: return "nenhum";
      }
  };

  const montarDocumento = () => {
      const f = formulario;
      const autores = [];
      let autoria = "conhecida";
      let quantidadeAutores = null;

      if (f.tipoAutor === "Desconhecido") {
          autoria = "desconhecida";
      } else if (f.tipoAutor === "Pessoa(s) Física(s)") {
          quantidadeAutores = Number(f.quantidadeAutores) || 1;
          const nomes = [f.autor];
          for (let i = 2; i <= 10; i += 1) {
              nomes.push(f[`autor${i}`]);
          }
          for (const nome of nomes) {
              if (nome && nome.trim() !== "") {
                  autores.push({ tipo: "pessoa", nome });
              }
          }
      } else if (f.tipoAutor === "Pessoa(s) Jurídica(s)") {
          // O formulário tem um único campo de instituição.
          quantidadeAutores = 1;
          if (f.autor && f.autor.trim() !== "") {
              autores.push({
                  tipo: "instituicao",
                  nomeInstituicao: f.autor,
                  subordinacao: campoOpcional(f["Subordinação"]),
              });
          }
      }

      // Campos opcionais do schema são omitidos quando vazios: o schema
      // aplica o default null, mas não aceita null explícito.
      const suporteFisico = f.tipoSuporteFisico === "Nenhum"
          ? { meio: "nenhum" }
          : {
              meio: mapearSuporteFisico(f.tipoSuporteFisico),
              ...(f.tipoSuporteFisico === "Outro"
                  ? { outroMeio: f.outroSuporteFisico }
                  : {}),
              ...(f.tipoSuporteFisico !== "E-Book"
                  ? { quantidade: f.qtdSuporteFisico }
                  : {}),
          };

      const numeracaoPaginas = f.quantidadePaginas && f.quantidadePaginas.trim() !== ""
          ? { tipo: mapearTipoPagina(f.tipoPagina), valor: f.quantidadePaginas }
          : undefined;

      const online = f.online === "Sim";

      return {
          tipo: "livro",
          autoria,
          quantidadeAutores: autoria === "conhecida" ? quantidadeAutores : null,
          responsabilidade: f.responsabilidade || "Autor da Obra",
          abreviacao:
              autoria === "conhecida" &&
              quantidadeAutores >= 4 &&
              f.abreviada === "Sim",
          autores,
          titulo: f.titulo,
          subtitulo: campoOpcional(f.subtitulo),
          outraResponsabilidade: campoOpcional(f.tipoResponsa),
          serie: campoOpcional(f.serie),
          edicao: campoOpcional(f.edicao),
          localPublicacao: f.local,
          editora: f.editora,
          anoPublicacao: f.ano,
          notas: campoOpcional(f.notas),
          online,
          url: online ? campoOpcional(f.URL) : null,
          dataAcesso: online ? campoOpcional(f.dataAcesso) : null,
          numeracaoPaginas,
          suporteFisico,
      };
  };

  const handleSubmit = async (e) => {
      e.preventDefault();

      setCarregando(true);

      try {
          const documento = montarDocumento();

          const [referencia, citacao] = await Promise.all([
              apiFetch('/references/preview', {
                  method: 'POST',
                  body: documento,
                  authenticated: false,
              }),
              apiFetch('/citations/preview', {
                  method: 'POST',
                  body: { fonte: { documento } },
                  authenticated: false,
              }),
          ]);

          navigate('/Ref', {
              state: { referencia: referencia.data, citacao: citacao.data },
          });
      } catch (erro) {
          const detalhes = (erro.fields || [])
              .map((campo) => campo.message)
              .join('\n');

          alert(detalhes || erro.message || 'Falha ao gerar referência e citação.');
      } finally {
          setCarregando(false);
      }
  };


  const [perfilAberto, setPerfilAberto] = useState(false);

  const [pesquisa, setPesquisa] = useState("");

  function alternarPerfil() {
    setPerfilAberto(!perfilAberto);
  }


  return (
    <div className={Styles.pagina}>

      <header className={Styles.cabecalho}>

        <img src={logoUniforBranca} alt="logoUnifor" className={Styles.logo}/>

        <nav className={Styles.navegacao}>
          <a href="#inicio">
            Início
          </a>

          <a href="#ajuda">Ajuda</a>
          <a href="#sobre">Sobre</a>
          <a href="#contato">Contato</a>
        </nav>

        <div className={Styles.pesquisa}>

          <input
            type="text"
            placeholder="Pesquisar Referências"
            value={pesquisa}
            onChange={(e) => setPesquisa(e.target.value)}
          />

          <button
            aria-label="Pesquisar"
            onClick={() => console.log("Pesquisa:", pesquisa)}
          >
            <svg viewBox="0 0 24 24">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="M15.5 15.5L21 21" />
            </svg>
          </button>

        </div>

        <div className={Styles.perfilContainer}>

          <button
            className={Styles.perfilBotao}
            onClick={alternarPerfil}
            aria-label="Abrir perfil"
          >
            <span className={Styles.avatar}></span>

            <span className={Styles.setaPerfil}>
              {perfilAberto ? "⌃" : "⌄"}
            </span>
          </button>

          {perfilAberto && (
            <div className={Styles.menuPerfil}>

              <div className={Styles.usuario}>
                <span>Você acessou como:</span>
                <strong>{user?.displayName || user?.email}</strong>
              </div>

              <button>Gerenciar Referências</button>
              <button>Criar e Editar Coleções</button>
              <button>Atualizar Perfil</button>

              <div className={Styles.areaSair}>
                <button onClick={logout}>Sair</button>
              </div>

            </div>
          )}

        </div>

      </header>

      <main className={style.containerReferencias}>

          <h3 className={styles.tituloFormulario}>
              ELABORAR REFERÊNCIA A LIVROS:
          </h3>

          <form
              className={style.formReferencias}
              onSubmit={handleSubmit}
          >

          <section className={styles.coluna}>

              <div className={styles.campo}>
                  <label className={styles.labelEscuro}>Título*</label>
                  <input
                      className={styles.inputEscuro}
                      type="text"
                      name="titulo"
                      placeholder="Título do livro"
                      value={formulario.titulo}
                      onChange={handleChange}
                      required
                  />
              </div>

              {/* SUBTÍTULO */}
              <div className={styles.campo}>
                  <label className={styles.labelEscuro}>
                      Subtítulo
                  </label>

                  <input
                      className={styles.inputEscuro}
                      type="text"
                      name="subtitulo"
                      placeholder="subtítulo do livro"
                      value={formulario.subtitulo}
                      onChange={handleChange}
                  />
              </div>


            <div className={styles.campo}>
                  <label className={styles.labelEscuro}>Local (Publicação)*</label>
                  <input
                      className={styles.inputEscuro}
                      type="text"
                      name="local"
                      placeholder="Ex: Florianópolis"
                      value={formulario.local}
                      onChange={handleChange}
                  />
              </div>

              {/* EDITORA */}
              <div className={styles.campo}>
                  <label className={styles.labelEscuro}>
                      Editora*
                  </label>

                  <input
                      className={styles.inputEscuro}
                      type="text"
                      name="editora"
                      placeholder="Ex: Premius Editora"
                      value={formulario.editora}
                      onChange={handleChange}
                      required
                  />
              </div>

              <div className={styles.campo}>
                  <label className={styles.labelEscuro}>Ano(aaaa)*</label>
                  <input
                      className={styles.inputEscuro}
                      type="text"
                      name="ano"
                      placeholder="Ex: 2026"
                      value={formulario.ano}
                      onChange={handleChange}
                      required
                  />
              </div>

              <div className={styles.campo}>
                  <label className={styles.labelEscuro}>Nº de páginas, volumes ou folhas</label>

                  <div className={styles.campoDuplo}>
                      <select
                          className={styles.inputEscuro}
                          name="tipoPagina"
                          value={formulario.tipoPagina}
                          onChange={handleChange}
                      >
                          <option>Nº de páginas</option>
                          <option>Volumes</option>
                          <option>Folhas</option>
                      </select>

                      <input
                          className={styles.inputEscuro}
                          type="number"
                          name="quantidadePaginas"
                          placeholder="Ex: 326"
                          value={formulario.quantidadePaginas}
                          onChange={handleChange}
                      />
                  </div>
              </div>

          </section>

          <section className={styles.coluna}>

              {/* SÉRIE */}
              <div className={styles.campo}>
                  <label className={styles.labelEscuro}>
                      Série
                  </label>

                  <input
                      className={styles.inputEscuro}
                      type="text"
                      name="serie"
                      placeholder="Ex: Vaga-lume, v. 12"
                      value={formulario.serie}
                      onChange={handleChange}
                  />
              </div>


            <div className={styles.campo}>
                  <label className={styles.labelEscuro}>Descrição Física do Suporte</label>

                  <div className={styles.campoDuplo}>
                      <select
                          className={styles.inputEscuro}
                          name="tipoSuporteFisico"
                          value={formulario.tipoSuporteFisico}
                          onChange={handleChange}
                      >
                          <option>Nenhum</option>
                          <option>CD-ROM</option>
                          <option>DVD</option>
                          <option>E-Book</option>
                          <option>Blu-ray</option>
                          <option>Outro</option>
                      </select>

                        {formulario.tipoSuporteFisico !== "Nenhum" && formulario.tipoSuporteFisico !== "E-Book" &&(
                            <input
                                className={styles.inputEscuro}
                                type="number"
                                name="qtdSuporteFisico"
                                placeholder="Ex: 2"
                                value={formulario.qtdSuporteFisico}
                                onChange={handleChange}
                            />
                        )}
                  </div>
              </div>



                {formulario.tipoSuporteFisico === "Outro" && (
                    <div className={styles.campo}>
                        <label className={styles.labelEscuro}>
                            Outro Suporte Físico
                        </label>

                        <input
                            className={styles.inputEscuro}
                            type="text"
                            name="outroSuporteFisico"
                            placeholder="Ex: pen drive"
                            value={formulario.outroSuporteFisico}
                            onChange={handleChange}
                        />
                    </div>
                )}


              {/* NOTAS */}
              <div className={styles.campo}>
                  <label className={styles.labelEscuro}>
                      Notas
                  </label>

                  <input
                      className={styles.inputEscuro}
                      type="text"
                      name="notas"
                      placeholder="Ex: Edição comemorativa"
                      value={formulario.notas}
                      onChange={handleChange}
                  />
              </div>

              <div className={styles.campo}>
                  <label className={styles.labelEscuro}>On-Line?</label>
                  <select className={styles.inputEscuro} name="online" value={formulario.online} onChange={handleChange}>
                      <option>Não</option>
                      <option>Sim</option>
                  </select>
              </div>

                {formulario.online === "Sim" && (
                    <div className={styles.campo}>
                        <label className={styles.labelEscuro}>
                            Endereço (URL)
                        </label>

                        <input
                            className={styles.inputEscuro}
                            type="text"
                            name="URL"
                            placeholder="Ex: https..."
                            value={formulario.URL}
                            onChange={handleChange}
                        />
                    </div>
                )}

                {formulario.online === "Sim" && (
            <div className={styles.campo}>
                  <label className={styles.labelEscuro}>data do acesso a fonte bibliografica</label>
                  <input
                      className={styles.inputEscuro}
                      type="date"
                      name="dataAcesso"
                      value={formulario.dataAcesso}
                      onChange={handleChange}
                  />
              </div>
            )}

          </section>

          <button
              type="submit"
              className={styles.btnGerar}
              disabled={carregando}
          >
              {carregando ? "Gerando…" : "Gerar Referências e Citações"}
          </button>

          </form>

      </main>

    </div>
  );
}