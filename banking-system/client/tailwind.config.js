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
          DEFAULT: '#1E3A5F', // Dark Navy
          light: '#2a4d7c',
          dark: '#12253f',
        },
        secondary: {
          DEFAULT: '#2E86AB', // Teal Blue
          light: '#3b9cc5',
          dark: '#20627e',
        },
        success: '#27AE60',
        warning: '#F39C12',
        danger: '#E74C3C',
        background: '#F4F6F9',
        sidebarBg: '#1A2B45',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
