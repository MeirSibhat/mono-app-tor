'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/router';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const STATUS_LABELS: Record<string, string> = {
  pending: '⏳ ממתין', confirmed: '✅ מאושר', completed: '🏁 הושלם', cancelled: '❌ בוטל',
};
const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500', confirmed: 'bg-green-500', completed: 'bg-blue-500', cancelled: 'bg-red-500',
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center px-4">
      <div className="bg-white bg-opacity-10 backdrop-blur-md border border-white border-opacity-20 rounded-lg w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-5">
          <h3 className="text-white font-bold text-lg">{title}</h3>
          <button onClick={onClose} className="text-white opacity-60 hover:opacity-100 text-2xl leading-none">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <label className="block text-white text-sm font-medium mb-1 opacity-90">{label}</label>
      {children}
    </div>
  );
}

const inputCls = "w-full bg-white bg-opacity-20 text-white placeholder-white placeholder-opacity-40 border border-white border-opacity-30 rounded-lg px-3 py-2 focus:outline-none focus:border-white";

type AssignedService = { serviceId: string; name: string; price: string; duration: string };

function WorkerServiceEditor({
  assigned, allServices, addRow, onAddRow, onConfirmAdd, onRemove, onUpdate,
}: {
  assigned: AssignedService[];
  allServices: any[];
  addRow: { serviceId: string; price: string; duration: string } | null;
  onAddRow: (row: { serviceId: string; price: string; duration: string } | null) => void;
  onConfirmAdd: () => void;
  onRemove: (serviceId: string) => void;
  onUpdate: (serviceId: string, field: string, val: string) => void;
}) {
  const unassigned = allServices.filter(s => !assigned.find(a => a.serviceId === s._id));

  return (
    <div className="mb-4">
      <label className="block text-white text-sm font-medium mb-2 opacity-90">שירותים מוצעים</label>

      {assigned.length === 0 && !addRow && (
        <p className="text-white text-xs opacity-40 mb-2">אין שירותים מוצעים עדיין</p>
      )}

      {assigned.map(a => (
        <div key={a.serviceId} className="flex items-center gap-2 mb-2">
          <span className="text-white text-sm flex-1 min-w-0 truncate">{a.name}</span>
          <input
            type="number" min="0" placeholder="₪"
            className="w-20 bg-white bg-opacity-20 text-white border border-white border-opacity-30 rounded px-2 py-1 text-xs focus:outline-none"
            value={a.price}
            onChange={e => onUpdate(a.serviceId, 'price', e.target.value)}
          />
          <input
            type="number" min="1" placeholder="דק׳"
            className="w-20 bg-white bg-opacity-20 text-white border border-white border-opacity-30 rounded px-2 py-1 text-xs focus:outline-none"
            value={a.duration}
            onChange={e => onUpdate(a.serviceId, 'duration', e.target.value)}
          />
          <button
            type="button"
            onClick={() => onRemove(a.serviceId)}
            className="text-red-300 hover:text-red-100 text-lg leading-none px-1"
            title="הסר"
          >×</button>
        </div>
      ))}

      {addRow && (
        <div className="flex items-center gap-2 mb-2 bg-white bg-opacity-5 rounded-lg p-2">
          <select
            className="flex-1 bg-white bg-opacity-20 text-white border border-white border-opacity-30 rounded px-2 py-1 text-xs focus:outline-none"
            value={addRow.serviceId}
            onChange={e => onAddRow({ ...addRow, serviceId: e.target.value })}
          >
            {unassigned.map(s => <option key={s._id} value={s._id} className="text-black">{s.name}</option>)}
          </select>
          <input
            type="number" min="0" placeholder="₪"
            className="w-20 bg-white bg-opacity-20 text-white border border-white border-opacity-30 rounded px-2 py-1 text-xs focus:outline-none"
            value={addRow.price}
            onChange={e => onAddRow({ ...addRow, price: e.target.value })}
          />
          <input
            type="number" min="1" placeholder="דק׳"
            className="w-20 bg-white bg-opacity-20 text-white border border-white border-opacity-30 rounded px-2 py-1 text-xs focus:outline-none"
            value={addRow.duration}
            onChange={e => onAddRow({ ...addRow, duration: e.target.value })}
          />
          <button
            type="button"
            onClick={onConfirmAdd}
            className="bg-green-500 hover:bg-green-600 text-white text-xs px-2 py-1 rounded"
          >✓</button>
          <button
            type="button"
            onClick={() => onAddRow(null)}
            className="text-red-300 hover:text-red-100 text-lg leading-none px-1"
          >×</button>
        </div>
      )}

      {!addRow && unassigned.length > 0 && (
        <button
          type="button"
          onClick={() => onAddRow({ serviceId: unassigned[0]._id, price: '', duration: '' })}
          className="text-white text-xs opacity-60 hover:opacity-100 underline mt-1"
        >
          + הוסף שירות
        </button>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser]                     = useState<any>(null);
  const [business, setBusiness]             = useState<any>(null);
  const [services, setServices]             = useState<any[]>([]);
  const [workers, setWorkers]               = useState<any[]>([]);
  const [appointments, setAppointments]     = useState<any[]>([]);
  const [loading, setLoading]               = useState(true);
  const [tab, setTab]                       = useState<'appointments' | 'workers' | 'services'>('appointments');
  const [error, setError]                   = useState('');

  // Modals
  const [showAddWorker, setShowAddWorker]       = useState(false);
  const [showAddService, setShowAddService]     = useState(false);
  const [editService, setEditService]           = useState<any>(null);
  const [editAppt, setEditAppt]                 = useState<any>(null);
  const [editWorkerServices, setEditWorkerServices] = useState<any>(null); // worker object

  // Add worker form
  const [wForm, setWForm] = useState({ firstName: '', lastName: '', email: '', phone: '', yearsExperience: '' });
  // assigned services list for add/edit worker: [{serviceId, name, price, duration}]
  const [assignedServices, setAssignedServices] = useState<AssignedService[]>([]);
  const [addServiceRow, setAddServiceRow]       = useState<{ serviceId: string; price: string; duration: string } | null>(null);
  // Add/edit service form
  const [sForm, setSForm] = useState({ name: '', description: '', basePrice: '', baseDuration: '' });
  // Edit appointment form
  const [aForm, setAForm] = useState({ date: '', startTime: '', notes: '' });
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading]     = useState(false);
  const [slotsMsg, setSlotsMsg]             = useState('');

  const [saving, setSaving] = useState(false);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('token')}`,
  });

  const fetchDashboard = () => {
    fetch(`${API}/api/businesses/my/dashboard`, { headers: authHeaders() })
      .then(r => r.json())
      .then(data => {
        if (data.error) return;
        setBusiness(data.business);
        setServices(data.services || []);
        setWorkers(data.workers || []);
        setAppointments(data.appointments || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const stored = localStorage.getItem('user');
    const token  = localStorage.getItem('token');
    if (!stored || !token) { router.push('/login'); return; }
    const u = JSON.parse(stored);
    if (u.role !== 'admin' && u.role !== 'super-admin') { router.push('/login'); return; }
    setUser(u);
    fetchDashboard();
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/login');
  };

  const updateStatus = async (id: string, status: string) => {
    await fetch(`${API}/api/appointments/${id}/status`, {
      method: 'PATCH', headers: authHeaders(), body: JSON.stringify({ status }),
    });
    setAppointments(prev => prev.map(a => a._id === id ? { ...a, status } : a));
  };

  // ── Helpers: assigned services list ──────────────────────────────────────
  const unassignedServices = (assigned: { serviceId: string }[]) =>
    services.filter(s => !assigned.find(a => a.serviceId === s._id));

  const addRow = (assigned: { serviceId: string }[]) => {
    const avail = unassignedServices(assigned);
    if (!avail.length) return;
    setAddServiceRow({ serviceId: avail[0]._id, price: '', duration: '' });
  };

  const confirmAddRow = (assigned: { serviceId: string; name: string; price: string; duration: string }[]) => {
    if (!addServiceRow?.price || !addServiceRow?.duration) return;
    const svc = services.find(s => s._id === addServiceRow.serviceId);
    const newRow = { serviceId: addServiceRow.serviceId, name: svc?.name || '', price: addServiceRow.price, duration: addServiceRow.duration };
    setAssignedServices([...assigned, newRow]);
    setAddServiceRow(null);
  };

  // ── Add Worker ────────────────────────────────────────────────────────────
  const openAddWorker = () => {
    setAssignedServices([]);
    setAddServiceRow(null);
    setWForm({ firstName: '', lastName: '', email: '', phone: '', yearsExperience: '' });
    setError('');
    setShowAddWorker(true);
  };

  const handleAddWorker = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      const res = await fetch(`${API}/api/businesses/my/workers`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ ...wForm, yearsExperience: Number(wForm.yearsExperience) || 0 }),
      });
      const worker = await res.json();
      if (!res.ok) { setError(worker.error); return; }

      await Promise.all(assignedServices.map(a =>
        fetch(`${API}/api/businesses/my/worker-services`, {
          method: 'POST', headers: authHeaders(),
          body: JSON.stringify({ workerId: worker._id, serviceId: a.serviceId, price: Number(a.price), duration: Number(a.duration) }),
        })
      ));

      setWorkers(prev => [...prev, worker]);
      setShowAddWorker(false);
    } finally { setSaving(false); }
  };

  // ── Edit Worker Services ──────────────────────────────────────────────────
  const openEditWorkerServices = async (worker: any) => {
    setEditWorkerServices(worker);
    setAddServiceRow(null);
    setError('');
    const res  = await fetch(`${API}/api/businesses/my/workers/${worker._id}/services`, { headers: authHeaders() });
    const data = await res.json();
    if (Array.isArray(data)) {
      setAssignedServices(data.map((ws: any) => ({
        serviceId: ws.serviceId?._id || ws.serviceId,
        name:      ws.serviceId?.name || '',
        price:     String(ws.price),
        duration:  String(ws.duration),
      })));
    } else {
      setAssignedServices([]);
    }
  };

  const removeAssignedService = async (serviceId: string) => {
    if (!editWorkerServices) {
      setAssignedServices(prev => prev.filter(a => a.serviceId !== serviceId));
      return;
    }
    await fetch(`${API}/api/businesses/my/worker-services/${editWorkerServices._id}/${serviceId}`, {
      method: 'DELETE', headers: authHeaders(),
    });
    setAssignedServices(prev => prev.filter(a => a.serviceId !== serviceId));
  };

  const handleSaveWorkerServices = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      await Promise.all(assignedServices.map(a =>
        fetch(`${API}/api/businesses/my/worker-services`, {
          method: 'POST', headers: authHeaders(),
          body: JSON.stringify({ workerId: editWorkerServices._id, serviceId: a.serviceId, price: Number(a.price), duration: Number(a.duration) }),
        })
      ));
      setEditWorkerServices(null);
    } finally { setSaving(false); }
  };

  // ── Add Service ───────────────────────────────────────────────────────────
  const handleAddService = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      const res = await fetch(`${API}/api/businesses/my/services`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ ...sForm, basePrice: Number(sForm.basePrice), baseDuration: Number(sForm.baseDuration) }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setServices(prev => [...prev, data]);
      setShowAddService(false);
      setSForm({ name: '', description: '', basePrice: '', baseDuration: '' });
    } finally { setSaving(false); }
  };

  // ── Edit Service ──────────────────────────────────────────────────────────
  const openEditService = (s: any) => {
    setEditService(s);
    setSForm({ name: s.name, description: s.description || '', basePrice: String(s.basePrice), baseDuration: String(s.baseDuration) });
    setError('');
  };

  const handleEditService = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      const res = await fetch(`${API}/api/businesses/my/services/${editService._id}`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ ...sForm, basePrice: Number(sForm.basePrice), baseDuration: Number(sForm.baseDuration) }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setServices(prev => prev.map(s => s._id === editService._id ? data : s));
      setEditService(null);
    } finally { setSaving(false); }
  };

  // ── Edit Appointment ──────────────────────────────────────────────────────
  const openEditAppt = (a: any) => {
    setEditAppt(a);
    const dateStr = new Date(a.date).toISOString().split('T')[0];
    setAForm({ date: dateStr, startTime: a.startTime, notes: a.notes || '' });
    setAvailableSlots([]);
    setSlotsMsg('');
    setError('');
    // Load slots for the current date immediately
    fetchSlots(a, dateStr);
  };

  const fetchSlots = async (appt: any, date: string) => {
    if (!date) return;
    setSlotsLoading(true);
    setSlotsMsg('');
    setAvailableSlots([]);
    try {
      const wId = (appt.workerId?._id ?? appt.workerId)?.toString();
      const sId = (appt.serviceId?._id ?? appt.serviceId)?.toString();
      const url = `${API}/api/appointments/available-slots?workerId=${wId}&serviceId=${sId}&date=${date}&excludeId=${appt._id}`;
      const res  = await fetch(url, { headers: authHeaders() });
      const data = await res.json();
      if (data.message) { setSlotsMsg(data.message); return; }
      if (!data.slots?.length) { setSlotsMsg('אין שעות פנויות ביום זה'); return; }
      setAvailableSlots(data.slots);
    } catch {
      setSlotsMsg('שגיאה בטעינת שעות');
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleDateChange = (date: string) => {
    setAForm(f => ({ ...f, date, startTime: '' }));
    if (editAppt) fetchSlots(editAppt, date);
  };

  const handleEditAppt = async (e: FormEvent) => {
    e.preventDefault();
    if (!aForm.startTime) { setError('בחר שעה פנויה'); return; }
    setSaving(true); setError('');
    try {
      const res = await fetch(`${API}/api/appointments/${editAppt._id}`, {
        method: 'PATCH', headers: authHeaders(), body: JSON.stringify(aForm),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      // Merge only the changed scalar fields — keep populated objects (customer/worker/service names)
      setAppointments(prev => prev.map(a =>
        a._id === editAppt._id
          ? { ...a, date: data.date, startTime: data.startTime, endTime: data.endTime, notes: data.notes, totalPrice: data.totalPrice }
          : a
      ));
      setEditAppt(null);
    } finally { setSaving(false); }
  };

  if (loading) return (
    <main className="min-h-screen bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
      <p className="text-white text-2xl">טוען...</p>
    </main>
  );

  const statusCounts = appointments.reduce((acc: any, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1; return acc;
  }, {});

  return (
    <main className="min-h-screen bg-gradient-to-r from-blue-500 to-purple-600" dir="rtl">
      {/* Navbar */}
      <nav className="bg-black bg-opacity-50 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-white text-2xl font-bold">🏢 {business?.name || 'ניהול עסק'}</h1>
          <div className="flex items-center gap-4">
            <span className="text-white text-sm opacity-75">{user?.email}</span>
            <button onClick={logout} className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded text-sm">התנתק</button>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {business ? (
          <>
            {/* Business header */}
            <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-5 mb-5 flex justify-between items-start">
              <div>
                <h2 className="text-white text-2xl font-bold">{business.name}</h2>
                <p className="text-white opacity-70 text-sm mt-1">{business.description}</p>
                <p className="text-white opacity-60 text-xs mt-1">📍 {business.address?.city} | 📞 {business.phone}</p>
              </div>
              <span className="bg-green-500 bg-opacity-80 text-white text-xs px-3 py-1 rounded-full">{business.category}</span>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
              {[
                { label: 'סה״כ תורים', val: appointments.length, color: '' },
                { label: 'ממתינים', val: statusCounts['pending'] || 0, color: 'bg-yellow-500 bg-opacity-30' },
                { label: 'מאושרים', val: statusCounts['confirmed'] || 0, color: 'bg-green-500 bg-opacity-30' },
                { label: 'עובדים', val: workers.length, color: '' },
              ].map(s => (
                <div key={s.label} className={`${s.color || 'bg-white bg-opacity-10'} backdrop-blur-md rounded-lg p-4 text-center`}>
                  <p className="text-white text-2xl font-bold">{s.val}</p>
                  <p className="text-white text-sm opacity-75">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-4">
              {(['appointments', 'workers', 'services'] as const).map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className={`px-4 py-2 rounded-lg text-white text-sm font-medium transition-all ${tab === t ? 'bg-white bg-opacity-30' : 'bg-white bg-opacity-10 hover:bg-opacity-20'}`}>
                  {t === 'appointments' ? '📅 תורים' : t === 'workers' ? '👥 עובדים' : '✂️ שירותים'}
                </button>
              ))}
            </div>

            {/* ── APPOINTMENTS TAB ── */}
            {tab === 'appointments' && (
              <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg overflow-x-auto">
                <table className="w-full text-white text-sm min-w-[700px]">
                  <thead>
                    <tr className="bg-black bg-opacity-20">
                      {['לקוח','עובד','שירות','תאריך','שעה','מחיר','סטטוס','פעולות'].map(h => (
                        <th key={h} className="text-right p-3 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map(a => (
                      <tr key={a._id} className="border-t border-white border-opacity-10 hover:bg-white hover:bg-opacity-5">
                        <td className="p-3">{a.customerId?.firstName} {a.customerId?.lastName}</td>
                        <td className="p-3">{a.workerId?.firstName} {a.workerId?.lastName}</td>
                        <td className="p-3">{a.serviceId?.name}</td>
                        <td className="p-3">{formatDate(a.date)}</td>
                        <td className="p-3">{a.startTime}–{a.endTime}</td>
                        <td className="p-3 font-medium">₪{a.totalPrice}</td>
                        <td className="p-3">
                          <span className={`text-xs px-2 py-1 rounded ${STATUS_COLORS[a.status]} bg-opacity-80`}>
                            {STATUS_LABELS[a.status]}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex gap-1 flex-wrap">
                            {(a.status === 'pending' || a.status === 'confirmed') && (
                              <button onClick={() => openEditAppt(a)}
                                className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white text-xs px-2 py-1 rounded">
                                ✏️ ערוך
                              </button>
                            )}
                            {a.status === 'pending' && (
                              <>
                                <button onClick={() => updateStatus(a._id, 'confirmed')}
                                  className="bg-green-500 hover:bg-green-600 text-white text-xs px-2 py-1 rounded">אשר</button>
                                <button onClick={() => updateStatus(a._id, 'cancelled')}
                                  className="bg-red-500 hover:bg-red-600 text-white text-xs px-2 py-1 rounded">בטל</button>
                              </>
                            )}
                            {a.status === 'confirmed' && (
                              <button onClick={() => updateStatus(a._id, 'completed')}
                                className="bg-blue-500 hover:bg-blue-600 text-white text-xs px-2 py-1 rounded">סיים</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {appointments.length === 0 && <p className="text-white opacity-60 text-center p-8">אין תורים</p>}
              </div>
            )}

            {/* ── WORKERS TAB ── */}
            {tab === 'workers' && (
              <>
                <div className="flex justify-end mb-4">
                  <button onClick={openAddWorker}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium">
                    + הוסף עובד
                  </button>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {workers.map(w => (
                    <div key={w._id} className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-5">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="bg-blue-500 rounded-full w-10 h-10 flex items-center justify-center text-white font-bold text-sm">
                          {w.firstName?.[0]}{w.lastName?.[0]}
                        </div>
                        <div>
                          <p className="text-white font-bold">{w.firstName} {w.lastName}</p>
                          <p className="text-white text-xs opacity-60">{w.email}</p>
                        </div>
                      </div>
                      <p className="text-white text-sm opacity-70">📞 {w.phone || '—'}</p>
                      <p className="text-white text-sm opacity-70 mt-1">
                        ניסיון: {w.yearsExperience != null ? `${w.yearsExperience} שנים` : '—'}
                      </p>
                      <button
                        onClick={() => openEditWorkerServices(w)}
                        className="mt-3 w-full bg-white bg-opacity-15 hover:bg-opacity-25 text-white text-xs py-1.5 rounded-lg transition-all"
                      >
                        ✏️ ערוך מחירי שירותים
                      </button>
                    </div>
                  ))}
                  {workers.length === 0 && (
                    <p className="text-white opacity-60 col-span-3 text-center py-8">אין עובדים — הוסף עובד ראשון</p>
                  )}
                </div>
              </>
            )}

            {/* ── SERVICES TAB ── */}
            {tab === 'services' && (
              <>
                <div className="flex justify-end mb-4">
                  <button onClick={() => { setShowAddService(true); setSForm({ name:'',description:'',basePrice:'',baseDuration:'' }); setError(''); }}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium">
                    + הוסף שירות
                  </button>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {services.map(s => (
                    <div key={s._id} className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-5">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="text-white font-bold text-lg">{s.name}</h4>
                        <button onClick={() => openEditService(s)}
                          className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white text-xs px-2 py-1 rounded">
                          ✏️ ערוך
                        </button>
                      </div>
                      <p className="text-white opacity-70 text-sm mb-3">{s.description}</p>
                      <div className="flex gap-4 text-white text-sm">
                        <span>💰 ₪{s.basePrice}</span>
                        <span>⏱️ {s.baseDuration} דק׳</span>
                      </div>
                    </div>
                  ))}
                  {services.length === 0 && (
                    <p className="text-white opacity-60 col-span-2 text-center py-8">אין שירותים</p>
                  )}
                </div>
              </>
            )}
          </>
        ) : (
          <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-8 text-center">
            <p className="text-white text-xl">לא נמצא עסק מקושר לחשבון שלך</p>
          </div>
        )}
      </div>

      {/* ── MODAL: Add Worker ── */}
      {showAddWorker && (
        <Modal title="➕ הוסף עובד" onClose={() => setShowAddWorker(false)}>
          <form onSubmit={handleAddWorker}>
            <div className="grid grid-cols-2 gap-3">
              <Field label="שם פרטי *">
                <input className={inputCls} value={wForm.firstName} onChange={e => setWForm(f=>({...f,firstName:e.target.value}))} required placeholder="ישראל" />
              </Field>
              <Field label="שם משפחה *">
                <input className={inputCls} value={wForm.lastName} onChange={e => setWForm(f=>({...f,lastName:e.target.value}))} required placeholder="ישראלי" />
              </Field>
            </div>
            <Field label="אימייל *">
              <input type="email" className={inputCls} dir="ltr" value={wForm.email} onChange={e => setWForm(f=>({...f,email:e.target.value}))} required placeholder="worker@email.com" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="טלפון">
                <input className={inputCls} value={wForm.phone} onChange={e => setWForm(f=>({...f,phone:e.target.value}))} placeholder="050-0000000" />
              </Field>
              <Field label="שנות ניסיון">
                <input type="number" min="0" className={inputCls} value={wForm.yearsExperience} onChange={e => setWForm(f=>({...f,yearsExperience:e.target.value}))} placeholder="0" />
              </Field>
            </div>

            <WorkerServiceEditor
              assigned={assignedServices}
              allServices={services}
              addRow={addServiceRow}
              onAddRow={setAddServiceRow}
              onConfirmAdd={() => confirmAddRow(assignedServices)}
              onRemove={removeAssignedService}
              onUpdate={(sid, field, val) =>
                setAssignedServices(prev => prev.map(a => a.serviceId === sid ? { ...a, [field]: val } : a))
              }
            />

            <p className="text-white text-xs opacity-50 mb-4">סיסמה ראשונית: Worker@1234</p>
            {error && <p className="text-red-300 text-sm mb-3">⚠️ {error}</p>}
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white py-2 rounded-lg font-medium">
                {saving ? '...' : 'הוסף עובד'}
              </button>
              <button type="button" onClick={() => setShowAddWorker(false)} className="flex-1 bg-white bg-opacity-10 hover:bg-opacity-20 text-white py-2 rounded-lg">
                ביטול
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── MODAL: Edit Worker Services ── */}
      {editWorkerServices && (
        <Modal title={`✏️ שירותי ${editWorkerServices.firstName} ${editWorkerServices.lastName}`} onClose={() => setEditWorkerServices(null)}>
          <form onSubmit={handleSaveWorkerServices}>
            <WorkerServiceEditor
              assigned={assignedServices}
              allServices={services}
              addRow={addServiceRow}
              onAddRow={setAddServiceRow}
              onConfirmAdd={() => confirmAddRow(assignedServices)}
              onRemove={removeAssignedService}
              onUpdate={(sid, field, val) =>
                setAssignedServices(prev => prev.map(a => a.serviceId === sid ? { ...a, [field]: val } : a))
              }
            />
            {error && <p className="text-red-300 text-sm mb-3">⚠️ {error}</p>}
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white py-2 rounded-lg font-medium">
                {saving ? '...' : 'שמור'}
              </button>
              <button type="button" onClick={() => setEditWorkerServices(null)} className="flex-1 bg-white bg-opacity-10 hover:bg-opacity-20 text-white py-2 rounded-lg">
                ביטול
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── MODAL: Add Service ── */}
      {showAddService && (
        <Modal title="➕ הוסף שירות" onClose={() => setShowAddService(false)}>
          <form onSubmit={handleAddService}>
            <Field label="שם שירות *">
              <input className={inputCls} value={sForm.name} onChange={e => setSForm(f=>({...f,name:e.target.value}))} required placeholder="תספורת" />
            </Field>
            <Field label="תיאור">
              <input className={inputCls} value={sForm.description} onChange={e => setSForm(f=>({...f,description:e.target.value}))} placeholder="תיאור קצר" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="מחיר בסיס (₪) *">
                <input type="number" min="0" className={inputCls} value={sForm.basePrice} onChange={e => setSForm(f=>({...f,basePrice:e.target.value}))} required placeholder="100" />
              </Field>
              <Field label="משך (דקות) *">
                <input type="number" min="1" className={inputCls} value={sForm.baseDuration} onChange={e => setSForm(f=>({...f,baseDuration:e.target.value}))} required placeholder="30" />
              </Field>
            </div>
            {error && <p className="text-red-300 text-sm mb-3">⚠️ {error}</p>}
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white py-2 rounded-lg font-medium">
                {saving ? '...' : 'הוסף שירות'}
              </button>
              <button type="button" onClick={() => setShowAddService(false)} className="flex-1 bg-white bg-opacity-10 hover:bg-opacity-20 text-white py-2 rounded-lg">ביטול</button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── MODAL: Edit Service ── */}
      {editService && (
        <Modal title={`✏️ ערוך שירות — ${editService.name}`} onClose={() => setEditService(null)}>
          <form onSubmit={handleEditService}>
            <Field label="שם שירות *">
              <input className={inputCls} value={sForm.name} onChange={e => setSForm(f=>({...f,name:e.target.value}))} required />
            </Field>
            <Field label="תיאור">
              <input className={inputCls} value={sForm.description} onChange={e => setSForm(f=>({...f,description:e.target.value}))} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="מחיר בסיס (₪) *">
                <input type="number" min="0" className={inputCls} value={sForm.basePrice} onChange={e => setSForm(f=>({...f,basePrice:e.target.value}))} required />
              </Field>
              <Field label="משך (דקות) *">
                <input type="number" min="1" className={inputCls} value={sForm.baseDuration} onChange={e => setSForm(f=>({...f,baseDuration:e.target.value}))} required />
              </Field>
            </div>
            {error && (
              <div className="bg-red-500 bg-opacity-20 border border-red-400 border-opacity-40 rounded-lg px-3 py-2 mb-3">
                <p className="text-red-200 text-sm">⚠️ {error}</p>
              </div>
            )}
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white py-2 rounded-lg font-medium">
                {saving ? '...' : 'שמור שינויים'}
              </button>
              <button type="button" onClick={() => setEditService(null)} className="flex-1 bg-white bg-opacity-10 hover:bg-opacity-20 text-white py-2 rounded-lg">ביטול</button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── MODAL: Edit Appointment ── */}
      {editAppt && (
        <Modal title="✏️ עריכת תור" onClose={() => setEditAppt(null)}>
          {/* Current info */}
          <div className="bg-white bg-opacity-10 rounded-lg p-3 mb-4 text-sm text-white">
            <p className="font-medium">👤 {editAppt.customerId?.firstName} {editAppt.customerId?.lastName}</p>
            <p className="opacity-70 mt-0.5">✂️ {editAppt.serviceId?.name} | עובד: {editAppt.workerId?.firstName} {editAppt.workerId?.lastName}</p>
            <p className="opacity-50 mt-0.5 text-xs">
              כרגע: {formatDate(editAppt.date)} | {editAppt.startTime}–{editAppt.endTime}
            </p>
          </div>

          <form onSubmit={handleEditAppt}>
            {/* Date picker */}
            <Field label="בחר תאריך חדש *">
              <input
                type="date"
                className={inputCls}
                dir="ltr"
                value={aForm.date}
                min={new Date().toISOString().split('T')[0]}
                onChange={e => handleDateChange(e.target.value)}
                required
              />
            </Field>

            {/* Available slots */}
            <div className="mb-4">
              <label className="block text-white text-sm font-medium mb-2 opacity-90">
                שעות פנויות {aForm.date && <span className="opacity-50 font-normal text-xs mr-1">— {new Date(aForm.date).toLocaleDateString('he-IL', { weekday: 'long', day: '2-digit', month: '2-digit' })}</span>}
              </label>

              {slotsLoading && (
                <div className="text-white opacity-60 text-sm py-3 text-center">טוען שעות...</div>
              )}

              {!slotsLoading && slotsMsg && (
                <div className="bg-yellow-500 bg-opacity-20 border border-yellow-400 border-opacity-30 rounded-lg px-3 py-2 text-yellow-200 text-sm text-center">
                  ⚠️ {slotsMsg}
                </div>
              )}

              {!slotsLoading && availableSlots.length > 0 && (
                <div className="max-h-44 overflow-y-auto rounded-lg border border-white border-opacity-20">
                  <div className="grid grid-cols-4 gap-1.5 p-2">
                    {availableSlots.map(slot => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setAForm(f => ({ ...f, startTime: slot }))}
                        className={`py-2 rounded-lg text-sm font-medium transition-all ${
                          aForm.startTime === slot
                            ? 'bg-blue-500 text-white shadow-lg scale-105'
                            : 'bg-white bg-opacity-10 text-white hover:bg-opacity-25'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {aForm.startTime && (
                <p className="text-white text-xs mt-2 opacity-75 text-center">
                  ✅ נבחר: <strong>{aForm.startTime}</strong>
                </p>
              )}
            </div>

            {/* Notes */}
            <Field label="הערות">
              <input className={inputCls} value={aForm.notes} onChange={e => setAForm(f=>({...f,notes:e.target.value}))} placeholder="הערות לתור" />
            </Field>

            {error && <p className="text-red-300 text-sm mb-3">⚠️ {error}</p>}

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving || !aForm.startTime}
                className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white py-2 rounded-lg font-medium"
              >
                {saving ? '...' : 'שמור שינויים'}
              </button>
              <button type="button" onClick={() => setEditAppt(null)} className="flex-1 bg-white bg-opacity-10 hover:bg-opacity-20 text-white py-2 rounded-lg">
                ביטול
              </button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}
