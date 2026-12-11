/* Tailwind (Play CDN) theme — load right after the Tailwind CDN script */
window.tailwind = window.tailwind || {};
tailwind.config = {
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0b2e6b', 50: '#eef3fb', 100: '#d6e2f5', 500: '#1f63c6', 700: '#123f8f', 800: '#0b2e6b', 900: '#071d45' },
        brand: { DEFAULT: '#ff6a00', 50: '#fff1e6', 100: '#ffe0c7', 500: '#ff6a00', 600: '#e85f00', 700: '#c24f00' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'Inter', 'sans-serif'],
      },
      maxWidth: { site: '1200px' },
    },
  },
};
