import { Navigate, Route, Routes } from 'react-router'
import AreaLayout from './components/area/AreaLayout.tsx'
import AdminHome from './pages/admin/AdminHome.tsx'
import { adminMenu } from './pages/admin/menu.ts'
import PublishingPause from './pages/admin/PublishingPause.tsx'
import UserForm from './pages/admin/UserForm.tsx'
import UserList from './pages/admin/UserList.tsx'
import AppHome from './pages/app/AppHome.tsx'
import CampaignForm from './pages/app/CampaignForm.tsx'
import CampaignList from './pages/app/CampaignList.tsx'
import { appMenu } from './pages/app/menu.ts'
import PostStory from './pages/app/PostStory.tsx'
import ProfileForm from './pages/app/ProfileForm.tsx'
import ProfileList from './pages/app/ProfileList.tsx'
import PublicationList from './pages/app/PublicationList.tsx'
import StoryForm from './pages/app/StoryForm.tsx'
import StoryList from './pages/app/StoryList.tsx'
import Landing from './pages/Landing.tsx'
import Login from './pages/Login.tsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/app" element={<AreaLayout key="app" menu={appMenu} />}>
        <Route index element={<AppHome />} />
        <Route path="instagram/perfil" element={<ProfileList />} />
        <Route path="instagram/perfil/novo" element={<ProfileForm key="novo" />} />
        <Route path="instagram/perfil/:id" element={<ProfileForm />} />
        <Route path="instagram/post-story" element={<PostStory />} />
        <Route path="instagram/stories" element={<StoryList />} />
        <Route path="instagram/stories/:id" element={<StoryForm />} />
        <Route path="instagram/campanhas" element={<CampaignList />} />
        <Route path="instagram/campanhas/nova" element={<CampaignForm key="nova" />} />
        <Route path="instagram/campanhas/:id" element={<CampaignForm />} />
        <Route path="instagram/envios" element={<PublicationList />} />
      </Route>
      <Route path="/admin" element={<AreaLayout key="admin" menu={adminMenu} adminOnly />}>
        <Route index element={<AdminHome />} />
        <Route path="envios" element={<PublishingPause />} />
        <Route path="usuarios" element={<UserList />} />
        <Route path="usuarios/novo" element={<UserForm key="novo" />} />
        <Route path="usuarios/:id" element={<UserForm />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
