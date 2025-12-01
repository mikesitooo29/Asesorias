import React from 'react';
import { LogOut } from 'lucide-react'; 

const MainLayout = ({ children, title, userName, role }) => {
  return (
    <div className="min-h-screen flex flex-col bg-background font-sans">
      {/* Header */}
      <header className="bg-primary text-white shadow-md">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-bold tracking-wide">Tutorías Académicas</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="font-semibold text-sm">{userName}</p>
              <p className="text-xs text-gray-300 uppercase tracking-wider">{role}</p>
            </div>
            <button 
              className="p-2 hover:bg-primary-dark rounded-full transition-colors"
              title="Cerrar Sesión"
              onClick={() => window.location.href = '/login'}
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="flex-grow container mx-auto px-4 py-8">
        <div className="bg-surface rounded-lg shadow-lg p-6 min-h-[500px]">
          <h2 className="text-2xl font-bold text-primary mb-6 border-b border-gray-100 pb-4">
            {title}
          </h2>
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-primary-dark text-white py-6 text-center text-sm">
        <p className="opacity-80">&copy; {new Date().getFullYear()} Gestión de Tutorías Académicas - TecNm.</p>
      </footer>
    </div>
  );
};

export default MainLayout;
