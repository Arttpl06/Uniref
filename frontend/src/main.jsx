import React from 'react'
import { createRoot } from 'react-dom/client'
import 'bootstrap/dist/css/bootstrap.min.css'
import LoginPage from './pages/LoginPage.jsx'
import PasswordRecoveryPage from './pages/PasswordRecoveryPage.jsx'
import PasswordVerificationPage from './pages/PasswordVerificationPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import Livros from './pages/livros.jsx'
import InicioPage from './pages/inicoPage.jsx'
import Dicionarios from './pages/dicionarios.jsx'
import RelatorioTec from './pages/relatorioTecnico.jsx'
import Cabecalho from './components/Cabecalho.jsx'
import Institucional from './pages/Institucional.jsx'
import Perfil from './pages/Perfil.jsx'
import Referencias from './pages/Referencias.jsx'
import FormularioObra from './pages/FormularioObra.jsx'
import Ref from './pages/Ref.jsx'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { camposAusentes } from './services/firebase.js'


createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {camposAusentes.length ? (
      <main className="container py-5" lang="pt-BR">
        <h1>Configuração do UniRef pendente</h1>
        <p>Para abrir o login, configure o aplicativo Web do Firebase.</p>
        {import.meta.env.DEV && <>
          <p>Preencha <code>frontend/.env.local</code> com os dados do app Web e reinicie o Vite.</p>
          <p>Campos pendentes: {camposAusentes.join(', ')}.</p>
        </>}
      </main>
    ) : <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/LoginPage" element={<LoginPage />} />
          <Route path="/RegisterPage" element={<RegisterPage />} />
          <Route path="/PasswordRecoveryPage" element={<PasswordRecoveryPage />} />
          <Route path="/PasswordVerificationPage" element={<PasswordVerificationPage />} />

          <Route element={<ProtectedRoute />}>
          <Route element={<Cabecalho />}>
            <Route path="/InicioPage" element={<InicioPage />} />
            <Route path="/Ref" element={<Ref />} />
            <Route path="/Livros" element={<Livros />} />
            <Route path="/Dicionários" element={<FormularioObra key="dicionario" tipo="dicionario" />} />
            <Route path="/Enciclopédias" element={<Dicionarios />} />
            <Route path="/Relatório Técnico" element={<RelatorioTec />} />
            <Route path="/Teses, Dissertações e TCC's" element={<FormularioObra key="trabalhoAcademico" tipo="trabalhoAcademico" />} />
            <Route path="/Artigos" element={<FormularioObra key="artigoPeriodico" tipo="artigoPeriodico" />} />
            <Route path="/Revistas" element={<FormularioObra key="revista" tipo="revista" />} />
            <Route path="/Jurisprudencia" element={<FormularioObra key="jurisprudencia" tipo="jurisprudencia" />} />
            <Route path="/Referencias" element={<Referencias />} />
            <Route path="/Perfil" element={<Perfil />} />
            {['Ajuda', 'Sobre', 'Contato'].map(pagina => <Route key={pagina} path={'/' + pagina} element={<Institucional pagina={pagina} />} />)}
          </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>}
  </React.StrictMode>,
)
