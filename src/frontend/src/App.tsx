import { Navigate, Route, Routes } from 'react-router'
import Admin from './pages/Admin.tsx'
import Landing from './pages/Landing.tsx'
import Login from './pages/Login.tsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
