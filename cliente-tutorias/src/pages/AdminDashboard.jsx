import React, { useState, useEffect } from 'react';
import SidebarLayout from '../layouts/SidebarLayout';
import { Users, BookOpen, Clock, FileText, Download, Award, UserPlus, Edit, Trash2, CheckCircle, X, ChevronDown, ChevronUp, Printer, User } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// --- URL DE LA API ---
const API_URL = import.meta.env.VITE_API_URL;

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('usuarios'); 
  const [userTypeTab, setUserTypeTab] = useState('alumnos'); 
  const [users, setUsers] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [listaValidacion, setListaValidacion] = useState([]); 
  const [expandedRow, setExpandedRow] = useState(null);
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

  // --- ACCIONES ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    const url = editingId ? `${API_URL}/api/users/${editingId}` : `${API_URL}/api/users`;
    const method = editingId ? 'PUT' : 'POST';
    await fetch(url, { method, headers: {'Content-Type': 'application/json'}, body: JSON.stringify(form) });
    setEditingId(null); setForm({ nombre: '', usuario: '', password: '', rol: 'estudiante' });
    fetchData();
  };

  const handleEdit = (u) => { 
      setEditingId(u._id); 
      setForm({nombre: u.nombre, usuario: u.usuario, password: u.password, rol: u.rol}); 
      window.scrollTo({ top: 0, behavior: 'smooth' }); 
  };
  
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
  
  const handleAutorizar = async (item) => {
    if(!window.confirm(`¿Autorizar constancia?`)) return;
    const endpoint = item.tipoOrigen === 'grupal' ? `${API_URL}/api/tutorias/${item._id}/autorizar` : `${API_URL}/api/solicitudes/${item._id}/autorizar`;
    await fetch(endpoint, { method: 'PUT' });
    fetchData(); 
  };

  const toggleExpandRow = (id) => {
    if (expandedRow === id) setExpandedRow(null);
    else setExpandedRow(id);
  };

  // --- PDF & EXPORT ---
  const generateConstanciaIndividual = (item, alumnoNombre) => {
    const doc = new jsPDF('l', 'mm', 'a4');
    doc.setLineWidth(2); doc.rect(10, 10, 277, 190);
    doc.setFontSize(22); doc.text("Instituto Tecnológico Nacional de México", 148, 40, { align: "center" });
    doc.setFontSize(16); doc.text("Otorga la presente", 148, 55, { align: "center" });
    doc.setFontSize(36); doc.setTextColor(27, 57, 106); doc.setFont("helvetica", "bold"); doc.text("CONSTANCIA", 148, 75, { align: "center" });
    doc.setTextColor(0, 0, 0); doc.setFont("helvetica", "normal"); doc.setFontSize(14); doc.text("A el/la alumno(a):", 148, 95, { align: "center" });
    doc.setFontSize(20); doc.setFont("helvetica", "bold"); doc.text(alumnoNombre, 148, 110, { align: "center" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(14); doc.text(`Por haber acreditado la tutoría: "${item.tema}"`, 148, 130, { align: "center" });
    doc.text("_________________________", 220, 170, { align: "center" }); doc.text("Jefe de Carrera", 220, 175, { align: "center" });
    doc.save(`Constancia_${alumnoNombre}.pdf`);
  };

  const exportToPDF = (title, data) => {
    if (!data || data.length === 0) return alert("No hay datos.");
    const doc = new jsPDF();
    doc.text(title, 14, 20);
    const rows = data.map(d => Object.values(d).map(v => String(v)));
    autoTable(doc, { startY: 30, body: rows });
    doc.save(`${title}.pdf`);
  };

  const exportToCSV = (data, filename) => {
    if (!data || data.length === 0) return alert('No hay datos');
    const headers = Object.keys(data[0]).join(",");
    const rows = data.map(obj => Object.values(obj).map(val => `"${val}"`).join(","));
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const menuItems = [
    { id: 'usuarios', label: 'Gestión Usuarios', icon: <Users size={20}/> },
    { id: 'solicitudes', label: 'Solicitudes', icon: <BookOpen size={20}/> },
    { id: 'historial', label: 'Historial', icon: <CheckCircle size={20}/> },
    { id: 'reportes', label: 'Reportes', icon: <FileText size={20}/> },
  ];

  const tutoriasCompletadas = solicitudes.filter(s => s.estado === 'FINALIZADA' || s.estado === 'ACEPTADA');

  return (
    <SidebarLayout title="Panel Admin" userName="Jefe Carrera" menuItems={menuItems} activeTab={activeTab} setActiveTab={setActiveTab}>
      
      {/* 1. GESTIÓN DE USUARIOS */}
      {activeTab === 'usuarios' && (
        <div className="space-y-6 pb-20">
            <div className={`p-4 rounded-lg shadow border transition-colors ${editingId ? 'bg-orange-50 border-orange-200' : 'bg-white border-gray-200'}`}>
                <div className="flex justify-between mb-4">
                    <h4 className="font-bold text-gray-700 flex items-center gap-2 text-sm md:text-base">
                        {editingId ? <Edit size={18}/> : <UserPlus size={18}/>} {editingId ? 'Editar' : 'Nuevo Usuario'}
                    </h4>
                    {editingId && <button onClick={()=>{setEditingId(null); setForm({ nombre: '', usuario: '', password: '', rol: 'estudiante' })}} className="text-red-500 text-xs flex items-center gap-1 bg-white px-2 py-1 rounded border"><X size={14}/> Cancelar</button>}
                </div>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
                    <input required className="border p-2 rounded text-sm w-full" placeholder="Nombre" value={form.nombre} onChange={e=>setForm({...form, nombre: e.target.value})}/>
                    <input required className="border p-2 rounded text-sm w-full" placeholder="Usuario" value={form.usuario} onChange={e=>setForm({...form, usuario: e.target.value})}/>
                    <input required className="border p-2 rounded text-sm w-full" placeholder="Pass" value={form.password} onChange={e=>setForm({...form, password: e.target.value})}/>
                    <select className="border p-2 rounded bg-white text-sm w-full" value={form.rol} onChange={e=>setForm({...form, rol: e.target.value})}>
                        <option value="estudiante">Estudiante</option> <option value="tutor">Maestro</option> <option value="admin">Admin</option>
                    </select>
                    <button type="submit" className={`font-bold py-2 px-4 rounded text-white text-sm w-full ${editingId ? 'bg-orange-500' : 'bg-primary'}`}>{editingId ? 'Actualizar' : 'Guardar'}</button>
                </form>
            </div>

            <div>
              <div className="flex overflow-x-auto gap-2 border-b border-gray-200 mb-0 pb-1 scrollbar-hide">
                {[{ id: 'alumnos', label: 'Alumnos' }, { id: 'maestros', label: 'Maestros' }, { id: 'coyotes', label: 'Coyotes' }, { id: 'admins', label: 'Admins' }].map(tab => (
                  <button key={tab.id} onClick={() => setUserTypeTab(tab.id)} className={`px-4 py-2 font-bold text-xs md:text-sm rounded-t-lg whitespace-nowrap transition-all flex-shrink-0 ${userTypeTab === tab.id ? 'bg-primary text-white shadow-lg' : 'bg-white text-gray-500 border border-transparent'}`}>{tab.label}</button>
                ))}
              </div>
              <div className="bg-white rounded-b-lg shadow border border-t-0 overflow-hidden">
                  <div className="p-2 bg-gray-50 border-b flex justify-end">
                      <button onClick={() => exportToPDF(`Lista`, getFilteredUsers())} className="text-xs bg-red-600 text-white px-3 py-1 rounded flex items-center gap-1"><Download size={12}/> PDF</button>
                  </div>
                  <div className="overflow-x-auto">
                      <table className="w-full text-left min-w-[500px]">
                          <thead className="bg-primary text-white uppercase text-xs">
                              <tr>
                                <th className="p-3 w-1/3">Nombre</th>
                                <th className="p-3">Rol</th>
                                {(userTypeTab === 'alumnos' || userTypeTab === 'coyotes') && <th className="p-3 text-center">Mentor?</th>}
                                <th className="p-3 text-center w-24">Acciones</th>
                              </tr>
                          </thead>
                          <tbody className="text-sm">
                              {getFilteredUsers().map(u => (
                                  <tr key={u._id} className="border-b hover:bg-gray-50">
                                      <td className="p-3 font-medium truncate max-w-[150px]">{u.nombre} <br/><span className="text-gray-400 text-xs">{u.usuario}</span></td>
                                      <td className="p-3"><span className="px-2 py-0.5 rounded text-xs font-bold bg-gray-100 border">{u.rol.substring(0,3)}</span></td>
                                      {(userTypeTab === 'alumnos' || userTypeTab === 'coyotes') && (
                                        <td className="p-3 text-center">
                                            <button onClick={() => toggleMentor(u)} className={`px-2 py-1 rounded-full text-[10px] font-bold border whitespace-nowrap ${u.esMentor ? 'bg-purple-100 text-purple-700 border-purple-300' : 'bg-gray-50 text-gray-400'}`}>
                                                {u.esMentor ? 'ACTIVO' : 'Activar'}
                                            </button>
                                        </td>
                                      )}
                                      <td className="p-3 text-center">
                                          <div className="flex justify-center gap-2">
                                              <button onClick={()=>handleEdit(u)} className="text-blue-600 p-1 hover:bg-blue-50 rounded"><Edit size={16}/></button>
                                              <button onClick={()=>handleDelete(u._id)} className="text-red-500 p-1 hover:bg-red-50 rounded"><Trash2 size={16}/></button>
                                          </div>
                                      </td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                  </div>
              </div>
            </div>
        </div>
      )}

      {/* 2. SOLICITUDES */}
      {activeTab === 'solicitudes' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="p-4 bg-emerald-600 text-white flex justify-between items-center">
                <h3 className="font-bold">Buzón Global</h3>
                <button onClick={() => exportToPDF('Reporte_Solicitudes', solicitudes)} className="bg-white text-emerald-600 px-3 py-1 rounded font-bold text-xs flex items-center gap-1"><Download size={14}/> PDF</button>
            </div>
            <div className="p-4 grid gap-3">
                {solicitudes.map(sol => (
                    <div key={sol._id} className="border-l-4 border-emerald-500 bg-gray-50 p-3 rounded shadow-sm text-sm">
                        <div className="flex justify-between items-start">
                            <div>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border uppercase">{sol.estado}</span>
                                <h4 className="font-bold mt-1 text-gray-800">{sol.materia}</h4>
                                <p className="text-xs text-gray-600 truncate max-w-[200px]">{sol.alumnoNombre} → {sol.tutorNombre || '?'}</p>
                            </div>
                            <div className="text-xs text-gray-400 whitespace-nowrap">{new Date(sol.fechaSolicitud).toLocaleDateString()}</div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
      )}

      {/* 3. HISTORIAL */}
      {activeTab === 'historial' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
             <div className="p-4 bg-blue-900 text-white flex justify-between items-center">
                <h3 className="font-bold">Historial</h3>
                <div className="flex gap-2">
                     <button onClick={() => exportToCSV(tutoriasCompletadas, 'Historial')} className="bg-green-500 text-white px-2 py-1 rounded text-xs flex items-center gap-1">Excel</button>
                     <button onClick={() => exportToPDF('Historial', tutoriasCompletadas)} className="bg-red-500 text-white px-2 py-1 rounded text-xs flex items-center gap-1">PDF</button>
                </div>
            </div>
             <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[600px]">
                    <thead className="bg-gray-100"><tr><th className="p-3">Tema</th><th className="p-3">Tutor</th><th className="p-3">Estudiante</th><th className="p-3">Fecha</th></tr></thead>
                    <tbody>
                        {tutoriasCompletadas.map(sol => (
                            <tr key={sol._id} className="border-b"><td className="p-3">{sol.tema}</td><td className="p-3">{sol.tutorNombre}</td><td className="p-3">{sol.alumnoNombre}</td><td className="p-3">{new Date(sol.fechaSolicitud).toLocaleDateString()}</td></tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
      )}

      {/* 4. REPORTES (RECUPERADO Y MEJORADO) */}
      {activeTab === 'reportes' && (
        <div className="space-y-6">
            
            {/* Tarjetas de Descarga (ESTAS FALTABAN) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-lg shadow border-t-4 border-blue-600 flex justify-between items-center">
                    <div><h4 className="font-bold text-blue-800">Reporte General</h4><p className="text-xs text-gray-500">Resumen completo.</p></div>
                    <button onClick={() => exportToPDF('Reporte_General', solicitudes)} className="bg-blue-600 text-white px-3 py-2 rounded text-sm hover:bg-blue-700 flex items-center gap-1"><Download size={16}/> Descargar</button>
                </div>
                <div className="bg-white p-4 rounded-lg shadow border-t-4 border-green-600 flex justify-between items-center">
                    <div><h4 className="font-bold text-green-800">Base de Datos</h4><p className="text-xs text-gray-500">Exportar Excel (CSV).</p></div>
                    <button onClick={() => exportToCSV(solicitudes, 'Backup_DB')} className="bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700 flex items-center gap-1"><FileText size={16}/> Exportar</button>
                </div>
            </div>

            {/* Tabla de Validación */}
            <div className="bg-white rounded-lg shadow overflow-hidden border border-gray-200">
               <div className="p-4 bg-purple-50 border-b border-purple-100">
                  <h4 className="font-bold text-purple-800 text-sm md:text-base flex items-center gap-2"><Award size={18}/> Validación de Constancias</h4>
               </div>
               
               <div className="overflow-x-auto">
                   <table className="w-full text-left text-sm min-w-[600px]">
                      <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
                          <tr><th className="p-3 w-8"></th><th className="p-3">Tipo</th><th className="p-3">Clase</th><th className="p-3">Tutor</th><th className="p-3 text-center">Estado</th><th className="p-3 text-center">Acción</th></tr>
                      </thead>
                      <tbody>
                         {listaValidacion.map(t => (
                            <React.Fragment key={t._id}>
                                <tr className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => toggleExpandRow(t._id)}>
                                   {/*td className="p-3 text-center">{expandedRow === t._id ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}</td>*/}
                                   {/*<td className="p-3"><span className={`px-2 py-0.5 rounded text-xs font-bold ${t.tipoOrigen==='grupal'?'bg-blue-100 text-blue-700':'bg-yellow-100 text-yellow-700'}`}>{t.tipoOrigen==='grupal'?'Grupal':'1 a 1'}</span></td>*/}
                                   <td className="p-3 font-bold text-gray-800">{t.tema}</td>
                                   <td className="p-3 text-gray-600">{t.tutorNombre}</td>
                                   <td className="p-3 text-center">{t.constanciaAutorizada ? <span className="text-green-600 font-bold text-xs">Autorizada</span> : <span className="text-orange-500 font-bold text-xs">Pendiente</span>}</td>
                                   <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                                      {!t.constanciaAutorizada && <button onClick={()=>handleAutorizar(t)} className="bg-purple-600 text-white px-3 py-1 rounded text-xs font-bold hover:bg-purple-700 shadow-sm">Liberar</button>}
                                   </td>
                                </tr>
                                {expandedRow === t._id && (
                                    <tr className="bg-gray-50 shadow-inner">
                                        <td colSpan="6" className="p-4 pl-12">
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
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                         ))}
                      </tbody>
                   </table>
               </div>
            </div>
        </div>
      )}

    </SidebarLayout>
  );
};

export default AdminDashboard;