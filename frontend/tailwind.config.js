/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#2196f3',
        secondary: '#9e9e9e',
        success: '#4caf50',
        error: '#e53935',
        warning: '#ffeb3b',
      },
    },
  },
  plugins: [],
}

