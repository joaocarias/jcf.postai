import { Navigate, Route, Routes } from 'react-router'
import AreaLayout from './components/area/AreaLayout.tsx'
import AdminHome from './pages/admin/AdminHome.tsx'
import { adminMenu } from './pages/admin/menu.ts'
import UserForm from './pages/admin/UserForm.tsx'
import UserList from './pages/admin/UserList.tsx'
import AppHome from './pages/app/AppHome.tsx'
import Campaigns from './pages/app/Campaigns.tsx'
import { appMenu } from './pages/app/menu.ts'
import PostStory from './pages/app/PostStory.tsx'
import ProfileForm from './pages/app/ProfileForm.tsx'
import ProfileList from './pages/app/ProfileList.tsx'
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
        <Route path="instagram/campanhas" element={<Campaigns />} />
      </Route>
      <Route path="/admin" element={<AreaLayout key="admin" menu={adminMenu} adminOnly />}>
        <Route index element={<AdminHome />} />
        <Route path="usuarios" element={<UserList />} />
        <Route path="usuarios/novo" element={<UserForm key="novo" />} />
        <Route path="usuarios/:id" element={<UserForm />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
