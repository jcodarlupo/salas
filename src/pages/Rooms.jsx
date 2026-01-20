import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { MapPin, Search, Users, Filter, Clock, Calendar } from 'lucide-react'
import { format, differenceInMinutes, isSameDay } from 'date-fns'
import { es } from 'date-fns/locale'

export const Rooms = () => {
    const [rooms, setRooms] = useState([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [dateFilter, setDateFilter] = useState(format(new Date(), 'yyyy-MM-dd'))

    useEffect(() => {
        fetchRooms()
    }, [dateFilter]) // Refetch when date changes

    const fetchRooms = async () => {
        try {
            setLoading(true)

            // 1. Fetch Rooms
            const { data: roomsData, error: roomsError } = await supabase
                .from('rooms')
                .select('*')
                .order('name')

            if (roomsError) throw roomsError

            // 2. Fetch Bookings for Selected Date
            // Set time range for the selected day in local time
            const startOfDay = new Date(dateFilter + 'T00:00:00').toISOString()
            const endOfDay = new Date(dateFilter + 'T23:59:59').toISOString()

            const { data: bookingsData, error: bookingsError } = await supabase
                .from('bookings')
                .select('*')
                .gte('start_time', startOfDay)
                .lte('start_time', endOfDay)
                .order('start_time', { ascending: true })

            if (bookingsError) throw bookingsError

            // 3. Fetch Profiles for User Names
            let profilesMap = {}
            if (bookingsData && bookingsData.length > 0) {
                const userIds = [...new Set(bookingsData.map(b => b.user_id))]
                const { data: profilesData } = await supabase
                    .from('profiles')
                    .select('id, full_name')
                    .in('id', userIds)

                if (profilesData) {
                    profilesData.forEach(p => {
                        // If full_name is an email, try to make it look like a name
                        let displayName = p.full_name;
                        if (displayName && displayName.includes('@')) {
                            displayName = displayName.split('@')[0];
                        }
                        profilesMap[p.id] = displayName || 'Usuario'
                    })
                }
            }

            // 4. Combine Data
            const roomsWithBookings = (roomsData || []).map(room => {
                const roomBookings = (bookingsData || [])
                    .filter(b => b.room_id === room.id)
                    .map(b => ({
                        ...b,
                        user_name: profilesMap[b.user_id] || 'Usuario'
                    }))
                return { ...room, upcoming_bookings: roomBookings }
            })

            setRooms(roomsWithBookings)
        } catch (error) {
            console.error('Error fetching rooms:', error)
        } finally {
            setLoading(false)
        }
    }

    const filteredRooms = rooms.filter(room =>
        room.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        room.location?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-heading font-bold text-slate-900">Salas Disponibles</h1>
                    <p className="text-slate-600 mt-1">Encuentra y reserva el espacio perfecto para tu reunión.</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                    <div className="relative">
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                            <Calendar className="h-4 w-4 text-slate-400" />
                        </div>
                        <Input
                            type="date"
                            className="pl-9 w-full sm:w-40"
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value)}
                        />
                    </div>
                    <div className="relative flex-grow md:flex-grow-0">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                            placeholder="Buscar salas..."
                            className="pl-9 w-full md:w-64"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredRooms.map((room) => (
                        <div key={room.id} className="group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl transition-all duration-300">
                            <div className="aspect-video w-full bg-slate-100 relative overflow-hidden">
                                {room.image_url ? (
                                    <img src={room.image_url} alt={room.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                ) : (
                                    <div className="flex items-center justify-center h-full text-slate-300">
                                        <MapPin className="h-12 w-12" />
                                    </div>
                                )}
                                <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-slate-900 shadow-sm flex items-center gap-1">
                                    <Users className="h-3 w-3" />
                                    {room.capacity}
                                </div>
                            </div>
                            <div className="p-5">
                                <div className="flex justify-between items-start mb-2">
                                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-primary-600 transition-colors">{room.name}</h3>
                                </div>
                                <p className="text-slate-500 text-sm flex items-center gap-1 mb-4">
                                    <MapPin className="h-3.5 w-3.5" /> {room.location || 'Ubicación no especificada'}
                                </p>

                                <div className="flex flex-wrap gap-2 mb-4">
                                    {room.facilities?.slice(0, 3).map((facility, i) => (
                                        <span key={i} className="px-2 py-1 bg-slate-50 text-slate-600 text-[10px] uppercase font-bold tracking-wider rounded border border-slate-100">
                                            {facility}
                                        </span>
                                    ))}
                                </div>

                                <div className="mb-6 space-y-3">
                                    <div className="flex justify-between items-center">
                                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Reservas del {format(new Date(dateFilter + 'T00:00:00'), 'd MMM', { locale: es })}</h4>
                                    </div>
                                    {room.upcoming_bookings && room.upcoming_bookings.length > 0 ? (
                                        <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                                            {room.upcoming_bookings.slice(0, 5).map(booking => {
                                                const start = new Date(booking.start_time)
                                                const end = new Date(booking.end_time)
                                                const duration = differenceInMinutes(end, start)
                                                const hours = Math.floor(duration / 60)
                                                const minutes = duration % 60
                                                const durationText = hours > 0 ? `${hours}h ${minutes > 0 ? minutes + 'm' : ''}` : `${minutes}m`
                                                const isToday = isSameDay(start, new Date())

                                                return (
                                                    <div key={booking.id} className="text-sm border-l-2 border-primary-200 pl-3 py-1">
                                                        <div className="flex justify-between items-center">
                                                            <span className="font-bold text-slate-700 text-xs">
                                                                {format(start, 'h:mm a')} - {format(end, 'h:mm a')}
                                                            </span>
                                                        </div>
                                                        <p className="font-medium text-slate-900 truncate">{booking.title}</p>
                                                        <div className="flex justify-between items-center text-xs text-slate-500 mt-0.5">
                                                            <span>{booking.user_name}</span>
                                                            <span className="bg-slate-100 px-1 rounded flex items-center gap-1">
                                                                <Clock className="h-3 w-3" /> {durationText}
                                                            </span>
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    ) : (
                                        <div className="text-slate-400 text-sm italic py-2">No hay reservas para esta fecha.</div>
                                    )}
                                </div>

                                <Button className="w-full" asChild>
                                    <Link to={`/room/${room.id}`}>Reservar Ahora</Link>
                                </Button>
                            </div>
                        </div>
                    ))}
                    {filteredRooms.length === 0 && (
                        <div className="col-span-full py-12 text-center">
                            <p className="text-slate-500">No se encontraron salas que coincidan con tu búsqueda.</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
