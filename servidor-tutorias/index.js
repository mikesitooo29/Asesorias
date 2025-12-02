const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Solicitud = require('./models/Solicitud');
const Tutoria = require('./models/Tutoria');
require('dotenv').config();

// Importar el modelo
const User = require('./models/User');

const app = express();
app.use(cors());
app.use(express.json());

// Conexión a MongoDB
mongoose.connect('mongodb+srv://mikesito:NxSOiVzgG5deFogO@cluster0.l4bqrev.mongodb.net/tutorias_db?appName=Cluster0')
  .then(() => console.log('✅ Conectado a MongoDB'))
  .catch(err => console.error('❌ Error de conexión:', err));

// --- RUTA 1: LOGIN (La que usará React) ---
app.post('/api/login', async (req, res) => {
  const { usuario, password } = req.body;

  try {
    // Buscar usuario en la BD
    const user = await User.findOne({ usuario });

    // Validar si existe y si la contraseña coincide
    if (!user || user.password !== password) {
      return res.status(401).json({ message: 'Usuario o contraseña incorrectos' });
    }

    // Si todo está bien, respondemos con el rol y los datos
    res.json({
      message: 'Login exitoso',
      user: {
        id: user._id,
        nombre: user.nombre,
        rol: user.rol,
        esMentor: user.esMentor
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error en el servidor' });
  }
});

// --- RUTA 2: SEMILLA (Solo para crear usuarios de prueba rápido) ---
app.get('/api/seed', async (req, res) => {
  try {
    // Verificar si ya hay usuarios para no duplicar
    const count = await User.countDocuments();
    if (count > 0) return res.send('Ya existen usuarios en la base de datos.');

    // Usuarios de prueba
    const users = [
      { nombre: "Jefe de Carrera", usuario: "admin", password: "123", rol: "admin" },
      { nombre: "Ing. Roberto (Profe)", usuario: "profe", password: "123", rol: "tutor" },
      { nombre: "Juan Pérez (Alumno)", usuario: "alumno", password: "123", rol: "estudiante", esMentor: true }
    ];

    await User.insertMany(users);
    res.send('✅ Usuarios de prueba creados exitosamente (admin/123, profe/123, alumno/123)');
  } catch (error) {
    res.status(500).send('Error al crear datos semilla');
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`🚀 Servidor listo en http://localhost:${PORT}`));

// --- RUTA 3: OBTENER TODOS LOS USUARIOS (Para el Admin) ---
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find(); // Busca todos en la BD
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener usuarios' });
  }
});

// --- RUTA 4: CREAR NUEVO USUARIO (Alta) ---
app.post('/api/users', async (req, res) => {
  try {
    const { nombre, usuario, password, rol } = req.body;
    
    // Verificar si ya existe
    const existe = await User.findOne({ usuario });
    if (existe) {
      return res.status(400).json({ message: 'El usuario ya existe' });
    }

    const newUser = new User({ nombre, usuario, password, rol });
    await newUser.save();
    
    res.status(201).json(newUser);
  } catch (error) {
    res.status(500).json({ message: 'Error al crear usuario' });
  }
});

// --- RUTA 5: ELIMINAR USUARIO ---
app.delete('/api/users/:id', async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'Usuario eliminado' });
  } catch (error) {
    res.status(500).json({ message: 'Error al eliminar' });
  }
});

// --- RUTA 6: CREAR SOLICITUD (Alumno envía) ---
app.post('/api/solicitudes', async (req, res) => {
  try {
    const nuevaSolicitud = new Solicitud(req.body);
    await nuevaSolicitud.save();
    res.status(201).json(nuevaSolicitud);
  } catch (error) {
    res.status(500).json({ message: 'Error al crear solicitud' });
  }
});

// --- RUTA 7: VER SOLICITUDES PENDIENTES (Para el Maestro) ---
app.get('/api/solicitudes-pendientes', async (req, res) => {
  try {
    // Solo traemos las que NADIE ha aceptado todavía
    const pendientes = await Solicitud.find({ estado: 'PENDIENTE' });
    res.json(pendientes);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener solicitudes' });
  }
});

