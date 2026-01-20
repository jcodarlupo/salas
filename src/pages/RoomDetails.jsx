import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card'
import { format, parseISO, differenceInMinutes, set } from 'date-fns'
import { es } from 'date-fns/locale' // Import locale for future use
import { Users, Check, AlertCircle, Clock, Calendar as CalendarIcon, Info, ArrowLeft, MapPin } from 'lucide-react'

export const RoomDetails = () => {
    const { id } = useParams()
    const { user } = useAuth()
    const navigate = useNavigate()
    const [room, setRoom] = useState(null)
    const [selectedDate, setSelectedDate] = useState(new Date())
    const [startTime, setStartTime] = useState("08:30")
    const [endTime, setEndTime] = useState("09:30")
    const [title, setTitle] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        fetchRoom()
    }, [id])

    const fetchRoom = async () => {
        const { data: roomData } = await supabase.from('rooms').select('*').eq('id', id).single()
        setRoom(roomData)
    }

    const calculateDuration = () => {
        const start = parseISO(`2000-01-01T${startTime}`)
        const end = parseISO(`2000-01-01T${endTime}`)
        const diff = differenceInMinutes(end, start)
        if (diff <= 0) return 0
        return diff
    }

    const validateRules = (startStr, endStr) => {
        const [hStart, mStart] = startStr.split(':').map(Number)
        const [hEnd, mEnd] = endStr.split(':').map(Number)
        const startMin = hStart * 60 + mStart
        const endMin = hEnd * 60 + mEnd

        // Rule: 8:30 AM (510 min) to 5:30 PM (1050 min)
        if (startMin < 510 || endMin > 1050) {
            return "El horario permitido es de 08:30 AM a 05:30 PM."
        }

        // Rule: Lunch 1:00 PM (780 min) to 2:00 PM (840 min)
        if (!(endMin <= 780 || startMin >= 840)) {
            return "No se pueden realizar reservas durante el horario de refrigerio (1:00 PM - 2:00 PM)."
        }

        if (startMin >= endMin) {
            return "La hora de fin debe ser posterior a la hora de inicio."
        }

        return null
    }

    const handleBook = async () => {
        const validationError = validateRules(startTime, endTime);
        if (validationError) {
            setError(validationError);
            return;
        }

        if (!title) {
            setError("Por favor, ingrese un título para la reunión.");
            return;
        }

        setLoading(true);
        setError('');

        try {
            const [hS, mS] = startTime.split(':');
            const [hE, mE] = endTime.split(':');
            const fullStart = set(selectedDate, { hours: hS, minutes: mS, seconds: 0 }).toISOString();
            const fullEnd = set(selectedDate, { hours: hE, minutes: mE, seconds: 0 }).toISOString();

            const { data: overlappingBookings, error: overlapError } = await supabase
                .from('bookings')
                .select('id, title, start_time, end_time, user_id')
                .eq('room_id', id)
                .or(`and(start_time.lt.${fullEnd},end_time.gt.${fullStart})`);

            if (overlapError) throw overlapError;

            if (overlappingBookings.length > 0) {
                const conflict = overlappingBookings[0];
                const conflictStart = format(new Date(conflict.start_time), 'h:mm a');
                const conflictEnd = format(new Date(conflict.end_time), 'h:mm a');

                let userName = 'Otro usuario';
                if (conflict.user_id) {
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('full_name')
                        .eq('id', conflict.user_id)
                        .single();
                    if (profile) userName = profile.full_name;
                }

                setError(`Conflicto de horario: Esta sala ya está reservada por ${userName} para "${conflict.title}" de ${conflictStart} a ${conflictEnd}.`);
                setLoading(false);
                return;
            }

            const { error: bookingError } = await supabase.from('bookings').insert({
                room_id: id,
                user_id: user.id,
                title,
                start_time: fullStart,
                end_time: fullEnd
            });

            if (bookingError) throw bookingError;

            // Optional: Success feedback could be a toast instead of alert
            alert('¡Reserva confirmada con éxito!');
            navigate('/dashboard');
        } catch (error) {
            setError("Error al procesar la reserva: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    if (!room) return (
        <div className="flex items-center justify-center h-screen">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
    )

    const totalMinutes = calculateDuration()

    return (
        <div className="space-y-6 max-w-6xl mx-auto p-4 animate-fade-in">
            <Button variant="ghost" onClick={() => navigate('/dashboard')} className="pl-0 hover:pl-2 transition-all gap-2 text-slate-500 hover:text-primary-600">
                <ArrowLeft className="h-4 w-4" /> Back to Dashboard
            </Button>

            <div className="relative rounded-3xl overflow-hidden bg-slate-900 shadow-xl">
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10" />
                {room.image_url ? (
                    <img src={room.image_url} alt={room.name} className="w-full h-64 md:h-80 object-cover opacity-80" />
                ) : (
                    <div className="w-full h-64 md:h-80 bg-slate-800 flex items-center justify-center">
                        <MapPin className="h-16 w-16 text-slate-600" />
                    </div>
                )}
                <div className="absolute bottom-0 left-0 p-8 z-20 w-full">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div>
                            <h1 className="text-4xl font-heading font-bold text-white mb-2">{room.name}</h1>
                            <div className="flex items-center gap-6 text-slate-200">
                                <span className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-sm">
                                    <Users className="h-4 w-4" /> Capacity: {room.capacity}
                                </span>
                                {room.location && (
                                    <span className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-sm">
                                        <MapPin className="h-4 w-4" /> {room.location}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Clock className="h-5 w-5 text-primary-600" /> Book a Time
                            </CardTitle>
                            <CardDescription>Select your date and time for the meeting.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Date</label>
                                    <Input
                                        type="date"
                                        value={format(selectedDate, 'yyyy-MM-dd')}
                                        onChange={(e) => setSelectedDate(parseISO(e.target.value))}
                                        min={format(new Date(), 'yyyy-MM-dd')}
                                        className="h-12"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Meeting Title</label>
                                    <Input
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        placeholder="E.g., Q3 Planning"
                                        className="h-12"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Start Time</label>
                                    <Input
                                        type="time"
                                        value={startTime}
                                        onChange={(e) => setStartTime(e.target.value)}
                                        className="h-12 text-lg font-medium"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">End Time</label>
                                    <Input
                                        type="time"
                                        value={endTime}
                                        onChange={(e) => setEndTime(e.target.value)}
                                        className="h-12 text-lg font-medium"
                                    />
                                </div>
                            </div>

                            <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 flex gap-3">
                                <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                                <div className="text-sm text-blue-800">
                                    <p className="font-semibold mb-1">Booking Rules</p>
                                    <ul className="list-disc list-inside space-y-1 opacity-90">
                                        <li>Hours: 08:30 AM - 05:30 PM</li>
                                        <li>Lunch Break: 01:00 PM - 02:00 PM (No bookings allowed)</li>
                                    </ul>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="hidden lg:block">
                        <h3 className="text-lg font-bold text-slate-900 mb-4">Room Facilities</h3>
                        <div className="flex flex-wrap gap-2">
                            {room.facilities?.map((facility, i) => (
                                <span key={i} className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 text-sm rounded-lg shadow-sm">
                                    {facility}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="space-y-6">
                    <Card className="bg-slate-900 text-white border-slate-800 shadow-2xl overflow-hidden relative">
                        <div className="absolute top-0 right-0 p-32 bg-primary-600/20 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
                        <CardHeader>
                            <CardTitle className="text-white">Booking Summary</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6 relative z-10">
                            {error && (
                                <div className="bg-red-500/10 text-red-200 p-3 rounded-lg text-sm flex items-start gap-2 border border-red-500/20">
                                    <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <div className="space-y-4">
                                <div className="flex justify-between items-center pb-4 border-b border-slate-700">
                                    <span className="text-slate-400">Date</span>
                                    <span className="font-medium">{format(selectedDate, 'PPP')}</span>
                                </div>
                                <div className="flex justify-between items-center pb-4 border-b border-slate-700">
                                    <span className="text-slate-400">Time</span>
                                    <span className="font-medium">{startTime} - {endTime}</span>
                                </div>
                                <div className="flex justify-between items-center pb-4 border-b border-slate-700">
                                    <span className="text-slate-400">Duration</span>
                                    <span className="font-medium text-primary-400">
                                        {totalMinutes > 0 ? `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m` : '--'}
                                    </span>
                                </div>
                            </div>

                            <Button
                                className="w-full h-14 text-lg bg-white text-primary-600 hover:bg-slate-100 font-bold shadow-glow"
                                onClick={handleBook}
                                disabled={loading || totalMinutes <= 0}
                            >
                                {loading ? 'Processing...' : (
                                    <span className="flex items-center gap-2">Confirm Booking <Check className="h-5 w-5" /></span>
                                )}
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}