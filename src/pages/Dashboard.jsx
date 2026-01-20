import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/Card'
import { format, differenceInMinutes } from 'date-fns'
import { es } from 'date-fns/locale'
import { Calendar as CalendarIcon, Clock, MapPin, Trash2, TrendingUp, Users, Plus, ArrowRight } from 'lucide-react'

const StatsPanel = ({ stats }) => {
    // Default stats if empty to show the UI
    const displayStats = stats.length > 0 ? stats : [
        { label: 'Total Horas', value: '0h', icon: Clock, color: 'text-blue-600', bg: 'bg-blue-100' },
        { label: 'Reservas', value: '0', icon: CalendarIcon, color: 'text-purple-600', bg: 'bg-purple-100' },
        { label: 'Ahorro', value: '$0', icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-100' },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
            {displayStats.map((stat, i) => (
                <Card key={i} className="border-none shadow-soft hover:shadow-lg transition-shadow duration-200">
                    <CardContent className="pt-6 flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500 mb-1">{stat.label}</p>
                            <p className="text-3xl font-heading font-bold text-slate-900">{stat.value}</p>
                        </div>
                        <div className={`h-12 w-12 rounded-full ${stat.bg} flex items-center justify-center`}>
                            <stat.icon className={`h-6 w-6 ${stat.color}`} />
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

export const Dashboard = () => {
    const { user } = useAuth()
    const navigate = useNavigate()
    const [bookings, setBookings] = useState([])
    const [rooms, setRooms] = useState([])
    const [loading, setLoading] = useState(true)
    const [stats, setStats] = useState([]);

    useEffect(() => {
        fetchData()
    }, [user])

    const fetchData = async () => {
        setLoading(true)

        let roomsLookup = {};

        // 1. Fetch Rooms (needed for upcoming bookings)
        try {
            const { data: roomsData, error: roomsError } = await supabase
                .from('rooms')
                .select('*');

            if (roomsError) throw roomsError;

            if (roomsData) {
                setRooms(roomsData);
                roomsLookup = roomsData.reduce((acc, room) => {
                    acc[room.id] = room;
                    return acc;
                }, {});
            }
        } catch (error) {
            console.error('Error fetching rooms:', error);
        }

        // 2. Fetch stats (Manual Calculation from ALL bookings)
        try {
            const { data: allBookings, error: statsError } = await supabase
                .from('bookings')
                .select('start_time, end_time')
                .eq('user_id', user.id);

            if (statsError) throw statsError;

            if (allBookings) {
                const totalCount = allBookings.length;
                let totalMinutes = 0;

                allBookings.forEach(booking => {
                    const start = new Date(booking.start_time);
                    const end = new Date(booking.end_time);
                    const duration = differenceInMinutes(end, start);
                    totalMinutes += duration;
                });

                const hours = Math.floor(totalMinutes / 60);
                const minutes = totalMinutes % 60;
                const hoursDisplay = minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;

                setStats([
                    { label: 'Total Horas', value: hoursDisplay, icon: Clock, color: 'text-blue-600', bg: 'bg-blue-100' },
                    { label: 'Reservas', value: totalCount.toString(), icon: CalendarIcon, color: 'text-purple-600', bg: 'bg-purple-100' },
                    { label: 'Ahorro', value: '$0', icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-100' },
                ]);
            }
        } catch (e) {
            console.error('Stats fetch exception:', e);
        }

        // 3. Fetch Upcoming Bookings (Server-side query for list)
        try {
            const { data: bookingsData, error: bookingsError } = await supabase
                .from('bookings')
                .select('*')
                .eq('user_id', user.id)
                .gte('end_time', new Date().toISOString())
                .order('start_time', { ascending: true })
                .limit(3);

            if (bookingsError) throw bookingsError;

            if (bookingsData && bookingsData.length > 0) {
                const bookingsWithRooms = bookingsData.map(booking => ({
                    ...booking,
                    rooms: roomsLookup[booking.room_id] || { name: 'Sala desconocida' }
                }));
                setBookings(bookingsWithRooms);
            } else {
                setBookings([]);
            }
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

    if (loading) return (
        <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
    )

    return (
        <div className="space-y-10 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-heading font-bold text-slate-900">Bienvenido, {user?.user_metadata?.full_name?.split(' ')[0] || 'Usuario'}</h1>
                    <p className="text-slate-600 mt-1">Aquí tienes un resumen de hoy.</p>
                </div>
                <div className="flex gap-3">
                    <Button onClick={() => navigate('/rooms')}>
                        <Plus className="h-4 w-4 mr-2" />
                        Reserva Rápida
                    </Button>
                </div>
            </div>

            <StatsPanel stats={stats} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Upcoming Bookings Section */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-heading font-bold text-slate-900 flex items-center gap-2">
                            <Clock className="h-5 w-5 text-primary-600" />
                            Próximas Reservas
                        </h2>
                        <Link to="/bookings" className="text-sm font-medium text-primary-600 hover:text-primary-700 flex items-center">
                            Ver todas <ArrowRight className="ml-1 h-4 w-4" />
                        </Link>
                    </div>

                    {bookings.length === 0 ? (
                        <Card className="border-dashed border-2 bg-slate-50/50 shadow-none">
                            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                                <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                                    <CalendarIcon className="h-6 w-6 text-slate-400" />
                                </div>
                                <h3 className="text-lg font-medium text-slate-900">No hay reservas próximas</h3>
                                <p className="text-slate-500 max-w-sm mt-1">No tienes reuniones programadas. ¿Listo para reservar una sala?</p>
                                <Button className="mt-4" variant="secondary">Reservar una Sala</Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="space-y-4">
                            {bookings.map((booking) => (
                                <div key={booking.id} className="group relative bg-white rounded-xl border border-slate-200 p-4 hover:shadow-md transition-all duration-200 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                                    <div className="flex-shrink-0 h-16 w-16 bg-primary-50 rounded-lg flex flex-col items-center justify-center text-primary-700">
                                        <span className="text-xs font-bold uppercase">{format(new Date(booking.start_time), 'MMM', { locale: es })}</span>
                                        <span className="text-xl font-bold">{format(new Date(booking.start_time), 'd')}</span>
                                    </div>
                                    <div className="flex-grow min-w-0">
                                        <h3 className="text-lg font-bold text-slate-900 truncate">{booking.title}</h3>
                                        <p className="text-slate-500 text-sm flex items-center gap-4 mt-1">
                                            <span className="flex items-center gap-1.5">
                                                <Clock className="h-3.5 w-3.5" />
                                                {format(new Date(booking.start_time), 'p')} - {format(new Date(booking.end_time), 'p')}
                                            </span>
                                            <span className="flex items-center gap-1.5">
                                                <MapPin className="h-3.5 w-3.5" />
                                                {booking.rooms?.name}
                                            </span>
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0">
                                        <Button variant="ghost" size="sm" onClick={() => cancelBooking(booking.id)} className="text-slate-400 hover:text-red-600 hover:bg-red-50 ml-auto sm:ml-0">
                                            Cancelar
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Available Rooms Sidebar */}
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-heading font-bold text-slate-900 flex items-center gap-2">
                            <MapPin className="h-5 w-5 text-primary-600" />
                            Salas Destacadas
                        </h2>
                    </div>
                    <div className="space-y-4">
                        {rooms.map((room) => (
                            <Link key={room.id} to={`/room/${room.id}`} className="block group">
                                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-md transition-all duration-200">
                                    <div className="aspect-video w-full bg-slate-100 relative overflow-hidden">
                                        {room.image_url ? (
                                            <img src={room.image_url} alt={room.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                        ) : (
                                            <div className="flex items-center justify-center h-full text-slate-300">
                                                <MapPin className="h-8 w-8" />
                                            </div>
                                        )}
                                        <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-md text-xs font-bold text-slate-900 shadow-sm">
                                            {room.capacity} pers.
                                        </div>
                                    </div>
                                    <div className="p-4">
                                        <h3 className="font-bold text-slate-900 group-hover:text-primary-600 transition-colors">{room.name}</h3>
                                        <div className="mt-2 flex flex-wrap gap-1.5">
                                            {room.facilities?.slice(0, 3).map((facility, i) => (
                                                <span key={i} className="px-1.5 py-0.5 bg-slate-100 text-slate-600 text-[10px] uppercase font-bold tracking-wider rounded">
                                                    {facility}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                    <Button variant="secondary" className="w-full justify-between group" asChild>
                        <Link to="/rooms">
                            Ver Todas las Salas <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                        </Link>
                    </Button>
                </div>
            </div>
        </div>
    )
}
