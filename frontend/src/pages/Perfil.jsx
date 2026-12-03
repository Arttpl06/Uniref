import { useState } from 'react';
import { updateProfile } from 'firebase/auth';
import { useAuth } from '../auth/AuthContext.jsx';
import styles from './biblioteca.module.css';

export default function Perfil() {
  const { user, syncWithBackend } = useAuth();
  const [nome, setNome] = useState(user.displayName || '');
  const [mensagem, setMensagem] = useState('');
  const [ocupado, setOcupado] = useState(false);
  async function salvar(e) {
    e.preventDefault();
    if (!nome.trim()) { setMensagem('Informe seu nome.'); return; }
    setOcupado(true);
    setMensagem('');
    let atualizado = false;
    try {
      await updateProfile(user, { displayName: nome.trim() });
      atualizado = true;
      await user.getIdToken(true);
      await syncWithBackend();
      setNome(nome.trim());
      setMensagem('Perfil atualizado.');
    } catch {
      setMensagem(atualizado ? 'Nome atualizado na conta. Salve novamente para sincronizar com a biblioteca.' : 'Não foi possível atualizar seu nome. Tente novamente.');
    } finally { setOcupado(false); }
  }
  return <main className={styles.painel}><h1>Atualizar perfil</h1>
    <form onSubmit={salvar}><label>Nome de exibição<input autoComplete="name" required maxLength={120} value={nome} onChange={e => setNome(e.target.value)} /></label>
    <label>E-mail institucional<input type="email" value={user.email || ''} readOnly /></label>
    <button disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar alterações'}</button></form><p role="status">{mensagem}</p>
  </main>;
}
