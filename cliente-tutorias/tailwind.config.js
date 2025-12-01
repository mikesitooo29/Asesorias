/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#346a1bff', // Azul institucional fuerte
          light: '#369d3bff',   // Azul más claro para hovers
          dark: '#0f4117ff',    // Azul oscuro para footers/textos
        },
        secondary: {
          DEFAULT: '#F59E0B', // Dorado/ámbar para detalles
        },
        background: '#F3F4F6', // Gris claro de fondo
        surface: '#FFFFFF',    // Blanco para tarjetas
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}