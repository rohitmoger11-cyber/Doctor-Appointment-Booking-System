import { useState } from 'react'
import { DoctorContext } from './DoctorContextValue'

const DoctorContextProvider = (props) => {
    const [dToken, setDToken] = useState('')
    const [doctorData, setDoctorData] = useState(null)
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000'

    const value = {
        dToken,
        setDToken,
        doctorData,
        setDoctorData,
        backendUrl
    }

    return (
        <DoctorContext.Provider value={value}>
            {props.children}
        </DoctorContext.Provider>
    )
}

export default DoctorContextProvider