import React, { useState, useMemo, useEffect } from 'react';
import { LogOut, Moon, Sun, CheckCircle, Clock, Calendar, Bell, Lock, XCircle, HelpCircle, Wrench } from 'lucide-react';
import { dormRules, generateUpcomingDays } from '../../services/mockData';
import {
    getMachines,
    createAppointment,
    cancelAppointment,
    emptyMachine,
    reportIssue
} from '../../services/studentApi';
import WelcomeTourModal from '../../components/student/WelcomeTourModal';
import IssueReportModal from '../../components/student/IssueReportModal';

export default function StudentDashboard({ user, onLogout }) {
    // Gerçek 14 günlük takvim listesi
    const calendarDays = useMemo(() => generateUpcomingDays(14), []);
    const defaultDay = calendarDays.find((d) => d.isOpen) || calendarDays[0];

    // --- SAYFANIN HAFIZASI (STATE) ---
    const [machines, setMachines] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [selectedDayObj, setSelectedDayObj] = useState(defaultDay);
    const [weeklyQuotas, setWeeklyQuotas] = useState({});

    const [selectedMachine, setSelectedMachine] = useState(null);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [isDarkMode, setIsDarkMode] = useState(false);

    const [appointments, setAppointments] = useState([]);
    const [notificationBanner, setNotificationBanner] = useState(null);

    // İlk Kullanım Rehberi ve Arıza Bildirimi Pencere (Modal) Durumları
    const [isTourOpen, setIsTourOpen] = useState(() => !localStorage.getItem('beyhekim_kyk_tour_seen'));
    const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);

    // Açılışta makineleri studentApi servisinden çek
    useEffect(() => {
        getMachines().then((data) => setMachines(data));
    }, []);

    const washingMachines = machines.filter((m) => m.type === 'washing');
    const dryingMachines = machines.filter((m) => m.type === 'drying');

    // Seçili tarihin ait olduğu haftanın güncel kotasını getirir
    const currentWeekQuota = weeklyQuotas[selectedDayObj.weekId] || {
        washing: dormRules.weeklyQuota,
        drying: dormRules.weeklyQuota
    };

    // Seçili gerçek tarih ve makinedeki saatin dolu olup olmadığını kontrol eder
    const isSlotBooked = (dateKey, machineId, slot) => {
        return appointments.some(
            (app) =>
                app.dateKey === dateKey &&
                app.machineId === machineId &&
                app.slot === slot &&
                app.status === 'Aktif'
        );
    };

    // Seçili günde makinenin tüm saatleri dolduysa kartı kırmızı gösterir
    const getMachineDynamicStatus = (machine) => {
        if (machine.status === 'bakimda') return 'bakimda';
        const bookedCount = appointments.filter(
            (app) =>
                app.dateKey === selectedDayObj.dateKey &&
                app.machineId === machine.id &&
                app.status === 'Aktif'
        ).length;
        if (bookedCount >= dormRules.workingSlots.length || machine.status === 'dolu') {
            return 'dolu';
        }
        return 'bos';
    };

    // Durum renkleri (Yeşil: Boş, Kırmızı: Dolu, Sarı: Bakımda)
    const getStatusStyle = (status) => {
        switch (status) {
            case 'bos':
                return isDarkMode
                    ? 'bg-green-950/60 border-green-500 text-green-300 hover:bg-green-900/60 cursor-pointer'
                    : 'bg-green-50 border-green-500 text-green-700 hover:bg-green-100 cursor-pointer';
            case 'dolu':
                return isDarkMode
                    ? 'bg-red-950/60 border-red-500 text-red-300 opacity-80 cursor-not-allowed'
                    : 'bg-red-50 border-red-500 text-red-700 opacity-80 cursor-not-allowed';
            case 'bakimda':
                return isDarkMode
                    ? 'bg-yellow-950/60 border-yellow-500 text-yellow-300 opacity-80 cursor-not-allowed'
                    : 'bg-yellow-50 border-yellow-500 text-yellow-700 opacity-80 cursor-not-allowed';
            default:
                return 'bg-gray-50 border-gray-500';
        }
    };

    const handleDateSelect = (dayObj) => {
        if (!dayObj.isOpen) return;
        setSelectedDayObj(dayObj);
        setSelectedSlot(null);
    };

    const handleMachineClick = (machine) => {
        const currentStatus = getMachineDynamicStatus(machine);
        if (currentStatus === 'bos') {
            setSelectedMachine(machine);
            setSelectedSlot(null);
        }
    };

    const isQuotaEmpty =
        selectedMachine?.type === 'washing'
            ? currentWeekQuota.washing === 0
            : currentWeekQuota.drying === 0;

    const handleBooking = async () => {
        if (!selectedMachine || !selectedSlot || isSubmitting) return;

        if (isSlotBooked(selectedDayObj.dateKey, selectedMachine.id, selectedSlot)) {
            setNotificationBanner('Bu saat dilimi az önce doldu, lütfen başka bir saat seçiniz.');
            return;
        }

        const isWashing = selectedMachine.type === 'washing';
        const quotaKey = isWashing ? 'washing' : 'drying';
        const hasQuota = currentWeekQuota[quotaKey] > 0;

        if (!hasQuota) return;

        setIsSubmitting(true);
        try {
            const payload = {
                dateKey: selectedDayObj.dateKey,
                fullDateLabel: selectedDayObj.fullLabel,
                weekId: selectedDayObj.weekId,
                weekBadge: selectedDayObj.weekBadge,
                machineId: selectedMachine.id,
                machineName: selectedMachine.name,
                machineType: selectedMachine.type,
                slot: selectedSlot
            };

            const res = await createAppointment(payload);

            if (res.success) {
                setAppointments((prev) => [...prev, res.appointment]);

                setWeeklyQuotas((prev) => {
                    const existing = prev[selectedDayObj.weekId] || {
                        washing: dormRules.weeklyQuota,
                        drying: dormRules.weeklyQuota
                    };
                    return {
                        ...prev,
                        [selectedDayObj.weekId]: {
                            ...existing,
                            [quotaKey]: existing[quotaKey] - 1
                        }
                    };
                });

                setNotificationBanner(
                    `Randevu onaylandı: ${selectedDayObj.fullLabel} saat ${selectedSlot} için ${selectedMachine.name} kilitlendi.`
                );
                setSelectedSlot(null);
            } else {
                setNotificationBanner(res.message || 'Bu saat dilimi az önce doldu, lütfen başka bir saat seçiniz.');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    // Randevu İptali ve Kota İadesi
    const handleCancelAppointment = async (appointmentId) => {
        const target = appointments.find((a) => a.id === appointmentId);
        if (!target || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const res = await cancelAppointment(appointmentId);
            if (res.success) {
                setAppointments((prev) => prev.filter((a) => a.id !== appointmentId));

                const quotaKey = target.machineType === 'washing' ? 'washing' : 'drying';
                setWeeklyQuotas((prev) => {
                    const existing = prev[target.weekId] || {
                        washing: dormRules.weeklyQuota,
                        drying: dormRules.weeklyQuota
                    };
                    return {
                        ...prev,
                        [target.weekId]: {
                            ...existing,
                            [quotaKey]: Math.min(dormRules.weeklyQuota, existing[quotaKey] + 1)
                        }
                    };
                });

                setNotificationBanner(
                    `${target.machineName} (${target.fullDateLabel} - ${target.slot}) randevunuz iptal edildi (En az ${dormRules.minCancelHours} saat kala kuralı) ve hakkınız iade edildi.`
                );
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    // "Makineyi Boşalttım / Çamaşırımı Aldım"
    const handleEmptyMachine = async (appointmentId) => {
        const target = appointments.find((a) => a.id === appointmentId);
        if (!target || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const res = await emptyMachine(appointmentId);
            if (res.success) {
                setAppointments((prev) => prev.filter((a) => a.id !== appointmentId));

                setNotificationBanner(
                    `${target.machineName} (${target.fullDateLabel} - ${target.slot}) boşaltıldı. Sıradaki öğrenciye "Makineniz boşaldı" tarayıcı bildirimi iletildi.`
                );
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    // Arıza Bildirimi Gönderildiğinde Çalışır
    const handleIssueReportSubmit = async (report) => {
        const res = await reportIssue(report);
        if (res.success) {
            setNotificationBanner(
                `Arıza bildirimi alındı (${report.createdAt}): ${report.machineName} için "${report.issueType}" kaydı yurt yönetimine iletildi.`
            );
        }
    };

    return (
        <div className={`min-h-screen font-sans transition-colors duration-300 ${isDarkMode ? 'bg-gray-900 text-gray-100' : 'bg-pink-50 text-gray-800'}`}>

            {/* ÜST MENÜ (NAVBAR) */}
            <div className={`${isDarkMode ? 'bg-gray-800 border-b border-gray-700' : 'bg-white'} shadow-md px-6 py-4 flex flex-wrap gap-4 justify-between items-center transition-colors duration-300`}>
                <div>
                    <h1 className="text-xl font-bold text-pink-600">Beyhekim KYK</h1>
                    <p className="text-sm opacity-75">
                        Hoş geldin, <span className="font-semibold">{user?.name || 'Öğrenci'}</span>
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    {/* Seçili Tarihin Haftasına Ait Kota Göstergesi */}
                    <div className={`flex items-center space-x-3 px-4 py-2 rounded-full font-semibold text-sm ${isDarkMode ? 'bg-pink-950 text-pink-200 border border-pink-800' : 'bg-pink-100 text-pink-800'}`}>
                        <span className="text-xs uppercase tracking-wide opacity-75">{selectedDayObj.weekBadge}:</span>
                        <span>Yıkama: {currentWeekQuota.washing}/2</span>
                        <span className="opacity-40">|</span>
                        <span>Kurutma: {currentWeekQuota.drying}/2</span>
                    </div>

                    {/* Arıza Bildir Butonu */}
                    <button
                        type="button"
                        onClick={() => setIsIssueModalOpen(true)}
                        className={`flex items-center px-3 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${isDarkMode
                                ? 'bg-amber-950/70 text-amber-300 border border-amber-700 hover:bg-amber-900/70'
                                : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                            }`}
                    >
                        <Wrench className="w-4 h-4 mr-1.5" /> Arıza Bildir
                    </button>

                    {/* İlk Kullanım Rehberi Butonu */}
                    <button
                        type="button"
                        onClick={() => setIsTourOpen(true)}
                        title="Kullanım Rehberini Aç"
                        className={`flex items-center px-3 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${isDarkMode
                                ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                    >
                        <HelpCircle className="w-4 h-4 mr-1.5 text-pink-500" /> Rehber
                    </button>

                    {/* Gece/Gündüz Modu Butonu */}
                    <button
                        type="button"
                        onClick={() => setIsDarkMode(!isDarkMode)}
                        title="Tema Değiştir"
                        className={`p-2 rounded-full cursor-pointer transition-colors ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
                    >
                        {isDarkMode ? <Sun className="w-6 h-6 text-yellow-400" /> : <Moon className="w-6 h-6 text-gray-600" />}
                    </button>

                    {/* Çıkış Butonu */}
                    <button
                        type="button"
                        onClick={() => onLogout && onLogout()}
                        className={`flex items-center text-red-500 hover:text-red-600 font-medium cursor-pointer px-2.5 py-1.5 rounded-lg transition-colors ${isDarkMode ? 'hover:bg-red-950/50' : 'hover:bg-red-50'
                            }`}
                    >
                        <LogOut className="w-5 h-5 mr-1" /> Çıkış
                    </button>
                </div>
            </div>

            {/* SİSTEM İÇİ TARAYICI BİLDİRİM BANDI */}
            {notificationBanner && (
                <div className="max-w-7xl mx-auto px-6 pt-6">
                    <div className={`flex items-center justify-between p-4 rounded-xl border ${isDarkMode ? 'bg-pink-950/70 border-pink-700 text-pink-100' : 'bg-white border-pink-300 text-gray-800 shadow-sm'}`}>
                        <div className="flex items-center space-x-3">
                            <Bell className="w-5 h-5 text-pink-500 flex-shrink-0" />
                            <p className="text-sm font-medium">{notificationBanner}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setNotificationBanner(null)}
                            className="text-xs font-bold text-pink-600 hover:underline ml-4 cursor-pointer"
                        >
                            Kapat
                        </button>
                    </div>
                </div>
            )}

            {/* GERÇEK TARİHLİ TAKVİM ŞERİDİ (14 GÜNLÜK) */}
            <div className="max-w-7xl mx-auto px-6 pt-6">
                <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} p-5 rounded-2xl shadow-sm space-y-4 transition-colors duration-300`}>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center space-x-2">
                            <Calendar className="w-5 h-5 text-pink-600" />
                            <h2 className="font-bold text-base">Tarih Seçin</h2>
                        </div>
                        <span className="text-xs opacity-75">ℹ️ Kotalar {dormRules.quotaResetInfo}.</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
                        {calendarDays.map((dayObj) => {
                            const isSelected = selectedDayObj.dateKey === dayObj.dateKey;
                            return (
                                <button
                                    type="button"
                                    key={dayObj.dateKey}
                                    onClick={() => handleDateSelect(dayObj)}
                                    disabled={!dayObj.isOpen}
                                    className={`p-3 rounded-xl text-left transition-all border flex flex-col justify-between ${!dayObj.isOpen
                                            ? isDarkMode
                                                ? 'bg-gray-900 border-gray-700 text-gray-500 cursor-not-allowed'
                                                : 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
                                            : isSelected
                                                ? 'bg-pink-600 border-pink-600 text-white shadow-md shadow-pink-200/40 cursor-pointer'
                                                : isDarkMode
                                                    ? 'bg-gray-700 border-gray-600 text-gray-200 hover:border-pink-400 cursor-pointer'
                                                    : 'bg-pink-50/50 border-pink-200 text-gray-700 hover:bg-pink-100 cursor-pointer'
                                        }`}
                                >
                                    <div className="flex items-center justify-between w-full mb-1">
                                        <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${!dayObj.isOpen
                                                ? isDarkMode
                                                    ? 'bg-gray-800 text-gray-500'
                                                    : 'bg-gray-200 text-gray-500'
                                                : isSelected
                                                    ? 'bg-pink-500 text-white'
                                                    : isDarkMode
                                                        ? 'bg-pink-950 text-pink-300'
                                                        : 'bg-pink-100 text-pink-700'
                                            }`}>
                                            {!dayObj.isOpen ? 'Kapalı' : dayObj.isToday ? 'Bugün' : dayObj.weekBadge}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="font-bold text-base leading-tight">
                                            {dayObj.dayNumber} {dayObj.monthShort}
                                        </p>
                                        <p className={`text-xs mt-0.5 ${isSelected ? 'text-pink-100' : 'opacity-75'}`}>
                                            {dayObj.dayName}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* ANA İÇERİK */}
            <div className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* SOL TARAF: MAKİNE LİSTELERİ */}
                <div className="lg:col-span-2 space-y-8">

                    {/* Çamaşır Makineleri */}
                    <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} p-6 rounded-2xl shadow-sm transition-colors duration-300`}>
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold">Çamaşır Makineleri ({selectedDayObj.fullLabel})</h2>
                            <span className="text-xs opacity-70">14 Makine</span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {washingMachines.map((machine) => {
                                const dynamicStatus = getMachineDynamicStatus(machine);
                                return (
                                    <div
                                        key={machine.id}
                                        onClick={() => handleMachineClick(machine)}
                                        className={`border-2 rounded-xl p-4 text-center transition-all ${getStatusStyle(dynamicStatus)} ${selectedMachine?.id === machine.id ? 'ring-4 ring-pink-400' : ''}`}
                                    >
                                        <p className="font-bold text-sm">{machine.name}</p>
                                        <p className="text-xs font-semibold uppercase mt-1">{dynamicStatus}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Kurutma Makineleri */}
                    <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} p-6 rounded-2xl shadow-sm transition-colors duration-300`}>
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold">Kurutma Makineleri ({selectedDayObj.fullLabel})</h2>
                            <span className="text-xs opacity-70">10 Makine</span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {dryingMachines.map((machine) => {
                                const dynamicStatus = getMachineDynamicStatus(machine);
                                return (
                                    <div
                                        key={machine.id}
                                        onClick={() => handleMachineClick(machine)}
                                        className={`border-2 rounded-xl p-4 text-center transition-all ${getStatusStyle(dynamicStatus)} ${selectedMachine?.id === machine.id ? 'ring-4 ring-pink-400' : ''}`}
                                    >
                                        <p className="font-bold text-sm">{machine.name}</p>
                                        <p className="text-xs font-semibold uppercase mt-1">{dynamicStatus}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                </div>

                {/* SAĞ TARAF: AKTİF RANDEVULARIM & RANDEVU OLUŞTURMA PANELİ */}
                <div className="lg:col-span-1 space-y-6">

                    {/* AKTİF RANDEVULARIM KARTI */}
                    {appointments.length > 0 && (
                        <div className={`${isDarkMode ? 'bg-gray-800 border border-pink-800' : 'bg-white border border-pink-200'} p-6 rounded-2xl shadow-sm transition-colors duration-300`}>
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-lg font-bold text-pink-600">Aktif Randevularım</h2>
                                <span className="text-xs opacity-70">İptal: En az {dormRules.minCancelHours} saat önce</span>
                            </div>

                            <div className="space-y-3">
                                {appointments.map((app) => (
                                    <div
                                        key={app.id}
                                        className={`p-4 rounded-xl border ${isDarkMode ? 'bg-gray-900 border-gray-700' : 'bg-pink-50 border-pink-200'}`}
                                    >
                                        <div className="flex justify-between items-start mb-3">
                                            <div>
                                                <span className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded ${isDarkMode ? 'bg-pink-950 text-pink-300' : 'bg-pink-200 text-pink-800'}`}>
                                                    {app.weekBadge}
                                                </span>
                                                <p className="font-bold text-sm mt-1">{app.machineName}</p>
                                                <p className="text-xs opacity-75">{app.fullDateLabel} • Saat {app.slot}</p>
                                            </div>
                                            <span className="text-xs font-bold px-2 py-1 rounded bg-green-100 text-green-700">
                                                Aktif
                                            </span>
                                        </div>

                                        <div className="space-y-2">
                                            <button
                                                type="button"
                                                disabled={isSubmitting}
                                                onClick={() => handleEmptyMachine(app.id)}
                                                className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                                            >
                                                Makineyi Boşalttım (Çamaşırımı Aldım)
                                            </button>

                                            <button
                                                type="button"
                                                disabled={isSubmitting}
                                                onClick={() => handleCancelAppointment(app.id)}
                                                className={`w-full py-1.5 px-3 text-xs font-bold rounded-lg transition-colors flex items-center justify-center cursor-pointer disabled:opacity-60 ${isDarkMode
                                                        ? 'bg-red-950/70 hover:bg-red-900/70 text-red-300 border border-red-800'
                                                        : 'bg-red-100 hover:bg-red-200 text-red-700'
                                                    }`}
                                            >
                                                <XCircle className="w-3.5 h-3.5 mr-1" /> Randevuyu İptal Et (Hak İade)
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* RANDEVU OLUŞTURMA KARTI */}
                    <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} p-6 rounded-2xl shadow-sm sticky top-6 transition-colors duration-300`}>
                        <h2 className="text-xl font-bold mb-6">Randevu Oluştur</h2>

                        {!selectedMachine ? (
                            <div className="text-center py-10 opacity-60">
                                <CheckCircle className="w-12 h-12 mx-auto mb-3 text-pink-400" />
                                <p className="text-sm">
                                    <strong>{selectedDayObj.fullLabel}</strong> için sol taraftan yeşil (Boş) bir makine seçin.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-pink-950/50 border-pink-800' : 'bg-pink-50 border-pink-200'}`}>
                                    <p className="text-xs text-pink-600 font-semibold">{selectedDayObj.fullLabel} İçin Seçilen:</p>
                                    <p className="text-lg font-bold">{selectedMachine.name}</p>
                                </div>

                                <div>
                                    <p className="text-sm font-semibold mb-3 opacity-80">Saat Seçin (40 Dk. Yıkama)</p>
                                    <div className="grid grid-cols-2 gap-3">
                                        {dormRules.workingSlots.map((slot) => {
                                            const booked = isSlotBooked(selectedDayObj.dateKey, selectedMachine.id, slot);
                                            const isSelected = selectedSlot === slot;

                                            return (
                                                <button
                                                    type="button"
                                                    key={slot}
                                                    disabled={booked}
                                                    onClick={() => setSelectedSlot(slot)}
                                                    className={`flex items-center justify-center py-2.5 px-2 border-2 rounded-lg font-medium text-sm transition-all ${booked
                                                            ? isDarkMode
                                                                ? 'bg-red-950/70 border-red-600 text-red-300 cursor-not-allowed'
                                                                : 'bg-red-100 border-red-400 text-red-700 cursor-not-allowed'
                                                            : isSelected
                                                                ? 'border-pink-500 bg-pink-500 text-white cursor-pointer'
                                                                : isDarkMode
                                                                    ? 'border-gray-600 text-gray-200 hover:border-pink-400 cursor-pointer'
                                                                    : 'border-gray-200 text-gray-700 hover:border-pink-300 cursor-pointer'
                                                        }`}
                                                >
                                                    {booked ? (
                                                        <>
                                                            <Lock className="w-3.5 h-3.5 mr-1.5" /> {slot} (Dolu)
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Clock className="w-4 h-4 mr-1.5" /> {slot}
                                                        </>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleBooking}
                                    disabled={!selectedSlot || isQuotaEmpty || isSubmitting}
                                    className={`w-full py-3 rounded-xl font-bold text-white transition-all ${!selectedSlot || isQuotaEmpty || isSubmitting
                                            ? isDarkMode
                                                ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                                                : 'bg-gray-300 cursor-not-allowed'
                                            : 'bg-pink-600 hover:bg-pink-700 shadow-lg shadow-pink-200/40 cursor-pointer'
                                        }`}
                                >
                                    {isSubmitting
                                        ? 'Onaylanıyor...'
                                        : isQuotaEmpty
                                            ? `${selectedDayObj.weekBadge} Kotanız Doldu`
                                            : 'Randevuyu Onayla'}
                                </button>
                            </div>
                        )}
                    </div>

                </div>
            </div>

            {/* İLK KULLANIM REHBERİ PENCERESİ */}
            <WelcomeTourModal
                isOpen={isTourOpen}
                onClose={() => setIsTourOpen(false)}
                isDarkMode={isDarkMode}
            />

            {/* ARIZA BİLDİRİM PENCERESİ */}
            <IssueReportModal
                isOpen={isIssueModalOpen}
                onClose={() => setIsIssueModalOpen(false)}
                onSubmitReport={handleIssueReportSubmit}
                isDarkMode={isDarkMode}
            />
        </div>
    );
}