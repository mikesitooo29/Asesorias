const mongoose = require('mongoose');

const TutoriaSchema = new mongoose.Schema({
  tutorId: { type: String, required: true },
  tutorNombre: { type: String, required: true },
  tema: { type: String, required: true },
  fecha: { type: String, required: true },
  hora: { type: String, required: true },
  descripcion: { type: String },
  estado: { 
    type: String, 
    default: 'DISPONIBLE', 
    enum: ['DISPONIBLE', 'LLENA', 'FINALIZADA'] 
  },
  // NUEVO CAMPO: ¿El admin ya liberó los certificados?
  constanciaAutorizada: { type: Boolean, default: false },
  
  alumnos: [{
    alumnoId: String,
    alumnoNombre: String,
    fechaInscripcion: { type: Date, default: Date.now }
  }]
});

module.exports = mongoose.model('Tutoria', TutoriaSchema);