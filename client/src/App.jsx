import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { CompareProvider } from './context/CompareContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CompareModal from './components/CompareModal';
import { AdminRoute, ProtectedRoute } from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import MarketplacePage from './pages/MarketplacePage';
import GadgetDetailsPage from './pages/GadgetDetailsPage';
import AddGadgetPage from './pages/AddGadgetPage';
import ExchangesPage from './pages/ExchangesPage';
import StudentDashboardPage from './pages/StudentDashboardPage';
import ProfilePage from './pages/ProfilePage';
import MessagesPage from './pages/MessagesPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <CompareProvider>
            <BrowserRouter>
              <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
                <Navbar />
                <main className="flex-1">
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/verify-email" element={<VerifyEmailPage />} />
                    <Route path="/marketplace" element={<MarketplacePage />} />
                    <Route path="/gadgets/:id" element={<GadgetDetailsPage />} />

                    <Route
                      path="/add-gadget"
                      element={
                        <ProtectedRoute>
                          <AddGadgetPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/edit-gadget/:id"
                      element={
                        <ProtectedRoute>
                          <AddGadgetPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/exchanges"
                      element={
                        <ProtectedRoute>
                          <ExchangesPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute>
                          <StudentDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute>
                          <ProfilePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/messages"
                      element={
                        <ProtectedRoute>
                          <MessagesPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin"
                      element={
                        <AdminRoute>
                          <AdminDashboardPage />
                        </AdminRoute>
                      }
                    />
                  </Routes>
                </main>
                <Footer />
                <CompareModal />
              </div>
            </BrowserRouter>
          </CompareProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
