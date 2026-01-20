import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Calendar, Users, MapPin, Settings } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { clsx } from 'clsx'

export const Sidebar = () => {
    const { user } = useAuth()
    const isAdmin = user?.user_metadata?.role === 'admin'

    const navigation = [
        { name: 'Panel', href: '/dashboard', icon: LayoutDashboard },
        { name: 'Reservas', href: '/bookings', icon: Calendar },
        { name: 'Salas', href: '/rooms', icon: MapPin },
        ...(isAdmin ? [
            { name: 'Usuarios', href: '/admin/users', icon: Users },
            { name: 'Gestión Salas', href: '/admin/rooms', icon: Settings },
        ] : [])
    ]

    return (
        <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col border-r border-slate-200 bg-white">
            <div className="flex h-16 flex-shrink-0 items-center px-6 gap-2">
                <div className="h-8 w-8 bg-primary-600 rounded-lg flex items-center justify-center">
                    <span className="text-white font-heading font-bold text-xl">S</span>
                </div>
                <span className="font-heading font-bold text-xl text-slate-900 tracking-tight">SalaSync</span>
            </div>

            <div className="flex flex-1 flex-col overflow-y-auto pt-5 pb-4">
                <nav className="mt-5 flex-1 space-y-1 px-4">
                    {navigation.map((item) => (
                        <NavLink
                            key={item.name}
                            to={item.href}
                            className={({ isActive }) =>
                                clsx(
                                    isActive
                                        ? 'bg-primary-50 text-primary-600'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                                    'group flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200'
                                )
                            }
                        >
                            <item.icon
                                className={clsx(
                                    'mr-3 h-5 w-5 flex-shrink-0 transition-colors duration-200',
                                    'text-slate-400 group-hover:text-primary-500' // specific active style handled by parent class usually, but keeping simple
                                )}
                            />
                            {item.name}
                        </NavLink>
                    ))}
                </nav>
            </div>
        </div>
    )
}
