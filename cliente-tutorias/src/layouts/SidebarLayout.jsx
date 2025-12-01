import React, { useState } from 'react';
import { LogOut, Menu, ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const SidebarLayout = ({ children, title, userName, menuItems, activeTab, setActiveTab }) => {
  const [expanded, setExpanded] = useState(true); // Estado: Abierto o Cerrado
  const navigate = useNavigate();

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden font-sans">
      
      {/* --- SIDEBAR (Barra Lateral) --- */}
      <aside 
        className={`bg-primary text-white flex flex-col transition-all duration-300 shadow-xl ${
          expanded ? 'w-64' : 'w-20'
        }`}
      >
        {/* Header del Sidebar */}
        <div className="p-4 flex items-center justify-between border-b border-blue-800">
          <span className={`font-bold text-lg overflow-hidden whitespace-nowrap transition-all ${expanded ? 'w-auto' : 'w-0'}`}>
            Tutorías Tec
          </span>
          <button onClick={() => setExpanded(!expanded)} className="p-1.5 rounded-lg hover:bg-primary-dark transition">
            {expanded ? <ChevronLeft /> : <Menu />}
          </button>
        </div>

        {/* Lista de Menú */}
        <ul className="flex-1 px-3 py-4 space-y-2 overflow-y-auto">
          {menuItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => setActiveTab(item.id)}
                className={`relative flex items-center w-full py-3 px-3 my-1 font-medium rounded-md cursor-pointer transition-colors group
                  ${activeTab === item.id 
                    ? 'bg-gradient-to-tr from-green-500 to-green-400 text-white shadow-md' 
                    : 'hover:bg-primary-light text-gray-300 hover:text-white'
                  }`}
              >
                <div className="flex items-center justify-center min-w-[24px]">
                    {item.icon}
                </div>
                <span className={`overflow-hidden transition-all duration-300 ml-3 whitespace-nowrap ${expanded ? 'w-52' : 'w-0'}`}>
                  {item.label}
                </span>
                
                {/* Tooltip cuando está cerrado */}
                {!expanded && (
                  <div className={`absolute left-full rounded-md px-2 py-1 ml-6 bg-primary-dark text-white text-sm invisible opacity-0 -translate-x-3 transition-all group-hover:visible group-hover:opacity-100 group-hover:translate-x-0`}>
                    {item.label}
                  </div>
                )}
              </button>
            </li>
          ))}
        </ul>

        {/* Footer del Sidebar (Usuario) */}
        <div className="border-t border-blue-800 p-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center text-white font-bold text-lg shadow">
              {userName?.charAt(0).toUpperCase()}
            </div>
            <div className={`flex justify-between items-center overflow-hidden transition-all ${expanded ? 'w-40' : 'w-0'}`}>
              <div className="leading-4">
                <h4 className="font-semibold text-sm">{userName}</h4>
                <span className="text-xs text-gray-400">Admin</span>
              </div>
              <button onClick={() => navigate('/login')} title="Salir" className="hover:text-red-400 transition"><LogOut size={20}/></button>
            </div>
          </div>
        </div>
      </aside>

      {/* --- CONTENIDO PRINCIPAL --- */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header Superior Simple */}
        <header className="bg-white shadow-sm z-10 p-4 flex justify-between items-center">
            <h2 className="text-xl font-bold text-gray-700">{title}</h2>
            <div className="text-sm text-gray-500 italic">Sistema de Gestión Académica</div>
        </header>

        {/* Área de Scroll */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default SidebarLayout;