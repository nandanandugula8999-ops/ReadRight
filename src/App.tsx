import { Route, Routes, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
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
import Signup from './pages/Signup'
import ForgotPassword from './pages/ForgotPassword'
import LegalPage from './pages/Legal'

export default function App() {
  return (
    <Routes>
      {/* Public account routes — no app navigation, per the clinician layout. */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/terms" element={<LegalPage kind="terms" />} />
      <Route path="/privacy" element={<LegalPage kind="privacy" />} />

      {/* Every clinical screen requires a signed-in clinician. */}
      <Route element={<ProtectedRoute />}>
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
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
