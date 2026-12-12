import { Route, Routes, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import ChildDetails from './pages/ChildDetails'
import Consent from './pages/Consent'
import WhiteboardMode from './pages/WhiteboardMode'
import UploadMode from './pages/UploadMode'
import Results from './pages/Results'
import History from './pages/History'
import About from './pages/About'
import Settings from './pages/Settings'
import Login from './pages/Login'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/details" element={<ChildDetails />} />
        <Route path="/consent" element={<Consent />} />
        <Route path="/screen/whiteboard" element={<WhiteboardMode />} />
        <Route path="/screen/upload" element={<UploadMode />} />
        <Route path="/results/:id" element={<Results />} />
        <Route path="/history" element={<History />} />
        <Route path="/about" element={<About />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
