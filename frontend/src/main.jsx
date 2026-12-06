import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import('bootstrap/dist/js/bootstrap.bundle.min.js');
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles.css';
import { applyLang, LangProvider } from './i18n';
import { AuthProvider } from './auth';
import App from './App';

applyLang(localStorage.getItem('lang') || 'en');
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <LangProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </LangProvider>
    </BrowserRouter>
  </React.StrictMode>
);
