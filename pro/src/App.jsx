// src/App.jsx
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

// Import Pages
import Login from './pages/login.jsx'; 
import Register from './pages/Register.jsx'; // Using the separate Register component
import Dashboard from './pages/Dashboard.jsx';
import ProfileDetail from './pages/ProfileDetail.jsx';

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    {/* Protected Routes */}
                    <Route
                        path="/dashboard"
                        element={
                            <ProtectedRoute>
                                <Dashboard />
                            </ProtectedRoute>
                        }
                    />
                    
                    {/* Dynamic Profile View (Accessed by sidebar) */}
                    <Route
                        path="/profile/:uid"
                        element={<ProtectedRoute><ProfileDetail /></ProtectedRoute>}
                    />

                    {/* Catch-all */}
                    <Route path="*" element={<h1 className="p-10">404: Page Not Found</h1>} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;