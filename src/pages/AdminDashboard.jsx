import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Plus, Trash2, Users } from 'lucide-react'

export const AdminDashboard = () => {
    const [rooms, setRooms] = useState([])
    const [isCreating, setIsCreating] = useState(false)
    const [newRoom, setNewRoom] = useState({ name: '', capacity: '', description: '', facilities: '' })
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        fetchRooms()
    }, [])

    const fetchRooms = async () => {
        const { data } = await supabase.from('rooms').select('*').order('created_at')
        if (data) setRooms(data)
    }

    const handleCreateRoom = async (e) => {
        e.preventDefault()
        setLoading(true)
        try {
            const facilitiesArray = newRoom.facilities.split(',').map(f => f.trim()).filter(Boolean)

            const { error } = await supabase.from('rooms').insert([{
                name: newRoom.name,
                capacity: parseInt(newRoom.capacity),
                description: newRoom.description,
                facilities: facilitiesArray
            }])

            if (error) throw error

            setIsCreating(false)
            setNewRoom({ name: '', capacity: '', description: '', facilities: '' })
            fetchRooms()
        } catch (error) {
            alert('Error creating room: ' + error.message)
        } finally {
            setLoading(false)
        }
    }

    const handleDeleteRoom = async (id) => {
        if (!confirm('Are you sure? This will delete all bookings for this room too.')) return

        try {
            // Delete bookings first (if no cascade) - relying on RLS/Cascade usually but let's be safe or assume setup handles it.
            // For this simple mock, we just delete the room and let the database handle constraints if we set them, 
            // but we didn't set ON DELETE CASCADE in schema. So let's delete bookings first manually to be safe.
            await supabase.from('bookings').delete().eq('room_id', id)

            const { error } = await supabase.from('rooms').delete().eq('id', id)
            if (error) throw error

            setRooms(rooms.filter(r => r.id !== id))
        } catch (error) {
            alert('Error deleting room: ' + error.message)
        }
    }

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Admin Dashboard</h1>
                    <p className="text-slate-600">Manage rooms and system settings.</p>
                </div>
                <Button onClick={() => setIsCreating(!isCreating)} className="gap-2">
                    <Plus className="h-4 w-4" />
                    {isCreating ? 'Cancel' : 'Add New Room'}
                </Button>
            </div>

            {isCreating && (
                <Card>
                    <CardHeader>
                        <CardTitle>Add New Room</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleCreateRoom} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Room Name</label>
                                    <Input
                                        value={newRoom.name}
                                        onChange={e => setNewRoom({ ...newRoom, name: e.target.value })}
                                        required
                                        placeholder="e.g. Conference Room A"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Capacity</label>
                                    <Input
                                        type="number"
                                        value={newRoom.capacity}
                                        onChange={e => setNewRoom({ ...newRoom, capacity: e.target.value })}
                                        required
                                        placeholder="10"
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Description</label>
                                <Input
                                    value={newRoom.description}
                                    onChange={e => setNewRoom({ ...newRoom, description: e.target.value })}
                                    placeholder="Brief description of the room"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Facilities (comma separated)</label>
                                <Input
                                    value={newRoom.facilities}
                                    onChange={e => setNewRoom({ ...newRoom, facilities: e.target.value })}
                                    placeholder="Projector, Whiteboard, TV"
                                />
                            </div>
                            <Button type="submit" disabled={loading}>
                                {loading ? 'Creating...' : 'Create Room'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            )}

            <div className="grid gap-4">
                {rooms.map((room) => (
                    <div key={room.id} className="bg-white p-4 rounded-lg border border-slate-200 flex justify-between items-center shadow-sm">
                        <div>
                            <h3 className="font-semibold text-lg">{room.name}</h3>
                            <div className="flex items-center gap-4 text-sm text-slate-600">
                                <span className="flex items-center gap-1">
                                    <Users className="h-4 w-4" /> {room.capacity} seats
                                </span>
                                <span>
                                    {room.facilities?.join(', ')}
                                </span>
                            </div>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => handleDeleteRoom(room.id)} className="text-red-500 hover:bg-red-50">
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                ))}
            </div>
        </div>
    )
}
