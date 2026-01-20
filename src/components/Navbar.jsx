import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Button } from './ui/Button'
import { Calendar, LogOut, LayoutDashboard, Settings } from 'lucide-react'

export const Navbar = () => {
    const { user, signOut, isAdmin } = useAuth()
    const navigate = useNavigate()

    const handleSignOut = async () => {
        await signOut()
        navigate('/login')
    }

    return (
        <nav className="border-b border-slate-200 bg-white">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex h-16 justify-between">
                    <div className="flex">
                        <Link to="/" className="flex flex-shrink-0 items-center gap-2">
                            <Calendar className="h-6 w-6 text-indigo-600" />
                            <span className="text-xl font-bold text-slate-900">RoomBooker</span>
                        </Link>
                    </div>
                    <div className="flex items-center gap-4">
                        {user ? (
                            <>
                                <Link to="/dashboard">
                                    <Button variant="ghost" size="sm" className="gap-2">
                                        <LayoutDashboard className="h-4 w-4" />
                                        Dashboard
                                    </Button>
                                </Link>
                                {isAdmin && (
                                    <Link to="/admin">
                                        <Button variant="ghost" size="sm" className="gap-2">
                                            <Settings className="h-4 w-4" />
                                            Admin
                                        </Button>
                                    </Link>
                                )}
                                <div className="h-6 w-px bg-slate-200" />
                                <div className="flex items-center gap-4">
                                    <span className="text-sm text-slate-600 hidden sm:block">{user.email}</span>
                                    <Button variant="ghost" size="sm" onClick={handleSignOut} className="text-red-600 hover:text-red-700 hover:bg-red-50">
                                        <LogOut className="h-4 w-4" />
                                    </Button>
                                </div>
                            </>
                        ) : (
                            <div className="flex gap-2">
                                <Link to="/login">
                                    <Button variant="ghost" size="sm">Sign In</Button>
                                </Link>
                                <Link to="/register">
                                    <Button size="sm">Get Started</Button>
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    )
}
