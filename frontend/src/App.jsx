import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layout/MainLayout';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Marketplace from './pages/Marketplace';
import MyCreations from './pages/MyCreations';
import MyLicenses from './pages/MyLicenses';
import AddCreation from './pages/AddCreation';
import Settings from './pages/Settings';
import ProtectedRoute from './components/ProtectedRoute';
import './App.css';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path='/login' element={<Login />} />
        <Route path='/signup' element={<Signup />} />
        <Route path='/' element={<MainLayout />}>
          <Route index element={<Navigate to='/dashboard' replace />} />
          <Route
            path='dashboard'
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route path='marketplace'  element={<Marketplace />} />
          <Route
            path='my-creations'
            element={
              <ProtectedRoute>
                <MyCreations />
              </ProtectedRoute>
            }
          />
          <Route
            path='my-licenses'
            element={
              <ProtectedRoute>
                <MyLicenses />
              </ProtectedRoute>
            }
          />
          <Route
            path='add-creation'
            element={
              <ProtectedRoute>
                <AddCreation />
              </ProtectedRoute>
            }
          />
          <Route path='settings'     element={<Settings />} />
        </Route>
        <Route path='*' element={<Navigate to='/login' replace />} />
      </Routes>
    </BrowserRouter>
  );
}
