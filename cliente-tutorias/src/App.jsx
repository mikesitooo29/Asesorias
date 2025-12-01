import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import StudentDashboard from './pages/StudentDashboard';
import TutorDashboard from './pages/TutorDashboard'; // <-- Importar
import AdminDashboard from './pages/AdminDashboard'; // <-- Importar

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        
        {/* Rutas Principales */}
        <Route path="/student/*" element={<StudentDashboard />} />
        <Route path="/tutor/*" element={<TutorDashboard />} />
        <Route path="/admin/*" element={<AdminDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;