// --- RUTA 8: ACEPTAR SOLICITUD (Maestro acepta) ---
app.put('/api/solicitudes/:id/responder', async (req, res) => {
  const { tutorNombre, fechaSesion, horaSesion, contactoTutor } = req.body;
  try {
    const solicitud = await Solicitud.findByIdAndUpdate(
      req.params.id,
      { 
        estado: 'POR_CONFIRMAR', // Cambia a espera del alumno
        tutorNombre,
        fechaSesion,
        horaSesion,
        contactoTutor
      },
      { new: true }
    );
    res.json(solicitud);
  } catch (error) {
    res.status(500).json({ message: 'Error al responder solicitud' });
  }
});

app.put('/api/solicitudes/:id/confirmar', async (req, res) => {
  try {
    const solicitud = await Solicitud.findByIdAndUpdate(
      req.params.id,
      { estado: 'ACEPTADA' }, // Ahora sí entra a la agenda
      { new: true }
    );
    res.json(solicitud);
  } catch (error) {
    res.status(500).json({ message: 'Error al confirmar' });
  }
});

// --- NUEVA RUTA: ALUMNO RECHAZA ---
app.put('/api/solicitudes/:id/rechazar', async (req, res) => {
  try {
    const solicitud = await Solicitud.findByIdAndUpdate(
      req.params.id,
      { estado: 'RECHAZADA' }, // Se cancela el proceso
      { new: true }
    );
    res.json(solicitud);
  } catch (error) {
    res.status(500).json({ message: 'Error al rechazar' });
  }
});

// --- RUTA 9: HISTORIAL DEL ALUMNO (Mis Solicitudes) ---
app.get('/api/solicitudes/alumno/:id', async (req, res) => {
  try {
    // Buscamos todas las solicitudes donde el ID del alumno coincida
    const historial = await Solicitud.find({ alumnoId: req.params.id }).sort({ fechaSolicitud: -1 });
    res.json(historial);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener historial' });
  }
});

// --- RUTA 10: GENERAR TUTORÍA (El profe crea una oferta) ---
app.post('/api/tutorias', async (req, res) => {
  try {
    const nuevaTutoria = new Tutoria(req.body);
    await nuevaTutoria.save();
    res.status(201).json(nuevaTutoria);
  } catch (error) {
    res.status(500).json({ message: 'Error al crear tutoría' });
  }
});

// --- RUTA 11: VER MIS TUTORÍAS CREADAS (Las que yo oferté) ---
app.get('/api/tutorias/tutor/:id', async (req, res) => {
  try {
    const misTutorias = await Tutoria.find({ tutorId: req.params.id });
    res.json(misTutorias);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener tutorías' });
  }
});

app.get('/api/solicitudes/programadas/:tutorId', async (req, res) => {
  try {
    // AHORA BUSCAMOS: ACEPTADA O FINALIZADA (Para que no desaparezcan)
    const programadas = await Solicitud.find({ 
      estado: { $in: ['ACEPTADA', 'FINALIZADA'] } 
    });
    res.json(programadas); 
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener programadas' });
  }
});

// --- RUTA 13: EDITAR USUARIO (Para activar Coyote Mentor) ---
app.put('/api/users/:id', async (req, res) => {
  try {
    // Actualizamos los datos que nos lleguen (nombre, rol, esMentor, etc.)
    const userActualizado = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(userActualizado);
  } catch (error) {
    res.status(500).json({ message: 'Error al actualizar usuario' });
  }
});

