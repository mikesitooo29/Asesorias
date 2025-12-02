import React, { useState, useEffect } from 'react';
import MainLayout from '../layouts/MainLayout';
import { BookOpen, Bell, Clock, CheckCircle, XCircle, Award, PlusCircle, Users, Calendar, Download, FileText, CheckSquare, Phone } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Añadidos: imágenes de logos para el certificado
import imgLogoTec from '../assets/logotec.png';
import imgLogoSis from '../assets/logosistemas.png';

// --- IMPORTANTE: URL DE LA API ---
const API_URL = import.meta.env.VITE_API_URL;

const StudentDashboard = () => {
  const [activeTab, setActiveTab] = useState('solicitar'); 
  const [mentorTab, setMentorTab] = useState('pendientes'); // CORRECCIÓN: quitar espacio en setMentorTab
  
  const user = JSON.parse(localStorage.getItem('user')) || {}; 
  
  // Estados de Datos
  const [misSolicitudes, setMisSolicitudes] = useState([]);
  const [misClasesGrupales, setMisClasesGrupales] = useState([]); 
  const [form, setForm] = useState({ semestre: '1', materia: '', tema: '', descripcion: '' });

  const [tutoriasOfertadas, setTutoriasOfertadas] = useState([]); 
  const [solicitudesDisponibles, setSolicitudesDisponibles] = useState([]); 
  const [misTutoriasCreadas, setMisTutoriasCreadas] = useState([]); 
  const [agendaMentor, setAgendaMentor] = useState([]); 
  const [formTutoria, setFormTutoria] = useState({ tema: '', fecha: '', hora: '', descripcion: '' });

  // NUEVOS ESTADOS PARA NEGOCIACIÓN (MENTOR)
  const [respondingId, setRespondingId] = useState(null);
  const [formRespuesta, setFormRespuesta] = useState({ fecha: '', hora: '', contacto: '' });

  // --- CARGADORES DE DATOS ---
  const fetchDisponibles = async () => {
    try {
      // CORREGIDO: Comillas invertidas al inicio y al final
      const res = await fetch(`${API_URL}/api/tutorias-disponibles`);
      setTutoriasOfertadas(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchMisSolicitudes = async () => {
    try {
      const res = await fetch(`${API_URL}/api/solicitudes/alumno/${user.id || user._id}`);
      setMisSolicitudes(await res.json());

      // CORREGIDO
      const resGrupales = await fetch(`${API_URL}/api/tutorias-disponibles`); 
      const todas = await resGrupales.json();
      setMisClasesGrupales(todas.filter(t => t.alumnos && t.alumnos.some(a => a.alumnoId === (user.id || user._id))));
    } catch (e) { console.error(e); }
  };

  const fetchDatosMentor = async () => {
    try {
      // CORREGIDO
      const resPend = await fetch(`${API_URL}/api/solicitudes-pendientes`);
      const dataPend = await resPend.json();
      setSolicitudesDisponibles(dataPend.filter(s => s.alumnoId !== (user.id || user._id)));

      const resCreadas = await fetch(`${API_URL}/api/tutorias/tutor/${user.id || user._id}`);
      setMisTutoriasCreadas(await resCreadas.json());

      const resAgenda = await fetch(`${API_URL}/api/solicitudes/programadas/${user.id || user._id}`);
      const dataAgenda = await resAgenda.json();
      setAgendaMentor(dataAgenda.filter(s => s.tutorNombre === user.nombre));
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    if (activeTab === 'disponibles') fetchDisponibles();
    if (activeTab === 'mis-solicitudes') fetchMisSolicitudes();
    if (activeTab === 'mentor') fetchDatosMentor();
  }, [activeTab, mentorTab]);


  // --- ACCIONES GENERALES ---
  const handleInscribirse = async (tutoriaId) => {
    if(!window.confirm('¿Quieres inscribirte a esta clase?')) return;
    try {
      const res = await fetch(`${API_URL}/api/tutorias/${tutoriaId}/inscribirse`, {
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ alumnoId: user.id || user._id, alumnoNombre: user.nombre })
      });
      if (res.ok) { alert('¡Inscrito!'); fetchDisponibles(); }
      else { const data = await res.json(); alert(data.message); }
    } catch (e) { console.error(e); }
  };

  const handleEnviarSolicitud = async () => {
    try {
      const nueva = { ...form, alumnoId: user.id || user._id, alumnoNombre: user.nombre };
      const res = await fetch(`${API_URL}/api/solicitudes`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(nueva) });
      if(res.ok) { alert('Solicitud enviada'); setForm({ semestre: '1', materia: '', tema: '', descripcion: '' }); setActiveTab('mis-solicitudes'); }
    } catch(e) { console.error(e); }
  };

  // --- ACCIONES DE MENTOR ---
  const handleCrearOferta = async (e) => {
    e.preventDefault();
    try {
      const nueva = { ...formTutoria, tutorId: user.id || user._id, tutorNombre: user.nombre };
      await fetch(`${API_URL}/api/tutorias`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(nueva) });
      alert('Clase creada');
      setFormTutoria({ tema: '', fecha: '', hora: '', descripcion: '' });
      setMentorTab('mis-clases');
      fetchDatosMentor();
    } catch(e) { console.error(e); }
  };

  const handleAceptarComoMentor = async (id) => {
    if(!window.confirm('¿Aceptar dar esta tutoría?')) return;
    await fetch(`${API_URL}/api/solicitudes/${id}/aceptar`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ tutorNombre: user.nombre })
    });
    fetchDatosMentor();
  };

  const handleFinalizarMentor = async (id) => {
    if(!window.confirm('¿Finalizar clase? Esto permitirá generar constancias.')) return;
    await fetch(`${API_URL}/api/tutorias/${id}/finalizar`, { method: 'PUT' });
    fetchDatosMentor();
  };

  // NUEVO: Finalizar SOLICITUD 1 a 1 como Mentor
  const handleFinalizarSolicitudMentor = async (id) => {
    if(!window.confirm('¿Marcar asesoría individual como FINALIZADA?')) return;
    await fetch(`${API_URL}/api/solicitudes/${id}/finalizar`, { method: 'PUT' });
    fetchDatosMentor();
  };

  // --- GENERACIÓN DE PDF (actualizadas para intentar incluir logos) ---
  const downloadListaMentor = (tut) => {
    try {
        const doc = new jsPDF();
        try {
             doc.addImage(imgLogoTec, 'PNG', 10, 10, 25, 25);
             doc.addImage(imgLogoSis, 'PNG', 175, 10, 25, 25);
        } catch(e){ /* ignora si la ruta/no es soportada por addImage */ }
        
        doc.setFontSize(16);
        doc.text("TecNM - Lista de Asistencia (Coyote Mentor)", 105, 25, { align: 'center' });
        doc.setFontSize(12);
        doc.text(`Tutoría: ${tut.tema}`, 14, 45);
        doc.text(`Mentor: ${tut.tutorNombre || user.nombre}`, 14, 52);
        
        const rows = (tut.alumnos || []).map((a, i) => [i + 1, a.alumnoNombre || "S/N", ""]); 
        
        autoTable(doc, { 
            startY: 60, 
            head: [["#", "Alumno", "Firma"]], 
            body: rows,
            theme: 'grid',
            headStyles: { fillColor: [128, 0, 128] }
        });
        
        const safeTema = (tut.tema || 'Lista').replace(/[^a-z0-9_\-]/gi, '_');
        doc.save(`Lista_${safeTema}.pdf`);
    } catch (error) {
        console.error(error);
        alert("Error al generar PDF.");
    }
  };

  const downloadCertificado = (tut) => {
    try {
        const doc = new jsPDF('l', 'mm', 'a4');
        doc.setLineWidth(2); doc.rect(10, 10, 277, 190);
        try {
             doc.addImage(imgLogoTec, 'PNG', 15, 15, 25, 25);
             doc.addImage(imgLogoSis, 'PNG', 260, 15, 25, 25);
        } catch(e){ /* logos opcionales */ }

        doc.setFontSize(22); doc.text("Instituto Tecnológico Nacional de México", 148, 40, { align: "center" });
        doc.setFontSize(30); doc.setTextColor(27, 57, 106); doc.text("CONSTANCIA", 148, 75, { align: "center" });
        doc.setTextColor(0, 0, 0); doc.setFontSize(18); doc.text((user.nombre || "Alumno").toUpperCase(), 148, 105, { align: "center" });
        doc.setFontSize(14); doc.text(`Tutoría acreditada: "${tut.tema || ''}"`, 148, 125, { align: "center" });

        const safeTema = (tut.tema || 'Constancia').replace(/[^a-z0-9_\-]/gi, '_');
        doc.save(`Constancia_${safeTema}.pdf`);
    } catch (error) {
        console.error('Error generando constancia:', error);
        alert('Error al generar el certificado.');
    }
  };

  // ACCIONES DE CONFIRMACIÓN (Alumno)
  const handleConfirmarPropuesta = async (id) => {
    // Pregunta de confirmación extra para evitar aceptaciones accidentales
    if (!window.confirm("¿Aceptar la propuesta del tutor?")) return;
    try {
      const res = await fetch(`${API_URL}/api/solicitudes/${id}/confirmar`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alumnoId: user.id || user._id, alumnoNombre: user.nombre })
      });
      if (res.ok) {
        alert('Propuesta aceptada');
        fetchMisSolicitudes();
      } else {
        const data = await res.json().catch(()=>({ message: 'Error al confirmar' }));
        alert(data.message || 'No se pudo aceptar la propuesta');
      }
    } catch (e) {
      console.error(e);
      alert('Error al procesar la aceptación');
    }
  };

  const handleRechazarPropuesta = async (id) => {
    if (!window.confirm("¿Rechazar propuesta? La solicitud se cancelará.")) return;
    try {
      const res = await fetch(`${API_URL}/api/solicitudes/${id}/rechazar`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alumnoId: user.id || user._id })
      });
      if (res.ok) {
        alert('Propuesta rechazada');
        fetchMisSolicitudes();
      } else {
        const data = await res.json().catch(()=>({ message: 'Error al rechazar' }));
        alert(data.message || 'No se pudo rechazar la propuesta');
      }
    } catch (e) {
      console.error(e);
      alert('Error al procesar el rechazo');
    }
  };

  // Iniciar respuesta/negociación (mentor)
  const iniciarRespuestaMentor = (sol) => {
      setRespondingId(sol._id);
      const hoy = new Date().toISOString().split('T')[0];
      setFormRespuesta({ fecha: hoy, hora: '14:00', contacto: '' });
  };

  // Enviar propuesta/respuesta del mentor al alumno
  const enviarRespuestaMentor = async (e) => {
      e.preventDefault();
      try {
          await fetch(`${API_URL}/api/solicitudes/${respondingId}/responder`, {
              method: 'PUT',
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify({
                  tutorNombre: user.nombre,
                  fechaSesion: formRespuesta.fecha,
                  horaSesion: formRespuesta.hora,
                  contactoTutor: formRespuesta.contacto
              })
          });
          alert("Propuesta enviada al compañero.");
          setRespondingId(null);
          fetchDatosMentor();
      } catch (error) { console.error(error); }
  };

  return (
    <MainLayout title={`Panel de Estudiante ${user.esMentor ? 'y Coyote Mentor' : ''}`} userName={user?.nombre} role={user.esMentor ? "Alumno / Mentor" : "Alumno"}>
      
      {/* NAVEGACIÓN */}
      <div className="flex border-b border-gray-200 mb-6 overflow-x-auto gap-1">
        {[
          { id: 'solicitar', label: 'Solicitar Ayuda', icon: null },
          { id: 'mis-solicitudes', label: 'Mis Solicitudes', icon: null },
          { id: 'disponibles', label: 'Tutorías Disponibles', icon: null },
          { id: 'mentor', label: 'Zona Coyote Mentor', icon: Award, hidden: !user.esMentor, color: 'text-purple-600' },
        ].map(tab => (
            !tab.hidden && (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${activeTab === tab.id ? `border-${tab.color ? 'purple-500' : 'primary'} ${tab.color ? 'text-purple-700 bg-purple-50' : 'text-primary bg-blue-50'}` : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                  {tab.icon && <tab.icon size={16}/>} {tab.label}
                </button>
            )
        ))}
      </div>

      {/* 1. SOLICITAR */}
      {activeTab === 'solicitar' && (
        <div className="max-w-3xl mx-auto bg-white p-6 rounded shadow-sm border">
           <h3 className="text-lg font-bold text-gray-700 mb-4">¿En qué necesitas ayuda hoy?</h3>
           <div className="grid grid-cols-2 gap-4 mb-4">
              <select className="border p-2 rounded" value={form.semestre} onChange={e=>setForm({...form, semestre: e.target.value})}>
                {[1,2,3,4,5,6,7,8,9].map(n=><option key={n} value={n}>{n}° Semestre</option>)}
              </select>
              <input className="border p-2 rounded" placeholder="Materia" value={form.materia} onChange={e=>setForm({...form, materia: e.target.value})}/>
           </div>
           <input className="border p-2 rounded w-full mb-4" placeholder="Tema" value={form.tema} onChange={e=>setForm({...form, tema: e.target.value})}/>
           <textarea className="border p-2 rounded w-full mb-4" rows="3" placeholder="Detalles..." value={form.descripcion} onChange={e=>setForm({...form, descripcion: e.target.value})}/>
           <button onClick={handleEnviarSolicitud} className="bg-primary text-white py-2 px-6 rounded font-bold hover:bg-primary-light">Enviar Petición</button>
        </div>
      )}

      {/* 2. MIS SOLICITUDES */}
      {activeTab === 'mis-solicitudes' && (
        <div className="space-y-6">
          <div className="space-y-4">
            <h3 className="font-bold text-gray-700">Historial de tus peticiones</h3>
            {misSolicitudes.length===0 && <p className="text-gray-500 italic">No has solicitado nada.</p>}

            {/* MAPEO DE SOLICITUDES: actualizado para manejar POR_CONFIRMAR y ACEPTADA */}
            {misSolicitudes.map(sol => (
                <div key={sol._id} className="bg-white border rounded p-4 flex flex-col md:flex-row justify-between items-center shadow-sm gap-4">
                   <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-primary">{sol.materia}: {sol.tema}</h4>
                          <div className="text-gray-400 text-xs mt-1">{new Date(sol.fechaSolicitud).toLocaleDateString()}</div>
                        </div>
                        <span className="text-xs font-bold px-2 py-1 rounded bg-gray-100">{sol.estado}</span>
                      </div>

                      {/* Estado POR_CONFIRMAR: mostrar propuesta del tutor con opciones Aceptar/Rechazar */}
                      {sol.estado === 'POR_CONFIRMAR' && (
                        <div className="mt-3 bg-blue-50 p-3 rounded border border-blue-200">
                            <p className="text-sm text-blue-800 font-bold mb-1">¡El tutor {sol.tutorNombre} ha respondido!</p>
                            <div className="text-sm text-gray-700 grid grid-cols-2 gap-2 mb-3">
                                <span>📅 Fecha: <b>{sol.fechaSesion || 'Pendiente'}</b></span>
                                <span>⏰ Hora: <b>{sol.horaSesion || 'Pendiente'}</b></span>
                                <span className="col-span-2">📞 Contacto: <b>{sol.contactoTutor || 'No disponible'}</b></span>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={()=>handleConfirmarPropuesta(sol._id)} className="flex-1 bg-green-600 text-white py-1 rounded text-sm font-bold hover:bg-green-700">Aceptar Propuesta</button>
                                <button onClick={()=>handleRechazarPropuesta(sol._id)} className="flex-1 bg-red-500 text-white py-1 rounded text-sm font-bold hover:bg-red-600">Rechazar</button>
                            </div>
                        </div>
                      )}

                      {/* Si ya está ACEPTADA, mostrar info de contacto y horario */}
                      {sol.estado === 'ACEPTADA' && (
                        <div className="mt-2 text-sm text-gray-600">
                            <p>✅ Tutor: {sol.tutorNombre}</p>
                            <p>📞 Contacto: {sol.contactoTutor || 'No disponible'}</p>
                            <p>📅 {sol.fechaSesion || 'N/A'} a las {sol.horaSesion || 'N/A'}</p>
                        </div>
                      )}

                      {/* Muestra previa de tutor asignado (si existe) */}
                      {sol.tutorNombre && sol.estado !== 'POR_CONFIRMAR' && (
                        <p className="text-sm text-blue-600 mt-1 flex items-center gap-1"><CheckCircle size={14}/> Aceptado por: {sol.tutorNombre}</p>
                      )}

                   </div>

                   <div className="flex items-center">
                        {/* Botón de constancia / estado (se conserva lógica anterior) */}
                        {sol.constanciaAutorizada ? (
                            <button onClick={()=>downloadCertificado(sol)} className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-bold flex items-center gap-2 hover:bg-blue-700 shadow">
                                <Download size={16}/> Descargar Constancia
                            </button>
                        ) : (
                            sol.estado === 'FINALIZADA' ? 
                            <span className="text-xs text-orange-500 border border-orange-200 bg-orange-50 px-3 py-1 rounded">Esperando validación Admin</span> :
                            <span className="text-xs text-gray-400">En curso...</span>
                        )}
                   </div>
                </div>
            ))}
          </div>

          <div className="space-y-4 pt-4 border-t">
            <h3 className="font-bold text-gray-700">Clases Grupales Inscritas</h3>
            {misClasesGrupales.length === 0 && <p className="text-gray-500 italic">No estás inscrito en ninguna clase.</p>}
            {misClasesGrupales.map(clase => (
               <div key={clase._id} className="bg-white border p-4 rounded shadow-sm flex justify-between items-center">
                  <div>
                     <h4 className="font-bold text-gray-800">{clase.tema}</h4>
                     <p className="text-sm text-gray-500">Tutor: {clase.tutorNombre}</p>
                     <span className={`text-xs font-bold px-2 py-0.5 rounded ${clase.estado==='FINALIZADA'?'bg-red-100 text-red-600':'bg-green-100 text-green-600'}`}>{clase.estado}</span>
                  </div>
                  {clase.constanciaAutorizada ? (
                     <button onClick={()=>downloadCertificado(clase)} className="bg-primary text-white px-4 py-2 rounded text-sm font-bold flex items-center gap-2 hover:bg-blue-800">
                        <Download size={16}/> Descargar Constancia
                     </button>
                  ) : (
                     <span className="text-xs text-gray-400 italic bg-gray-100 px-3 py-1 rounded">Constancia no disponible</span>
                  )}
               </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. DISPONIBLES */}
      {activeTab === 'disponibles' && (
          <div className="space-y-6">
              <div className="bg-blue-50 border-l-4 border-primary p-4 rounded">
                  <h3 className="font-bold text-primary text-lg">Oferta Académica Disponible</h3>
                  <p className="text-sm text-gray-600">Clases grupales de maestros y mentores.</p>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                  {tutoriasOfertadas.length === 0 ? <p className="text-gray-500 col-span-2 text-center py-10">No hay clases disponibles.</p> :
                    tutoriasOfertadas.map(tut => {
                        const estoyInscrito = tut.alumnos && tut.alumnos.some(a => a.alumnoId === (user.id || user._id));
                        return (
                          <div key={tut._id} className="bg-white border rounded-lg shadow-sm hover:shadow-md transition p-5 relative overflow-hidden">
                              <div className="absolute top-0 right-0 bg-gray-100 text-xs px-3 py-1 rounded-bl-lg font-bold text-gray-500">Por: {tut.tutorNombre}</div>
                              <h4 className="text-xl font-bold text-gray-800 mb-1">{tut.tema}</h4>
                              <div className="flex items-center gap-4 text-sm text-gray-700 mb-4">
                                  <div className="flex items-center gap-1"><Calendar size={16} className="text-primary"/> {tut.fecha}</div>
                                  <div className="flex items-center gap-1"><Clock size={16} className="text-primary"/> {tut.hora}</div>
                              </div>
                              <div className="flex items-center justify-between border-t pt-3">
                                  <span className="text-xs text-gray-400">{tut.alumnos ? tut.alumnos.length : 0} alumnos</span>
                                  {estoyInscrito ? 
                                      <button disabled className="bg-green-100 text-green-700 px-4 py-2 rounded font-bold text-sm cursor-default flex items-center gap-2"><CheckCircle size={16}/> Inscrito</button> : 
                                      <button onClick={() => handleInscribirse(tut._id)} className="bg-primary text-white px-4 py-2 rounded font-bold text-sm hover:bg-primary-light transition">Inscribirse</button>
                                  }
                              </div>
                          </div>
                        );
                    })
                  }
              </div>
          </div>
      )}

      {/* 4. ZONA COYOTE MENTOR */}
      {activeTab === 'mentor' && (
        <div className="bg-purple-50 p-6 rounded-lg border border-purple-100">
            <div className="flex items-center gap-3 mb-6">
                <div className="bg-purple-600 text-white p-2 rounded-full"><Award size={24}/></div>
                <div><h2 className="text-xl font-bold text-purple-800">Panel Coyote Mentor</h2><p className="text-sm text-purple-600">Gestiona tus clases y alumnos.</p></div>
            </div>

            <div className="flex gap-4 mb-6 border-b border-purple-200">
                {[{id: 'pendientes', label: 'Solicitudes'}, {id: 'generar', label: 'Crear Clase'}, {id: 'mis-clases', label: 'Mis Clases y Agenda'}].map(sub => (
                    <button key={sub.id} onClick={() => setMentorTab(sub.id)} className={`pb-2 text-sm font-bold transition-colors ${mentorTab===sub.id ? 'text-purple-700 border-b-2 border-purple-700' : 'text-purple-400 hover:text-purple-600'}`}>{sub.label}</button>
                ))}
            </div>

            {mentorTab === 'pendientes' && (
                <div className="grid gap-4">
                    {solicitudesDisponibles.length === 0 ? <p className="text-gray-500 italic">No hay solicitudes pendientes.</p> :
                    solicitudesDisponibles.map(sol => (
                        <div key={sol._id} className="bg-white border border-l-4 border-l-yellow-400 p-4 rounded shadow-sm">
                            {respondingId === sol._id ? (
                                // Formulario para Responder (Fecha, Hora, Contacto)
                                <form onSubmit={enviarRespuestaMentor} className="bg-gray-50 p-3 rounded border border-purple-200">
                                    <h4 className="font-bold text-purple-800 mb-2 text-sm flex items-center gap-2"><Clock size={16}/> Proponer Horario</h4>
                                    <div className="grid grid-cols-2 gap-2 mb-2">
                                        <div>
                                            <label className="text-xs font-bold text-gray-500">Fecha</label>
                                            <input required type="date" className="w-full border rounded p-1 text-sm" value={formRespuesta.fecha} onChange={e=>setFormRespuesta({...formRespuesta, fecha: e.target.value})}/>
                                        </div>
                                        <div>
                                            <label className="text-xs font-bold text-gray-500">Hora</label>
                                            <input required type="time" className="w-full border rounded p-1 text-sm" value={formRespuesta.hora} onChange={e=>setFormRespuesta({...formRespuesta, hora: e.target.value})}/>
                                        </div>
                                    </div>
                                    <div className="mb-3">
                                        <label className="text-xs font-bold text-gray-500 flex items-center gap-1"><Phone size={12}/> Tu Contacto (WhatsApp)</label>
                                        <input required type="text" className="w-full border rounded p-1 text-sm" placeholder="Ej: 276 111 2233" value={formRespuesta.contacto} onChange={e=>setFormRespuesta({...formRespuesta, contacto: e.target.value})}/>
                                    </div>
                                    <div className="flex gap-2 justify-end">
                                        <button type="button" onClick={()=>setRespondingId(null)} className="text-xs text-gray-500 hover:text-gray-700 border px-2 rounded bg-white">Cancelar</button>
                                        <button type="submit" className="bg-purple-600 text-white px-3 py-1 rounded text-sm hover:bg-purple-700 shadow-sm">Enviar Propuesta</button>
                                    </div>
                                </form>
                            ) : (
                                // Vista normal con botón "Responder/Aceptar"
                                <div className="flex justify-between items-center">
                                    <div>
                                        <h4 className="font-bold text-gray-800">{sol.materia}: {sol.tema}</h4>
                                        <p className="text-sm text-gray-600">Compañero: {sol.alumnoNombre}</p>
                                        <p className="text-xs text-gray-400 mt-1">"{sol.descripcion}"</p>
                                    </div>
                                    <button onClick={() => iniciarRespuestaMentor(sol)} className="bg-purple-600 text-white px-4 py-2 rounded text-sm font-bold hover:bg-purple-700 shadow">
                                        Responder / Aceptar
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {mentorTab === 'generar' && (
                <div className="bg-white p-6 rounded shadow-sm max-w-2xl">
                    <h4 className="font-bold text-gray-700 mb-4 flex items-center gap-2"><PlusCircle size={18}/> Nueva Clase</h4>
                    <form onSubmit={handleCrearOferta} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <input required className="border p-2 rounded" placeholder="Tema" value={formTutoria.tema} onChange={e=>setFormTutoria({...formTutoria, tema: e.target.value})}/>
                            <input required type="date" className="border p-2 rounded" value={formTutoria.fecha} onChange={e=>setFormTutoria({...formTutoria, fecha: e.target.value})}/>
                        </div>
                        <input required type="time" className="border p-2 rounded w-1/2" value={formTutoria.hora} onChange={e=>setFormTutoria({...formTutoria, hora: e.target.value})}/>
                        <textarea className="border p-2 rounded w-full" rows="2" placeholder="Descripción..." value={formTutoria.descripcion} onChange={e=>setFormTutoria({...formTutoria, descripcion: e.target.value})}/>
                        <button className="bg-purple-600 text-white w-full py-2 rounded font-bold hover:bg-purple-700">Publicar</button>
                    </form>
                </div>
            )}

            {mentorTab === 'mis-clases' && (
                <div className="grid md:grid-cols-2 gap-6">
                    {/* Clases Grupales */}
                    <div className="bg-white p-4 rounded shadow-sm">
                        <h4 className="font-bold text-purple-800 mb-4 border-b pb-2"><Users size={16} className="inline"/> Mis Clases Grupales</h4>
                        {misTutoriasCreadas.length === 0 ? <p className="text-xs text-gray-400 italic">Sin clases.</p> :
                             misTutoriasCreadas.map(tut => (
                                <div key={tut._id} className="mb-4 bg-purple-50 rounded border border-purple-100 p-3">
                                    <div className="flex justify-between mb-2">
                                        <div><p className="font-bold text-purple-900 text-sm">{tut.tema}</p><p className="text-xs text-purple-600">{tut.fecha}</p></div>
                                        <span className="bg-white text-purple-800 text-xs px-2 py-0.5 rounded border border-purple-200 font-bold">{tut.alumnos ? tut.alumnos.length : 0} inscritos</span>
                                    </div>
                                    
                                    {tut.alumnos && tut.alumnos.length > 0 && (
                                        <div className="mt-2 pt-2 border-t border-purple-200 mb-2">
                                            <ul className="space-y-1">{tut.alumnos.map((al, idx) => <li key={idx} className="text-xs text-gray-600 flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-purple-400"></div>{al.alumnoNombre}</li>)}</ul>
                                        </div>
                                    )}

                                    <div className="flex justify-end gap-2 mt-3 pt-2 border-t border-purple-200">
                                        {tut.estado !== 'FINALIZADA' ? (
                                            <button onClick={() => handleFinalizarMentor(tut._id)} className="bg-red-500 text-white px-2 py-1 rounded text-xs flex items-center gap-1 hover:bg-red-600">
                                                <CheckSquare size={12}/> Finalizar
                                            </button>
                                        ) : (
                                            <span className="text-red-500 text-xs font-bold border border-red-200 px-2 py-1 rounded bg-white">FINALIZADA</span>
                                        )}
                                        
                                        <button onClick={() => downloadListaMentor(tut)} className="bg-blue-600 text-white px-2 py-1 rounded text-xs flex items-center gap-1 hover:bg-blue-700">
                                            <FileText size={12}/> Lista PDF
                                        </button>
                                    </div>
                                </div>
                            ))
                        }
                    </div>

                    {/* Peticiones Aceptadas (1 a 1) */}
                    <div className="bg-white p-4 rounded shadow-sm">
                        <h4 className="font-bold text-green-700 mb-4 border-b pb-2"><CheckCircle size={16} className="inline"/> Peticiones Aceptadas</h4>
                        {agendaMentor.length === 0 ? <p className="text-xs text-gray-400 italic">Sin peticiones.</p> : 
                            agendaMentor.map(ag => (
                                <div key={ag._id} className="bg-green-50 p-3 rounded mb-3 border border-green-100 flex justify-between items-start">
                                    <div>
                                        <p className="font-bold text-sm text-gray-800">{ag.materia}</p>
                                        <div className="mt-1 text-xs text-green-800 font-semibold">Alumno: {ag.alumnoNombre}</div>
                                    </div>
                                    
                                    <div className="ml-2">
                                        {ag.estado !== 'FINALIZADA' ? (
                                            <button 
                                                onClick={() => handleFinalizarSolicitudMentor(ag._id)}
                                                className="bg-red-500 text-white px-2 py-1 rounded text-xs font-bold hover:bg-red-600 shadow-sm"
                                            >
                                                Finalizar
                                            </button>
                                        ) : (
                                            <span className="text-red-500 border border-red-200 bg-white px-2 py-1 rounded text-xs font-bold">
                                                FINALIZADA
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))
                        }
                    </div>
                </div>
            )}
        </div>
      )}

    </MainLayout>
  );
};

export default StudentDashboard;