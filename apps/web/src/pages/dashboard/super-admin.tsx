'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/router';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const CATEGORIES = ['מספרה', 'ביסטרו', 'קוסמטיקה', 'ספא', 'רפואה', 'אחר'];

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center px-4">
      <div className="bg-white bg-opacity-10 backdrop-blur-md border border-white border-opacity-20 rounded-lg w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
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
    <div className="mb-3">
      <label className="block text-white text-sm font-medium mb-1 opacity-90">{label}</label>
      {children}
    </div>
  );
}

const inputCls = "w-full bg-white bg-opacity-20 text-white placeholder-white placeholder-opacity-40 border border-white border-opacity-30 rounded-lg px-3 py-2 focus:outline-none focus:border-white text-sm";
const selectCls = inputCls + " [&>option]:text-black";

const EMPTY_FORM = {
  name: '', description: '', category: 'מספרה',
  slug: '', street: '', city: '', country: 'ישראל', phone: '',
  adminEmail: '', adminPassword: 'Admin@1234', adminFirstName: '', adminLastName: '',
};

export default function SuperAdminDashboard() {
  const router = useRouter();
  const [user, setUser]               = useState<any>(null);
  const [businesses, setBusinesses]   = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);

  const [showCreate, setShowCreate]   = useState(false);
  const [editBiz, setEditBiz]         = useState<any>(null);
  const [form, setForm]               = useState({ ...EMPTY_FORM });
  const [saving, setSaving]           = useState(false);
  const [error, setError]             = useState('');

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('token')}`,
  });

  const fetchAll = async () => {
    const res  = await fetch(`${API}/api/businesses/all`, { headers: authHeaders() });
    const data = await res.json();
    setBusinesses(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    const stored = localStorage.getItem('user');
    const token  = localStorage.getItem('token');
    if (!stored || !token) { router.push('/login'); return; }
    const u = JSON.parse(stored);
    if (u.role !== 'super-admin') { router.push('/login'); return; }
    setUser(u);
    fetchAll().finally(() => setLoading(false));
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/login');
  };

  // ── Create ────────────────────────────────────────────────────────────────
  const openCreate = () => {
    setForm({ ...EMPTY_FORM });
    setError('');
    setShowCreate(true);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      const res  = await fetch(`${API}/api/businesses`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          name: form.name, description: form.description, category: form.category,
          slug: form.slug || undefined,
          address: { street: form.street, city: form.city, country: form.country },
          phone: form.phone,
          adminEmail: form.adminEmail, adminPassword: form.adminPassword,
          adminFirstName: form.adminFirstName, adminLastName: form.adminLastName,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setBusinesses(prev => [data, ...prev]);
      setShowCreate(false);
    } finally { setSaving(false); }
  };

  // ── Edit ──────────────────────────────────────────────────────────────────
  const openEdit = (b: any) => {
    setForm({
      name: b.name || '', description: b.description || '',
      category: b.category || 'מספרה',
      slug: b.slug || '',
      street: b.address?.street || '', city: b.address?.city || '', country: b.address?.country || 'ישראל',
      phone: b.phone || '',
      adminEmail: '', adminPassword: '', adminFirstName: '', adminLastName: '',
    });
    setError('');
    setEditBiz(b);
  };

  const handleEdit = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      const res  = await fetch(`${API}/api/businesses/${editBiz._id}`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({
          name: form.name, description: form.description, category: form.category,
          slug: form.slug || undefined,
          address: { street: form.street, city: form.city, country: form.country },
          phone: form.phone,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setBusinesses(prev => prev.map(b => b._id === editBiz._id ? data : b));
      setEditBiz(null);
    } finally { setSaving(false); }
  };

  const toggleActive = async (b: any) => {
    const res  = await fetch(`${API}/api/businesses/${b._id}`, {
      method: 'PUT', headers: authHeaders(),
      body: JSON.stringify({ isActive: !b.isActive }),
    });
    const data = await res.json();
    if (res.ok) setBusinesses(prev => prev.map(x => x._id === b._id ? data : x));
  };

  if (loading) return (
    <main className="min-h-screen bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
      <p className="text-white text-2xl">טוען...</p>
    </main>
  );

  const bizForm = (isCreate: boolean) => (
    <>
      {/* Business details */}
      <p className="text-white text-xs font-bold uppercase opacity-50 mb-2 tracking-wider">פרטי העסק</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="שם העסק *">
          <input className={inputCls} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="מספרה שלי" />
        </Field>
        <Field label="קטגוריה *">
          <select className={selectCls} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
      </div>
      <Field label="תיאור">
        <input className={inputCls} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="תיאור קצר של העסק" />
      </Field>
      <Field label="קוד עסק (slug) — לקישור הלקוחות">
        <input className={inputCls} dir="ltr" value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))} placeholder="my-business" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="עיר *">
          <input className={inputCls} value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} required placeholder="תל אביב" />
        </Field>
        <Field label="טלפון *">
          <input className={inputCls} value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} required placeholder="03-1234567" />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="רחוב">
          <input className={inputCls} value={form.street} onChange={e => setForm(f => ({ ...f, street: e.target.value }))} placeholder="דיזנגוף 50" />
        </Field>
        <Field label="מדינה">
          <input className={inputCls} value={form.country} onChange={e => setForm(f => ({ ...f, country: e.target.value }))} />
        </Field>
      </div>

      {/* Admin section — only when creating */}
      {isCreate && (
        <>
          <div className="border-t border-white border-opacity-20 my-4" />
          <p className="text-white text-xs font-bold uppercase opacity-50 mb-2 tracking-wider">בעל העסק (אדמין)</p>
          <p className="text-white text-xs opacity-40 mb-3">אם האימייל כבר קיים במערכת כ-admin — ישויך לעסק. אחרת ייצור משתמש חדש.</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="שם פרטי">
              <input className={inputCls} value={form.adminFirstName} onChange={e => setForm(f => ({ ...f, adminFirstName: e.target.value }))} placeholder="ישראל" />
            </Field>
            <Field label="שם משפחה">
              <input className={inputCls} value={form.adminLastName} onChange={e => setForm(f => ({ ...f, adminLastName: e.target.value }))} placeholder="ישראלי" />
            </Field>
          </div>
          <Field label="אימייל אדמין *">
            <input type="email" className={inputCls} dir="ltr" value={form.adminEmail} onChange={e => setForm(f => ({ ...f, adminEmail: e.target.value }))} required placeholder="owner@business.com" />
          </Field>
          <Field label="סיסמה ראשונית">
            <input className={inputCls} dir="ltr" value={form.adminPassword} onChange={e => setForm(f => ({ ...f, adminPassword: e.target.value }))} placeholder="Admin@1234" />
          </Field>
        </>
      )}
    </>
  );

  return (
    <main className="min-h-screen bg-gradient-to-r from-blue-500 to-purple-600" dir="rtl">
      {/* Navbar */}
      <nav className="bg-black bg-opacity-50 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-white text-2xl font-bold">👑 Super Admin</h1>
          <div className="flex items-center gap-4">
            <span className="text-white text-sm opacity-75">{user?.email}</span>
            <button onClick={logout} className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded text-sm">התנתק</button>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-white text-3xl font-bold mb-1">ניהול מערכת</h2>
            <p className="text-white opacity-75">גישה מלאה לכל העסקים</p>
          </div>
          <button onClick={openCreate}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white px-5 py-2.5 rounded-lg font-medium text-sm flex items-center gap-2 transition-all">
            + הקם עסק חדש
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { icon: '🏢', label: 'עסקים פעילים',  value: businesses.filter(b => b.isActive).length },
            { icon: '📊', label: 'סה״כ עסקים',    value: businesses.length },
            { icon: '🔴', label: 'לא פעילים',     value: businesses.filter(b => !b.isActive).length },
            { icon: '🔐', label: 'הרשאות',         value: 'מלאות' },
          ].map(s => (
            <div key={s.label} className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-5">
              <p className="text-2xl mb-1">{s.icon}</p>
              <p className="text-white text-2xl font-bold">{s.value}</p>
              <p className="text-white text-sm opacity-70">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Business list */}
        <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-6">
          <h3 className="text-white text-xl font-bold mb-4">🏢 כל העסקים</h3>
          {businesses.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-white opacity-50 text-lg mb-4">אין עסקים רשומים</p>
              <button onClick={openCreate} className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white px-6 py-2 rounded-lg text-sm">
                הקם עסק ראשון
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {businesses.map(b => (
                <div key={b._id} className={`rounded-lg p-4 border ${b.isActive ? 'bg-white bg-opacity-10 border-white border-opacity-10' : 'bg-black bg-opacity-20 border-red-400 border-opacity-20 opacity-60'}`}>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="text-white font-bold text-lg">{b.name}</h4>
                      <span className="text-xs text-white opacity-50">{b.category}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleActive(b)}
                        className={`text-xs px-2 py-1 rounded ${b.isActive ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'} text-white`}
                        title={b.isActive ? 'השבת עסק' : 'הפעל עסק'}
                      >
                        {b.isActive ? 'פעיל' : 'מושבת'}
                      </button>
                      <button onClick={() => openEdit(b)}
                        className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white text-xs px-2 py-1 rounded">
                        ✏️ ערוך
                      </button>
                    </div>
                  </div>
                  <p className="text-white opacity-70 text-sm mb-2">{b.description}</p>
                  <div className="text-white text-xs opacity-60 space-y-0.5">
                    <p>📍 {[b.address?.street, b.address?.city].filter(Boolean).join(', ') || '—'}</p>
                    <p>📞 {b.phone || '—'}</p>
                    <p>👤 {b.adminId?.firstName} {b.adminId?.lastName} — {b.adminId?.email || '—'}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── MODAL: Create Business ── */}
      {showCreate && (
        <Modal title="🏢 הקמת עסק חדש" onClose={() => setShowCreate(false)}>
          <form onSubmit={handleCreate}>
            {bizForm(true)}
            {error && <p className="text-red-300 text-sm mb-3 mt-2">⚠️ {error}</p>}
            <div className="flex gap-3 mt-4">
              <button type="submit" disabled={saving}
                className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white py-2 rounded-lg font-medium">
                {saving ? '...' : 'הקם עסק'}
              </button>
              <button type="button" onClick={() => setShowCreate(false)}
                className="flex-1 bg-white bg-opacity-10 hover:bg-opacity-20 text-white py-2 rounded-lg">
                ביטול
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── MODAL: Edit Business ── */}
      {editBiz && (
        <Modal title={`✏️ עריכת עסק — ${editBiz.name}`} onClose={() => setEditBiz(null)}>
          <form onSubmit={handleEdit}>
            {bizForm(false)}
            {error && <p className="text-red-300 text-sm mb-3 mt-2">⚠️ {error}</p>}
            <div className="flex gap-3 mt-4">
              <button type="submit" disabled={saving}
                className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white py-2 rounded-lg font-medium">
                {saving ? '...' : 'שמור שינויים'}
              </button>
              <button type="button" onClick={() => setEditBiz(null)}
                className="flex-1 bg-white bg-opacity-10 hover:bg-opacity-20 text-white py-2 rounded-lg">
                ביטול
              </button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}
