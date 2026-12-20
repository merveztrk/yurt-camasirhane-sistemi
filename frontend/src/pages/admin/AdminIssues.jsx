// src/pages/admin/AdminIssues.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { ChevronDown, ChevronUp, Save, Info } from 'lucide-react';
import { getAdminIssues, updateIssueStatus } from '../../services/adminApi';
import { ADMIN_THEMES } from './adminTheme';

export default function AdminIssues({ theme = 'pink', onMessage, onError, onDataChanged, onUnauthorized }) {
    const t = ADMIN_THEMES[theme] || ADMIN_THEMES.pink;

    const [filter, setFilter] = useState('Tumu');
    const [counts, setCounts] = useState({ all: 0, open: 0, investigating: 0, resolved: 0 });
    const [issues, setIssues] = useState([]);
    const [expandedId, setExpandedId] = useState(null);
    const [draftStatuses, setDraftStatuses] = useState({});
    const [savingId, setSavingId] = useState(null);
    const [loading, setLoading] = useState(true);

    const loadIssues = useCallback(async () => {
        setLoading(true);
        try {
            const res = await getAdminIssues(filter);
            if (res.unauthorized) {
                onUnauthorized && onUnauthorized();
                return;
            }
            if (res.counts) setCounts(res.counts);
            const items = Array.isArray(res.items) ? res.items : [];
            setIssues(items);

            const nextDrafts = {};
            items.forEach((a) => {
                nextDrafts[a.id] = a.status;
            });
            setDraftStatuses(nextDrafts);
        } finally {
            setLoading(false);
        }
    }, [filter, onUnauthorized]);

    useEffect(() => {
        loadIssues();
    }, [loadIssues]);

    const handleStatusSave = async (issue, payload) => {
        setSavingId(issue.id);
        try {
            const res = await updateIssueStatus(issue.id, payload);
            if (res.unauthorized) {
                onUnauthorized && onUnauthorized();
                return;
            }
            if (res.success) {
                onMessage && onMessage(res.message || 'Arıza durumu güncellendi.');
                await loadIssues();
                onDataChanged && onDataChanged();
            } else {
                onError && onError(res.message || 'Arıza durumu güncellenemedi.');
            }
        } finally {
            setSavingId(null);
        }
    };

    const toggleRow = (id) => {
        setExpandedId((prev) => (prev === id ? null : id));
    };

    const tabs = [
        { key: 'Tumu', label: `Tümü (${counts.all})`, active: 'bg-gray-900 text-white border-gray-900', inactive: t.outlineDarkBtn },
        { key: 'Acik', label: `Açık (${counts.open})`, active: 'bg-red-600 text-white border-red-600', inactive: 'border border-red-600 text-red-600 hover:bg-red-600 hover:text-white' },
        { key: 'Inceleniyor', label: `İnceleniyor (${counts.investigating})`, active: 'bg-amber-400 text-gray-900 border-amber-400', inactive: 'border border-amber-400 text-amber-600 hover:bg-amber-400 hover:text-gray-900' },
        { key: 'Cozuldu', label: `Çözüldü (${counts.resolved})`, active: 'bg-emerald-600 text-white border-emerald-600', inactive: 'border border-emerald-600 text-emerald-600 hover:bg-emerald-600 hover:text-white' }
    ];

    const renderIssueBadge = (status) => {
        if (status === 'Acik') {
            return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-red-600 text-white">Açık</span>;
        }
        if (status === 'Inceleniyor') {
            return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-amber-400 text-gray-900">İnceleniyor</span>;
        }
        return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-600 text-white">Çözüldü</span>;
    };

    const renderMachineBadge = (machineStatus) => {
        if (machineStatus === 'Bakimda') {
            return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-400 text-gray-900">Bakımda</span>;
        }
        if (machineStatus === 'Dolu') {
            return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-600 text-white">Dolu</span>;
        }
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-600 text-white">Kullanıma Açık</span>;
    };

    return (
        <div>
            <h1 className="text-2xl font-bold mb-1">Öğrenci Arıza Bildirimleri</h1>
            <p className={`text-xs mb-5 ${t.muted}`}>
                Satıra tıklayarak altta açılan detay çubuğundan arıza durumunu seçip kaydedebilir veya sağdaki hızlı butonlarla makineyi tek tıkla bakıma alıp tekrar kullanıma açabilirsiniz.
            </p>

            {/* Filtre Sekmeleri */}
            <div className="flex flex-wrap gap-1.5 mb-4">
                {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => {
                            setFilter(tab.key);
                            setExpandedId(null);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${filter === tab.key ? tab.active : tab.inactive
                            }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Arıza Tablosu */}
            <div className={`rounded-2xl overflow-hidden ${t.card}`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead className={t.tableHead}>
                            <tr>
                                <th className="px-4 py-3 font-bold">ID</th>
                                <th className="px-4 py-3 font-bold">Makine</th>
                                <th className="px-4 py-3 font-bold">Bildiren Öğrenci</th>
                                <th className="px-4 py-3 font-bold">Arıza Türü &amp; Açıklama</th>
                                <th className="px-4 py-3 font-bold">Bildirim Zamanı</th>
                                <th className="px-4 py-3 font-bold">Durum</th>
                                <th className="px-4 py-3 font-bold text-right">Memur İşlemi</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${t.tableDivide}`}>
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className={`px-4 py-8 text-center ${t.muted}`}>Yükleniyor...</td>
                                </tr>
                            ) : issues.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className={`px-4 py-8 text-center ${t.muted}`}>
                                        Bu filtreye uygun arıza bildirimi bulunmuyor.
                                    </td>
                                </tr>
                            ) : (
                                issues.map((a) => {
                                    const isExpanded = expandedId === a.id;
                                    const selectedStatus = draftStatuses[a.id] || a.status;

                                    return (
                                        <React.Fragment key={a.id}>
                                            <tr
                                                onClick={() => toggleRow(a.id)}
                                                className={`transition-colors cursor-pointer ${t.tableHover}`}
                                                title="Detay ve durum güncelleme çubuğunu açmak için tıklayın"
                                            >
                                                <td className={`px-4 py-3 font-bold whitespace-nowrap ${t.muted}`}>
                                                    <span className="inline-flex items-center gap-1">
                                                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                                        #{a.id}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className="px-2 py-0.5 rounded bg-gray-800 text-white text-xs font-bold">
                                                        {a.machineId}
                                                    </span>
                                                    <div className={`text-xs mt-0.5 ${t.muted}`}>{a.machineName}</div>
                                                </td>
                                                <td className="px-4 py-3 font-semibold">{a.studentName}</td>
                                                <td className="px-4 py-3">
                                                    <div className="font-bold text-red-600">{a.issueType}</div>
                                                    <div className={`text-xs ${t.muted}`}>{a.description || '-'}</div>
                                                </td>
                                                <td className="px-4 py-3 whitespace-nowrap">{a.reportedAt}</td>
                                                <td className="px-4 py-3">{renderIssueBadge(a.status)}</td>
                                                <td
                                                    className="px-4 py-3 text-right whitespace-nowrap"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    {a.status !== 'Cozuldu' ? (
                                                        <div className="inline-flex gap-1.5">
                                                            <button
                                                                type="button"
                                                                disabled={savingId === a.id}
                                                                onClick={() =>
                                                                    handleStatusSave(a, {
                                                                        status: 'Inceleniyor',
                                                                        putMachineInMaintenance: true,
                                                                        openMachine: false
                                                                    })
                                                                }
                                                                className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-500 text-gray-900 text-xs font-semibold cursor-pointer disabled:opacity-60"
                                                            >
                                                                Makineyi Bakıma Al
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={savingId === a.id}
                                                                onClick={() =>
                                                                    handleStatusSave(a, {
                                                                        status: 'Cozuldu',
                                                                        putMachineInMaintenance: false,
                                                                        openMachine: true
                                                                    })
                                                                }
                                                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                                                            >
                                                                Çözüldü &amp; Makineyi Aç
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className={`text-xs ${t.muted}`}>{a.resolvedAt || 'Çözüldü'}</span>
                                                    )}
                                                </td>
                                            </tr>

                                            {/* SATIRA TIKLAYINCA AÇILAN ALT DETAY VE DURUM SENKRON ÇUBUĞU */}
                                            {isExpanded && (
                                                <tr>
                                                    <td colSpan={7} className={`px-5 py-4 ${t.detailBar}`}>
                                                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                                            <div className="space-y-1.5 text-xs">
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    <span className="font-bold text-sm">
                                                                        {a.machineId} — {a.machineName}
                                                                    </span>
                                                                    {renderMachineBadge(a.machineStatus)}
                                                                </div>
                                                                <p>
                                                                    <strong>Arıza Türü:</strong> {a.issueType}
                                                                </p>
                                                                <p>
                                                                    <strong>Açıklama:</strong> {a.description || 'Ek açıklama girilmemiş.'}
                                                                </p>
                                                                <p className={t.muted}>
                                                                    <strong>Bildiren:</strong> {a.studentName} · <strong>Bildirim:</strong> {a.reportedAt}
                                                                    {a.resolvedAt ? ` · Çözüm: ${a.resolvedAt}` : ''}
                                                                </p>
                                                                <p className={`inline-flex items-center gap-1 text-[11px] ${t.muted}`}>
                                                                    <Info className="w-3.5 h-3.5 flex-shrink-0" />
                                                                    <span>
                                                                        Açık veya İnceleniyor seçildiğinde makine otomatik Bakımda olur; Çözüldü seçildiğinde başka açık arıza yoksa makine kullanıma açılır.
                                                                    </span>
                                                                </p>
                                                            </div>

                                                            <div className="flex flex-wrap items-center gap-2 lg:flex-shrink-0">
                                                                <label className="text-xs font-semibold">Arıza Durumu:</label>
                                                                <select
                                                                    value={selectedStatus}
                                                                    onChange={(e) =>
                                                                        setDraftStatuses((prev) => ({
                                                                            ...prev,
                                                                            [a.id]: e.target.value
                                                                        }))
                                                                    }
                                                                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold outline-none ${t.input}`}
                                                                >
                                                                    <option value="Acik">Açık</option>
                                                                    <option value="Inceleniyor">İnceleniyor</option>
                                                                    <option value="Cozuldu">Çözüldü</option>
                                                                </select>

                                                                <button
                                                                    type="button"
                                                                    disabled={savingId === a.id}
                                                                    onClick={() => handleStatusSave(a, { status: selectedStatus })}
                                                                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-60 ${t.primaryBtn}`}
                                                                >
                                                                    <Save className="w-3.5 h-3.5" />
                                                                    <span>{savingId === a.id ? 'Kaydediliyor...' : 'Durumu Kaydet'}</span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
