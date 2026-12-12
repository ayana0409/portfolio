// Application entry point
// Import i18n BEFORE rendering to ensure translations are ready
import './i18n'
import './assets/index.css'

import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'

// Render App directly for stable GSAP ScrollTrigger and WebGL canvas lifecycle.
ReactDOM.createRoot(document.getElementById('root')).render(<App />)
