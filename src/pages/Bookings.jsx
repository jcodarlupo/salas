import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/Button'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Calendar as CalendarIcon, Clock, MapPin, ArrowLeft } from 'lucide-react'

export const Bookings = () => {
    const { user } = useAuth()
    const [bookings, setBookings] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchBookings()
    }, [user])

    const fetchBookings = async () => {
        try {
            setLoading(true)
            const { data, error } = await supabase
                .from('bookings')
                .select(`*, rooms (name, location)`)
                .eq('user_id', user.id)
                .order('start_time', { ascending: true })

            if (error) throw error
            setBookings(data)
        } catch (error) {
            console.error('Error fetching bookings:', error)
        } finally {
            setLoading(false)
        }
    }

    const cancelBooking = async (bookingId) => {
        if (!window.confirm('¿Estás seguro de que quieres cancelar esta reserva?')) return

        try {
            const { error } = await supabase.from('bookings').delete().eq('id', bookingId)
            if (error) throw error
            setBookings(bookings.filter(b => b.id !== bookingId))
        } catch (error) {
            console.error('Error cancelling booking:', error)
        }
    }

    const isPast = (date) => new Date(date) < new Date()

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <Link to="/dashboard" className="text-slate-400 hover:text-primary-600 transition-colors">
                            <ArrowLeft className="h-5 w-5" />
                        </Link>
                        <h1 className="text-3xl font-heading font-bold text-slate-900">Mis Reservas</h1>
                    </div>
                    <p className="text-slate-600">Gestiona tus próximas reuniones y revisa tu historial.</p>
                </div>
                <Button asChild>
                    <Link to="/rooms">Nueva Reserva</Link>
                </Button>
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                </div>
            ) : (
                <div className="grid gap-4">
                    {bookings.length === 0 ? (
                        <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 shadow-sm">
                            <div className="h-16 w-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <CalendarIcon className="h-8 w-8 text-slate-400" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900">No tienes reservas</h3>
                            <p className="text-slate-500 mt-1 mb-6">Parece que aún no has reservado ninguna sala.</p>
                            <Button asChild>
                                <Link to="/rooms">Buscar Sala</Link>
                            </Button>
                        </div>
                    ) : (
                        bookings.map((booking) => {
                            const past = isPast(booking.end_time)
                            return (
                                <div key={booking.id} className={`group bg-white rounded-xl border p-5 flex flex-col md:flex-row gap-6 items-start md:items-center transition-all duration-200 ${past ? 'border-slate-100 opacity-75' : 'border-slate-200 hover:shadow-md hover:border-primary-100'}`}>
                                    <div className={`flex-shrink-0 h-20 w-20 rounded-2xl flex flex-col items-center justify-center ${past ? 'bg-slate-100 text-slate-500' : 'bg-primary-50 text-primary-700'}`}>
                                        <span className="text-xs font-bold uppercase">{format(new Date(booking.start_time), 'MMM', { locale: es })}</span>
                                        <span className="text-2xl font-bold">{format(new Date(booking.start_time), 'd')}</span>
                                        <span className="text-xs">{format(new Date(booking.start_time), 'yyyy')}</span>
                                    </div>

                                    <div className="flex-grow min-w-0 space-y-2">
                                        <div className="flex items-center gap-2">
                                            <h3 className={`text-lg font-bold truncate ${past ? 'text-slate-600' : 'text-slate-900'}`}>{booking.title}</h3>
                                            {past && <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-xs rounded-full font-medium">Finalizada</span>}
                                        </div>

                                        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
                                            <div className="flex items-center gap-2">
                                                <Clock className="h-4 w-4" />
                                                {format(new Date(booking.start_time), 'h:mm a')} - {format(new Date(booking.end_time), 'h:mm a')}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <MapPin className="h-4 w-4" />
                                                <span>{booking.rooms?.name}</span>
                                                {booking.rooms?.location && <span className="text-slate-400">• {booking.rooms.location}</span>}
                                            </div>
                                        </div>
                                    </div>

                                    {!past && (
                                        <div className="w-full md:w-auto flex justify-end">
                                            <Button variant="ghost" size="sm" onClick={() => cancelBooking(booking.id)} className="text-red-500 hover:text-red-700 hover:bg-red-50">
                                                Cancelar Reserva
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            )
                        })
                    )}
                </div>
            )}
        </div>
    )
}
