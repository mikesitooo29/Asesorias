const mongoose = require('mongoose');

const SolicitudSchema = new mongoose.Schema({
  alumnoId: { type: String, required: true },
  alumnoNombre: { type: String, required: true },
  semestre: { type: String, required: true },
  materia: { type: String, required: true },
  tema: { type: String, required: true },
  descripcion: { type: String },
  estado: { 
    type: String, 
    default: 'PENDIENTE', 
    // IMPORTANTE: Agregar 'POR_CONFIRMAR' y 'RECHAZADA'
    enum: ['PENDIENTE', 'POR_CONFIRMAR', 'ACEPTADA', 'RECHAZADA', 'FINALIZADA']
  },
  tutorNombre: { type: String, default: null },
  fechaSolicitud: { type: Date, default: Date.now },
  
  // --- CAMPOS NUEVOS PARA LA PROPUESTA ---
  fechaSesion: { type: String },
  horaSesion: { type: String },
  contactoTutor: { type: String },

  constanciaAutorizada: { type: Boolean, default: false } 
});

module.exports = mongoose.model('Solicitud', SolicitudSchema);