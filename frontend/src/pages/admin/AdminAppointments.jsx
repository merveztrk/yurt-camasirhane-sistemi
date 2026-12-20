// src/pages/admin/AdminAppointments.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { getAdminAppointments, getAppointmentsExcelUrl } from '../../services/adminApi';
import { ADMIN_THEMES } from './adminTheme';

const MIN_DATE = '2025-01-01';
const MAX_DATE = '2030-12-31';

const validateDateInput = (value) => {
    if (!value) return { valid: true, message: '' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return { valid: false, message: 'Lütfen GG.AA.YYYY formatında geçerli bir tarih girin.' };
    }
    if (value < MIN_DATE || value > MAX_DATE) {
        return { valid: false, message: 'Lütfen 01.01.2025 ile 31.12.2030 arasında geçerli bir tarih girin.' };
    }
    const [y, m, d] = value.split('-').map(Number);
    const parsed = new Date(y, m - 1, d);
    if (parsed.getFullYear() !== y || parsed.getMonth() !== m - 1 || parsed.getDate() !== d) {
        return { valid: false, message: 'Geçersiz takvim tarihi girdiniz.' };
    }
    return { valid: true, message: '' };
};

export default function AdminAppointments({ theme = 'pink', onError, onUnauthorized }) {
    const t = ADMIN_THEMES[theme] || ADMIN_THEMES.pink;

    const [dateInput, setDateInput] = useState('');
    const [machineTypeInput, setMachineTypeInput] = useState('all');
    const [statusInput, setStatusInput] = useState('Tumu');

    const [appliedFilters, setAppliedFilters] = useState({ date: '', machineType: 'all', status: 'Tumu' });
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadAppointments = useCallback(async (filters) => {
        setLoading(true);
        try {
            const res = await getAdminAppointments(filters);
            if (res.unauthorized) {
                onUnauthorized && onUnauthorized();
                return;
            }
            if (res.success === false) {
                onError && onError(res.message || 'Randevular getirilemedi.');
                setAppointments([]);
                return;
            }
            setAppointments(Array.isArray(res.items) ? res.items : []);
        } finally {
            setLoading(false);
        }
    }, [onError, onUnauthorized]);

    useEffect(() => {
        loadAppointments(appliedFilters);
    }, [appliedFilters, loadAppointments]);

    const handleFilterSubmit = (e) => {
        e.preventDefault();
        const check = validateDateInput(dateInput);
        if (!check.valid) {
            onError && onError(check.message);
            return;
        }
        setAppliedFilters({
            date: dateInput,
            machineType: machineTypeInput,
            status: statusInput
        });
    };

    const handleClear = () => {
        setDateInput('');
        setMachineTypeInput('all');
        setStatusInput('Tumu');
        setAppliedFilters({ date: '', machineType: 'all', status: 'Tumu' });
    };

    const handleExcelClick = (e) => {
        const check = validateDateInput(appliedFilters.date);
        if (!check.valid) {
            e.preventDefault();
            onError && onError(check.message);
        }
    };

    const renderStatusBadge = (status) => {
        if (status === 'Aktif') {
            return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-blue-600 text-white">Aktif</span>;
        }
        if (status === 'Tamamlandi') {
            return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-600 text-white">Tamamlandı</span>;
        }
        return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-red-600 text-white">İptal Edildi</span>;
    };

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                    <h1 className="text-2xl font-bold">Öğrenci Randevuları ve Hareket Dökümü</h1>
                    <p className={`text-xs mt-0.5 ${t.muted}`}>
                        Aktif, tamamlanan ve iptal edilen tüm çamaşır/kurutma randevuları ile işlem zamanları
                    </p>
                </div>

                <a
                    href={getAppointmentsExcelUrl({ date: appliedFilters.date, status: appliedFilters.status })}
                    onClick={handleExcelClick}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors"
                >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Excel İndir (.xlsx — 3 Sekme)</span>
                </a>
            </div>

            {/* Filtre Çubuğu */}
            <div className={`rounded-2xl p-4 mb-4 ${t.card}`}>
                <form onSubmit={handleFilterSubmit} noValidate className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <div>
                        <label className="block text-xs font-semibold mb-1">Tarih (Boş bırakılırsa tümü)</label>
                        <input
                            type="date"
                            min={MIN_DATE}
                            max={MAX_DATE}
                            value={dateInput}
                            onChange={(e) => setDateInput(e.target.value)}
                            className={`w-full px-3 py-1.5 rounded-lg border text-sm outline-none ${t.input}`}
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold mb-1">Makine Türü</label>
                        <select
                            value={machineTypeInput}
                            onChange={(e) => setMachineTypeInput(e.target.value)}
                            className={`w-full px-3 py-1.5 rounded-lg border text-sm outline-none ${t.input}`}
                        >
                            <option value="all">Tümü (Çamaşır + Kurutma)</option>
                            <option value="washing">Sadece Çamaşır</option>
                            <option value="drying">Sadece Kurutma</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold mb-1">Durum</label>
                        <select
                            value={statusInput}
                            onChange={(e) => setStatusInput(e.target.value)}
                            className={`w-full px-3 py-1.5 rounded-lg border text-sm outline-none ${t.input}`}
                        >
                            <option value="Tumu">Tümü</option>
                            <option value="Aktif">Aktif</option>
                            <option value="Tamamlandi">Tamamlandı</option>
                            <option value="IptalEdildi">İptal Edildi</option>
                        </select>
                    </div>

                    <div className="flex gap-2">
                        <button
                            type="submit"
                            className={`flex-1 py-1.5 px-3 rounded-lg text-sm font-semibold cursor-pointer ${t.primaryBtn}`}
                        >
                            Filtrele
                        </button>
                        <button
                            type="button"
                            onClick={handleClear}
                            className={`py-1.5 px-3 rounded-lg text-sm font-semibold cursor-pointer ${t.outlineSecondaryBtn}`}
                        >
                            Temizle
                        </button>
                    </div>
                </form>
            </div>

            {/* Randevu Tablosu */}
            <div className={`rounded-2xl overflow-hidden ${t.card}`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead className={t.tableHead}>
                            <tr>
                                <th className="px-4 py-3 font-bold">ID</th>
                                <th className="px-4 py-3 font-bold">Öğrenci Ad Soyad</th>
                                <th className="px-4 py-3 font-bold">Makine &amp; Tür</th>
                                <th className="px-4 py-3 font-bold">Randevu Tarihi / Seans</th>
                                <th className="px-4 py-3 font-bold">Randevu Alma Zamanı</th>
                                <th className="px-4 py-3 font-bold">Durum</th>
                                <th className="px-4 py-3 font-bold">Boşaltma / İptal Zamanı</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${t.tableDivide}`}>
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className={`px-4 py-8 text-center ${t.muted}`}>Yükleniyor...</td>
                                </tr>
                            ) : appointments.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className={`px-4 py-8 text-center ${t.muted}`}>
                                        Seçilen kriterlere uygun randevu bulunamadı.
                                    </td>
                                </tr>
                            ) : (
                                appointments.map((r) => (
                                    <tr key={r.id} className={`transition-colors ${t.tableHover}`}>
                                        <td className={`px-4 py-3 font-bold ${t.muted}`}>#{r.id}</td>
                                        <td className="px-4 py-3 font-semibold">{r.studentName}</td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <span
                                                className={`px-2 py-0.5 rounded-md text-xs font-bold ${r.machineType === 'washing'
                                                    ? 'bg-blue-600 text-white'
                                                    : 'bg-sky-400 text-gray-900'
                                                    }`}
                                            >
                                                {r.machineId}
                                            </span>
                                            <span className="ml-1.5">{r.machineTypeLabel}</span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="font-semibold">
                                                {r.dateKey} {r.fullDateLabel ? `(${r.fullDateLabel})` : ''}
                                            </div>
                                            <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-gray-800 text-white text-[11px] font-bold">
                                                {r.slot}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">{r.createdAt}</td>
                                        <td className="px-4 py-3">{renderStatusBadge(r.status)}</td>
                                        <td className="px-4 py-3">
                                            {r.completedAt ? (
                                                <div className="text-emerald-600 font-semibold text-xs">Boşaltma: {r.completedAt}</div>
                                            ) : r.cancelledAt ? (
                                                <div className="text-red-600 font-semibold text-xs">İptal: {r.cancelledAt}</div>
                                            ) : (
                                                <span className={t.muted}>-</span>
                                            )}
                                            {r.note && (
                                                <div className={`text-[11px] mt-0.5 ${t.muted}`}>{r.note}</div>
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
