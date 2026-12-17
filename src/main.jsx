import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import App from './ui.jsx'
import './style.css'

createRoot(document.getElementById('root')).render(<BrowserRouter><Routes><Route path="/" element={<App />} /><Route path="/admin/*" element={<App admin />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes></BrowserRouter>)
