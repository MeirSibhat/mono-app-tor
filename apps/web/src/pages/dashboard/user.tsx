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
const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('he-IL', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
}
function shortDate(dateStr: string) {
  const [, m, d] = dateStr.split('-');
  return `${d}/${m}`;
}
function weekLabel(days: any[]) {
  if (!days.length) return '';
  return `${shortDate(days[0].date)} — ${shortDate(days[days.length - 1].date)}`;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center px-4">
      <div className="bg-white bg-opacity-10 backdrop-blur-md border border-white border-opacity-20 rounded-lg w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-5">
          <h3 className="text-white font-bold text-lg">{title}</h3>
          <button onClick={onClose} className="text-white opacity-60 hover:opacity-100 text-2xl leading-none">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

const inputCls = "w-full bg-white bg-opacity-20 text-white placeholder-white placeholder-opacity-40 border border-white border-opacity-30 rounded-lg px-3 py-2 focus:outline-none focus:border-white";

export default function UserDashboard() {
  const router = useRouter();
  const [user, setUser]               = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [availDays, setAvailDays]     = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);
  const [tab, setTab]                 = useState<'appointments' | 'availability'>('appointments');
  const [filter, setFilter]           = useState<'all' | 'upcoming' | 'completed'>('upcoming');

  // Reschedule modal
  const [rescheduleAppt, setRescheduleAppt] = useState<any>(null);
  const [rForm, setRForm]   = useState({ date: '', startTime: '' });
  const [rSlots, setRSlots] = useState<string[]>([]);
  const [rSlotsLoading, setRSlotsLoading] = useState(false);
  const [rSlotsMsg, setRSlotsMsg]         = useState('');

  // Edit day modal
  const [editDay, setEditDay]   = useState<any>(null);
  const [dayForm, setDayForm]   = useState({ isAvailable: true, startTime: '09:00', endTime: '18:00' });

  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('token')}`,
  });

  const loadAvailability = async () => {
    const res  = await fetch(`${API}/api/worker/availability?weeks=3`, { headers: authHeaders() });
    const data = await res.json();
    setAvailDays(Array.isArray(data.days) ? data.days : []);
  };

  useEffect(() => {
    const stored = localStorage.getItem('user');
    const token  = localStorage.getItem('token');
    if (!stored || !token) { router.push('/login'); return; }
    const u = JSON.parse(stored);
    if (u.role !== 'user') { router.push('/login'); return; }
    setUser(u);

    const h = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${API}/api/appointments/worker`, { headers: h }).then(r => r.json()),
      fetch(`${API}/api/worker/availability?weeks=3`, { headers: h }).then(r => r.json()),
    ]).then(([appts, avail]) => {
      setAppointments(Array.isArray(appts) ? appts : []);
      setAvailDays(Array.isArray(avail.days) ? avail.days : []);
    }).finally(() => setLoading(false));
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

  // ── Reschedule ─────────────────────────────────────────────────────────────
  const openReschedule = (appt: any) => {
    setRescheduleAppt(appt);
    setRForm({ date: '', startTime: '' });
    setRSlots([]);
    setRSlotsMsg('');
    setError('');
  };

  const fetchRescheduleSlots = async (appt: any, date: string) => {
    if (!date) return;
    setRSlotsLoading(true); setRSlotsMsg(''); setRSlots([]);
    try {
      const wId = (appt.workerId?._id ?? appt.workerId)?.toString();
      const sId = (appt.serviceId?._id ?? appt.serviceId)?.toString();
      const url = `${API}/api/appointments/available-slots?workerId=${wId}&serviceId=${sId}&date=${date}&excludeId=${appt._id}`;
      const res  = await fetch(url, { headers: authHeaders() });
      const data = await res.json();
      if (data.message) { setRSlotsMsg(data.message); return; }
      if (!data.slots?.length) { setRSlotsMsg('אין שעות פנויות ביום זה'); return; }
      setRSlots(data.slots);
    } catch { setRSlotsMsg('שגיאה בטעינת שעות'); }
    finally  { setRSlotsLoading(false); }
  };

  const handleReschedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!rForm.startTime) { setError('בחר שעה פנויה'); return; }
    setSaving(true); setError('');
    try {
      const res  = await fetch(`${API}/api/appointments/${rescheduleAppt._id}/reschedule`, {
        method: 'PATCH', headers: authHeaders(),
        body: JSON.stringify({ date: rForm.date, startTime: rForm.startTime }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setAppointments(prev => prev.map(a =>
        a._id === rescheduleAppt._id
          ? { ...a, date: data.date, startTime: data.startTime, endTime: data.endTime }
          : a
      ));
      setRescheduleAppt(null);
    } finally { setSaving(false); }
  };

  // ── Edit Day ───────────────────────────────────────────────────────────────
  const openEditDay = (day: any) => {
    setEditDay(day);
    if (day.custom) {
      setDayForm({
        isAvailable: day.custom.isAvailable,
        startTime: day.custom.startTime || '09:00',
        endTime:   day.custom.endTime   || '18:00',
      });
    } else {
      setDayForm({
        isAvailable: true,
        startTime: day.businessDefault?.open  || '09:00',
        endTime:   day.businessDefault?.close || '18:00',
      });
    }
    setError('');
  };

  const handleSaveDay = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      const res  = await fetch(`${API}/api/worker/availability/${editDay.date}`, {
        method: 'PUT', headers: authHeaders(), body: JSON.stringify(dayForm),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      await loadAvailability();
      setEditDay(null);
    } finally { setSaving(false); }
  };

  const handleResetDay = async () => {
    setSaving(true); setError('');
    try {
      await fetch(`${API}/api/worker/availability/${editDay.date}`, {
        method: 'DELETE', headers: authHeaders(),
      });
      await loadAvailability();
      setEditDay(null);
    } finally { setSaving(false); }
  };

  // ── Derived ────────────────────────────────────────────────────────────────
  const filtered = appointments.filter(a => {
    if (filter === 'upcoming')  return a.status === 'pending' || a.status === 'confirmed';
    if (filter === 'completed') return a.status === 'completed' || a.status === 'cancelled';
    return true;
  });

  const today = new Date();
  const todayAppts = appointments.filter(a => {
    const d = new Date(a.date);
    return d.toDateString() === today.toDateString() &&
      (a.status === 'confirmed' || a.status === 'pending');
  });

  const week1 = availDays.slice(0, 7);
  const week2 = availDays.slice(7, 14);
  const week3 = availDays.slice(14, 21);
  const week3Pending = week3.filter(d => d.businessDefault?.isOpen && !d.custom).length;

  // ── Day card ───────────────────────────────────────────────────────────────
  function DayCard({ day }: { day: any }) {
    const isClosed  = !day.businessDefault?.isOpen && !day.custom;
    const isDayOff  = day.custom && !day.custom.isAvailable;
    const isCustom  = day.custom && day.custom.isAvailable;

    let cardCls = 'rounded-lg p-3 transition-all ';
    let hoursText = '';

    if (isClosed) {
      cardCls += 'bg-black bg-opacity-20 opacity-40 cursor-not-allowed';
      hoursText = 'עסק סגור';
    } else if (isDayOff) {
      cardCls += 'bg-red-500 bg-opacity-30 border border-red-400 border-opacity-50 cursor-pointer hover:bg-opacity-40';
      hoursText = 'יום חופש';
    } else if (isCustom) {
      cardCls += 'bg-green-500 bg-opacity-25 border border-green-400 border-opacity-50 cursor-pointer hover:bg-opacity-35';
      hoursText = `${day.custom.startTime}–${day.custom.endTime}`;
    } else {
      cardCls += 'bg-white bg-opacity-10 border border-white border-opacity-20 cursor-pointer hover:bg-opacity-20';
      hoursText = `${day.businessDefault.open}–${day.businessDefault.close}`;
    }

    return (
      <div className={cardCls} onClick={() => !isClosed && openEditDay(day)}>
        <p className="text-white text-xs font-semibold opacity-70">{DAY_NAMES[day.dayOfWeek]}</p>
        <p className="text-white text-sm font-bold mt-0.5">{shortDate(day.date)}</p>
        <p className={`text-xs mt-1.5 ${isDayOff ? 'text-red-200' : isCustom ? 'text-green-200' : 'text-white opacity-60'}`}>
          {hoursText}
        </p>
        {!day.custom && !isClosed && (
          <p className="text-white text-xs opacity-35 mt-0.5">ברירת מחדל</p>
        )}
        {isCustom && (
          <p className="text-white text-xs opacity-40 mt-0.5">מותאם</p>
        )}
      </div>
    );
  }

  function WeekSection({ title, days }: { title: string; days: any[] }) {
    return (
      <div className="mb-6">
        <h4 className="text-white font-semibold mb-2 text-sm opacity-80">{title}</h4>
        <div className="grid grid-cols-7 gap-1.5">
          {days.map(d => <DayCard key={d.date} day={d} />)}
        </div>
      </div>
    );
  }

  if (loading) return (
    <main className="min-h-screen bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
      <p className="text-white text-2xl">טוען...</p>
    </main>
  );

  const maxBookDate = (() => { const d = new Date(); d.setDate(d.getDate() + 14); return d.toISOString().split('T')[0]; })();

  return (
    <main className="min-h-screen bg-gradient-to-r from-blue-500 to-purple-600" dir="rtl">
      {/* Navbar */}
      <nav className="bg-black bg-opacity-50 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-white text-2xl font-bold">✂️ אזור עובד</h1>
          <div className="flex items-center gap-4">
            <span className="text-white text-sm opacity-75">{user?.firstName} {user?.lastName}</span>
            <button onClick={logout} className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded text-sm">התנתק</button>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {(['appointments', 'availability'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-white text-sm font-medium transition-all ${tab === t ? 'bg-white bg-opacity-30' : 'bg-white bg-opacity-10 hover:bg-opacity-20'}`}>
              {t === 'appointments' ? '📅 התורים שלי' : '🗓 הזמינות שלי'}
            </button>
          ))}
        </div>

        {/* ── APPOINTMENTS TAB ── */}
        {tab === 'appointments' && (
          <>
            {/* Today highlight */}
            {todayAppts.length > 0 && (
              <div className="bg-yellow-500 bg-opacity-30 backdrop-blur-md border border-yellow-400 border-opacity-40 rounded-lg p-4 mb-5">
                <h3 className="text-white font-bold mb-2">📅 תורים היום ({todayAppts.length})</h3>
                <div className="grid gap-2">
                  {todayAppts.map(a => (
                    <div key={a._id} className="bg-white bg-opacity-10 rounded p-3 flex justify-between items-center">
                      <span className="text-white font-medium">{a.startTime} — {a.customerId?.firstName} {a.customerId?.lastName}</span>
                      <span className="text-white text-sm">{a.serviceId?.name} | ₪{a.totalPrice}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 mb-5">
              <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-4 text-center">
                <p className="text-white text-2xl font-bold">{appointments.filter(a => a.status === 'pending' || a.status === 'confirmed').length}</p>
                <p className="text-white text-sm opacity-75">עתידיים</p>
              </div>
              <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-4 text-center">
                <p className="text-white text-2xl font-bold">{appointments.filter(a => a.status === 'completed').length}</p>
                <p className="text-white text-sm opacity-75">הושלמו</p>
              </div>
              <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-4 text-center">
                <p className="text-white text-2xl font-bold">₪{appointments.filter(a => a.status === 'completed').reduce((s, a) => s + a.totalPrice, 0)}</p>
                <p className="text-white text-sm opacity-75">הכנסות</p>
              </div>
            </div>

            {/* Filter */}
            <div className="flex gap-2 mb-4">
              {(['upcoming', 'completed', 'all'] as const).map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-lg text-white text-sm font-medium transition-all ${filter === f ? 'bg-white bg-opacity-30' : 'bg-white bg-opacity-10 hover:bg-opacity-20'}`}>
                  {f === 'upcoming' ? '📅 עתידיים' : f === 'completed' ? '🏁 היסטוריה' : '🗂 הכל'}
                </button>
              ))}
            </div>

            {/* List */}
            <div className="grid gap-3">
              {filtered.length === 0 ? (
                <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-8 text-center">
                  <p className="text-white opacity-60">אין תורים להצגה</p>
                </div>
              ) : filtered.map(a => (
                <div key={a._id} className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-white font-bold text-lg">{a.customerId?.firstName} {a.customerId?.lastName}</p>
                        <span className={`text-xs px-2 py-0.5 rounded ${STATUS_COLORS[a.status]} bg-opacity-80 text-white`}>
                          {STATUS_LABELS[a.status]}
                        </span>
                      </div>
                      <p className="text-white opacity-75 text-sm">✂️ {a.serviceId?.name}</p>
                      <p className="text-white opacity-60 text-xs mt-1">📞 {a.customerId?.phone || '—'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-white font-bold text-lg">₪{a.totalPrice}</p>
                      <p className="text-white opacity-75 text-sm">{a.startTime}–{a.endTime}</p>
                      <p className="text-white opacity-60 text-xs">{formatDate(a.date)}</p>
                      <div className="flex gap-1.5 mt-2 justify-end flex-wrap">
                        {a.status === 'pending' && (
                          <button onClick={() => updateStatus(a._id, 'confirmed')}
                            className="bg-green-500 hover:bg-green-600 text-white text-xs px-3 py-1 rounded-lg">
                            ✅ אשר
                          </button>
                        )}
                        {(a.status === 'pending' || a.status === 'confirmed') && (
                          <button onClick={() => openReschedule(a)}
                            className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white text-xs px-3 py-1 rounded-lg">
                            📅 דחה מועד
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ── AVAILABILITY TAB ── */}
        {tab === 'availability' && (
          <>
            {/* Week 3 warning */}
            {week3Pending > 0 && (
              <div className="bg-yellow-500 bg-opacity-25 border border-yellow-400 border-opacity-40 rounded-lg p-4 mb-5">
                <p className="text-yellow-100 font-bold">⚠️ טרם הוגדרו שעות לשבוע 3</p>
                <p className="text-yellow-200 text-sm mt-1">
                  {week3Pending} ימים בשבוע {weekLabel(week3)} עדיין על ברירת המחדל של העסק.
                  מומלץ לעדכן לפני סוף השבוע הנוכחי.
                </p>
              </div>
            )}

            {/* Legend */}
            <div className="flex gap-4 mb-5 flex-wrap text-xs">
              {[
                { cls: 'bg-green-500 bg-opacity-50', label: 'שעות מותאמות' },
                { cls: 'bg-white bg-opacity-20', label: 'ברירת מחדל' },
                { cls: 'bg-red-500 bg-opacity-50', label: 'יום חופש' },
                { cls: 'bg-black bg-opacity-30', label: 'עסק סגור' },
              ].map(l => (
                <div key={l.label} className="flex items-center gap-1.5">
                  <div className={`w-3 h-3 rounded ${l.cls}`} />
                  <span className="text-white opacity-70">{l.label}</span>
                </div>
              ))}
            </div>

            <WeekSection title={`שבוע 1 — ${weekLabel(week1)}`} days={week1} />
            <WeekSection title={`שבוע 2 — ${weekLabel(week2)}`} days={week2} />
            <WeekSection title={`שבוע 3 — ${weekLabel(week3)}${week3Pending > 0 ? ' ⚠️' : ''}`} days={week3} />
          </>
        )}
      </div>

      {/* ── MODAL: Reschedule ── */}
      {rescheduleAppt && (
        <Modal title="📅 דחיית מועד תור" onClose={() => setRescheduleAppt(null)}>
          <div className="bg-white bg-opacity-10 rounded-lg p-3 mb-4 text-sm text-white">
            <p className="font-medium">👤 {rescheduleAppt.customerId?.firstName} {rescheduleAppt.customerId?.lastName}</p>
            <p className="opacity-70 mt-0.5">✂️ {rescheduleAppt.serviceId?.name}</p>
            <p className="opacity-50 text-xs mt-0.5">כרגע: {formatDate(rescheduleAppt.date)} | {rescheduleAppt.startTime}–{rescheduleAppt.endTime}</p>
          </div>

          <form onSubmit={handleReschedule}>
            <div className="mb-4">
              <label className="block text-white text-sm font-medium mb-1 opacity-90">תאריך חדש *</label>
              <input
                type="date" className={inputCls} dir="ltr"
                value={rForm.date}
                min={new Date().toISOString().split('T')[0]}
                max={maxBookDate}
                onChange={e => {
                  const d = e.target.value;
                  setRForm(f => ({ ...f, date: d, startTime: '' }));
                  fetchRescheduleSlots(rescheduleAppt, d);
                }}
                required
              />
            </div>

            <div className="mb-4">
              <label className="block text-white text-sm font-medium mb-2 opacity-90">שעות פנויות</label>
              {rSlotsLoading && <p className="text-white opacity-60 text-sm py-2 text-center">טוען...</p>}
              {!rSlotsLoading && rSlotsMsg && (
                <div className="bg-yellow-500 bg-opacity-20 border border-yellow-400 border-opacity-30 rounded-lg px-3 py-2 text-yellow-200 text-sm text-center">⚠️ {rSlotsMsg}</div>
              )}
              {!rSlotsLoading && rSlots.length > 0 && (
                <div className="max-h-40 overflow-y-auto rounded-lg border border-white border-opacity-20">
                  <div className="grid grid-cols-4 gap-1.5 p-2">
                    {rSlots.map(slot => (
                      <button key={slot} type="button"
                        onClick={() => setRForm(f => ({ ...f, startTime: slot }))}
                        className={`py-2 rounded-lg text-sm font-medium transition-all ${rForm.startTime === slot ? 'bg-blue-500 text-white scale-105' : 'bg-white bg-opacity-10 text-white hover:bg-opacity-25'}`}>
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {rForm.startTime && (
                <p className="text-white text-xs mt-2 opacity-75 text-center">✅ נבחר: <strong>{rForm.startTime}</strong></p>
              )}
            </div>

            {error && <p className="text-red-300 text-sm mb-3">⚠️ {error}</p>}
            <div className="flex gap-3">
              <button type="submit" disabled={saving || !rForm.startTime}
                className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-40 text-white py-2 rounded-lg font-medium">
                {saving ? '...' : 'שמור דחייה'}
              </button>
              <button type="button" onClick={() => setRescheduleAppt(null)}
                className="flex-1 bg-white bg-opacity-10 hover:bg-opacity-20 text-white py-2 rounded-lg">
                ביטול
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── MODAL: Edit Day ── */}
      {editDay && (
        <Modal
          title={`🗓 ${DAY_NAMES[editDay.dayOfWeek]} ${shortDate(editDay.date)}`}
          onClose={() => setEditDay(null)}
        >
          <form onSubmit={handleSaveDay}>
            {/* Day off toggle */}
            <div className="flex items-center justify-between bg-white bg-opacity-10 rounded-lg p-3 mb-4">
              <span className="text-white text-sm">יום חופש (לא עובד)</span>
              <button
                type="button"
                onClick={() => setDayForm(f => ({ ...f, isAvailable: !f.isAvailable }))}
                className={`w-12 h-6 rounded-full transition-colors relative ${dayForm.isAvailable ? 'bg-gray-500' : 'bg-red-500'}`}
              >
                <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all ${dayForm.isAvailable ? 'right-0.5' : 'left-0.5'}`} />
              </button>
            </div>

            {dayForm.isAvailable && (
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-white text-sm font-medium mb-1 opacity-90">שעת התחלה</label>
                  <input type="time" className={inputCls} dir="ltr" value={dayForm.startTime}
                    onChange={e => setDayForm(f => ({ ...f, startTime: e.target.value }))} required />
                </div>
                <div>
                  <label className="block text-white text-sm font-medium mb-1 opacity-90">שעת סיום</label>
                  <input type="time" className={inputCls} dir="ltr" value={dayForm.endTime}
                    onChange={e => setDayForm(f => ({ ...f, endTime: e.target.value }))} required />
                </div>
              </div>
            )}

            {editDay.businessDefault?.isOpen && (
              <p className="text-white text-xs opacity-50 mb-4">
                ברירת מחדל של העסק: {editDay.businessDefault.open}–{editDay.businessDefault.close}
              </p>
            )}

            {error && <p className="text-red-300 text-sm mb-3">⚠️ {error}</p>}

            <div className="flex gap-2">
              <button type="submit" disabled={saving}
                className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white py-2 rounded-lg font-medium text-sm">
                {saving ? '...' : 'שמור'}
              </button>
              {editDay.custom && (
                <button type="button" onClick={handleResetDay} disabled={saving}
                  className="flex-1 bg-white bg-opacity-10 hover:bg-opacity-20 text-white py-2 rounded-lg text-sm">
                  ← ברירת מחדל
                </button>
              )}
              <button type="button" onClick={() => setEditDay(null)}
                className="flex-1 bg-white bg-opacity-10 hover:bg-opacity-20 text-white py-2 rounded-lg text-sm">
                ביטול
              </button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}
