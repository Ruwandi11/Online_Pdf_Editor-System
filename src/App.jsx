
import { BrowserRouter, Routes, Route } from 'react-router-dom'

import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import DashboardPage from './pages/DashboardPage'
import EditorPage from './pages/EditorPage'
import ToolsPage from './pages/ToolsPage'
import DocumentsPage from './pages/DocumentsPage'
import AdminPage from './pages/AdminPage'
import ProfilePage from './pages/ProfilePage'
import PDFToolsPage from './pages/PDFToolsPage'
import ImageToPDFPage from './pages/ImageToPDFPage'
import PDFToImagesPage from './pages/PDFToImagesPage'
import OrganizePDFPage from './pages/OrganizePDFPage'
import CompressPDFPage from './pages/CompressPDFPage'
import PDFCustomizationPage from './pages/PDFCustomizationPage'
import PDFPageLayoutPage from './pages/PDFPageLayoutPage'

function ComingSoon({ title }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#faf8ff] px-5 text-center">
      <h1 className="text-3xl font-bold text-[#30253e]">
        {title}
      </h1>

      <p className="mt-3 text-[#81788e]">
        This frontend page is coming soon.
      </p>

      <a href="/dashboard" className="primary-button mt-6">
        Back to Dashboard
      </a>
    </main>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route path="/login" element={<LoginPage />} />

        <Route path="/register" element={<RegisterPage />} />

        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        <Route path="/dashboard" element={<DashboardPage />} />

        <Route path="/editor" element={<EditorPage />} />

        <Route path="/tools" element={<ToolsPage />} />

        <Route path="/pdf-tools" element={<PDFToolsPage />} />

        <Route path="/documents" element={<DocumentsPage />} />

        <Route path="/admin" element={<AdminPage />} />

        <Route path="/profile" element={<ProfilePage />} />

        <Route path="/image-to-pdf" element={<ImageToPDFPage />} />

        <Route path="/pdf-to-images" element={<PDFToImagesPage />} />

        <Route path="/compress-pdf" element={<CompressPDFPage />} />

        <Route path="/pdf-customize" element={<PDFCustomizationPage />} />

        <Route path="/organize-pdf" element={<OrganizePDFPage />} />
        <Route path="/pdf-layout" element={<PDFPageLayoutPage />} />
        <Route
          path="*"
          element={<ComingSoon title="Page not found" />}
        />
      </Routes>
    </BrowserRouter>
  )
}
