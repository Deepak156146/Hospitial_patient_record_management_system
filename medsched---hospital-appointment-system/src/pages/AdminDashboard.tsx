import React, { useEffect, useState } from 'react';
import { collection, query, getDocs, updateDoc, doc, orderBy, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Appointment, UserProfile } from '../types';
import { 
  Users, 
  CalendarCheck, 
  CheckCircle2, 
  Search,
  MoreVertical,
  User,
  Clock,
  History
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';

export default function AdminDashboard() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      const appointmentsSnap = await getDocs(query(collection(db, 'appointments'), orderBy('date', 'desc')));
      const patientsSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'patient')));

      setAppointments(appointmentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment)));
      setPatients(patientsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as unknown as UserProfile)));
      setLoading(false);
    };

    fetchData();
  }, []);

  const handleStatusChange = async (appointmentId: string, newStatus: 'completed' | 'cancelled') => {
    try {
      await updateDoc(doc(db, 'appointments', appointmentId), { status: newStatus });
      setAppointments(prev => prev.map(apt => apt.id === appointmentId ? { ...apt, status: newStatus } : apt));
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const stats = [
    { label: 'Total Patients', value: patients.length, icon: Users, color: 'bg-blue-100 text-blue-600' },
    { label: 'Total Appointments', value: appointments.length, icon: CalendarCheck, color: 'bg-purple-100 text-purple-600' },
    { label: 'Completed', value: appointments.filter(a => a.status === 'completed').length, icon: CheckCircle2, color: 'bg-green-100 text-green-600' },
    { label: 'Pending', value: appointments.filter(a => a.status === 'pending').length, icon: Clock, color: 'bg-yellow-100 text-yellow-600' },
  ];

  const filteredAppointments = appointments.filter(apt => 
    apt.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    apt.doctorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    apt.token.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="animate-pulse space-y-8">
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {[1,2,3,4].map(i => <div key={i} className="h-24 bg-white rounded-xl shadow-sm"></div>)}
    </div>
    <div className="h-96 bg-white rounded-xl shadow-sm"></div>
  </div>;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-500 text-sm">Manage appointments and patient records.</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text"
            placeholder="Search patients, doctors, tokens..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 w-full md:w-80"
          />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className={cn("p-3 rounded-xl", stat.color)}>
              <stat.icon size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">{stat.label}</p>
              <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Appointments Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Recent Appointments</h2>
          <button className="p-2 hover:bg-gray-50 rounded-lg text-gray-400">
            <MoreVertical size={20} />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                <th className="px-6 py-4 font-bold">Patient</th>
                <th className="px-6 py-4 font-bold">Doctor</th>
                <th className="px-6 py-4 font-bold">Date & Time</th>
                <th className="px-6 py-4 font-bold">Token</th>
                <th className="px-6 py-4 font-bold">Status</th>
                <th className="px-6 py-4 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredAppointments.map((apt) => (
                <tr key={apt.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center text-blue-600">
                        <User size={16} />
                      </div>
                      <span className="font-medium text-gray-900">{apt.patientName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{apt.doctorName}</td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-900 font-medium">{format(new Date(apt.date), 'MMM dd, yyyy')}</p>
                    <p className="text-xs text-gray-500">{apt.time}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-sm font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                      {apt.token}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "text-[10px] uppercase font-bold px-2 py-1 rounded-full",
                      apt.status === 'pending' ? "bg-yellow-100 text-yellow-700" :
                      apt.status === 'completed' ? "bg-green-100 text-green-700" :
                      "bg-red-100 text-red-700"
                    )}>
                      {apt.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {apt.status === 'pending' && (
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => handleStatusChange(apt.id, 'completed')}
                          className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          title="Mark as Completed"
                        >
                          <CheckCircle2 size={18} />
                        </button>
                        <button 
                          onClick={() => handleStatusChange(apt.id, 'cancelled')}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Cancel Appointment"
                        >
                          <Clock size={18} />
                        </button>
                      </div>
                    )}
                    <button className="p-1.5 text-gray-400 hover:bg-gray-50 rounded-lg transition-colors ml-2" title="View History">
                      <History size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredAppointments.length === 0 && (
            <div className="py-12 text-center text-gray-500">
              No appointments found matching your search.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
