'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const STATUS_LABELS: Record<string, string> = {
  pending: '⏳ ממתין', confirmed: '✅ מאושר', completed: '🏁 הושלם', cancelled: '❌ בוטל',
};
const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500', confirmed: 'bg-green-500', completed: 'bg-blue-500', cancelled: 'bg-red-500',
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('he-IL', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
}
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function maxDateStr() {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Returns true if appointment is pending/confirmed AND > 1 hour away
function canReschedule(a: any) {
  if (!['pending', 'confirmed'].includes(a.status)) return false;
  const apptDate = new Date(a.date);
  const [h, m] = a.startTime.split(':').map(Number);
  apptDate.setHours(h, m, 0, 0);
  return apptDate.getTime() - Date.now() > 60 * 60 * 1000;
}

type BookStep = 'service' | 'worker' | 'slot' | 'confirm';
type ReschedStep = 'worker' | 'slot';

export default function CustomerDashboard() {
  const router = useRouter();
  const [user, setUser]                 = useState<any>(null);
  const [business, setBusiness]         = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading]           = useState(true);
  const [showHistory, setShowHistory]   = useState(false);

  // ── New booking ──────────────────────────────────────────────
  const [booking, setBooking]         = useState(false);
  const [bookStep, setBookStep]       = useState<BookStep>('service');
  const [services, setServices]       = useState<any[]>([]);
  const [selService, setSelService]   = useState<any>(null);
  const [workers, setWorkers]         = useState<any[]>([]);
  const [selWorker, setSelWorker]     = useState<any>(null);
  const [bookDate, setBookDate]       = useState(todayStr());
  const [slots, setSlots]             = useState<string[]>([]);
  const [selSlot, setSelSlot]         = useState('');
  const [notes, setNotes]             = useState('');
  const [bookLoading, setBookLoading] = useState(false);
  const [bookError, setBookError]     = useState('');
  const [bookSuccess, setBookSuccess] = useState(false);

  // ── Reschedule ───────────────────────────────────────────────
  const [reschedAppt, setReschedAppt]       = useState<any>(null);
  const [reschedStep, setReschedStep]       = useState<ReschedStep>('worker');
  const [reschedWorkers, setReschedWorkers] = useState<any[]>([]);
  const [reschedWorker, setReschedWorker]   = useState<any>(null);  // null = keep current
  const [reschedDate, setReschedDate]       = useState(todayStr());
  const [reschedSlots, setReschedSlots]     = useState<string[]>([]);
  const [reschedSlot, setReschedSlot]       = useState('');
  const [reschedLoading, setReschedLoading] = useState(false);
  const [reschedError, setReschedError]     = useState('');
  const [reschedSuccess, setReschedSuccess] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    const tok    = localStorage.getItem('token');
    if (!stored || !tok) { router.push('/login'); return; }
    const u = JSON.parse(stored);
    if (u.role !== 'customer') { router.push('/login'); return; }
    setUser(u);

    const headers = { Authorization: `Bearer ${tok}` };
    Promise.all([
      fetch(`${API}/api/appointments/my`, { headers }).then(r => r.json()),
      u.businessId
        ? fetch(`${API}/api/businesses/${u.businessId}`, { headers }).then(r => r.json())
        : Promise.resolve(null),
    ]).then(([appts, biz]) => {
      setAppointments(Array.isArray(appts) ? appts : []);
      if (biz && !biz.error) setBusiness(biz);
    }).finally(() => setLoading(false));
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push(business?.slug ? `/book/${business.slug}` : '/login');
  };

  const refreshAppts = async () => {
    const tok = localStorage.getItem('token');
    const res = await fetch(`${API}/api/appointments/my`, { headers: { Authorization: `Bearer ${tok}` } });
    const data = await res.json();
    if (Array.isArray(data)) setAppointments(data);
  };

  function apptMs(a: any) {
    const dt = new Date(a.date);
    const [h, m] = a.startTime.split(':').map(Number);
    dt.setHours(h, m); return dt.getTime();
  }

  const upcoming = appointments
    .filter(a => a.status === 'pending' || a.status === 'confirmed')
    .sort((a, b) => apptMs(a) - apptMs(b));

  const history = appointments
    .filter(a => a.status === 'completed' || a.status === 'cancelled')
    .sort((a, b) => apptMs(b) - apptMs(a));

  // ── New booking ──────────────────────────────────────────────

  const openBooking = async () => {
    setBooking(true);
    setBookStep('service');
    setSelService(null); setSelWorker(null);
    setBookDate(todayStr()); setSlots([]); setSelSlot(''); setNotes('');
    setBookError(''); setBookSuccess(false);
    const tok = localStorage.getItem('token');
    const res = await fetch(`${API}/api/businesses/${user.businessId}/services`, {
      headers: { Authorization: `Bearer ${tok}` },
    });
    const data = await res.json();
    setServices(Array.isArray(data) ? data : []);
  };

  const pickService = async (svc: any) => {
    setSelService(svc); setBookStep('worker'); setSelWorker(null); setBookError('');
    const tok = localStorage.getItem('token');
    const res = await fetch(`${API}/api/businesses/${user.businessId}/workers?serviceId=${svc._id}`, {
      headers: { Authorization: `Bearer ${tok}` },
    });
    const data = await res.json();
    setWorkers(Array.isArray(data) ? data : []);
  };

  const pickWorker = (w: any) => {
    setSelWorker(w); setBookStep('slot'); setSelSlot(''); setBookError('');
    loadSlots(w._id, bookDate, selService._id, null);
  };

  const loadSlots = async (workerId: string, date: string, serviceId: string, excludeId: string | null) => {
    setBookLoading(true); setSlots([]); setSelSlot('');
    try {
      const tok = localStorage.getItem('token');
      const url = `${API}/api/appointments/available-slots?workerId=${workerId}&serviceId=${serviceId}&date=${date}` +
        (excludeId ? `&excludeId=${excludeId}` : '');
      const res  = await fetch(url, { headers: { Authorization: `Bearer ${tok}` } });
      const data = await res.json();
      setSlots(Array.isArray(data.slots) ? data.slots : []);
    } catch {
      setBookError('שגיאה בטעינת שעות');
    } finally {
      setBookLoading(false);
    }
  };

  const handleBookDateChange = (date: string) => {
    setBookDate(date);
    if (selWorker) loadSlots(selWorker._id, date, selService._id, null);
  };

  const confirmBook = async () => {
    setBookLoading(true); setBookError('');
    const tok = localStorage.getItem('token');
    const res = await fetch(`${API}/api/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
      body: JSON.stringify({
        workerId: selWorker._id, serviceId: selService._id,
        businessId: user.businessId, date: bookDate, startTime: selSlot, notes,
      }),
    });
    const data = await res.json();
    setBookLoading(false);
    if (!res.ok) { setBookError(data.error || 'שגיאה בקביעת תור'); return; }
    setBookSuccess(true);
    await refreshAppts();
  };

  const closeBooking = () => { setBooking(false); setBookSuccess(false); };

  // ── Reschedule ───────────────────────────────────────────────

  const openReschedule = async (a: any) => {
    setReschedAppt(a);
    setReschedStep('worker');
    setReschedWorker(null);
    // Default to the appointment's own date (it's always in the future for reschedullable appts)
    const apptDateStr = new Date(a.date).toISOString().split('T')[0];
    setReschedDate(apptDateStr);
    setReschedSlots([]); setReschedSlot('');
    setReschedError(''); setReschedSuccess(false);
    setReschedLoading(true);
    try {
      const tok = localStorage.getItem('token');
      const serviceId = a.serviceId?._id ?? a.serviceId;
      const res  = await fetch(
        `${API}/api/businesses/${user.businessId}/workers?serviceId=${serviceId}`,
        { headers: { Authorization: `Bearer ${tok}` } },
      );
      const data = await res.json();
      setReschedWorkers(Array.isArray(data) ? data : []);
    } catch {
      setReschedError('שגיאה בטעינת עובדים');
    } finally {
      setReschedLoading(false);
    }
  };

  const pickReschedWorker = async (w: any | null) => {
    setReschedWorker(w);
    setReschedStep('slot');
    setReschedSlots([]); setReschedSlot(''); setReschedError('');
    const workerId = w ? w._id : (reschedAppt.workerId?._id ?? reschedAppt.workerId);
    await loadReschedSlots(workerId, reschedDate, reschedAppt);
  };

  const loadReschedSlots = async (workerId: string, date: string, appt: any) => {
    setReschedLoading(true); setReschedSlots([]); setReschedSlot('');
    try {
      const tok = localStorage.getItem('token');
      const serviceId = appt.serviceId?._id ?? appt.serviceId;
      const url = `${API}/api/appointments/available-slots?workerId=${workerId}&serviceId=${serviceId}&date=${date}&excludeId=${appt._id}`;
      const res  = await fetch(url, { headers: { Authorization: `Bearer ${tok}` } });
      const data = await res.json();
      setReschedSlots(Array.isArray(data.slots) ? data.slots : []);
    } catch {
      setReschedError('שגיאה בטעינת שעות');
    } finally {
      setReschedLoading(false);
    }
  };

  const handleReschedDateChange = async (date: string) => {
    setReschedDate(date);
    const workerId = reschedWorker ? reschedWorker._id : (reschedAppt.workerId?._id ?? reschedAppt.workerId);
    await loadReschedSlots(workerId, date, reschedAppt);
  };

  const confirmReschedule = async () => {
    setReschedLoading(true); setReschedError('');
    try {
      const tok = localStorage.getItem('token');
      const res = await fetch(`${API}/api/appointments/${reschedAppt._id}/customer-reschedule`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({
          workerId:  reschedWorker ? reschedWorker._id : undefined,
          date:      reschedDate,
          startTime: reschedSlot,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setReschedError(data.error || 'שגיאה בשינוי התור'); return; }
      setReschedSuccess(true);
      await refreshAppts();
    } catch {
      setReschedError('שגיאה בשינוי התור — נסה שוב');
    } finally {
      setReschedLoading(false);
    }
  };

  const closeReschedule = () => { setReschedAppt(null); setReschedSuccess(false); };

  // ─────────────────────────────────────────────────────────────

  if (loading) return (
    <main className="min-h-screen bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
      <p className="text-white text-2xl">טוען...</p>
    </main>
  );

  return (
    <main className="min-h-screen bg-gradient-to-r from-blue-500 to-purple-600" dir="rtl">
      {/* Navbar */}
      <nav className="bg-black bg-opacity-50 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-white text-xl font-bold">{business?.name || 'התורים שלי'}</h1>
            <p className="text-white text-xs opacity-60">{user?.firstName} {user?.lastName}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={openBooking}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded text-sm font-bold">
              + קבע תור
            </button>
            <button onClick={logout}
              className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white px-4 py-2 rounded text-sm">
              התנתק
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-4 py-8">

        {/* Welcome */}
        <div className="mb-6">
          <h2 className="text-white text-2xl font-bold">שלום, {user?.firstName} 👋</h2>
          {business && (
            <p className="text-white opacity-60 text-sm mt-1">
              {business.category} | 📍 {business.address?.city} | 📞 {business.phone}
            </p>
          )}
        </div>

        {/* Upcoming appointments */}
        <div className="grid gap-3">
          {upcoming.length === 0 ? (
            <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-xl p-10 text-center">
              <p className="text-4xl mb-3">📋</p>
              <p className="text-white opacity-60">אין תורים קרובים</p>
              <button onClick={openBooking}
                className="mt-4 bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-bold">
                קבע תור עכשיו
              </button>
            </div>
          ) : upcoming.map((a, idx) => (
            <div key={a._id} className={`backdrop-blur-md rounded-xl p-4 ${idx === 0 ? 'bg-white bg-opacity-20 border border-white border-opacity-30' : 'bg-white bg-opacity-10'}`}>
              {idx === 0 && <p className="text-white text-xs opacity-60 mb-2">📌 התור הבא שלך</p>}
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-white font-bold">✂️ {a.serviceId?.name}</p>
                    <span className={`text-xs px-2 py-0.5 rounded ${STATUS_COLORS[a.status]} bg-opacity-80 text-white`}>
                      {STATUS_LABELS[a.status]}
                    </span>
                  </div>
                  <p className="text-white opacity-70 text-sm">👤 {a.workerId?.firstName} {a.workerId?.lastName}</p>
                  <p className="text-white opacity-50 text-xs mt-1">{formatDate(a.date)}</p>
                </div>
                <div className="text-right">
                  <p className="text-white font-bold text-base">{a.startTime}–{a.endTime}</p>
                  {canReschedule(a) && (
                    <button onClick={() => openReschedule(a)}
                      className="mt-1 text-white opacity-60 hover:opacity-100 text-xs underline block">
                      שנה מועד
                    </button>
                  )}
                </div>
              </div>
              {a.notes && (
                <p className="text-white text-xs opacity-50 mt-2 border-t border-white border-opacity-10 pt-2">💬 {a.notes}</p>
              )}
            </div>
          ))}
        </div>

        {/* History — subtle toggle at bottom */}
        <div className="mt-6 text-center">
          <button onClick={() => setShowHistory(h => !h)}
            className="text-white opacity-40 hover:opacity-70 text-xs">
            {showHistory ? '▲ הסתר היסטוריה' : `📋 היסטוריה (${history.length})`}
          </button>
        </div>

        {showHistory && (
          <div className="mt-3 grid gap-2">
            {history.length === 0 ? (
              <p className="text-white opacity-40 text-xs text-center py-4">אין היסטוריה</p>
            ) : history.map(a => (
              <div key={a._id} className="bg-white bg-opacity-5 rounded-xl p-3">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-white opacity-70 text-sm">{a.serviceId?.name}</p>
                      <span className={`text-xs px-2 py-0.5 rounded ${STATUS_COLORS[a.status]} bg-opacity-60 text-white`}>
                        {STATUS_LABELS[a.status]}
                      </span>
                    </div>
                    <p className="text-white opacity-40 text-xs mt-0.5">
                      {a.workerId?.firstName} {a.workerId?.lastName} · {formatDate(a.date)}
                    </p>
                  </div>
                  <p className="text-white opacity-50 text-sm">{a.startTime}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── New Booking Modal ── */}
      {booking && (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-5 border-b border-white border-opacity-20">
              <h2 className="text-white font-bold text-lg">
                {bookSuccess ? '🎉 תור נקבע!' :
                 bookStep === 'service' ? '1. בחר שירות' :
                 bookStep === 'worker'  ? '2. בחר מטפל' :
                 bookStep === 'slot'    ? '3. בחר מועד' : '4. אישור'}
              </h2>
              <button onClick={closeBooking} className="text-white opacity-60 hover:opacity-100 text-xl">✕</button>
            </div>
            <div className="p-5">
              {bookSuccess ? (
                <div className="text-center py-6">
                  <p className="text-5xl mb-4">✅</p>
                  <p className="text-white text-xl font-bold mb-2">התור נקבע בהצלחה!</p>
                  <p className="text-white opacity-70 text-sm mb-6">
                    {selService?.name} עם {selWorker?.firstName} ב-{bookDate} בשעה {selSlot}
                  </p>
                  <button onClick={closeBooking} className="bg-blue-500 hover:bg-blue-600 text-white px-8 py-2.5 rounded-lg font-bold">סגור</button>
                </div>
              ) : bookStep === 'service' ? (
                <div className="grid gap-3">
                  {services.length === 0 && <p className="text-white opacity-60 text-center py-6">אין שירותים זמינים</p>}
                  {services.map(svc => (
                    <button key={svc._id} onClick={() => pickService(svc)}
                      className="w-full bg-white bg-opacity-10 hover:bg-opacity-20 rounded-xl p-4 text-right transition-all">
                      <p className="text-white font-bold">{svc.name}</p>
                      {svc.description && <p className="text-white opacity-60 text-sm mt-0.5">{svc.description}</p>}
                      <p className="text-white opacity-50 text-xs mt-1">₪{svc.basePrice} · {svc.baseDuration} דקות</p>
                    </button>
                  ))}
                </div>
              ) : bookStep === 'worker' ? (
                <div>
                  <button onClick={() => setBookStep('service')} className="text-white opacity-60 hover:opacity-100 text-sm mb-4">← חזור</button>
                  <p className="text-white opacity-60 text-sm mb-3">שירות: <span className="font-bold opacity-100">{selService?.name}</span></p>
                  <div className="grid gap-3">
                    {workers.length === 0 && <p className="text-white opacity-60 text-center py-6">אין מטפלים זמינים</p>}
                    {workers.map(w => (
                      <button key={w._id} onClick={() => pickWorker(w)}
                        className="w-full bg-white bg-opacity-10 hover:bg-opacity-20 rounded-xl p-4 text-right transition-all">
                        <p className="text-white font-bold">{w.firstName} {w.lastName}</p>
                        {w.yearsExperience > 0 && <p className="text-white opacity-50 text-xs">{w.yearsExperience} שנות ניסיון</p>}
                        <p className="text-white opacity-70 text-sm mt-1">₪{w.servicePrice} · {w.serviceDuration} דקות</p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : bookStep === 'slot' ? (
                <div>
                  <button onClick={() => setBookStep('worker')} className="text-white opacity-60 hover:opacity-100 text-sm mb-4">← חזור</button>
                  <p className="text-white opacity-60 text-sm mb-4">{selService?.name} עם {selWorker?.firstName}</p>
                  <div className="mb-4">
                    <label className="block text-white text-sm font-medium mb-1 opacity-90">תאריך</label>
                    <input type="date" dir="ltr" min={todayStr()} max={maxDateStr()} value={bookDate}
                      onChange={e => handleBookDateChange(e.target.value)}
                      className="w-full bg-white bg-opacity-20 text-white border border-white border-opacity-30 rounded-lg px-3 py-2.5 focus:outline-none text-sm" />
                  </div>
                  <div className="mb-4">
                    <label className="block text-white text-sm font-medium mb-2 opacity-90">שעה</label>
                    {bookLoading ? (
                      <p className="text-white opacity-60 text-sm text-center py-4">טוען...</p>
                    ) : slots.length === 0 ? (
                      <p className="text-white opacity-60 text-sm text-center py-4">אין שעות פנויות ביום זה</p>
                    ) : (
                      <div className="grid grid-cols-4 gap-2">
                        {slots.map(s => (
                          <button key={s} onClick={() => { setSelSlot(s); setBookStep('confirm'); setBookError(''); }}
                            className="py-2 rounded-lg text-sm font-medium bg-white bg-opacity-20 hover:bg-opacity-30 text-white">
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <button onClick={() => setBookStep('slot')} className="text-white opacity-60 hover:opacity-100 text-sm mb-4">← חזור</button>
                  <div className="bg-white bg-opacity-10 rounded-xl p-4 mb-4 grid gap-2">
                    {[
                      { label: 'שירות', value: selService?.name },
                      { label: 'מטפל',  value: `${selWorker?.firstName} ${selWorker?.lastName}` },
                      { label: 'תאריך', value: bookDate },
                      { label: 'שעה',   value: selSlot },
                      { label: 'מחיר',  value: `₪${selWorker?.servicePrice}` },
                    ].map(row => (
                      <div key={row.label} className="flex justify-between">
                        <span className="text-white opacity-60 text-sm">{row.label}</span>
                        <span className="text-white font-medium text-sm">{row.value}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mb-4">
                    <label className="block text-white text-sm font-medium mb-1 opacity-90">הערות (אופציונלי)</label>
                    <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)}
                      placeholder="הוסף הערה למטפל..."
                      className="w-full bg-white bg-opacity-20 text-white placeholder-white placeholder-opacity-40 border border-white border-opacity-30 rounded-lg px-3 py-2.5 focus:outline-none text-sm resize-none" />
                  </div>
                  {bookError && (
                    <div className="mb-4 bg-red-500 bg-opacity-30 border border-red-400 border-opacity-50 rounded-lg px-3 py-2">
                      <p className="text-white text-sm text-center">⚠️ {bookError}</p>
                    </div>
                  )}
                  <button onClick={confirmBook} disabled={bookLoading}
                    className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white font-bold py-3 rounded-lg transition-colors">
                    {bookLoading ? '...' : 'אשר וקבע תור'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Reschedule Modal ── */}
      {reschedAppt && (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-5 border-b border-white border-opacity-20">
              <h2 className="text-white font-bold text-lg">
                {reschedSuccess ? '🎉 מועד שונה!' :
                 reschedStep === 'worker' ? 'בחר מטפל' : 'בחר מועד חדש'}
              </h2>
              <button onClick={closeReschedule} className="text-white opacity-60 hover:opacity-100 text-xl">✕</button>
            </div>
            <div className="p-5">
              {reschedSuccess ? (
                <div className="text-center py-6">
                  <p className="text-5xl mb-4">✅</p>
                  <p className="text-white text-xl font-bold mb-2">המועד שונה בהצלחה!</p>
                  <p className="text-white opacity-70 text-sm mb-6">
                    {reschedAppt.serviceId?.name} ב-{reschedDate} בשעה {reschedSlot}
                  </p>
                  <button onClick={closeReschedule} className="bg-blue-500 hover:bg-blue-600 text-white px-8 py-2.5 rounded-lg font-bold">סגור</button>
                </div>
              ) : reschedStep === 'worker' ? (
                <div>
                  <p className="text-white opacity-60 text-sm mb-4">
                    שירות: <span className="font-bold opacity-100">{reschedAppt.serviceId?.name}</span>
                  </p>
                  {reschedLoading ? (
                    <p className="text-white opacity-60 text-center py-6">טוען...</p>
                  ) : (
                    <div className="grid gap-3">
                      {/* Keep current worker option */}
                      <button onClick={() => pickReschedWorker(null)}
                        className="w-full bg-white bg-opacity-20 hover:bg-opacity-30 rounded-xl p-4 text-right transition-all border border-white border-opacity-20">
                        <p className="text-white font-bold">
                          {reschedAppt.workerId?.firstName} {reschedAppt.workerId?.lastName}
                        </p>
                        <p className="text-white opacity-50 text-xs">המטפל הנוכחי — שמור אותו</p>
                      </button>
                      {/* Other workers */}
                      {reschedWorkers
                        .filter((w: any) => w._id !== reschedAppt.workerId?._id)
                        .map((w: any) => (
                          <button key={w._id} onClick={() => pickReschedWorker(w)}
                            className="w-full bg-white bg-opacity-10 hover:bg-opacity-20 rounded-xl p-4 text-right transition-all">
                            <p className="text-white font-bold">{w.firstName} {w.lastName}</p>
                            {w.yearsExperience > 0 && <p className="text-white opacity-50 text-xs">{w.yearsExperience} שנות ניסיון</p>}
                            <p className="text-white opacity-70 text-sm mt-1">₪{w.servicePrice} · {w.serviceDuration} דקות</p>
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <button onClick={() => setReschedStep('worker')} className="text-white opacity-60 hover:opacity-100 text-sm mb-4">← חזור</button>
                  <p className="text-white opacity-60 text-sm mb-4">
                    מטפל: <span className="font-bold opacity-100">
                      {reschedWorker ? `${reschedWorker.firstName} ${reschedWorker.lastName}` : `${reschedAppt.workerId?.firstName} ${reschedAppt.workerId?.lastName}`}
                    </span>
                  </p>
                  <div className="mb-4">
                    <label className="block text-white text-sm font-medium mb-1 opacity-90">תאריך</label>
                    <input type="date" dir="ltr" min={todayStr()} max={maxDateStr()} value={reschedDate}
                      onChange={e => handleReschedDateChange(e.target.value)}
                      className="w-full bg-white bg-opacity-20 text-white border border-white border-opacity-30 rounded-lg px-3 py-2.5 focus:outline-none text-sm" />
                  </div>
                  <div className="mb-4">
                    <label className="block text-white text-sm font-medium mb-2 opacity-90">שעה</label>
                    {reschedLoading ? (
                      <p className="text-white opacity-60 text-sm text-center py-4">טוען...</p>
                    ) : reschedSlots.length === 0 ? (
                      <p className="text-white opacity-60 text-sm text-center py-4">אין שעות פנויות ביום זה</p>
                    ) : (
                      <div className="grid grid-cols-4 gap-2">
                        {reschedSlots.map(s => (
                          <button key={s} onClick={() => setReschedSlot(s)}
                            className={`py-2 rounded-lg text-sm font-medium transition-all ${reschedSlot === s ? 'bg-blue-500 text-white' : 'bg-white bg-opacity-20 hover:bg-opacity-30 text-white'}`}>
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {reschedError && (
                    <div className="mb-4 bg-red-500 bg-opacity-30 border border-red-400 border-opacity-50 rounded-lg px-3 py-2">
                      <p className="text-white text-sm text-center">⚠️ {reschedError}</p>
                    </div>
                  )}
                  <button onClick={confirmReschedule} disabled={reschedLoading || !reschedSlot}
                    className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white font-bold py-3 rounded-lg transition-colors">
                    {reschedLoading ? '...' : 'אשר שינוי מועד'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
