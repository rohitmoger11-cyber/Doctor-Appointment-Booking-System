import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import {BrowserRouter} from "react-router-dom";
import { DoctorsProvider } from './context/DoctorsProvider.jsx'

createRoot(document.getElementById('root')).render(

    <BrowserRouter>
      <DoctorsProvider>
        <App />
      </DoctorsProvider>
    </BrowserRouter>
)
