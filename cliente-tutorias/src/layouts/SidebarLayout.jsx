import React, { useState } from 'react';
import { LogOut, Menu, X, User } from 'lucide-react'; // Agregamos X para cerrar
import { useNavigate } from 'react-router-dom';

const SidebarLayout = ({ children, title, userName, menuItems, activeTab, setActiveTab }) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false); // Estado para móvil
  const navigate = useNavigate();

  return (
    <div className="flex h-screen bg-gray-100 font-sans">
      
      {/* --- OVERLAY OSCURO (Solo Móvil) --- */}
      {/* Si el menú está abierto en móvil, oscurecemos el fondo */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden"
          onClick={() => setIsMobileOpen(false)}
        ></div>
      )}

      {/* --- SIDEBAR (Barra Lateral) --- */}
      <aside 
        className={`
          fixed inset-y-0 left-0 z-30 w-64 bg-primary text-white shadow-xl transform transition-transform duration-300 ease-in-out
          md:translate-x-0 md:static md:inset-0 
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Header del Sidebar */}
        <div className="p-4 flex items-center justify-between border-b border-white/10 h-16">
          <span className="font-bold text-xl tracking-wide">Mentor TEC</span>
          {/* Botón cerrar solo visible en móvil */}
          <button onClick={() => setIsMobileOpen(false)} className="md:hidden p-1 hover:bg-white/10 rounded">
            <X size={24} />
          </button>
        </div>

        {/* Lista de Menú */}
        <nav className="flex-1 px-3 py-6 space-y-2 overflow-y-auto">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setIsMobileOpen(false); // Cerrar menú al hacer clic en móvil
              }}
              className={`flex items-center w-full px-4 py-3 rounded-lg transition-all duration-200 group
                ${activeTab === item.id 
                  ? 'bg-white text-primary font-bold shadow-md' 
                  : 'text-gray-300 hover:bg-white/10 hover:text-white'
                }`}
            >
              <div className={`mr-3 ${activeTab === item.id ? 'text-primary' : 'text-gray-400 group-hover:text-white'}`}>
                  {item.icon}
              </div>
              <span className="text-sm">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Footer del Sidebar (Usuario) */}
        <div className="p-4 border-t border-white/10 bg-black/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white border border-white/20">
              <User size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{userName}</p>
              <p className="text-xs text-gray-400">Sesión Activa</p>
            </div>
            <button onClick={() => navigate('/login')} className="p-2 hover:bg-red-500/20 hover:text-red-300 rounded-full transition">
              <LogOut size={18}/>
            </button>
          </div>
        </div>
      </aside>

      {/* --- CONTENIDO PRINCIPAL --- */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Header Superior (Móvil y Escritorio) */}
        <header className="bg-white shadow-sm z-10 h-16 flex items-center justify-between px-4 md:px-8">
            <div className="flex items-center gap-3">
                {/* Botón Hamburguesa (Solo Móvil) */}
                <button 
                  onClick={() => setIsMobileOpen(true)}
                  className="md:hidden p-2 -ml-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  <Menu size={24} />
                </button>
                <h2 className="text-lg md:text-xl font-bold text-gray-800 truncate">{title}</h2>
            </div>
            
            {/* Logo o Badge pequeño a la derecha */}
            <div className="hidden md:block">
               <span className="text-xs font-semibold text-primary bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
                 Sistema de Gestión Académica
               </span>
            </div>
        </header>

        {/* Área de Scroll del Contenido */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 p-4 md:p-8">
          <div className="max-w-6xl mx-auto">
             {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default SidebarLayout;