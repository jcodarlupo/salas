import { Outlet, Navigate } from 'react-router-dom'
import { Sidebar } from './layout/Sidebar'
import { Header } from './layout/Header'
import { useAuth } from '../contexts/AuthContext'

export const Layout = () => {
    const { user, loading } = useAuth()

    if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50">Loading...</div>
    if (!user) return <Navigate to="/login" />

    return (
        <div className="min-h-screen">
            <Sidebar />
            <Header />
            <main className="lg:pl-64 pt-6 pb-12 w-full">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Outlet />
                </div>
            </main>
        </div>
    )
}
