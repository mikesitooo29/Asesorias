import React, { useState, useEffect } from 'react';
import SidebarLayout from '../layouts/SidebarLayout';
import { Users, BookOpen, Clock, FileText, Download, Award, UserPlus, Edit, Trash2, CheckCircle, X, ChevronDown, ChevronUp, Printer, User } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Añadidos: logos para los PDFs (asegúrate que existan en assets)
import imgLogoTec from '../assets/logotec.png';
import imgLogoSis from '../assets/logosistemas.png';

// --- IMPORTANTE: DEFINIR LA URL DE LA API ---
const API_URL = import.meta.env.VITE_API_URL;

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('usuarios'); 
  const [userTypeTab, setUserTypeTab] = useState('alumnos'); 
  const [users, setUsers] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  
  const [listaValidacion, setListaValidacion] = useState([]); 
  const [expandedRow, setExpandedRow] = useState(null);

  // Reemplazar inicialización del formulario (rol en minúsculas)
  const [form, setForm] = useState({ nombre: '', usuario: '', password: '', rol: 'estudiante' });
  const [editingId, setEditingId] = useState(null);
  
  // --- CARGA DE DATOS ---
  const fetchData = async () => {
    try {
      const [resUsers, resSolis, resGrupalesFin, resIndividualesFin] = await Promise.all([
        fetch(`${API_URL}/api/users`),
        fetch(`${API_URL}/api/admin/solicitudes`),
        fetch(`${API_URL}/api/admin/tutorias-finalizadas`),
        fetch(`${API_URL}/api/admin/solicitudes-finalizadas`)
      ]);

      setUsers(await resUsers.json());
      setSolicitudes(await resSolis.json());

      const grupales = await resGrupalesFin.json();
      const individuales = await resIndividualesFin.json();

      const listaCombinada = [
        ...grupales.map(g => ({ ...g, tipoOrigen: 'grupal' })), 
        ...individuales.map(i => ({ ...i, tipoOrigen: 'individual' }))
      ];
      
      // Usar fallback a fechaSolicitud si no existe 'fecha'
      setListaValidacion(listaCombinada.sort((a,b) => new Date(b.fecha || b.fechaSolicitud) - new Date(a.fecha || a.fechaSolicitud)));

    } catch (error) { console.error(error); }
  };

  useEffect(() => { fetchData(); }, []);

  // --- FILTROS ---
  const getFilteredUsers = () => {
    switch (userTypeTab) {
      case 'alumnos': return users.filter(u => u.rol === 'estudiante' && !u.esMentor);
      case 'coyotes': return users.filter(u => u.rol === 'estudiante' && u.esMentor);
      case 'maestros': return users.filter(u => u.rol === 'tutor');
      case 'admins': return users.filter(u => u.rol === 'admin');
      default: return users;
    }
  };

  // --- LOGICA DE BD ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    const url = editingId ? `${API_URL}/api/users/${editingId}` : `${API_URL}/api/users`;
    const method = editingId ? 'PUT' : 'POST';
    await fetch(url, { method, headers: {'Content-Type': 'application/json'}, body: JSON.stringify(form) });
    setEditingId(null); setForm({ nombre: '', usuario: '', password: '', rol: 'estudiante' });
    fetchData();
  };

  const handleEdit = (u) => { setEditingId(u._id); setForm({nombre: u.nombre, usuario: u.usuario, password: u.password, rol: u.rol}); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  
  const handleDelete = async (id) => { 
      if(window.confirm('Eliminar?')) { 
          await fetch(`${API_URL}/api/users/${id}`, {method: 'DELETE'}); 
          fetchData(); 
      }
  };
  
  const toggleMentor = async (u) => { 
      if(u.rol === 'estudiante') { 
          await fetch(`${API_URL}/api/users/${u._id}`, { method: 'PUT', headers: {'Content-Type':'application/json'}, body: JSON.stringify({esMentor: !u.esMentor})}); 
          fetchData(); 
      }
  };
  
  // AUTORIZAR
  const handleAutorizar = async (item) => {
    if(!window.confirm(`¿Autorizar constancia(s) para: ${item.tema}?`)) return;
    
    const endpoint = item.tipoOrigen === 'grupal' 
        ? `${API_URL}/api/tutorias/${item._id}/autorizar`
        : `${API_URL}/api/solicitudes/${item._id}/autorizar`;

    await fetch(endpoint, { method: 'PUT' });
    fetchData(); 
  };

  const toggleExpandRow = (id) => {
    if (expandedRow === id) setExpandedRow(null);
    else setExpandedRow(id);
  };

  // --- PDF & EXPORT ---
  // Reemplazar la función generateConstanciaIndividual por ésta que incluye logos
  const generateConstanciaIndividual = (item, alumnoNombre) => {
    try {
        const doc = new jsPDF('l', 'mm', 'a4'); // Horizontal
        doc.setLineWidth(2); doc.setDrawColor(27, 57, 106); doc.rect(10, 10, 277, 190);

        // Intentar agregar logos (no fallar si no están)
        try {
            const imgW = 25, imgH = 25;
            doc.addImage(imgLogoTec, 'PNG', 15, 15, imgW, imgH);
            doc.addImage(imgLogoSis, 'PNG', 260, 15, imgW, imgH);
        } catch (e) { console.warn('No se pudieron añadir logos al PDF de constancia:', e); }

        // Encabezado y contenido (mantener diseño existente)
        doc.setFontSize(22); doc.text("Instituto Tecnológico Nacional de México", 148, 40, { align: "center" });
        doc.setFontSize(16); doc.text("Otorga la presente", 148, 55, { align: "center" });
        doc.setFontSize(36); doc.setTextColor(27, 57, 106); doc.setFont("helvetica", "bold"); doc.text("CONSTANCIA", 148, 75, { align: "center" });
        doc.setTextColor(0, 0, 0); doc.setFont("helvetica", "normal"); doc.setFontSize(14); doc.text("A el/la alumno(a):", 148, 95, { align: "center" });
        doc.setFontSize(20); doc.setFont("helvetica", "bold"); doc.text(alumnoNombre.toUpperCase(), 148, 110, { align: "center" });
        doc.setFont("helvetica", "normal"); doc.setFontSize(14); doc.text(`Por haber acreditado la tutoría: "${item.tema}"`, 148, 130, { align: "center" });
        const fechaStr = item.fecha || new Date(item.fechaSolicitud).toLocaleDateString();
        doc.text(`Impartida por: ${item.tutorNombre} | Fecha: ${fechaStr}`, 148, 140, { align: "center" });

        // Firmas
        doc.text("_________________________", 70, 170, { align: "center" });
        doc.setFontSize(10); doc.text("Firma del Tutor", 70, 175, { align: "center" });
        doc.setFontSize(14); doc.text("_________________________", 220, 170, { align: "center" });
        doc.setFontSize(10); doc.text("Jefe de Carrera", 220, 175, { align: "center" });

        doc.save(`Constancia_${alumnoNombre}.pdf`);
    } catch (e) {
        console.error(e);
        alert("Error generando constancia.");
    }
  };

  // Reemplazar exportToPDF para agregar logos al reporte general
  const exportToPDF = (title, data) => {
    if (!data || data.length === 0) return alert("No hay datos.");
    const doc = new jsPDF();

    // Intentar insertar logos en el encabezado
    try {
        const imgW = 20, imgH = 20;
        doc.addImage(imgLogoTec, 'PNG', 10, 10, imgW, imgH);
        doc.addImage(imgLogoSis, 'PNG', 180, 10, imgW, imgH);
    } catch (e) { console.warn('No se pudieron añadir logos al PDF de reporte:', e); }

    doc.setFontSize(18);
    doc.text("Instituto Tecnológico Superior de Libres", 105, 20, { align: 'center' });
    doc.setFontSize(14);
    doc.text(title.replace(/_/g, ' '), 105, 30, { align: 'center' });
    doc.setFontSize(10);
    doc.text(`Generado el: ${new Date().toLocaleDateString()}`, 105, 36, { align: 'center' });
    
    let columns = [];
    let rows = [];

    if (activeTab === 'usuarios') {
        columns = ["Nombre", "Usuario", "Rol"];
        rows = data.map(u => [u.nombre, u.usuario, u.rol]);
    } else {
        columns = ["Fecha", "Materia", "Tema", "Alumno", "Tutor", "Estado"];
        rows = data.map(s => [
            new Date(s.fechaSolicitud).toLocaleDateString(),
            s.materia,
            s.tema,
            s.alumnoNombre,
            s.tutorNombre || 'Sin asignar',
            s.estado
        ]);
    }
    
    autoTable(doc, { 
        startY: 45, 
        head: [columns], 
        body: rows,
        theme: 'grid',
        headStyles: { fillColor: [27, 57, 106] } 
    });
    doc.save(`${title}.pdf`);
  };

  // --- CSV ---
  const exportToCSV = (data, filename) => {
    if (!data || data.length === 0) return alert('No hay datos');
    // Mapeo manual para limpiar el CSV también
    const cleanData = data.map(item => ({
        Fecha: new Date(item.fechaSolicitud).toLocaleDateString(),
        Materia: item.materia,
        Tema: item.tema,
        Alumno: item.alumnoNombre,
        Tutor: item.tutorNombre,
        Estado: item.estado
    }));

    const headers = Object.keys(cleanData[0]).join(",");
    const rows = cleanData.map(obj => Object.values(obj).map(val => `"${val || ''}"`).join(","));
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- MENU ---
  const menuItems = [
    { id: 'usuarios', label: 'Gestión de Usuarios', icon: <Users size={20}/> },
    { id: 'solicitudes', label: 'Todas las Solicitudes', icon: <BookOpen size={20}/> },
    { id: 'historial', label: 'Historial Completadas', icon: <CheckCircle size={20}/> },
    { id: 'reportes', label: 'Descargas y Reportes', icon: <FileText size={20}/> },
  ];

  const tutoriasCompletadas = solicitudes.filter(s => s.estado === 'FINALIZADA' || s.estado === 'ACEPTADA');

  return (
    <SidebarLayout title="Panel de Administración" userName="Jefe de Carrera" menuItems={menuItems} activeTab={activeTab} setActiveTab={setActiveTab}>
      
      {/* 1. USUARIOS */}
      {activeTab === 'usuarios' && (
        <div className="space-y-6">
            <div className={`p-6 rounded-lg shadow border transition-colors ${editingId ? 'bg-orange-50 border-orange-200' : 'bg-white border-gray-200'}`}>
                <div className="flex justify-between mb-4">
                    <h4 className="font-bold text-gray-700 flex items-center gap-2">{editingId ? <Edit size={20}/> : <UserPlus size={20}/>} {editingId ? 'Editando' : 'Nuevo Usuario'}</h4>
                    {editingId && <button onClick={()=>{setEditingId(null); setForm({ nombre: '', usuario: '', password: '', rol: 'estudiante' })}} className="text-red-500 text-sm flex items-center gap-1"><X size={16}/> Cancelar</button>}
                </div>
                <form onSubmit={handleSubmit} className="grid md:grid-cols-5 gap-4 items-end">
                    <input required className="border p-2 rounded" placeholder="Nombre" value={form.nombre} onChange={e=>setForm({...form, nombre: e.target.value})}/>
                    <input required className="border p-2 rounded" placeholder="Usuario" value={form.usuario} onChange={e=>setForm({...form, usuario: e.target.value})}/>
                    <input required className="border p-2 rounded" placeholder="Password" value={form.password} onChange={e=>setForm({...form, password: e.target.value})}/>
                    <select className="border p-2 rounded bg-white" value={form.rol} onChange={e=>setForm({...form, rol: e.target.value})}>
                        <option value="estudiante">Estudiante</option> <option value="tutor">Maestro</option> <option value="admin">Admin</option>
                    </select>
                    <button type="submit" className={`font-bold py-2 px-4 rounded text-white ${editingId ? 'bg-orange-500' : 'bg-primary'}`}>{editingId ? 'Actualizar' : 'Guardar'}</button>
                </form>
            </div>

            <div>
              <div className="flex gap-2 border-b border-gray-200 mb-0">
                {[{ id: 'alumnos', label: 'Alumnos' }, { id: 'maestros', label: 'Maestros' }, { id: 'coyotes', label: 'Coyotes Mentores' }, { id: 'admins', label: 'Administradores' }].map(tab => (
                  <button key={tab.id} onClick={() => setUserTypeTab(tab.id)} className={`px-6 py-3 font-bold text-sm rounded-t-lg transition-all ${userTypeTab === tab.id ? 'bg-primary text-white shadow-lg -translate-y-1' : 'bg-white text-gray-500 hover:bg-gray-100'}`}>{tab.label}</button>
                ))}
              </div>
              <div className="bg-white rounded-b-lg shadow overflow-hidden border border-t-0">
                  <div className="p-3 bg-gray-50 border-b flex justify-end">
                      <button onClick={() => exportToPDF(`Lista ${userTypeTab}`, getFilteredUsers())} className="text-xs bg-red-600 text-white px-3 py-1 rounded flex items-center gap-1 hover:bg-red-700"><Download size={14}/> PDF</button>
                  </div>
                  <table className="w-full text-left">
                      <thead className="bg-primary text-white uppercase text-xs">
                          <tr><th className="p-4">Nombre</th><th className="p-4">Rol</th>{(userTypeTab === 'alumnos' || userTypeTab === 'coyotes') && <th className="p-4 text-center">Mentor?</th>}<th className="p-4 text-center">Acciones</th></tr>
                      </thead>
                      <tbody>
                          {getFilteredUsers().map(u => (
                              <tr key={u._id} className="border-b hover:bg-gray-50">
                                  <td className="p-4 font-medium">{u.nombre} <br/><span className="text-gray-400 text-xs">{u.usuario}</span></td>
                                  <td className="p-4"><span className="px-2 py-1 rounded text-xs font-bold bg-gray-100">{u.rol}</span></td>
                                  {(userTypeTab === 'alumnos' || userTypeTab === 'coyotes') && (
                                    <td className="p-4 text-center"><button onClick={() => toggleMentor(u)} className={`px-3 py-1 rounded-full text-xs font-bold border ${u.esMentor ? 'bg-purple-100 text-purple-700 border-purple-300' : 'bg-gray-100 text-gray-400'}`}>{u.esMentor ? 'COYOTE ACTIVO' : 'Activar'}</button></td>
                                  )}
                                  <td className="p-4 text-center flex justify-center gap-2">
                                      <button onClick={()=>handleEdit(u)} className="text-blue-600"><Edit size={18}/></button>
                                      <button onClick={()=>handleDelete(u._id)} className="text-red-500"><Trash2 size={18}/></button>
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
              </div>
            </div>
        </div>
      )}

      {/* 2. SOLICITUDES */}
      {activeTab === 'solicitudes' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="p-4 border-b bg-emerald-500 text-white flex justify-between items-center">
                <h3 className="font-bold text-lg">Buzón Global</h3>
                <button onClick={() => exportToPDF('Reporte Solicitudes', solicitudes)} className="bg-white text-emerald-600 px-4 py-2 rounded font-bold text-sm flex items-center gap-2"><Download size={16}/> PDF</button>
            </div>
            <div className="p-4 grid gap-4">
                {solicitudes.map(sol => (
                    <div key={sol._id} className="border-l-4 border-emerald-500 bg-gray-50 p-4 rounded shadow-sm flex justify-between">
                        <div><span className="text-xs font-bold px-2 py-1 rounded bg-white border">{sol.estado}</span><h4 className="font-bold mt-1">{sol.materia}: {sol.tema}</h4><p className="text-sm text-gray-600">{sol.alumnoNombre} -> {sol.tutorNombre || '?'}</p></div>
                        <div className="text-right text-sm text-gray-400">{new Date(sol.fechaSolicitud).toLocaleDateString()}</div>
                    </div>
                ))}
            </div>
        </div>
      )}

      {/* 3. HISTORIAL */}
      {activeTab === 'historial' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
             <div className="p-4 border-b bg-blue-900 text-white flex justify-between items-center">
                <h3 className="font-bold text-lg">Historial</h3>
                <div className="flex gap-2">
                     <button onClick={() => exportToCSV(tutoriasCompletadas, 'Historial')} className="bg-green-500 text-white px-3 py-1 rounded text-sm flex items-center gap-1">Excel</button>
                     <button onClick={() => exportToPDF('Historial', tutoriasCompletadas)} className="bg-red-500 text-white px-3 py-1 rounded text-sm flex items-center gap-1">PDF</button>
                </div>
            </div>
            <table className="w-full text-left">
                <thead className="bg-gray-100"><tr><th className="p-4">Tema</th><th className="p-4">Tutor</th><th className="p-4">Estudiante</th><th className="p-4">Fecha</th></tr></thead>
                <tbody>
                    {tutoriasCompletadas.map(sol => (
                        <tr key={sol._id} className="border-b"><td className="p-4">{sol.tema}</td><td className="p-4">{sol.tutorNombre}</td><td className="p-4">{sol.alumnoNombre}</td><td className="p-4">{new Date(sol.fechaSolicitud).toLocaleDateString()}</td></tr>
                    ))}
                </tbody>
            </table>
        </div>
      )}

      {/* 4. REPORTES Y CONSTANCIAS */}
      {activeTab === 'reportes' && (
        <div className="max-w-5xl mx-auto space-y-8">
            
            <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-lg shadow border-t-4 border-blue-600 flex justify-between items-center">
                    <div><h4 className="font-bold text-lg text-blue-800">Reporte General</h4><p className="text-sm text-gray-500">Resumen completo del semestre.</p></div>
                    <button onClick={() => exportToPDF('Reporte General', solicitudes)} className="bg-blue-600 text-white px-4 py-2 rounded font-bold hover:bg-blue-700 flex items-center gap-2"><Download size={18}/> Descargar</button>
                </div>
                <div className="bg-white p-6 rounded-lg shadow border-t-4 border-green-600 flex justify-between items-center">
                    <div><h4 className="font-bold text-lg text-green-800">Base de Datos</h4><p className="text-sm text-gray-500">Exportar todo a Excel (CSV).</p></div>
                    <button onClick={() => exportToCSV(solicitudes, 'Backup_DB')} className="bg-green-600 text-white px-4 py-2 rounded font-bold hover:bg-green-700 flex items-center gap-2"><FileText size={18}/> Exportar</button>
                </div>
            </div>

            {/* TABLA DE VALIDACIÓN */}
            <div className="bg-white rounded-lg shadow overflow-hidden border border-gray-200">
               <div className="p-4 bg-purple-50 border-b border-purple-100">
                  <h4 className="font-bold text-lg text-purple-800 flex items-center gap-2"><Award size={20}/> Validación y Emisión de Constancias</h4>
                  <p className="text-sm text-purple-600">Revisa las clases finalizadas, autorízalas y descarga las constancias individuales de los alumnos.</p>
               </div>
               
               {listaValidacion.length === 0 ? <div className="p-8 text-center text-gray-400">No hay clases finalizadas pendientes de revisión.</div> : 
               <table className="w-full text-left">
                  <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
                      <tr>
                          <th className="p-4 w-10"></th>
                          <th className="p-4">Tipo</th>
                          <th className="p-4">Clase / Tema</th>
                          <th className="p-4">Tutor</th>
                          <th className="p-4 text-center">Estado Constancias</th>
                          <th className="p-4 text-center">Acción Global</th>
                      </tr>
                  </thead>
                  <tbody>
                     {listaValidacion.map(t => (
                        <React.Fragment key={t._id}>
                            <tr className={`border-b hover:bg-gray-50 transition cursor-pointer ${expandedRow === t._id ? 'bg-blue-50' : ''}`} onClick={() => toggleExpandRow(t._id)}>
                               <td className="p-4 text-center">
                                   {expandedRow === t._id ? <ChevronUp size={18} className="text-blue-600"/> : <ChevronDown size={18} className="text-gray-400"/>}
                               </td>
                               <td className="p-4">
                                   {t.tipoOrigen === 'grupal' ? 
                                     <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-bold">Grupal</span> : 
                                     <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded text-xs font-bold">1 a 1</span>
                                   }
                               </td>
                               <td className="p-4 font-bold text-gray-800">
                                   {t.tema} <br/>
                                   <span className="text-xs font-normal text-gray-500">
                                       {t.fecha || new Date(t.fechaSolicitud).toLocaleDateString()}
                                   </span>
                               </td>
                               <td className="p-4 text-gray-600">{t.tutorNombre}</td>
                               <td className="p-4 text-center">
                                  {t.constanciaAutorizada 
                                    ? <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">Autorizada</span> 
                                    : <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-bold">Pendiente</span>
                                  }
                               </td>
                               <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                                  {!t.constanciaAutorizada && (
                                     <button onClick={()=>handleAutorizar(t)} className="bg-purple-600 text-white px-4 py-2 rounded text-xs font-bold hover:bg-purple-700 shadow-sm">
                                        Liberar
                                     </button>
                                  )}
                               </td>
                            </tr>

                            {expandedRow === t._id && (
                                <tr className="bg-gray-50 shadow-inner">
                                    <td colSpan="6" className="p-0">
                                        <div className="p-6 pl-16">
                                            {t.tipoOrigen === 'grupal' ? (
                                                <div>
                                                    <h5 className="font-bold text-xs text-gray-500 mb-2 uppercase">Alumnos Acreditados</h5>
                                                    {t.alumnos && t.alumnos.map((alum, idx) => (
                                                        <div key={idx} className="flex justify-between items-center bg-white p-2 mb-1 rounded border max-w-md">
                                                            <span className="text-sm">{alum.alumnoNombre}</span>
                                                            <button onClick={() => generateConstanciaIndividual(t, alum.alumnoNombre)} className="text-blue-600 hover:bg-blue-50 p-1 rounded flex items-center gap-1 text-xs font-bold border border-blue-200"><Printer size={14}/> Imprimir</button>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="flex justify-between items-center bg-white p-3 rounded border border-gray-200 max-w-md">
                                                    <div><h5 className="font-bold text-gray-700 text-xs uppercase">Alumno Beneficiado</h5><p className="font-medium">{t.alumnoNombre}</p></div>
                                                    <button onClick={() => generateConstanciaIndividual(t, t.alumnoNombre)} className="text-blue-600 hover:bg-blue-50 p-2 rounded flex items-center gap-1 text-xs font-bold border border-blue-200"><Printer size={16}/> Imprimir Constancia</button>
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </React.Fragment>
                     ))}
                  </tbody>
               </table>}
            </div>
        </div>
      )}

    </SidebarLayout>
  );
};

export default AdminDashboard;