import '@fontsource/lilita-one';
import '@fontsource-variable/rubik';
import './estilos.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { crearApi } from '@apextracker/comun';
import { ProveedorApp } from '@apextracker/comun/react';
import { App } from './App.tsx';

const api = crearApi('/api', 'web');
createRoot(document.getElementById('raiz')!).render(<StrictMode><BrowserRouter><ProveedorApp api={api}><App /></ProveedorApp></BrowserRouter></StrictMode>);
