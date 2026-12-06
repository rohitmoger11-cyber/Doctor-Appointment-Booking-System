import { useState } from "react";
import { AdminContext } from './AdminContextValue'

const AdminContextProvider = (props) => {

    const [aToken, setAToken] = useState('')

    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000'
    const value = {
        aToken,setAToken,
        backendUrl
    }

    return (
        <AdminContext.Provider value={value}>
            {props.children}
        </AdminContext.Provider>
    )
}

export default AdminContextProvider