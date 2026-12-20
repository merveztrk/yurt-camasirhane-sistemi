// src/pages/admin/AdminStudents.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { FileSpreadsheet, Check, X, UserX } from 'lucide-react';
import { getAdminStudents, updateStudentStatus, getStudentsExcelUrl } from '../../services/adminApi';
import { ADMIN_THEMES } from './adminTheme';

export default function AdminStudents({ theme = 'pink', onMessage, onError, onUnauthorized }) {
    const t = ADMIN_THEMES[theme] || ADMIN_THEMES.pink;

    const [filter, setFilter] = useState('Tumu');
    const [searchInput, setSearchInput] = useState('');
    const [appliedSearch, setAppliedSearch] = useState('');
    const [counts, setCounts] = useState({ all: 0, pending: 0, approved: 0, rejected: 0, passive: 0 });
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadStudents = useCallback(async () => {
        setLoading(true);
        try {
            const res = await getAdminStudents(filter, appliedSearch);
            if (res.unauthorized) {
                onUnauthorized && onUnauthorized();
                return;
            }
            if (res.counts) setCounts(res.counts);
            setStudents(Array.isArray(res.items) ? res.items : []);
        } finally {
            setLoading(false);
        }
    }, [filter, appliedSearch, onUnauthorized]);

    useEffect(() => {
        loadStudents();
    }, [loadStudents]);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        setAppliedSearch(searchInput);
    };

    const handleStatusChange = async (ogr, nextStatus, confirmMsg) => {
        if (confirmMsg && !window.confirm(confirmMsg)) return;

        const res = await updateStudentStatus(ogr.id, nextStatus);
        if (res.unauthorized) {
            onUnauthorized && onUnauthorized();
            return;
        }
        if (res.success) {
            onMessage && onMessage(res.message);
            await loadStudents();
        } else {
            onError && onError(res.message || 'Durum güncellenemedi.');
        }
    };

    const tabs = [
        { key: 'Tumu', label: `Tümü (${counts.all})`, active: 'bg-gray-900 text-white border-gray-900', inactive: t.outlineDarkBtn },
        { key: 'Bekleyen', label: `Onay Bekleyen (${counts.pending})`, active: 'bg-amber-400 text-gray-900 border-amber-400', inactive: 'border border-amber-400 text-amber-600 hover:bg-amber-400 hover:text-gray-900' },
        { key: 'Onaylanan', label: `Onaylanan (${counts.approved})`, active: 'bg-emerald-600 text-white border-emerald-600', inactive: 'border border-emerald-600 text-emerald-600 hover:bg-emerald-600 hover:text-white' },
        { key: 'Reddedilen', label: `Reddedilen (${counts.rejected})`, active: 'bg-red-600 text-white border-red-600', inactive: 'border border-red-600 text-red-600 hover:bg-red-600 hover:text-white' },
        { key: 'Pasif', label: `Pasif / Mezun (${counts.passive})`, active: 'bg-gray-600 text-white border-gray-600', inactive: t.outlineSecondaryBtn }
    ];

    const renderBadge = (status) => {
        if (status === 'OnayBekliyor') {
            return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-amber-400 text-gray-900">Onay Bekliyor</span>;
        }
        if (status === 'Onaylandi') {
            return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-600 text-white">Onaylandı</span>;
        }
        if (status === 'Pasif') {
            return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-gray-500 text-white">Pasif (Mezun / İlişik Kesik)</span>;
        }
        return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-red-600 text-white">Reddedildi</span>;
    };

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                <h1 className="text-2xl font-bold">Öğrenci Kayıt Onay ve Yetki Listesi</h1>
                <a
                    href={getStudentsExcelUrl(filter)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors"
                >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Öğrenci Listesi Excel İndir (.xlsx)</span>
                </a>
            </div>
            <p className={`text-xs mb-5 ${t.muted}`}>
                KVKK veri minimizasyonu kapsamında yalnızca Ad Soyad ve E-posta bilgisi tutulur. Onaylanan öğrenciler giriş yapabilir; mezun olan veya ilişiği kesilenler tek tıkla pasife alınabilir.
            </p>

            {/* Durum Sekmeleri ve Arama */}
            <div className={`rounded-2xl p-4 mb-4 flex flex-wrap items-center justify-between gap-3 ${t.card}`}>
                <div className="flex flex-wrap gap-1.5">
                    {tabs.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setFilter(tab.key)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${filter === tab.key ? tab.active : tab.inactive
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <form onSubmit={handleSearchSubmit} className="flex gap-2">
                    <input
                        type="text"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Ad Soyad veya E-posta..."
                        className={`px-3 py-1.5 rounded-lg border text-sm outline-none ${t.input}`}
                    />
                    <button
                        type="submit"
                        className={`px-4 py-1.5 rounded-lg text-sm font-semibold cursor-pointer ${t.primaryBtn}`}
                    >
                        Ara
                    </button>
                </form>
            </div>

            {/* Öğrenci Tablosu */}
            <div className={`rounded-2xl overflow-hidden ${t.card}`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead className={t.tableHead}>
                            <tr>
                                <th className="px-4 py-3 font-bold">Ad Soyad</th>
                                <th className="px-4 py-3 font-bold">E-posta</th>
                                <th className="px-4 py-3 font-bold">Kayıt Tarihi</th>
                                <th className="px-4 py-3 font-bold">Durum</th>
                                <th className="px-4 py-3 font-bold text-right">Memur İşlemi</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${t.tableDivide}`}>
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className={`px-4 py-8 text-center text-sm ${t.muted}`}>Yükleniyor...</td>
                                </tr>
                            ) : students.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className={`px-4 py-8 text-center text-sm ${t.muted}`}>
                                        Bu filtreye uygun öğrenci kaydı bulunamadı.
                                    </td>
                                </tr>
                            ) : (
                                students.map((ogr) => (
                                    <tr key={ogr.id} className={`transition-colors ${t.tableHover}`}>
                                        <td className="px-4 py-3 font-semibold">{ogr.fullName}</td>
                                        <td className={`px-4 py-3 ${t.muted}`}>{ogr.email}</td>
                                        <td className={`px-4 py-3 text-xs ${t.muted}`}>{ogr.createdAt}</td>
                                        <td className="px-4 py-3">{renderBadge(ogr.status)}</td>
                                        <td className="px-4 py-3 text-right whitespace-nowrap">
                                            {ogr.status === 'OnayBekliyor' && (
                                                <div className="inline-flex gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleStatusChange(ogr, 'Onaylandi', `${ogr.fullName} kaydını ONAYLAMAK istediğinize emin misiniz?`)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                                    >
                                                        <Check className="w-3.5 h-3.5" /> Onayla
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleStatusChange(ogr, 'Reddedildi', `${ogr.fullName} kaydını REDDETMEK istediğinize emin misiniz?`)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                                                    >
                                                        <X className="w-3.5 h-3.5" /> Reddet
                                                    </button>
                                                </div>
                                            )}

                                            {ogr.status === 'Onaylandi' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleStatusChange(ogr, 'Pasif', `${ogr.fullName} isimli öğrenciyi Pasif (Mezun / İlişiği Kesildi) durumuna almak istediğinize emin misiniz?`)}
                                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${t.outlineSecondaryBtn}`}
                                                >
                                                    <UserX className="w-3.5 h-3.5" /> Pasife Al (Mezun)
                                                </button>
                                            )}

                                            {ogr.status === 'Pasif' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleStatusChange(ogr, 'Onaylandi', `${ogr.fullName} hesabını tekrar onaylı (aktif) duruma almak istiyor musunuz?`)}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-600 text-emerald-600 hover:bg-emerald-600 hover:text-white text-xs font-semibold cursor-pointer"
                                                >
                                                    Tekrar Aktif Et
                                                </button>
                                            )}

                                            {ogr.status === 'Reddedildi' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleStatusChange(ogr, 'OnayBekliyor', null)}
                                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${t.outlineSecondaryBtn}`}
                                                >
                                                    Kararı Geri Al
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
