// src/pages/admin/AdminMachines.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { Waves, Wind, Lock } from 'lucide-react';
import { getAdminMachines, updateMachineStatus } from '../../services/adminApi';
import { ADMIN_THEMES } from './adminTheme';

export default function AdminMachines({ theme = 'pink', onMessage, onError, onDataChanged, onUnauthorized }) {
    const t = ADMIN_THEMES[theme] || ADMIN_THEMES.pink;
    const isDark = theme === 'dark';

    const [isEmergency, setIsEmergency] = useState(false);
    const [emergencyReason, setEmergencyReason] = useState('');
    const [machines, setMachines] = useState([]);
    const [drafts, setDrafts] = useState({});
    const [savingId, setSavingId] = useState(null);
    const [loading, setLoading] = useState(true);

    const loadMachines = useCallback(async () => {
        setLoading(true);
        try {
            const res = await getAdminMachines();
            if (res.unauthorized) {
                onUnauthorized && onUnauthorized();
                return;
            }
            setIsEmergency(Boolean(res.isEmergency));
            setEmergencyReason(res.emergencyReason || '');
            const items = Array.isArray(res.items) ? res.items : [];
            setMachines(items);

            const nextDrafts = {};
            items.forEach((m) => {
                nextDrafts[m.id] = {
                    status: m.status === 'Bakimda' ? 'Bakimda' : 'Bos',
                    issueNote: m.issueNote || ''
                };
            });
            setDrafts(nextDrafts);
        } finally {
            setLoading(false);
        }
    }, [onUnauthorized]);

    useEffect(() => {
        loadMachines();
    }, [loadMachines]);

    const handleDraftChange = (id, field, value) => {
        setDrafts((prev) => ({
            ...prev,
            [id]: {
                ...(prev[id] || { status: 'Bos', issueNote: '' }),
                [field]: value
            }
        }));
    };

    const handleUpdate = async (e, machineId) => {
        e.preventDefault();
        const draft = drafts[machineId] || { status: 'Bos', issueNote: '' };
        setSavingId(machineId);
        try {
            const res = await updateMachineStatus(machineId, draft.status, draft.issueNote);
            if (res.unauthorized) {
                onUnauthorized && onUnauthorized();
                return;
            }
            if (res.success) {
                onMessage && onMessage(res.message || `${machineId} makine durumu güncellendi.`);
                await loadMachines();
                onDataChanged && onDataChanged();
            } else {
                onError && onError(res.message || 'Makine durumu güncellenemedi.');
            }
        } finally {
            setSavingId(null);
        }
    };

    const washingMachines = machines.filter((m) => m.type === 'washing');
    const dryingMachines = machines.filter((m) => m.type === 'drying');

    const getCardBorder = (m) => {
        if (isEmergency) return 'border-2 border-red-500';
        if (m.status === 'Bos') return 'border-2 border-emerald-500';
        if (m.status === 'Dolu') return m.type === 'washing' ? 'border-2 border-blue-500' : 'border-2 border-sky-500';
        return 'border-2 border-amber-500';
    };

    const renderMachineCard = (m) => {
        const draft = drafts[m.id] || { status: m.status === 'Bakimda' ? 'Bakimda' : 'Bos', issueNote: m.issueNote || '' };
        const isWashing = m.type === 'washing';

        return (
            <div key={m.id} className={`rounded-2xl p-4 flex flex-col justify-between transition-colors ${t.card}${getCardBorder(m)}`}>
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <h3 className="font-bold text-base">{m.id}</h3>
                        <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${isWashing ? 'bg-blue-600 text-white' : 'bg-sky-400 text-gray-900' }`} > {isWashing ? 'Çamaşır' : 'Kurutma'} </span> </div> <p className={`text-xs mb-2.5 ${t.muted}`}>{m.name}</p>

                    {isEmergency ? (
                        <div className="mb-2.5 px-2.5 py-1.5 rounded-lg bg-red-100 border border-red-300 text-red-800 text-xs font-bold flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>Kapalı (Acil Durum)</span>
                        </div>
                    ) : m.issueNote ? (
                        <div
                            className={`mb-2.5 px-2.5 py-1.5 rounded-lg border text-xs ${isDark
                                ? 'bg-[#292418] border-[#615029] text-[#F3DA99]'
                                : 'bg-amber-50 border-amber-300 text-amber-900'
                                }`}
                        >
                            {m.issueNote}
                        </div>
                    ) : null}
                </div>

                <form onSubmit={(e) => handleUpdate(e, m.id)} className="space-y-2 mt-1">
                    <select
                        value={draft.status}
                        onChange={(e) => handleDraftChange(m.id, 'status', e.target.value)}
                        className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none ${t.input}`}
                    >
                        <option value="Bos">Aktif (Kullanıma Açık)</option>
                        <option value="Bakimda">Bakımda (Kapalı)</option>
                    </select>

                    <input
                        type="text"
                        value={draft.issueNote}
                        onChange={(e) => handleDraftChange(m.id, 'issueNote', e.target.value)}
                        placeholder="Bakım/Arıza notu"
                        className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none ${t.input}`}
                    />

                    <button
                        type="submit"
                        disabled={savingId === m.id}
                        className={`w-full py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${t.darkBtn}`}
                    >
                        {savingId === m.id ? 'Kaydediliyor...' : 'Güncelle'}
                    </button>
                </form>
            </div>
        );
    };

    if (loading) {
        return <div className={`py-12 text-center text-sm ${t.muted}`}>Makineler yükleniyor...</div>;
    }

    return (
        <div>
            <h1 className="text-2xl font-bold mb-2">Makine Durum Yönetimi</h1>

            {isEmergency ? (
                <div className="mb-6 px-4 py-3.5 rounded-xl bg-red-100 border border-red-300 text-red-800 text-sm font-bold flex items-center gap-2">
                    <Lock className="w-4 h-4 flex-shrink-0" />
                    <span>
                        Çamaşırhane Acil Durum Modunda Kapalıdır!
                        {emergencyReason ? ` Neden: ${emergencyReason}` : ''} — Tüm makineler öğrenci randevularına kapatılmıştır. </span> </div> ) : ( <p className={`text-xs mb-6 ${t.muted}`}>
                    <strong>Bakımda / Arızalı</strong> olarak işaretlenen makineler öğrenci randevu ekranında bakımda görünür ve randevu alınamaz.
                </p>
            )}

            {/* BÖLÜM 1: ÇAMAŞIR MAKİNELERİ */}
            <h2 className={`text-lg font-bold pb-2 mb-4 border-b flex items-center gap-2 ${t.primaryText}${isDark ? 'border-[#2A2F2C]' : 'border-gray-200'}`}>
                <Waves className="w-5 h-5" />
                <span>Çamaşır Makineleri ({washingMachines.length} Adet)</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
                {washingMachines.map(renderMachineCard)}
            </div>

            {/* BÖLÜM 2: KURUTMA MAKİNELERİ */}
            <h2 className={`text-lg font-bold pb-2 mb-4 border-b flex items-center gap-2 text-sky-500 ${isDark ? 'border-[#2A2F2C]' : 'border-gray-200'}`}>
                <Wind className="w-5 h-5" />
                <span>Kurutma Makineleri ({dryingMachines.length} Adet)</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {dryingMachines.map(renderMachineCard)}
            </div>
        </div>
    );
}
