/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        lexend: ['Lexend', 'system-ui', 'sans-serif'],
        opendyslexic: ['OpenDyslexic', 'Lexend', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#f0f9f8',
          100: '#d9f0ed',
          200: '#b6e1dc',
          300: '#86cbc3',
          400: '#5aafa7',
          500: '#3f948d',
          600: '#317772',
          700: '#2a605d',
          800: '#254e4c',
          900: '#224140',
        },
        warm: {
          50: '#fffbf2',
          100: '#fff4da',
          200: '#ffe7b0',
          300: '#ffd47a',
          400: '#ffbe45',
          500: '#f5a623',
          600: '#d9870e',
          700: '#b4660f',
        },
        cream: '#FBF7F0',
        ink: '#2B2B2B',
      },
      boxShadow: {
        soft: '0 4px 20px rgba(43, 43, 43, 0.06)',
        card: '0 8px 30px rgba(43, 43, 43, 0.08)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
}
