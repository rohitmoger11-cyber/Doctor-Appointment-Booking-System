import { Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Doctors from './pages/Doctors'
import Login from './pages/Login'
import SignUp from './pages/SignUp'
import About from './pages/About'
import Contact from './pages/Contact'
import MyProfile from './pages/MyProfile'
import MyAppointments from './pages/MyAppointments'
import Appointment from './pages/Appointment'
import AdminPanel from './pages/AdminPanel'
import DoctorPanel from './pages/DoctorPanel'
import Navbar from './components/Navbar'
import Footer from './components/Footer'

const PublicApp = () => {
  return (
    <div className="mx-4 sm:mx-[10%]">
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/doctors" element={<Doctors />} />
        <Route path="/doctors/:speciality" element={<Doctors />} />
        <Route path="/login" element={<Login/>} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/My-Profile" element={<MyProfile />} />
        <Route path="My-Appointment" element={<MyAppointments />} />
        <Route path="/appointment/:docId" element={<Appointment />} />
      </Routes>
      <Footer />
    </div>
  )
}

const App = () => (
  <Routes>
    <Route path='/admin/*' element={<AdminPanel />} />
    <Route path='/doctor/*' element={<DoctorPanel />} />
    <Route path='/*' element={<PublicApp />} />
  </Routes>
)

export default App