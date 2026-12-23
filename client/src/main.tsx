import { createRoot } from 'react-dom/client'
import './styles/base.css'
import App from './App.tsx'
import { SocketProvider } from './Context/socketContext.tsx'
import { BrowserRouter } from 'react-router-dom'
import { UserProvider } from './Context/userContext.tsx'
import { LanguageProvider } from './i18n/LanguageProvider.tsx'
import { ToastProvider } from './Context/toastContext.tsx'
import { adoptTestUser } from './dev/testUsers.ts'

if (import.meta.env.DEV) await adoptTestUser()

createRoot(document.getElementById('root')!).render(
    <BrowserRouter>
        <LanguageProvider>
            <ToastProvider>
                <SocketProvider>
                    <UserProvider>
                        <App />
                    </UserProvider>
                </SocketProvider>
            </ToastProvider>
        </LanguageProvider>
    </BrowserRouter>
)
