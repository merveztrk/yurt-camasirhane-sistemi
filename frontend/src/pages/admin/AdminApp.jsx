// src/pages/admin/AdminApp.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
    Waves,
    Gauge,
    Users,
    Cpu,
    CalendarCheck,
    Wrench,
    LogOut,
    Menu,
    X
} from 'lucide-react';
import { getAdminSession, getAdminSummary, logoutAdmin } from '../../services/adminApi';
import { ADMIN_THEMES } from './adminTheme';
import AdminLogin from './AdminLogin';
import AdminSummary from './AdminSummary';
import AdminStudents from './AdminStudents';
import AdminMachines from './AdminMachines';
import AdminAppointments from './AdminAppointments';
import AdminIssues from './AdminIssues';

export default function AdminApp({ pathname, navigate, theme = 'pink', onThemeChange }) {
    const t = ADMIN_THEMES[theme] || ADMIN_THEMES.pink;
    const isDark = theme === 'dark';

    const [checkingAuth, setCheckingAuth] = useState(true);
    const [authenticated, setAuthenticated] = useState(false);
    const [openIssuesCount, setOpenIssuesCount] = useState(0);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [flash, setFlash] = useState({ type: null, text: '' });

    const showMessage = useCallback((text) => setFlash({ type: 'success', text }), []);
    const showError = useCallback((text) => setFlash({ type: 'error', text }), []);

    const refreshBadge = useCallback(async () => {
        const res = await getAdminSummary();
        if (res.unauthorized) {
            setAuthenticated(false);
            return;
        }
        if (typeof res.openIssues === 'number') {
            setOpenIssuesCount(res.openIssues);
        }
    }, []);

    useEffect(() => {
        let active = true;
        getAdminSession()
            .then((res) => {
                if (!active) return;
                const isAuth = Boolean(res?.authenticated);
                setAuthenticated(isAuth);
                if (isAuth) refreshBadge();
            })
            .finally(() => {
                if (active) setCheckingAuth(false);
            });
        return () => { active = false; };
    }, [refreshBadge]);

    const handleUnauthorized = useCallback(() => {
        setAuthenticated(false);
        navigate('/Memur/Giris');
    }, [navigate]);

    const handleLogout = async () => {
        await logoutAdmin();
        setAuthenticated(false);
        setMobileMenuOpen(false);
        setFlash({ type: null, text: '' });
        navigate('/Memur/Giris');
    };

    const go = (to) => {
        setFlash({ type: null, text: '' });
        setMobileMenuOpen(false);
        navigate(to);
    };

    const cleanPath = pathname.toLowerCase().replace(/\/+$/, '');

    const navItems = [
        { path: '/Memur', match: ['/memur', '/memur/index'], label: 'Özet Panel', icon: Gauge },
        { path: '/Memur/Ogrenciler', match: ['/memur/ogrenciler'], label: 'Öğrenciler', icon: Users },
        { path: '/Memur/Makineler', match: ['/memur/makineler'], label: 'Makineler (24)', icon: Cpu },
        { path: '/Memur/Randevular', match: ['/memur/randevular'], label: 'Randevular & Excel', icon: CalendarCheck },
        { path: '/Memur/Arizalar', match: ['/memur/arizalar'], label: 'Arızalar', icon: Wrench, badge: openIssuesCount }
    ];

    const renderPage = () => {
        if (checkingAuth) {
            return (
                <div className="py-16 text-center text-sm opacity-70">
                    Oturum kontrol ediliyor...
                </div>
            );
        }

        if (!authenticated) {
            return (
                <AdminLogin
                    theme={theme}
                    onLoginSuccess={() => {
                        setAuthenticated(true);
                        refreshBadge();
                        go('/Memur');
                    }}
                    onBackToStudent={() => navigate('/')}
                />
            );
        }

        if (cleanPath === '/memur/ogrenciler') {
            return (
                <AdminStudents
                    theme={theme}
                    onMessage={showMessage}
                    onError={showError}
                    onUnauthorized={handleUnauthorized}
                />
            );
        }

        if (cleanPath === '/memur/makineler') {
            return (
                <AdminMachines
                    theme={theme}
                    onMessage={showMessage}
                    onError={showError}
                    onDataChanged={refreshBadge}
                    onUnauthorized={handleUnauthorized}
                />
            );
        }

        if (cleanPath === '/memur/randevular') {
            return (
                <AdminAppointments
                    theme={theme}
                    onError={showError}
                    onUnauthorized={handleUnauthorized}
                />
            );
        }

        if (cleanPath === '/memur/arizalar') {
            return (
                <AdminIssues
                    theme={theme}
                    onMessage={showMessage}
                    onError={showError}
                    onDataChanged={refreshBadge}
                    onUnauthorized={handleUnauthorized}
                />
            );
        }

        return (
            <AdminSummary
                theme={theme}
                onNavigate={go}
                onMessage={showMessage}
                onError={showError}
                onBadgeSync={setOpenIssuesCount}
                onUnauthorized={handleUnauthorized}
            />
        );
    };

    return (
        <div className={`min-h-screen font-sans transition-colors duration-200 ${t.pageBg}`}>
            {/* ÜST MENÜ (NAVBAR) */}
            <nav className={`${t.navbarBg} mb-6 transition-colors duration-200`}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <a
                            href="/Memur"
                            onClick={(e) => {
                                e.preventDefault();
                                go(authenticated ? '/Memur' : '/Memur/Giris');
                            }}
                            className={`flex items-center gap-2 font-bold text-lg whitespace-nowrap ${t.brand}`}
                        >
                            <Waves className="w-5 h-5" />
                            <span>Beyhekim KYK | Memur Paneli</span>
                        </a>

                        <div className="flex items-center gap-2 lg:order-3">
                            {/* 3'lü Tema Seçici */}
                            <div className={`inline-flex items-center p-1 rounded-full border gap-0.5 ${t.switcherBg}`} title="Tema Seçin">
                                {Object.values(ADMIN_THEMES).map((item) => {
                                    const active = theme === item.id;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => onThemeChange && onThemeChange(item.id)}
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${active ? t.switcherActive : 'opacity-65 hover:opacity-100'
                                                }`}
                                        >
                                            <span className={`w-2.5 h-2.5 rounded-full ${item.dot}`} />
                                            <span>{item.label}</span>
                                        </button>
                                    );
                                })}
                            </div>

                            {authenticated && (
                                <button
                                    type="button"
                                    onClick={() => setMobileMenuOpen((v) => !v)}
                                    className={`lg:hidden p-2 rounded-lg border cursor-pointer ${isDark ? 'border-[#343C37] text-[#F1F5F2]' : 'border-gray-300 text-gray-700'
                                        }`}
                                    aria-label="Menüyü Aç/Kapat"
                                >
                                    {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                                </button>
                            )}
                        </div>

                        {authenticated && (
                            <div className={`${mobileMenuOpen ? 'flex' : 'hidden'} lg:flex w-full lg:w-auto lg:order-2 flex-col lg:flex-row lg:items-center gap-1 pt-2 lg:pt-0`}>
                                {navItems.map((item) => {
                                    const Icon = item.icon;
                                    const isActive = item.match.includes(cleanPath);
                                    return (
                                        <a
                                            key={item.path}
                                            href={item.path}
                                            onClick={(e) => {
                                                e.preventDefault();
                                                go(item.path);
                                            }}
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm whitespace-nowrap transition-colors ${isActive ? t.navActive : t.navLink
                                                }`}
                                        >
                                            <Icon className="w-4 h-4" />
                                            <span>{item.label}</span>
                                            {item.badge > 0 && (
                                                <span className="ml-0.5 px-2 py-0.5 text-[11px] font-bold rounded-full bg-red-600 text-white">
                                                    {item.badge}
                                                </span>
                                            )}
                                        </a>
                                    );
                                })}

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="inline-flex items-center gap-1.5 lg:ml-2 px-3 py-1.5 rounded-lg text-sm font-medium border border-red-500 text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                                >
                                    <LogOut className="w-4 h-4" />
                                    <span>Çıkış</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </nav>

            {/* SAYFA İÇERİĞİ */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
                {flash.text && (
                    <div
                        className={`mb-4 px-4 py-3 rounded-xl border flex items-center justify-between gap-3 text-sm font-medium ${flash.type === 'success'
                            ? (isDark ? 'bg-[#192820] border-[#387553] text-[#9BD4B0]' : 'bg-emerald-50 border-emerald-300 text-emerald-800')
                            : (isDark ? 'bg-[#2B1B1D] border-[#8A3B42] text-[#E5989E]' : 'bg-red-50 border-red-300 text-red-800')
                            }`}
                    >
                        <span>{flash.text}</span>
                        <button
                            type="button"
                            onClick={() => setFlash({ type: null, text: '' })}
                            className="opacity-70 hover:opacity-100 cursor-pointer"
                            aria-label="Kapat"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                )}

                {renderPage()}
            </main>
        </div>
    );
}
