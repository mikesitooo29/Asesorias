const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const Solicitud = require('./models/Solicitud');
const Tutoria = require('./models/Tutoria');
const User = require('./models/User');

const app = express();
app.use(cors());
app.use(express.json());

// Conexión a MongoDB (usa MONGO_URI en .env o fallback local)
const mongoURI = process.env.MONGO_URI || 'ESCRIBE_AQUI_TU_URI_LOCAL_o_REMOTO_Mongoatlas';
mongoose.connect(mongoURI)
  .then(() => console.log('✅ Conectado a MongoDB'))
  .catch(err => console.error('❌ Error de conexión:', err));

// --- RUTAS DE USUARIOS ---
app.post('/api/login', async (req, res) => {
  const { usuario, password } = req.body;
  try {
    const user = await User.findOne({ usuario });
    if (!user || user.password !== password) return res.status(401).json({ message: 'Credenciales incorrectas' });
    res.json({ message: 'Login exitoso', user: { id: user._id, nombre: user.nombre, rol: user.rol, esMentor: user.esMentor } });
  } catch (error) { res.status(500).json({ message: 'Error server' }); }
});

app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (error) { res.status(500).json({ message: 'Error al obtener usuarios' }); }
});

app.post('/api/users', async (req, res) => {
  try {
    const { nombre, usuario, password, rol } = req.body;
    const existe = await User.findOne({ usuario });
    if (existe) return res.status(400).json({ message: 'Usuario existente' });
    const newUser = new User({ nombre, usuario, password, rol });
    await newUser.save();
    res.status(201).json(newUser);
  } catch (error) { res.status(500).json({ message: 'Error al crear' }); }
});

app.put('/api/users/:id', async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(user);
  } catch (error) { res.status(500).json({ message: 'Error al actualizar' }); }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'Eliminado' });
  } catch (error) { res.status(500).json({ message: 'Error al eliminar' }); }
});

// --- RUTAS DE SOLICITUDES (FLUJO 1 a 1) ---

// 1. Alumno crea solicitud
app.post('/api/solicitudes', async (req, res) => {
  try {
    const nueva = new Solicitud(req.body);
    await nueva.save();
    res.status(201).json(nueva);
  } catch (error) { res.status(500).json({ message: 'Error al crear' }); }
});

// 2. Tutor ve pendientes
app.get('/api/solicitudes-pendientes', async (req, res) => {
  try {
    const pendientes = await Solicitud.find({ estado: 'PENDIENTE' });
    res.json(pendientes);
  } catch (error) { res.status(500).json({ message: 'Error al obtener pendientes' }); }
});

// 3. Tutor RESPONDE (Propone fecha/hora)
app.put('/api/solicitudes/:id/responder', async (req, res) => {
  const { tutorNombre, fechaSesion, horaSesion, contactoTutor } = req.body;
  try {
    const sol = await Solicitud.findByIdAndUpdate(req.params.id, {
      estado: 'POR_CONFIRMAR',
      tutorNombre, fechaSesion, horaSesion, contactoTutor
    }, { new: true });
    res.json(sol);
  } catch (error) { res.status(500).json({ message: 'Error al responder' }); }
});

// 4. Alumno CONFIRMA la propuesta
app.put('/api/solicitudes/:id/confirmar', async (req, res) => {
  try {
    const sol = await Solicitud.findByIdAndUpdate(req.params.id, { estado: 'ACEPTADA' }, { new: true });
    res.json(sol);
  } catch (error) { res.status(500).json({ message: 'Error al confirmar' }); }
});

// 5. Alumno RECHAZA la propuesta
app.put('/api/solicitudes/:id/rechazar', async (req, res) => {
  try {
    const sol = await Solicitud.findByIdAndUpdate(req.params.id, { estado: 'RECHAZADA' }, { new: true });
    res.json(sol);
  } catch (error) { res.status(500).json({ message: 'Error al rechazar' }); }
});

// 6. Tutor FINALIZA la asesoría
app.put('/api/solicitudes/:id/finalizar', async (req, res) => {
  try {
    const sol = await Solicitud.findByIdAndUpdate(req.params.id, { estado: 'FINALIZADA' }, { new: true });
    res.json(sol);
  } catch (error) { res.status(500).json({ message: 'Error al finalizar' }); }
});

// 7. Admin AUTORIZA constancia
app.put('/api/solicitudes/:id/autorizar', async (req, res) => {
  try {
    const sol = await Solicitud.findByIdAndUpdate(req.params.id, { constanciaAutorizada: true }, { new: true });
    res.json(sol);
  } catch (error) { res.status(500).json({ message: 'Error al autorizar' }); }
});

