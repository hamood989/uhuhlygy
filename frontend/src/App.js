import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import DepartmentView from './pages/DepartmentView';
import DivisionStaff from './pages/DivisionStaff';
import Transfers from './pages/Transfers';
import Assignments from './pages/Assignments';
import ImportExcel from './pages/ImportExcel';
import About from './pages/About';
import GuardsSchedule from './pages/GuardsSchedule';
import PledgesWarnings from './pages/PledgesWarnings';
import DailyWages from './pages/DailyWages';
import { Toaster } from './components/ui/sonner';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/department/:id"
            element={
              <ProtectedRoute>
                <DepartmentView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/division-staff"
            element={
              <ProtectedRoute>
                <DivisionStaff />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transfers/:year"
            element={
              <ProtectedRoute>
                <Transfers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/assignments/:year"
            element={
              <ProtectedRoute>
                <Assignments />
              </ProtectedRoute>
            }
          />
          <Route
            path="/guards"
            element={
              <ProtectedRoute>
                <GuardsSchedule />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pledges-warnings"
            element={
              <ProtectedRoute>
                <PledgesWarnings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/daily-wages"
            element={
              <ProtectedRoute>
                <DailyWages />
              </ProtectedRoute>
            }
          />
          <Route
            path="/import"
            element={
              <ProtectedRoute>
                <ImportExcel />
              </ProtectedRoute>
            }
          />
          <Route
            path="/about"
            element={
              <ProtectedRoute>
                <About />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
      <Toaster position="top-center" dir="rtl" />
    </AuthProvider>
  );
}

export default App;