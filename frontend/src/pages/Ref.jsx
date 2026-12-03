import React, { useState } from "react";
import Styles from "./fundoSite.module.css";
import styles from "./fundoRefs.module.css";
import style from "./Ref.module.css";
import { useNavigate, useLocation } from 'react-router-dom';

import { apiFetch } from '../services/api.js';

export default function Ref() {

  const navigate = useNavigate();
  const location = useLocation();

  const estado = location.state || {};
  const referencia = estado.referencia;
  const citacao = estado.citacao;


  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  async function salvar() {
    setSalvando(true);
    setErro('');
    try {
      await apiFetch('/references', { method: 'POST', body: estado.documento, idempotencyKey: estado.chave });
      navigate('/Referencias', { replace: true, state: { mensagem: 'Referência salva.' } });
    } catch (error) {
      setErro(error.message);
    } finally { setSalvando(false); }
  }

  function renderSegmentos(segmentos) {
    if (!segmentos) return null;
    return segmentos.map((segmento, index) => {
      if (segmento.destaque === "italico") {
        return <em key={index}>{segmento.texto}</em>;
      }
      if (segmento.destaque === "negrito") {
        return <strong key={index}>{segmento.texto}</strong>;
      }
      return <span key={index}>{segmento.texto}</span>;
    });
  }

  return (
    <div className={Styles.pagina}>


      <main className={style.containerReferencias}>

        <h3 className={styles.tituloFormulario}>
          REFERÊNCIA E CITAÇÃO:
        </h3>

        {referencia && citacao ? (
          <div className={style.saidaResultado}>

            <div className={styles.campo}>
              <label className={styles.labelEscuro}>
                Referência:
              </label>
              <div className={style.valorReferencia}>
                {renderSegmentos(referencia.segmentos)}
              </div>
            </div>

            <div className={styles.campo}>
              <label className={styles.labelEscuro}>
                Citação indireta (chamada entre parênteses):
              </label>
              <div className={style.valorReferencia}>
                {renderSegmentos(citacao.chamada.segmentos)}
              </div>
            </div>

            {estado.documento && <button disabled={salvando} className={styles.btnGerar} onClick={salvar}>{salvando ? 'Salvando…' : 'Salvar referência'}</button>}
            {erro && <p role="alert">{erro}</p>}
          </div>
        ) : (
          <div className={style.semResultado}>
            <p>Gere uma referência primeiro.</p>
            <button
              className={styles.btnGerar}
              onClick={() => navigate("/Livros")}
            >
              Ir para o formulário
            </button>
          </div>
        )}

        <button
          type="button"
          className={styles.btnGerar}
          onClick={() => navigate("/InicioPage")}
        >
          Voltar
        </button>

      </main>

    </div>
  );
}
