// src/pages/admin/AdminLogin.jsx
import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { loginAdmin } from '../../services/adminApi';
import { ADMIN_THEMES } from './adminTheme';

export default function AdminLogin({ theme = 'pink', onLoginSuccess, onBackToStudent }) {
    const t = ADMIN_THEMES[theme] || ADMIN_THEMES.pink;

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const res = await loginAdmin(username, password);
            if (res.success) {
                onLoginSuccess && onLoginSuccess();
            } else {
                setError(res.message || 'Kullanıcı adı veya şifre hatalı.');
            }
        } catch {
            setError('Sunucuya bağlanılamadı.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex justify-center mt-10">
            <div className={`w-full max-w-md rounded-2xl overflow-hidden ${t.card}`}>
                <div className={`px-6 py-4 text-center ${t.cardHeaderPrimary}`}>
                    <h2 className="text-lg font-bold inline-flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5" />
                        <span>Beyhekim Yurdu İdare Girişi</span>
                    </h2>
                </div>

                <div className="p-6">
                    {error && (
                        <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-semibold mb-1.5">Kullanıcı Adı</label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Kullanıcı adınız"
                                required
                                autoFocus
                                className={`w-full px-3.5 py-2 rounded-lg border text-sm outline-none ${t.input}`}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold mb-1.5">Şifre</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className={`w-full px-3.5 py-2 rounded-lg border text-sm outline-none ${t.input}`}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full py-2.5 rounded-lg font-bold text-sm transition-colors cursor-pointer disabled:opacity-60 ${t.primaryBtn}`}
                        >
                            {loading ? 'Giriş yapılıyor...' : 'Memur Paneline Giriş Yap'}
                        </button>
                    </form>

                    <div className="text-center mt-4">
                        <a
                            href="/"
                            onClick={(e) => {
                                if (onBackToStudent) {
                                    e.preventDefault();
                                    onBackToStudent();
                                }
                            }}
                            className={`text-xs hover:underline ${t.muted}`}
                        >
                            ← Öğrenci Arayüzüne Dön
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}
