
import { lazy, Suspense } from 'react'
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
const SignProtectPage = lazy(() => import('./pages/SignProtectPage'))
const ExtractPage = lazy(() => import('./pages/ExtractPage'))
const AdvancedToolsPage = lazy(() => import('./pages/AdvancedToolsPage'))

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
      <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-[#faf9fc]"><p className="text-sm font-semibold text-purple-600">Loading DocuFlow...</p></main>}>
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
        <Route path="/sign-pdf" element={<SignProtectPage />} />
        <Route path="/protect-pdf" element={<SignProtectPage />} />
        <Route path="/redact-pdf" element={<SignProtectPage />} />
        <Route path="/extract-text" element={<ExtractPage />} />
        <Route path="/extract-images" element={<ExtractPage />} />
        <Route path="/html-to-pdf" element={<AdvancedToolsPage tool="html" />} />
        <Route path="/ocr-pdf" element={<AdvancedToolsPage tool="ocr" />} />
        <Route path="/compare-pdf" element={<AdvancedToolsPage tool="compare" />} />
        <Route path="/translate-pdf" element={<AdvancedToolsPage tool="translate" />} />
        <Route path="/scan-to-pdf" element={<AdvancedToolsPage tool="scan" />} />
        <Route path="/office-conversions" element={<AdvancedToolsPage tool="office" />} />
        <Route
          path="*"
          element={<ComingSoon title="Page not found" />}
        />
      </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
