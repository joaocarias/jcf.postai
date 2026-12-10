import { Navigate, Route, Routes } from 'react-router'
import AreaLayout from './components/area/AreaLayout.tsx'
import AdminHome from './pages/admin/AdminHome.tsx'
import { adminMenu } from './pages/admin/menu.ts'
import ProcessList from './pages/admin/ProcessList.tsx'
import PublishingPause from './pages/admin/PublishingPause.tsx'
import UserForm from './pages/admin/UserForm.tsx'
import UserList from './pages/admin/UserList.tsx'
import AppHome from './pages/app/AppHome.tsx'
import CampaignForm from './pages/app/CampaignForm.tsx'
import CampaignList from './pages/app/CampaignList.tsx'
import { appMenu } from './pages/app/menu.ts'
import NetworkArea from './pages/app/NetworkArea.tsx'
import NewPin from './pages/app/NewPin.tsx'
import { networks } from './pages/app/networks.ts'
import PinterestCallback from './pages/app/PinterestCallback.tsx'
import PostForm from './pages/app/PostForm.tsx'
import PostList from './pages/app/PostList.tsx'
import ProfileForm from './pages/app/ProfileForm.tsx'
import ProfileList from './pages/app/ProfileList.tsx'
import PublicationList from './pages/app/PublicationList.tsx'
import SendPost from './pages/app/SendPost.tsx'
import Landing from './pages/Landing.tsx'
import Login from './pages/Login.tsx'
import Privacy from './pages/Privacy.tsx'
import Processes from './pages/Processes.tsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/privacidade" element={<Privacy />} />
      <Route path="/processos" element={<Processes />} />
      <Route path="/app" element={<AreaLayout key="app" menu={appMenu} />}>
        <Route index element={<AppHome />} />
        {networks.map((network) => (
          <Route
            key={network.id}
            path={network.path}
            // A chave separa as redes: trocar de uma para outra não pode manter os dados na tela.
            element={<NetworkArea key={network.id} network={network} />}
          >
            <Route index element={<Navigate to="perfil" replace />} />
            <Route path="perfil" element={<ProfileList />} />
            <Route path="perfil/novo" element={<ProfileForm key="novo" />} />
            <Route path="perfil/:id" element={<ProfileForm />} />
            <Route path={network.sendPath} element={<SendPost />} />
            <Route path={network.libraryPath} element={<PostList />} />
            <Route path={`${network.libraryPath}/:id`} element={<PostForm />} />
            <Route path="campanhas" element={<CampaignList />} />
            <Route path="campanhas/nova" element={<CampaignForm key="nova" />} />
            <Route path="campanhas/:id" element={<CampaignForm />} />
            <Route path="envios" element={<PublicationList />} />
            {network.id === 'pinterest' && (
              <>
                <Route path="pins/novo" element={<NewPin />} />
                <Route path="conectar" element={<PinterestCallback />} />
              </>
            )}
          </Route>
        ))}
      </Route>
      <Route path="/admin" element={<AreaLayout key="admin" menu={adminMenu} adminOnly />}>
        <Route index element={<AdminHome />} />
        <Route path="envios" element={<PublishingPause />} />
        <Route path="processos" element={<ProcessList />} />
        <Route path="usuarios" element={<UserList />} />
        <Route path="usuarios/novo" element={<UserForm key="novo" />} />
        <Route path="usuarios/:id" element={<UserForm />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
