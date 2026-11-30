/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      colors: {
        brand: { 50: '#EEF2FF', 100: '#E0E7FF', 200: '#C7D2FE', 500: '#6366F1', 600: '#4F46E5', 700: '#4338CA', 900: '#312E81' },
        accent: { 50: '#ECFDF5', 100: '#D1FAE5', 500: '#10B981', 600: '#059669' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,23,42,.04), 0 6px 20px rgba(15,23,42,.05)',
        lift: '0 10px 30px rgba(79,70,229,.14)',
      },
    },
  },
  plugins: [],
};
