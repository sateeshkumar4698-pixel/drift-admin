/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#FF4B6E',
        secondary: '#6C5CE7',
        dark: '#1A1A2E',
        success: '#00B894',
        warning: '#FDCB6E',
        danger: '#FF6B6B',
      },
    },
  },
  plugins: [],
};