// --- RUTA 14: VER TODAS LAS SOLICITUDES (Reporte Admin) ---
app.get('/api/admin/solicitudes', async (req, res) => {
  try {
    // Traemos todas, ordenadas por fecha reciente
    const todas = await Solicitud.find().sort({ fechaSolicitud: -1 });
    res.json(todas);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener reporte' });
  }
});
// --- RUTA 15: VER TODAS LAS TUTORÍAS DISPONIBLES (Públicas) ---
app.get('/api/tutorias-disponibles', async (req, res) => {
  try {
    // Buscamos solo las que están DISPONIBLES
    const disponibles = await Tutoria.find({ estado: 'DISPONIBLE' }).sort({ fecha: 1 });
    res.json(disponibles);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener tutorías' });
  }
});

// --- RUTA 16: INSCRIBIRSE A UNA TUTORÍA ---
app.put('/api/tutorias/:id/inscribirse', async (req, res) => {
  const { alumnoId, alumnoNombre } = req.body;
  try {
    const tutoria = await Tutoria.findById(req.params.id);
    
    // Verificar si ya está inscrito
    const yaInscrito = tutoria.alumnos.find(a => a.alumnoId === alumnoId);
    if (yaInscrito) {
      return res.status(400).json({ message: 'Ya estás inscrito en esta clase' });
    }

    // Agregar al alumno
    tutoria.alumnos.push({ alumnoId, alumnoNombre });
    await tutoria.save();

    res.json({ message: 'Inscripción exitosa', tutoria });
  } catch (error) {
    res.status(500).json({ message: 'Error al inscribirse' });
  }
});
// --- RUTA 17: FINALIZAR TUTORÍA (El Maestro/Mentor cierra la clase) ---
app.put('/api/tutorias/:id/finalizar', async (req, res) => {
  try {
    const tutoria = await Tutoria.findByIdAndUpdate(req.params.id, { estado: 'FINALIZADA' }, { new: true });
    res.json(tutoria);
  } catch (error) {
    res.status(500).json({ message: 'Error al finalizar' });
  }
});

// --- RUTA 18: AUTORIZAR CONSTANCIAS (El Admin libera los PDFs) ---
app.put('/api/tutorias/:id/autorizar', async (req, res) => {
  try {
    const tutoria = await Tutoria.findByIdAndUpdate(req.params.id, { constanciaAutorizada: true }, { new: true });
    res.json(tutoria);
  } catch (error) {
    res.status(500).json({ message: 'Error al autorizar' });
  }
});

// --- RUTA 19: TRAER TUTORÍAS FINALIZADAS (Para que el Admin revise) ---
app.get('/api/admin/tutorias-finalizadas', async (req, res) => {
  try {
    const finalizadas = await Tutoria.find({ estado: 'FINALIZADA' });
    res.json(finalizadas);
  } catch (error) {
    res.status(500).json({ message: 'Error al cargar finalizadas' });
  }
});
// --- RUTA 20: FINALIZAR SOLICITUD 1 a 1 (Para Tutor/Mentor) ---
app.put('/api/solicitudes/:id/finalizar', async (req, res) => {
  try {
    const solicitud = await Solicitud.findByIdAndUpdate(
      req.params.id, 
      { estado: 'FINALIZADA' }, 
      { new: true }
    );
    res.json(solicitud);
  } catch (error) {
    res.status(500).json({ message: 'Error al finalizar solicitud' });
  }
});

// --- RUTA 21: AUTORIZAR CONSTANCIA DE SOLICITUD (Admin) ---
// Nota: Puedes reusar la lógica del AdminDashboard para llamar a esta ruta
app.put('/api/solicitudes/:id/autorizar', async (req, res) => {
  try {
    const sol = await Solicitud.findByIdAndUpdate(req.params.id, { constanciaAutorizada: true }, { new: true });
    res.json(sol);
  } catch (error) { res.status(500).json({ message: 'Error' }); }
});

// --- NUEVA RUTA 22: ADMIN VER SOLICITUDES 1 A 1 FINALIZADAS ---
app.get('/api/admin/solicitudes-finalizadas', async (req, res) => {
  try {
    const finalizadas = await Solicitud.find({ estado: 'FINALIZADA' });
    res.json(finalizadas);
  } catch (error) {
    res.status(500).json({ message: 'Error al cargar solicitudes finalizadas' });
  }
});
