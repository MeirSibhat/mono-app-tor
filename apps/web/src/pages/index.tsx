'use client';

import { useState } from 'react';

export default function Home() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<any>(null);

  const handleLogin = () => {
    setIsLoggedIn(true);
    setUser({
      username: 'john_doe',
      email: 'john@example.com',
      role: 'user',
      isPremium: false,
    });
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUser(null);
  };

  return (
    <main className="min-h-screen bg-gradient-to-r from-blue-500 to-purple-600">
      <nav className="bg-black bg-opacity-50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-white text-2xl font-bold">🚀 Tor App</h1>
          <div className="flex gap-4 items-center">
            {isLoggedIn && user && (
              <>
                <span className="text-white text-sm">
                  {user.username} ({user.role})
                </span>
                {user.isPremium && (
                  <span className="bg-yellow-500 text-black text-xs px-2 py-1 rounded">
                    ⭐ Premium
                  </span>
                )}
              </>
            )}
            {!isLoggedIn && (
              <a
                href="/login"
                className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
              >
                התחבר
              </a>
            )}
            {isLoggedIn && (
              <button
                onClick={handleLogout}
                className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
              >
                התנתק
              </button>
            )}
          </div>
        </div>
      </nav>

      <div className="flex items-center justify-center min-h-[calc(100vh-64px)]">
        <div className="text-white text-center max-w-2xl mx-auto px-4">
          <h1 className="text-6xl font-bold mb-6">Welcome to Tor</h1>
          <p className="text-2xl mb-8">
            Production-Ready Full-Stack Application
          </p>

          {isLoggedIn ? (
            <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-8 mb-8">
              <h2 className="text-2xl font-bold mb-4">Welcome, {user.username}! 👋</h2>
              <div className="grid grid-cols-2 gap-4 text-left">
                <div>
                  <p className="text-sm opacity-75">Email</p>
                  <p className="text-lg font-semibold">{user.email}</p>
                </div>
                <div>
                  <p className="text-sm opacity-75">Role</p>
                  <p className="text-lg font-semibold">{user.role}</p>
                </div>
                <div>
                  <p className="text-sm opacity-75">Status</p>
                  <p className="text-lg font-semibold">
                    {user.isPremium ? '✨ Premium' : '📦 Free'}
                  </p>
                </div>
                <div>
                  <p className="text-sm opacity-75">API</p>
                  <p className="text-lg font-semibold">Connected</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-8 mb-8">
              <p className="text-lg mb-6">Click Login to see authentication in action</p>
              <button
                onClick={handleLogin}
                className="bg-blue-500 hover:bg-blue-600 text-white px-8 py-3 rounded-lg text-lg font-bold"
              >
                Try Login Demo
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
            <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-6">
              <p className="text-2xl mb-2">🔐</p>
              <h3 className="text-xl font-bold mb-2">JWT Auth</h3>
              <p className="text-sm opacity-75">Secure token-based authentication</p>
            </div>
            <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-6">
              <p className="text-2xl mb-2">🗄️</p>
              <h3 className="text-xl font-bold mb-2">MongoDB</h3>
              <p className="text-sm opacity-75">Persistent data storage</p>
            </div>
            <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-lg p-6">
              <p className="text-2xl mb-2">👥</p>
              <h3 className="text-xl font-bold mb-2">RBAC</h3>
              <p className="text-sm opacity-75">Role-based access control</p>
            </div>
          </div>

          <div className="mt-8 p-4 bg-black bg-opacity-30 rounded-lg">
            <p className="text-sm opacity-75">
              Backend API: {process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
