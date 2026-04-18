'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/router';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

type RoleTab = {
  key: string;
  label: string;
  icon: string;
  description: string;
  demoEmail: string;
  demoPassword: string;
};

const ROLE_TABS: RoleTab[] = [
  {
    key: 'super-admin',
    label: 'Super Admin',
    icon: '👑',
    description: 'גישה מלאה לכל המערכת',
    demoEmail: 'alice@example.com',
    demoPassword: 'Admin@1234',
  },
  {
    key: 'admin',
    label: 'בעל עסק',
    icon: '🏢',
    description: 'ניהול העסק, עובדים וטיפולים',
    demoEmail: 'bob@example.com',
    demoPassword: 'Admin@1234',
  },
  {
    key: 'user',
    label: 'עובד',
    icon: '✂️',
    description: 'צפייה בטורים וניהול זמינות',
    demoEmail: 'lior@barber.com',
    demoPassword: 'Worker@1234',
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>('super-admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const currentTab = ROLE_TABS.find((t) => t.key === activeTab)!;

  const handleTabChange = (key: string) => {
    setActiveTab(key);
    setError('');
    setEmail('');
    setPassword('');
  };

  const fillDemo = () => {
    setEmail(currentTab.demoEmail);
    setPassword(currentTab.demoPassword);
    setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'שגיאה בהתחברות');
        setLoading(false);
        return;
      }

      // Save token
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      // Redirect based on role
      const role = data.user.role;
      if (role === 'super-admin') {
        router.push('/dashboard/super-admin');
      } else if (role === 'admin') {
        router.push('/dashboard/admin');
      } else if (role === 'user') {
        router.push('/dashboard/user');
      } else if (role === 'customer') {
        router.push('/dashboard/customer');
      } else {
        router.push('/login');
      }
    } catch {
      setError('לא ניתן להתחבר לשרת. בדוק שהבקאנד פועל.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-r from-blue-500 to-purple-600">
      {/* Navbar */}
      <nav className="bg-black bg-opacity-50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-white text-2xl font-bold">🚀 Tor App</h1>
          <span className="text-white text-sm opacity-75">מערכת ניהול תורים</span>
        </div>
      </nav>

      {/* Content */}
      <div className="flex items-center justify-center min-h-[calc(100vh-64px)] px-4 py-12">
        <div className="w-full max-w-md">

          {/* Title */}
          <div className="text-center mb-8">
            <h2 className="text-white text-4xl font-bold mb-2">ברוך הבא</h2>
            <p className="text-white opacity-75 text-lg">בחר את סוג המשתמש והתחבר</p>
          </div>

          {/* Card */}
          <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg overflow-hidden">

            {/* Role Tabs */}
            <div className="grid grid-cols-4 border-b border-white border-opacity-20">
              {ROLE_TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => handleTabChange(tab.key)}
                  className={`py-3 px-2 text-center transition-all duration-200 ${
                    activeTab === tab.key
                      ? 'bg-white bg-opacity-20 text-white border-b-2 border-white'
                      : 'text-white text-opacity-60 hover:bg-white hover:bg-opacity-10 opacity-60 hover:opacity-100'
                  }`}
                >
                  <span className="text-xl block">{tab.icon}</span>
                  <span className="text-xs font-medium">{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Role description */}
            <div className="px-8 pt-6 pb-2">
              <p className="text-white text-sm opacity-75 text-center">
                {currentTab.description}
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="px-8 pt-4 pb-8">

              {/* Email */}
              <div className="mb-4">
                <label className="block text-white text-sm font-medium mb-2 opacity-90">
                  אימייל
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@email.com"
                  required
                  dir="ltr"
                  className="w-full bg-white bg-opacity-20 text-white placeholder-white placeholder-opacity-50 border border-white border-opacity-30 rounded-lg px-4 py-3 focus:outline-none focus:border-white focus:bg-opacity-30 transition-all"
                />
              </div>

              {/* Password */}
              <div className="mb-2">
                <label className="block text-white text-sm font-medium mb-2 opacity-90">
                  סיסמה
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  dir="ltr"
                  className="w-full bg-white bg-opacity-20 text-white placeholder-white placeholder-opacity-50 border border-white border-opacity-30 rounded-lg px-4 py-3 focus:outline-none focus:border-white focus:bg-opacity-30 transition-all"
                />
              </div>

              {/* Demo fill */}
              <div className="mb-6 text-right">
                <button
                  type="button"
                  onClick={fillDemo}
                  className="text-white text-xs opacity-60 hover:opacity-100 underline transition-opacity"
                >
                  מלא פרטי דמו ›
                </button>
              </div>

              {/* Error */}
              {error && (
                <div className="mb-4 bg-red-500 bg-opacity-30 border border-red-400 border-opacity-50 rounded-lg px-4 py-3">
                  <p className="text-white text-sm text-center">⚠️ {error}</p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-colors text-lg"
              >
                {loading ? '...' : `${currentTab.icon} התחבר כ${currentTab.label}`}
              </button>
            </form>
          </div>

          {/* Demo hint */}
          <div className="mt-4 p-4 bg-black bg-opacity-30 rounded-lg text-center">
            <p className="text-white text-xs opacity-75">
              לחץ על &quot;מלא פרטי דמו&quot; להתחברות מהירה עם משתמש לדוגמה
            </p>
          </div>

          {/* Customer hint */}
          <div className="mt-3 p-4 bg-white bg-opacity-10 rounded-lg text-center">
            <p className="text-white text-sm opacity-80">👤 לקוחות?</p>
            <p className="text-white text-xs opacity-60 mt-1">
              הכנסו דרך הקישור הייחודי של העסק
            </p>
            <div className="flex gap-2 justify-center mt-2 flex-wrap">
              <a href="/book/barber-lior" className="text-white text-xs underline opacity-70 hover:opacity-100">מספרת ליאור</a>
              <span className="text-white opacity-30">|</span>
              <a href="/book/bistro-oren" className="text-white text-xs underline opacity-70 hover:opacity-100">ביסטרו אורן</a>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
