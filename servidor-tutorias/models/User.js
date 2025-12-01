const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  nombre: { type: String, required: true },
  usuario: { type: String, required: true, unique: true },
  password: { type: String, required: true }, // En producción esto debería ir encriptado
  rol: { 
    type: String, 
    required: true, 
    enum: ['admin', 'tutor', 'estudiante'] // Solo permitimos estos 3 roles
  },
  // Campo extra para saber si un estudiante también es mentor
  esMentor: { type: Boolean, default: false }
});

module.exports = mongoose.model('User', UserSchema);