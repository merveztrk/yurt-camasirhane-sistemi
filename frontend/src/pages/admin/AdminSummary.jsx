// src/pages/admin/AdminSummary.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { Lock, Bell, AlertTriangle } from 'lucide-react';
import { getAdminSummary, updateEmergencyStatus } from '../../services/adminApi';
import { ADMIN_THEMES } from './adminTheme';

const PRESET_REASONS = [
    {
        value: 'Su kesintisi nedeniyle çamaşırhane geçici olarak kapalıdır.',
        label: 'Su Kesintisi'
    },
    {
        value: 'Elektrik kesintisi nedeniyle çamaşırhane geçici olarak kapalıdır.',
        label: 'Elektrik Kesintisi'
    },
    {
        value: 'Genel temizlik ve dezenfeksiyon çalışması nedeniyle kapalıdır.',
        label: 'Genel Temizlik ve Dezenfeksiyon'
    },
    {
        value: 'Teknik arıza ve genel bakım çalışması nedeniyle kapalıdır.',
        label: 'Teknik Arıza / Genel Bakım'
    },
    {
        value: 'Diger',
        label: 'Diğer (Özel açıklama yaz)'
    }
];

export default function AdminSummary({ theme = 'pink', onNavigate, onMessage, onError, onBadgeSync, onUnauthorized }) {
    const t = ADMIN_THEMES[theme] || ADMIN_THEMES.pink;
    const isDark = theme === 'dark';

    const [summary, setSummary] = useState(null);
    const [presetReason, setPresetReason] = useState(PRESET_REASONS[0].value);
    const [customReason, setCustomReason] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const loadSummary = useCallback(async () => {
        const res = await getAdminSummary();
        if (res.unauthorized) {
            onUnauthorized && onUnauthorized();
            return;
        }
        setSummary(res);
        if (typeof res.openIssues === 'number' && onBadgeSync) {
            onBadgeSync(res.openIssues);
        }
    }, [onBadgeSync, onUnauthorized]);

    useEffect(() => {
        loadSummary();
    }, [loadSummary]);

    const handleEmergencySubmit = async (e, isClosed) => {
        e.preventDefault();
        const confirmText = isClosed
            ? 'Çamaşırhaneyi kapatmak istediğinize emin misiniz?'
            : 'Acil durum modunu kaldırıp çamaşırhaneyi tekrar açmak istediğinize emin misiniz?';

        if (!window.confirm(confirmText)) return;

        setSubmitting(true);
        try {
            const res = await updateEmergencyStatus({
                isClosed,
                presetReason: isClosed ? presetReason : null,
                customReason: isClosed && presetReason === 'Diger' ? customReason : null
            });

            if (res.unauthorized) {
                onUnauthorized && onUnauthorized();
                return;
            }

            if (res.success) {
                onMessage && onMessage(res.message);
                setCustomReason('');
                await loadSummary();
            } else {
                onError && onError(res.message || 'İşlem gerçekleştirilemedi.');
            }
        } finally {
            setSubmitting(false);
        }
    };

    if (!summary) {
        return <div className={`py-12 text-center text-sm ${t.muted}`}>Özet panel yükleniyor...</div>;
    }

    const acilKapali = Boolean(summary.isEmergency);

    return (
        <div>
            <h1 className="text-2xl font-bold mb-5">Çamaşırhane Yönetim Özeti</h1>

            {acilKapali && (
                <div className="mb-4 px-4 py-3.5 rounded-xl bg-red-100 border border-red-300 text-red-800 font-bold text-sm flex items-center gap-2 shadow-xs">
                    <Lock className="w-4 h-4 flex-shrink-0" />
                    <span>Çamaşırhane şu an KAPALIDIR. Neden: {summary.emergencyReason}</span>
                </div>
            )}

            {summary.openIssues > 0 && (
                <div
                    className={`mb-5 px-4 py-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-sm shadow-xs ${isDark
                        ? 'bg-[#292418] border-[#615029] text-[#F3DA99]'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                        }`}
                >
                    <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 flex-shrink-0" />
                        <span>
                            <strong>Yeni Öğrenci Arıza Bildirimi:</strong> İncelenmeyi bekleyen{' '}
                            <strong>{summary.openIssues}</strong> adet bildirim var. Kontrol edip gerekirse makineyi bakıma alabilirsiniz.
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => onNavigate('/Memur/Arizalar')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${t.darkBtn}`}
                    >
                        Bildirimleri İncele
                    </button>
                </div>
            )}

            {/* 4 ÖZET KART */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className={`rounded-2xl p-5 ${t.card}`}>
                    <p className={`text-sm font-medium mb-1 ${t.muted}`}>Aktif Çamaşır Makinesi</p>
                    <p className={`text-3xl font-bold mb-1 ${acilKapali ? 'text-red-600' : t.primaryText}`}>
                        {summary.activeWashing} / 14
                    </p>
                    {acilKapali ? (
                        <small className="text-red-600 font-bold text-xs">Acil Durum Nedeniyle Kapalı</small>
                    ) : (
                        <small className="text-red-600 font-semibold text-xs">Bakımda: {summary.maintenanceWashing}</small>
                    )}
                </div>

                <div className={`rounded-2xl p-5 ${t.card}`}>
                    <p className={`text-sm font-medium mb-1 ${t.muted}`}>Aktif Kurutma Makinesi</p>
                    <p className={`text-3xl font-bold mb-1 ${acilKapali ? 'text-red-600' : 'text-sky-500'}`}>
                        {summary.activeDrying} / 10
                    </p>
                    {acilKapali ? (
                        <small className="text-red-600 font-bold text-xs">Acil Durum Nedeniyle Kapalı</small>
                    ) : (
                        <small className={`text-xs ${t.muted}`}>Bakımda: {summary.maintenanceDrying}</small>
                    )}
                </div>

                <div className={`rounded-2xl p-5 ${t.card}`}>
                    <p className={`text-sm font-medium mb-1 ${t.muted}`}>Onay Bekleyen Öğrenci</p>
                    <p className="text-3xl font-bold mb-1 text-amber-500">{summary.pendingStudents}</p>
                    <small className="text-emerald-600 font-semibold text-xs">
                        Onaylı: {summary.approvedStudents} · Pasif: {summary.passiveStudents}
                    </small>
                </div>

                <div className={`rounded-2xl p-5 ${t.card}`}>
                    <p className={`text-sm font-medium mb-1 ${t.muted}`}>Bugünkü Randevular</p>
                    <p className="text-3xl font-bold mb-1 text-emerald-600">{summary.todayAppointments}</p>
                    <small className="text-red-600 font-semibold text-xs">
                        Öğrenci Arıza Bildirimi: {summary.openIssues}
                    </small>
                </div>
            </div>

            {/* ACİL DURUM KAPATMA KARTI */}
            <div className={`rounded-2xl overflow-hidden ${t.card}`}>
                <div className="bg-red-600 text-white px-5 py-3 font-bold text-sm flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Çamaşırhane Acil Durum Kapatma Yetkisi</span>
                </div>

                <div className="p-5">
                    <p className={`text-xs mb-4 ${t.muted}`}>
                        Su/elektrik kesintisi veya genel bakım durumunda tüm makineleri öğrenci randevularına kapatabilirsiniz.
                    </p>

                    {acilKapali ? (
                        <form onSubmit={(e) => handleEmergencySubmit(e, false)}>
                            <div className={`p-3.5 rounded-xl border text-sm mb-4 ${t.alertLight}`}>
                                <strong>Aktif Kapanma Nedeni:</strong> {summary.emergencyReason}
                            </div>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer disabled:opacity-60"
                            >
                                Acil Durumu Kaldır ve Sistemi Aç
                            </button>
                        </form>
                    ) : (
                        <form onSubmit={(e) => handleEmergencySubmit(e, true)} className="space-y-4">
                            <div>
                                <label className="block text-sm font-semibold mb-1.5">
                                    Kapanma Nedeni Seçin (Öğrenci ekranında görünür)
                                </label>
                                <select
                                    value={presetReason}
                                    onChange={(e) => setPresetReason(e.target.value)}
                                    className={`w-full px-3.5 py-2 rounded-lg border text-sm outline-none ${t.input}`}
                                >
                                    {PRESET_REASONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {presetReason === 'Diger' && (
                                <div>
                                    <label className="block text-sm font-semibold mb-1.5">
                                        Özel Kapanma Açıklaması
                                    </label>
                                    <input
                                        type="text"
                                        value={customReason}
                                        onChange={(e) => setCustomReason(e.target.value)}
                                        minLength={5}
                                        required
                                        placeholder="En az 5 karakterlik anlamlı bir açıklama yazın..."
                                        className={`w-full px-3.5 py-2 rounded-lg border text-sm outline-none ${t.input}`}
                                    />
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={submitting}
                                className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-sm cursor-pointer disabled:opacity-60"
                            >
                                Çamaşırhaneyi Acil Durum Moduna Al (Kapat)
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
