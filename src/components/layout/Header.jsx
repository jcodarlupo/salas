import { Bell, LogOut } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { Button } from '../ui/Button'
import { useNavigate } from 'react-router-dom'

export const Header = () => {
    const { user, signOut } = useAuth()
    const navigate = useNavigate()

    const handleSignOut = async () => {
        try {
            await signOut()
            navigate('/login')
        } catch (error) {
            console.error('Error signing out:', error)
        }
    }

    return (
        <header className="sticky top-0 z-10 flex h-16 flex-shrink-0 items-center gap-x-4 border-b border-slate-200 bg-white/80 backdrop-blur-md px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8 lg:pl-64">
            <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6 justify-end items-center">
                <div className="flex items-center gap-x-4 lg:gap-x-6">
                    <button type="button" className="-m-2.5 p-2.5 text-slate-400 hover:text-slate-500 rounded-full hover:bg-slate-50 transition-colors">
                        <span className="sr-only">Ver notificaciones</span>
                        <Bell className="h-6 w-6" aria-hidden="true" />
                    </button>

                    <div className="h-6 w-px bg-slate-200" aria-hidden="true" />

                    <div className="flex items-center gap-3">
                        <div className="hidden lg:flex lg:flex-col lg:items-end">
                            <span className="text-sm font-semibold leading-6 text-slate-900">{user?.user_metadata?.full_name || 'Usuario'}</span>
                            <span className="text-xs text-slate-500 capitalize">{user?.user_metadata?.role === 'admin' ? 'Administrador' : 'Miembro'}</span>
                        </div>
                        <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold border-2 border-white shadow-sm">
                            {user?.email?.[0].toUpperCase()}
                        </div>
                        <Button variant="ghost" size="sm" onClick={handleSignOut} className="ml-2 text-slate-500 hover:text-red-600" title="Cerrar Sesión">
                            <LogOut className="h-5 w-5" />
                        </Button>
                    </div>
                </div>
            </div>
        </header>
    )
}