// Ver historial Alumno
app.get('/api/solicitudes/alumno/:id', async (req, res) => {
  try {
    const historial = await Solicitud.find({ alumnoId: req.params.id }).sort({ fechaSolicitud: -1 });
    res.json(historial);
  } catch (error) { res.status(500).json({ message: 'Error al obtener historial' }); }
});

// Ver agenda Tutor (ACEPTADA o FINALIZADA)
app.get('/api/solicitudes/programadas/:tutorId', async (req, res) => {
  try {
    const programadas = await Solicitud.find({ estado: { $in: ['ACEPTADA', 'FINALIZADA'] } });
    res.json(programadas);
  } catch (error) { res.status(500).json({ message: 'Error al obtener programadas' }); }
});

// --- RUTAS DE CLASES GRUPALES (TUTORÍAS) ---
app.post('/api/tutorias', async (req, res) => {
  try {
    const nueva = new Tutoria(req.body);
    await nueva.save();
    res.status(201).json(nueva);
  } catch (error) { res.status(500).json({ message: 'Error al crear tutoría' }); }
});

app.get('/api/tutorias-disponibles', async (req, res) => {
  try {
    const disponibles = await Tutoria.find({ estado: 'DISPONIBLE' }).sort({ fecha: 1 });
    res.json(disponibles);
  } catch (error) { res.status(500).json({ message: 'Error al obtener tutorías' }); }
});

app.get('/api/tutorias/tutor/:id', async (req, res) => {
  try {
    const mis = await Tutoria.find({ tutorId: req.params.id });
    res.json(mis);
  } catch (error) { res.status(500).json({ message: 'Error al obtener tutorías del tutor' }); }
});

app.put('/api/tutorias/:id/inscribirse', async (req, res) => {
  const { alumnoId, alumnoNombre } = req.body;
  try {
    const tut = await Tutoria.findById(req.params.id);
    if (!tut) return res.status(404).json({ message: 'Tutoría no encontrada' });
    if (tut.alumnos.find(a => a.alumnoId === alumnoId)) return res.status(400).json({ message: 'Ya inscrito' });
    tut.alumnos.push({ alumnoId, alumnoNombre });
    await tut.save();
    res.json(tut);
  } catch (error) { res.status(500).json({ message: 'Error al inscribirse' }); }
});

app.put('/api/tutorias/:id/finalizar', async (req, res) => {
  try {
    const tut = await Tutoria.findByIdAndUpdate(req.params.id, { estado: 'FINALIZADA' }, { new: true });
    res.json(tut);
  } catch (error) { res.status(500).json({ message: 'Error al finalizar tutoría' }); }
});

app.put('/api/tutorias/:id/autorizar', async (req, res) => {
  try {
    const tut = await Tutoria.findByIdAndUpdate(req.params.id, { constanciaAutorizada: true }, { new: true });
    res.json(tut);
  } catch (error) { res.status(500).json({ message: 'Error al autorizar tutoría' }); }
});

// --- RUTAS DE ADMIN (REPORTES) ---
app.get('/api/admin/solicitudes', async (req, res) => {
  try {
    const todas = await Solicitud.find().sort({ fechaSolicitud: -1 });
    res.json(todas);
  } catch (error) { res.status(500).json({ message: 'Error al obtener reporte' }); }
});

app.get('/api/admin/tutorias-finalizadas', async (req, res) => {
  try {
    const fin = await Tutoria.find({ estado: 'FINALIZADA' });
    res.json(fin);
  } catch (error) { res.status(500).json({ message: 'Error al cargar finalizadas' }); }
});

app.get('/api/admin/solicitudes-finalizadas', async (req, res) => {
  try {
    const fin = await Solicitud.find({ estado: 'FINALIZADA' });
    res.json(fin);
  } catch (error) { res.status(500).json({ message: 'Error al cargar solicitudes finalizadas' }); }
});

// Inicializar Semilla
app.get('/api/seed', async (req, res) => {
  try {
    const count = await User.countDocuments();
    if (count > 0) return res.send('Ya hay datos.');
    await User.insertMany([
      { nombre: "Jefe de Carrera", usuario: "admin", password: "123", rol: "admin" },
      { nombre: "Ing. Roberto (Profe)", usuario: "profe", password: "123", rol: "tutor" },
      { nombre: "Juan Pérez (Alumno)", usuario: "alumno", password: "123", rol: "estudiante", esMentor: true }
    ]);
    res.send('Datos creados');
  } catch (error) { res.status(500).send('Error creando semilla'); }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`🚀 Servidor listo en puerto ${PORT}`));