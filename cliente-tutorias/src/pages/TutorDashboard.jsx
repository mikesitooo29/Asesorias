import React, { useState, useEffect } from 'react';
import MainLayout from '../layouts/MainLayout';
import { CheckCircle, Clock, Calendar, PlusCircle, Users, ChevronDown, ChevronUp, FileText, CheckSquare } from 'lucide-react';

// --- IMPORTACIONES ROBUSTAS ---
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// --- URL DE LA API (Detecta si es local o nube) ---
const API_URL = import.meta.env.VITE_API_URL;

const TutorDashboard = () => {
  const [activeTab, setActiveTab] = useState('generar');
  const user = JSON.parse(localStorage.getItem('user')) || {};

  // Estados de datos
  const [solicitudesPendientes, setSolicitudesPendientes] = useState([]);
  const [misTutorias, setMisTutorias] = useState([]);
  const [programadas, setProgramadas] = useState([]);
  const [formTutoria, setFormTutoria] = useState({ tema: '', fecha: '', hora: '', descripcion: '' });

  // Estado para expandir la lista de alumnos
  const [expandedTutoria, setExpandedTutoria] = useState(null);

  // --- CARGADORES DE DATOS ---
  const fetchPendientes = async () => {
    try {
      const res = await fetch(`${API_URL}/api/solicitudes-pendientes`);
      setSolicitudesPendientes(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchMisTutorias = async () => {
    try {
      const res = await fetch(`${API_URL}/api/tutorias/tutor/${user.id || user._id}`);
      setMisTutorias(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchProgramadas = async () => {
    try {
      const res = await fetch(`${API_URL}/api/solicitudes/programadas/${user.id || user._id}`);
      const data = await res.json();
      if (user.nombre) {
          setProgramadas(data.filter(sol => sol.tutorNombre === user.nombre));
      }
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    if (activeTab === 'pendientes') fetchPendientes();
    if (activeTab === 'creadas') fetchMisTutorias();
    if (activeTab === 'programadas') fetchProgramadas();
  }, [activeTab]);

  // --- ACCIONES ---
  const handleCrearTutoria = async (e) => {
    e.preventDefault();
    try {
      const nueva = { ...formTutoria, tutorId: user.id || user._id, tutorNombre: user.nombre };
      await fetch(`${API_URL}/api/tutorias`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nueva)
      });
      alert('Tutoría generada exitosamente');
      setFormTutoria({ tema: '', fecha: '', hora: '', descripcion: '' });
      setActiveTab('creadas');
      fetchMisTutorias();
    } catch (error) { console.error(error); }
  };

  const handleAceptarSolicitud = async (id) => {
    if (!window.confirm('¿Aceptar esta solicitud?')) return;
    await fetch(`${API_URL}/api/solicitudes/${id}/aceptar`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tutorNombre: user.nombre })
    });
    fetchPendientes();
  };

  const toggleExpand = (id) => {
    if (expandedTutoria === id) setExpandedTutoria(null);
    else setExpandedTutoria(id);
  };

  // --- GENERAR PDF (ROBUSTO) ---
  const downloadListaAsistencia = (tut) => {
    try {
        const doc = new jsPDF();
        doc.setFontSize(16);
        doc.text("TecNM - Lista de Asistencia", 14, 20);
        doc.setFontSize(12);
        doc.text(`Tutoría: ${tut.tema}`, 14, 30);
        doc.text(`Tutor: ${tut.tutorNombre} | Fecha: ${tut.fecha}`, 14, 36);

        const listaAlumnos = tut.alumnos || [];
        
        if (listaAlumnos.length === 0) {
            alert("No hay alumnos para generar la lista.");
            return;
        }

        const rows = listaAlumnos.map((a, i) => [
            i + 1, 
            a.alumnoNombre, 
            a.alumnoId || "S/ID", 
            ""
        ]); 
        
        autoTable(doc, {
          startY: 45,
          head: [["#", "Alumno", "Matrícula", "Firma de Asistencia"]],
          body: rows,
          theme: 'grid',
          headStyles: { fillColor: [27, 57, 106] } 
        });

        doc.save(`Lista_${tut.tema.replace(/\s+/g, '_')}.pdf`);
    } catch (error) {
        console.error("Error al generar PDF:", error);
        alert("Error al generar PDF. Revisa la consola.");
    }
  };

  // --- FINALIZAR TUTORÍA (GRUPAL) ---
  const handleFinalizar = async (id) => {
    if (!window.confirm('¿Marcar clase como FINALIZADA? Esto permitirá al Admin liberar constancias.')) return;
    await fetch(`${API_URL}/api/tutorias/${id}/finalizar`, { method: 'PUT' });
    fetchMisTutorias(); 
  };

  // --- FINALIZAR SOLICITUD (1 a 1) ---
  const handleFinalizarSolicitud = async (id) => {
    if(!window.confirm('¿Marcar asesoría como FINALIZADA?')) return;
    await fetch(`${API_URL}/api/solicitudes/${id}/finalizar`, { method: 'PUT' });
    fetchProgramadas(); 
  };

  return (
    <MainLayout title="Panel del Profesor" userName={user?.nombre} role="Tutor">

      {/* NAVEGACIÓN */}
      <div className="flex flex-wrap gap-6 border-b border-gray-200 mb-6 text-sm font-medium text-gray-600">
        {[
          { id: 'generar', label: 'Generar Tutoría' },
          { id: 'creadas', label: 'Mis Tutorías Creadas' },
          { id: 'pendientes', label: 'Solicitudes Pendientes' },
          { id: 'programadas', label: 'Tutorías Programadas' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 transition-colors relative ${activeTab === tab.id ? 'text-green-500 font-bold' : 'hover:text-gray-800'
              }`}
          >
            {tab.label}
            {activeTab === tab.id && <span className="absolute bottom-0 left-0 w-full h-1 bg-green-400 rounded-t-md"></span>}
          </button>
        ))}
      </div>

      {/* 1. GENERAR TUTORÍA */}
      {activeTab === 'generar' && (
        <div className="max-w-2xl bg-white p-6 rounded shadow-sm border">
          <h3 className="text-lg font-bold text-gray-700 mb-4 flex items-center gap-2">
            <PlusCircle size={20} className="text-primary" /> Nueva Sesión Grupal
          </h3>
          <form onSubmit={handleCrearTutoria} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Tema</label>
                <input required type="text" className="w-full border p-2 rounded" placeholder="Ej: Repaso Álgebra"
                  value={formTutoria.tema} onChange={e => setFormTutoria({ ...formTutoria, tema: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Fecha</label>
                <input required type="date" className="w-full border p-2 rounded"
                  value={formTutoria.fecha} onChange={e => setFormTutoria({ ...formTutoria, fecha: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Hora</label>
                <input required type="time" className="w-full border p-2 rounded"
                  value={formTutoria.hora} onChange={e => setFormTutoria({ ...formTutoria, hora: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Descripción</label>
              <textarea className="w-full border p-2 rounded" rows="3"
                value={formTutoria.descripcion} onChange={e => setFormTutoria({ ...formTutoria, descripcion: e.target.value })} />
            </div>
            <button type="submit" className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded">
              Crear Tutoría
            </button>
          </form>
        </div>
      )}

      {/* 2. MIS TUTORÍAS CREADAS */}
      {activeTab === 'creadas' && (
        <div className="space-y-4">
          <h3 className="font-bold text-gray-700">Mis Ofertas Activas y Asistencia</h3>
          {misTutorias.length === 0 ? <p className="text-gray-500">No has creado ninguna tutoría.</p> :
            misTutorias.map(tut => (
              <div key={tut._id} className="bg-white border rounded shadow-sm overflow-hidden">
                <div className="p-4 flex justify-between items-center cursor-pointer hover:bg-gray-50 transition" onClick={() => toggleExpand(tut._id)}>
                  <div>
                    <h4 className="font-bold text-primary text-lg">{tut.tema}</h4>
                    <div className="flex gap-4 text-sm text-gray-600 mt-1">
                      <span className="flex items-center gap-1"><Calendar size={14} /> {tut.fecha}</span>
                      <span className="flex items-center gap-1"><Clock size={14} /> {tut.hora}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="block text-xs text-gray-400 font-bold uppercase">Inscritos</span>
                      <span className="text-xl font-bold text-blue-600">{tut.alumnos ? tut.alumnos.length : 0}</span>
                    </div>
                    {expandedTutoria === tut._id ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
                  </div>
                </div>

                {expandedTutoria === tut._id && (
                  <div className="bg-blue-50 p-4 border-t border-blue-100">
                    <h5 className="text-sm font-bold text-blue-800 mb-2 flex items-center gap-2"><Users size={14} /> Lista de Asistencia</h5>
                    {(!tut.alumnos || tut.alumnos.length === 0) ? (
                      <p className="text-sm text-gray-500 italic">Aún no hay alumnos inscritos.</p>
                    ) : (
                      <ul className="space-y-1">
                        {tut.alumnos.map((alum, idx) => (
                          <li key={idx} className="text-sm text-gray-700 bg-white px-3 py-1 rounded border border-blue-100 flex justify-between">
                            <span>{alum.alumnoNombre}</span>
                            <span className="text-xs text-gray-400">ID: {alum.alumnoId}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                <div className="bg-blue-50 p-4 border-t border-blue-100 flex justify-end gap-3">
                  {tut.estado !== 'FINALIZADA' ? (
                    <button onClick={() => handleFinalizar(tut._id)} className="bg-red-500 text-white px-3 py-1 rounded text-sm flex items-center gap-1 hover:bg-red-600">
                      <CheckSquare size={16} /> Finalizar Clase
                    </button>
                  ) : (
                    <span className="text-red-500 font-bold text-sm border border-red-200 px-3 py-1 rounded bg-white">FINALIZADA</span>
                  )}

                  <button onClick={() => downloadListaAsistencia(tut)} className="bg-blue-600 text-white px-3 py-1 rounded text-sm flex items-center gap-1 hover:bg-blue-700">
                    <FileText size={16} /> Descargar Lista PDF
                  </button>
                </div>
              </div>
            ))
          }
        </div>
      )}

      {/* 3. SOLICITUDES PENDIENTES */}
      {activeTab === 'pendientes' && (
        <div className="space-y-4">
          <h3 className="font-bold text-gray-700">Solicitudes de Alumnos</h3>
          {solicitudesPendientes.map(sol => (
            <div key={sol._id} className="bg-yellow-50 border border-yellow-200 p-4 rounded flex justify-between items-center">
              <div>
                <p className="font-bold text-gray-800">{sol.materia}: {sol.tema}</p>
                <p className="text-sm text-gray-600">Alumno: {sol.alumnoNombre}</p>
              </div>
              <button onClick={() => handleAceptarSolicitud(sol._id)} className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">
                Aceptar
              </button>
            </div>
          ))}
          {solicitudesPendientes.length === 0 && <p className="text-gray-500">No hay solicitudes nuevas.</p>}
        </div>
      )}

      {/* 4. PROGRAMADAS */}
      {activeTab === 'programadas' && (
        <div className="space-y-4">
          <h3 className="font-bold text-gray-700">Tu Agenda (Individuales)</h3>
          {programadas.map(prog => (
            <div key={prog._id} className="bg-green-50 border border-green-200 p-4 rounded flex justify-between items-center">
              <div>
                  <div className="flex items-center gap-2">
                    <CheckCircle size={18} className="text-green-600" />
                    <span className="font-bold text-green-800">{prog.materia}</span>
                  </div>
                  <p className="ml-6 text-gray-700 text-sm">Tema: {prog.tema} (Alumno: {prog.alumnoNombre})</p>
                  <p className="ml-6 text-xs text-gray-500 font-bold mt-1">Estado: {prog.estado}</p>
              </div>
              
              {/* Botón Finalizar Solicitud */}
              {prog.estado !== 'FINALIZADA' ? (
                  <button onClick={() => handleFinalizarSolicitud(prog._id)} className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600 shadow">
                    Finalizar Asesoría
                  </button>
              ) : (
                  <span className="bg-white text-red-500 px-3 py-1 rounded border border-red-200 text-xs font-bold">
                    FINALIZADA
                  </span>
              )}
            </div>
          ))}
        </div>
      )}

    </MainLayout>
  );
};

export default TutorDashboard;