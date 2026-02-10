/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#267c38',
          dark: '#1f6630',
          darker: '#1a5527',
          light: '#2d8a42',
        },
        gray: {
          50: '#f9fafb',
          100: '#f3f4f6',
          200: '#e5e7eb',
          300: '#d1d5db',
          400: '#9ca3af',
          500: '#6b7280',
          600: '#4b5563',
          700: '#374151',
          800: '#1f2937',
          900: '#111827',
        },
        // Status colors matching reference UI
        status: {
          open: { bg: 'bg-green-100', text: 'text-green-700' },
          inspected: { bg: 'bg-blue-100', text: 'text-blue-700' },
          awaiting: { bg: 'bg-yellow-100', text: 'text-yellow-700' },
          confirmed: { bg: 'bg-orange-100', text: 'text-orange-700' },
          invoiced: { bg: 'bg-purple-100', text: 'text-purple-700' },
          partial: { bg: 'bg-pink-100', text: 'text-pink-700' },
          paid: { bg: 'bg-teal-100', text: 'text-teal-700' },
        },
      },
      borderRadius: {
        'xl': '0.75rem',
        '2xl': '1rem',
      },
      boxShadow: {
        'sm': '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        'DEFAULT': '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
        'md': '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
      },
    },
  },
  plugins: [],
}
