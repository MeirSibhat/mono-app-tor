'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/router';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const inputCls = "w-full bg-white bg-opacity-20 text-white placeholder-white placeholder-opacity-40 border border-white border-opacity-30 rounded-lg px-3 py-2.5 focus:outline-none focus:border-white text-sm";

export default function BookPage() {
  const router = useRouter();
  const { slug } = router.query as { slug?: string };

  const [business, setBusiness] = useState<any>(null);
  const [notFound, setNotFound]  = useState(false);
  const [tab, setTab]            = useState<'login' | 'register'>('login');

  // Login form
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  // Register form
  const [regForm, setRegForm] = useState({ firstName: '', lastName: '', email: '', password: '' });

  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  useEffect(() => {
    if (!slug) return;
    fetch(`${API}/api/businesses/by-slug/${slug}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) { setNotFound(true); return; }
        setBusiness(data);
      })
      .catch(() => setNotFound(true));
  }, [slug]);

  const saveAndRedirect = (data: any) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    router.push('/dashboard/customer');
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const res  = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      if (data.user.role !== 'customer') {
        setError('משתמש זה אינו לקוח. עובדים ומנהלים מתחברים דרך עמוד הלוגין.');
        return;
      }
      saveAndRedirect(data);
    } catch { setError('לא ניתן להתחבר לשרת'); }
    finally { setLoading(false); }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const res  = await fetch(`${API}/api/auth/customer-register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...regForm, businessSlug: slug }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      saveAndRedirect(data);
    } catch { setError('לא ניתן להתחבר לשרת'); }
    finally { setLoading(false); }
  };

  if (!slug || (!business && !notFound)) return (
    <main className="min-h-screen bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
      <p className="text-white text-xl">טוען...</p>
    </main>
  );

  if (notFound) return (
    <main className="min-h-screen bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center" dir="rtl">
      <div className="text-center">
        <p className="text-white text-4xl mb-3">🔍</p>
        <p className="text-white text-2xl font-bold mb-2">עסק לא נמצא</p>
        <p className="text-white opacity-70">הקישור שגוי או שהעסק אינו פעיל</p>
      </div>
    </main>
  );

  const CATEGORY_ICONS: Record<string, string> = {
    'מספרה': '✂️', 'ביסטרו': '🍽️', 'קוסמטיקה': '💄', 'ספא': '🧖', 'רפואה': '🏥', 'אחר': '🏢',
  };
  const icon = CATEGORY_ICONS[business.category] || '🏢';

  return (
    <main className="min-h-screen bg-gradient-to-r from-blue-500 to-purple-600" dir="rtl">
      <div className="max-w-sm mx-auto px-4 py-12">

        {/* Business header */}
        <div className="text-center mb-8">
          <p className="text-6xl mb-3">{icon}</p>
          <h1 className="text-white text-3xl font-bold">{business.name}</h1>
          {business.description && (
            <p className="text-white opacity-70 text-sm mt-2">{business.description}</p>
          )}
          <div className="flex justify-center gap-4 mt-2 text-white text-xs opacity-50">
            {business.address?.city && <span>📍 {business.address.city}</span>}
            {business.phone && <span>📞 {business.phone}</span>}
          </div>
        </div>

        {/* Card */}
        <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-xl overflow-hidden">

          {/* Tabs */}
          <div className="grid grid-cols-2 border-b border-white border-opacity-20">
            {(['login', 'register'] as const).map(t => (
              <button key={t} onClick={() => { setTab(t); setError(''); }}
                className={`py-3 text-sm font-medium transition-all ${tab === t ? 'bg-white bg-opacity-20 text-white' : 'text-white opacity-50 hover:opacity-80'}`}>
                {t === 'login' ? '🔑 התחבר' : '✨ הרשמה'}
              </button>
            ))}
          </div>

          <div className="p-6">
            {error && (
              <div className="mb-4 bg-red-500 bg-opacity-30 border border-red-400 border-opacity-50 rounded-lg px-3 py-2">
                <p className="text-white text-sm text-center">⚠️ {error}</p>
              </div>
            )}

            {tab === 'login' ? (
              <form onSubmit={handleLogin}>
                <div className="mb-3">
                  <label className="block text-white text-sm font-medium mb-1 opacity-90">אימייל</label>
                  <input type="email" className={inputCls} dir="ltr"
                    value={loginForm.email} onChange={e => setLoginForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="your@email.com" required />
                </div>
                <div className="mb-5">
                  <label className="block text-white text-sm font-medium mb-1 opacity-90">סיסמה</label>
                  <input type="password" className={inputCls} dir="ltr"
                    value={loginForm.password} onChange={e => setLoginForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="••••••••" required />
                </div>
                <button type="submit" disabled={loading}
                  className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white font-bold py-2.5 rounded-lg transition-colors">
                  {loading ? '...' : 'התחבר'}
                </button>
                <p className="text-white text-xs opacity-50 text-center mt-4">
                  עוד לא רשום?{' '}
                  <button type="button" onClick={() => setTab('register')} className="underline opacity-80 hover:opacity-100">
                    הרשמה
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleRegister}>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div>
                    <label className="block text-white text-sm font-medium mb-1 opacity-90">שם פרטי</label>
                    <input className={inputCls}
                      value={regForm.firstName} onChange={e => setRegForm(f => ({ ...f, firstName: e.target.value }))}
                      placeholder="ישראל" required />
                  </div>
                  <div>
                    <label className="block text-white text-sm font-medium mb-1 opacity-90">שם משפחה</label>
                    <input className={inputCls}
                      value={regForm.lastName} onChange={e => setRegForm(f => ({ ...f, lastName: e.target.value }))}
                      placeholder="ישראלי" required />
                  </div>
                </div>
                <div className="mb-3">
                  <label className="block text-white text-sm font-medium mb-1 opacity-90">אימייל</label>
                  <input type="email" className={inputCls} dir="ltr"
                    value={regForm.email} onChange={e => setRegForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="your@email.com" required />
                </div>
                <div className="mb-5">
                  <label className="block text-white text-sm font-medium mb-1 opacity-90">סיסמה</label>
                  <input type="password" className={inputCls} dir="ltr"
                    value={regForm.password} onChange={e => setRegForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="לפחות 6 תווים" required minLength={6} />
                </div>
                <button type="submit" disabled={loading}
                  className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white font-bold py-2.5 rounded-lg transition-colors">
                  {loading ? '...' : 'צור חשבון'}
                </button>
                <p className="text-white text-xs opacity-50 text-center mt-4">
                  כבר רשום?{' '}
                  <button type="button" onClick={() => setTab('login')} className="underline opacity-80 hover:opacity-100">
                    התחבר
                  </button>
                </p>
              </form>
            )}
          </div>
        </div>

        <p className="text-center text-white text-xs opacity-30 mt-6">
          מופעל על ידי Tor App
        </p>
      </div>
    </main>
  );
}
