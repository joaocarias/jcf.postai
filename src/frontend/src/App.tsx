import { Navigate, Route, Routes } from 'react-router'
import AdminLayout from './pages/admin/AdminLayout.tsx'
import AdminHome from './pages/admin/AdminHome.tsx'
import UserForm from './pages/admin/UserForm.tsx'
import UserList from './pages/admin/UserList.tsx'
import Landing from './pages/Landing.tsx'
import Login from './pages/Login.tsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/admin" element={<AdminLayout />}>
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
