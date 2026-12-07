import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import {BrowserRouter} from "react-router-dom";
import { DoctorsProvider } from './context/DoctorsProvider.jsx'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

createRoot(document.getElementById('root')).render(

    <BrowserRouter>
      <DoctorsProvider>
        <ToastContainer position='top-right' autoClose={4000} newestOnTop />
        <App />
      </DoctorsProvider>
    </BrowserRouter>
)
