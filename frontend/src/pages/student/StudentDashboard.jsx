import React, { useState, useMemo, useEffect } from 'react';
import { LogOut, CheckCircle, Clock, Calendar, Bell, Lock, XCircle, HelpCircle, Wrench, AlertTriangle } from 'lucide-react';
import { dormRules, generateUpcomingDays } from '../../services/mockData';
import {
    getMachines,
    createAppointment,
    cancelAppointment,
    emptyMachine,
    reportIssue,
    getAppointments,
    getOccupiedSlots,
    getQuota,
    getEmergencyStatus,
    getNotifications,
    markNotificationRead,
    getIssues
} from '../../services/studentApi';
import WelcomeTourModal from '../../components/student/WelcomeTourModal';
import IssueReportModal from '../../components/student/IssueReportModal';

// 3 Tema Paleti (Pembe, Açık Adaçayı Yeşili ve Yenilenmiş Mat Koyu Mod)
const THEME_CONFIG = {
    pink: {
        id: 'pink',
        label: 'Pembe',
        dotClass: 'bg-pink-500',
        pageBg: 'bg-[#FDF2F7] text-gray-800',
        navbarBg: 'bg-white border-b border-pink-100 shadow-xs',
        cardBg: 'bg-white border border-pink-100/80 shadow-xs',
        brandText: 'text-pink-600',
        iconAccent: 'text-pink-600',
        quotaPill: 'bg-pink-100 text-pink-800',
        bannerBox: 'bg-white border-pink-300 text-gray-800 shadow-xs',
        daySelected: 'bg-pink-600 border-pink-600 text-white shadow-md shadow-pink-200/60',
        daySelectedSub: 'text-pink-100',
        dayBadgeSelected: 'bg-pink-500 text-white',
        dayDefault: 'bg-[#FBE8F0]/70 border-pink-200/80 text-gray-700 hover:bg-pink-100',
        dayBadgeDefault: 'bg-pink-100 text-pink-700',
        dayClosed: 'bg-gray-100 border-gray-200 text-gray-400',
        dayBadgeClosed: 'bg-gray-200 text-gray-500',
        selectedRing: 'ring-4 ring-pink-400',
        infoBox: 'bg-pink-50 border-pink-200',
        infoBoxLabel: 'text-pink-600',
        slotSelected: 'border-pink-500 bg-pink-500 text-white',
        slotDefault: 'border-gray-200 text-gray-700 hover:border-pink-300',
        primaryBtn: 'bg-pink-600 hover:bg-pink-700 text-white shadow-lg shadow-pink-200/60',
        disabledBtn: 'bg-gray-300 text-white',
        activeAppCard: 'bg-pink-50 border-pink-200',
        activeAppBadge: 'bg-pink-200 text-pink-800',
        guideBtn: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
        issueBtn: 'bg-amber-100 text-amber-800 hover:bg-amber-200',
        logoutHover: 'hover:bg-red-50'
    },
    light: {
        id: 'light',
        label: 'Açık',
        dotClass: 'bg-[#6BB38A]',
        pageBg: 'bg-[#F3F7F4] text-gray-800',
        navbarBg: 'bg-white border-b border-[#E1EBE4] shadow-xs',
        cardBg: 'bg-white border border-[#E1EBE4] shadow-xs',
        brandText: 'text-[#3D7A57]',
        iconAccent: 'text-[#4E966C]',
        quotaPill: 'bg-[#E6F2EA] text-[#2F6345]',
        bannerBox: 'bg-white border-[#B9D8C4] text-gray-800 shadow-xs',
        daySelected: 'bg-[#559E74] border-[#559E74] text-white shadow-md shadow-[#559E74]/25',
        daySelectedSub: 'text-[#E3F3E9]',
        dayBadgeSelected: 'bg-[#43825E] text-white',
        dayDefault: 'bg-[#EBF2ED] border-[#D5E3D9] text-gray-700 hover:bg-[#DFECE3]',
        dayBadgeDefault: 'bg-[#DCECE1] text-[#2F6345]',
        dayClosed: 'bg-gray-100 border-gray-200 text-gray-400',
        dayBadgeClosed: 'bg-gray-200 text-gray-500',
        selectedRing: 'ring-4 ring-[#7BC29A]',
        infoBox: 'bg-[#EEF6F1] border-[#CBE0D2]',
        infoBoxLabel: 'text-[#3D7A57]',
        slotSelected: 'border-[#559E74] bg-[#559E74] text-white',
        slotDefault: 'border-gray-200 text-gray-700 hover:border-[#7BC29A]',
        primaryBtn: 'bg-[#559E74] hover:bg-[#468761] text-white shadow-lg shadow-[#559E74]/25',
        disabledBtn: 'bg-gray-300 text-white',
        activeAppCard: 'bg-[#EEF6F1] border-[#CBE0D2]',
        activeAppBadge: 'bg-[#D5E9DC] text-[#2F6345]',
        guideBtn: 'bg-[#EBF2ED] text-[#2F6345] hover:bg-[#DFECE3]',
        issueBtn: 'bg-amber-100 text-amber-800 hover:bg-amber-200',
        logoutHover: 'hover:bg-red-50'
    },
    dark: {
        id: 'dark',
        label: 'Koyu',
        dotClass: 'bg-[#9BD4B0]',
        pageBg: 'bg-[#121413] text-[#F1F5F2]',
        navbarBg: 'bg-[#1C1F1D] border-b border-[#2A2F2C]',
        cardBg: 'bg-[#1C1F1D] border border-[#2A2F2C]',
        brandText: 'text-[#9BD4B0]',
        iconAccent: 'text-[#9BD4B0]',
        quotaPill: 'bg-[#252A27] text-[#9BD4B0] border border-[#343C37]',
        bannerBox: 'bg-[#1C1F1D] border-[#3B5947] text-[#E6EFE9]',
        daySelected: 'bg-[#9BD4B0] border-[#9BD4B0] text-[#111914] shadow-md shadow-black/30',
        daySelectedSub: 'text-[#1E3024] font-semibold',
        dayBadgeSelected: 'bg-[#1C2E23] text-[#A8DFBC]',
        dayDefault: 'bg-[#252A27] border-[#323834] text-[#D4DDD7] hover:bg-[#2D332F] hover:border-[#49574E]',
        dayBadgeDefault: 'bg-[#1C1F1D] text-[#9BD4B0]',
        dayClosed: 'bg-[#171A18] border-[#232724] text-[#5C6660]',
        dayBadgeClosed: 'bg-[#202421] text-[#5C6660]',
        selectedRing: 'ring-4 ring-[#9BD4B0]/60',
        infoBox: 'bg-[#252A27] border-[#343C37]',
        infoBoxLabel: 'text-[#9BD4B0]',
        slotSelected: 'border-[#9BD4B0] bg-[#9BD4B0] text-[#111914] font-bold',
        slotDefault: 'border-[#323834] bg-[#252A27] text-[#D4DDD7] hover:border-[#9BD4B0]/60',
        primaryBtn: 'bg-[#9BD4B0] hover:bg-[#88C79F] text-[#111914] shadow-lg shadow-black/30',
        disabledBtn: 'bg-[#252A27] text-[#5C6660]',
        activeAppCard: 'bg-[#252A27] border-[#343C37]',
        activeAppBadge: 'bg-[#1C2E23] text-[#9BD4B0]',
        guideBtn: 'bg-[#252A27] text-[#D4DDD7] hover:bg-[#2F3632] border border-[#323834]',
        issueBtn: 'bg-[#292418] text-[#E6C67A] border border-[#4A3F25] hover:bg-[#332C1D]',
        logoutHover: 'hover:bg-[#2B1B1D]'
    }
};

export default function StudentDashboard({ user, onLogout, theme = 'pink', onThemeChange }) {
    const activeTheme = THEME_CONFIG[theme] || THEME_CONFIG.pink;
    const isDark = theme === 'dark';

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

    const [appointments, setAppointments] = useState([]);
    const [occupiedSlots, setOccupiedSlots] = useState([]);
    const [issues, setIssues] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [emergencyStatus, setEmergencyStatus] = useState({ isEmergency: false, reason: '' });
    const [notificationBanner, setNotificationBanner] = useState(null);

    // İlk Kullanım Rehberi ve Arıza Bildirimi Pencere (Modal) Durumları
    const [isTourOpen, setIsTourOpen] = useState(() => !localStorage.getItem('beyhekim_kyk_tour_seen'));
    const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);

    const refreshData = async (weekId = selectedDayObj.weekId) => {
        try {
            const [mData, aData, oData, iData, eData, nData, qData] = await Promise.all([
                getMachines(),
                getAppointments(),
                getOccupiedSlots(),
                getIssues(),
                getEmergencyStatus(),
                getNotifications(),
                getQuota(weekId)
            ]);
            setMachines(Array.isArray(mData) ? mData : []);
            setAppointments(Array.isArray(aData) ? aData : []);
            setOccupiedSlots(Array.isArray(oData) ? oData : []);
            setIssues(Array.isArray(iData) ? iData : []);
            if (eData && typeof eData.isEmergency === 'boolean') {
                setEmergencyStatus({ isEmergency: eData.isEmergency, reason: eData.reason || '' });
            }
            setNotifications(Array.isArray(nData) ? nData : []);
            if (qData && typeof qData.washing === 'number') {
                setWeeklyQuotas((prev) => ({
                    ...prev,
                    [weekId]: { washing: qData.washing, drying: qData.drying }
                }));
            }
        } catch {
            // Ağ hatasında mevcut ekranı koru
        }
    };

    useEffect(() => {
        refreshData(selectedDayObj.weekId);
    }, [selectedDayObj.weekId]);

    const activeAppointments = appointments.filter((app) => app.status === 'Aktif');
    const pastAppointments = appointments.filter((app) => app.status !== 'Aktif');
    const unreadNotifications = notifications.filter((n) => !n.isRead);

    const washingMachines = machines.filter((m) => m.type === 'washing');
    const dryingMachines = machines.filter((m) => m.type === 'drying');

    const currentWeekQuota = weeklyQuotas[selectedDayObj.weekId] || {
        washing: dormRules.weeklyQuota,
        drying: dormRules.weeklyQuota
    };

    const isSlotBooked = (dateKey, machineId, slot) => {
        return occupiedSlots.some(
            (s) => s.dateKey === dateKey && s.machineId === machineId && s.slot === slot
        );
    };

    const getMachineDynamicStatus = (machine) => {
        if (emergencyStatus.isEmergency) return 'bakimda';
        if (machine.status === 'bakimda') return 'bakimda';
        const bookedCount = occupiedSlots.filter(
            (s) => s.dateKey === selectedDayObj.dateKey && s.machineId === machine.id
        ).length;
        if (bookedCount >= dormRules.workingSlots.length || machine.status === 'dolu') {
            return 'dolu';
        }
        return 'bos';
    };

    // Durum renkleri (Koyu modda göz yormayan mat tonlar, açık/pembe modda canlı tonlar)
    const getStatusStyle = (status) => {
        switch (status) {
            case 'bos':
                return isDark
                    ? 'bg-[#192820] border-[#387553] text-[#9BD4B0] hover:bg-[#203329] cursor-pointer'
                    : 'bg-green-50 border-green-500 text-green-700 hover:bg-green-100 cursor-pointer';
            case 'dolu':
                return isDark
                    ? 'bg-[#2B1B1D] border-[#8A3B42] text-[#E5989E] opacity-85 cursor-not-allowed'
                    : 'bg-red-50 border-red-500 text-red-700 opacity-80 cursor-not-allowed';
            case 'bakimda':
                return isDark
                    ? 'bg-[#292418] border-[#8C7032] text-[#E6C67A] opacity-85 cursor-not-allowed'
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
                await refreshData(selectedDayObj.weekId);
                setNotificationBanner(
                    `Randevu onaylandı: ${selectedDayObj.fullLabel} saat ${selectedSlot} için ${selectedMachine.name} kilitlendi.`
                );
                setSelectedSlot(null);
            } else {
                setNotificationBanner(res.message || 'Bu saat dilimi az önce doldu, lütfen başka bir saat seçiniz.');
            }
        } catch (error) {
            setNotificationBanner(error?.message || 'Randevu oluşturulurken bir sorun oluştu. Lütfen tekrar deneyin.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCancelAppointment = async (appointmentId) => {
        const target = appointments.find((a) => a.id === appointmentId);
        if (!target || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const res = await cancelAppointment(appointmentId);
            if (res.success) {
                await refreshData(selectedDayObj.weekId);
                setNotificationBanner(
                    `${target.machineName} (${target.fullDateLabel} - ${target.slot}) randevunuz iptal edildi ve hakkınız iade edildi.`
                );
            } else {
                setNotificationBanner(res.message || 'Randevu iptal edilemedi.');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleEmptyMachine = async (appointmentId) => {
        const target = appointments.find((a) => a.id === appointmentId);
        if (!target || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const res = await emptyMachine(appointmentId);
            if (res.success) {
                await refreshData(selectedDayObj.weekId);
                setNotificationBanner(
                    `${target.machineName} (${target.fullDateLabel} - ${target.slot}) boşaltıldı. Sıradaki öğrenciye "Makineniz boşaldı" tarayıcı bildirimi iletildi.`
                );
            } else {
                setNotificationBanner(res.message || 'İşlem tamamlanamadı.');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleIssueReportSubmit = async (report) => {
        const res = await reportIssue(report);
        if (res.success) {
            await refreshData(selectedDayObj.weekId);
            setNotificationBanner(
                `Arıza bildirimi alındı (${report.createdAt}): ${report.machineName} için "${report.issueType}" kaydı yurt yönetimine iletildi.`
            );
        } else {
            setNotificationBanner(res.message || 'Arıza bildirimi gönderilemedi.');
        }
    };

    const handleDismissNotification = async (id) => {
        await markNotificationRead(id);
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    };

    return (
        <div className={`min-h-screen font-sans transition-colors duration-300 ${activeTheme.pageBg}`}>

            {/* ÜST MENÜ (NAVBAR) */}
            <div className={`${activeTheme.navbarBg} px-6 py-4 flex flex-wrap gap-4 justify-between items-center transition-colors duration-300`}>
                <div>
                    <h1 className={`text-xl font-bold ${activeTheme.brandText}`}>Beyhekim KYK</h1>
                    <p className="text-sm opacity-75">
                        Hoş geldin, <span className="font-semibold">{user?.name || 'Öğrenci'}</span>
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    {/* Seçili Tarihin Haftasına Ait Kota Göstergesi */}
                    <div className={`flex items-center space-x-3 px-4 py-2 rounded-full font-semibold text-sm ${activeTheme.quotaPill}`}>
                        <span className="text-xs uppercase tracking-wide opacity-75">{selectedDayObj.weekBadge}:</span>
                        <span>Yıkama: {currentWeekQuota.washing}/2</span>
                        <span className="opacity-40">|</span>
                        <span>Kurutma: {currentWeekQuota.drying}/2</span>
                    </div>

                    {/* 3'lü Tema Seçici (Pembe / Açık / Koyu) */}
                    <div
                        className={`flex items-center p-1 rounded-full border ${isDark ? 'bg-[#121413] border-[#2A2F2C]' : 'bg-gray-100/90 border-gray-200'
                            }`}
                        title="Tema Seçin"
                    >
                        {Object.values(THEME_CONFIG).map((t) => {
                            const isSelected = theme === t.id;
                            return (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => onThemeChange && onThemeChange(t.id)}
                                    className={`flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${isSelected
                                        ? isDark
                                            ? 'bg-[#252A27] text-[#F1F5F2] shadow-xs'
                                            : 'bg-white text-gray-800 shadow-xs'
                                        : 'opacity-65 hover:opacity-100'
                                        }`}
                                >
                                    <span className={`w-2.5 h-2.5 rounded-full ${t.dotClass}`} />
                                    <span>{t.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Arıza Bildir Butonu */}
                    <button
                        type="button"
                        onClick={() => setIsIssueModalOpen(true)}
                        className={`flex items-center px-3 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${activeTheme.issueBtn}`}
                    >
                        <Wrench className="w-4 h-4 mr-1.5" /> Arıza Bildir
                    </button>

                    {/* İlk Kullanım Rehberi Butonu */}
                    <button
                        type="button"
                        onClick={() => setIsTourOpen(true)}
                        title="Kullanım Rehberini Aç"
                        className={`flex items-center px-3 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${activeTheme.guideBtn}`}
                    >
                        <HelpCircle className={`w-4 h-4 mr-1.5 ${activeTheme.iconAccent}`} /> Rehber
                    </button>

                    {/* Çıkış Butonu */}
                    <button
                        type="button"
                        onClick={() => onLogout && onLogout()}
                        className={`flex items-center text-red-500 hover:text-red-400 font-medium cursor-pointer px-2.5 py-1.5 rounded-lg transition-colors ${activeTheme.logoutHover}`}
                    >
                        <LogOut className="w-5 h-5 mr-1" /> Çıkış
                    </button>
                </div>
            </div>

            {/* ACİL DURUM KAPANIŞ BANDI (Memur panelinden aktif edildiğinde) */}
            {emergencyStatus.isEmergency && (
                <div className="max-w-7xl mx-auto px-6 pt-6">
                    <div className="flex items-start space-x-3 p-4 rounded-xl border-2 border-red-500 bg-red-50 text-red-800 shadow-xs">
                        <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="font-bold text-sm">Çamaşırhane Acil Durum Nedeniyle Geçici Olarak Kapalıdır</p>
                            <p className="text-xs mt-0.5">{emergencyStatus.reason || 'Yurt idaresi tarafından randevu alımı durdurulmuştur.'}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* SUNUCUDAN GELEN OKUNMAMIŞ BİLDİRİMLER ("Makineniz boşaldı", acil iptal vb.) */}
            {unreadNotifications.length > 0 && (
                <div className="max-w-7xl mx-auto px-6 pt-4 space-y-2">
                    {unreadNotifications.map((n) => (
                        <div key={n.id} className={`flex items-center justify-between p-3.5 rounded-xl border ${activeTheme.bannerBox}`}>
                            <div className="flex items-center space-x-3">
                                <Bell className={`w-4 h-4 flex-shrink-0 ${activeTheme.iconAccent}`} />
                                <div>
                                    <p className="text-sm font-medium">{n.message}</p>
                                    <p className="text-[11px] opacity-60">{n.createdAt}</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleDismissNotification(n.id)}
                                className={`text-xs font-bold hover:underline ml-4 cursor-pointer ${activeTheme.iconAccent}`}
                            >
                                Okundu
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* SİSTEM İÇİ TARAYICI BİLDİRİM BANDI */}
            {notificationBanner && (
                <div className="max-w-7xl mx-auto px-6 pt-6">
                    <div className={`flex items-center justify-between p-4 rounded-xl border ${activeTheme.bannerBox}`}>
                        <div className="flex items-center space-x-3">
                            <Bell className={`w-5 h-5 flex-shrink-0 ${activeTheme.iconAccent}`} />
                            <p className="text-sm font-medium">{notificationBanner}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setNotificationBanner(null)}
                            className={`text-xs font-bold hover:underline ml-4 cursor-pointer ${activeTheme.iconAccent}`}
                        >
                            Kapat
                        </button>
                    </div>
                </div>
            )}

            {/* GERÇEK TARİHLİ TAKVİM ŞERİDİ (14 GÜNLÜK) */}
            <div className="max-w-7xl mx-auto px-6 pt-6">
                <div className={`${activeTheme.cardBg} p-5 rounded-2xl space-y-4 transition-colors duration-300`}>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center space-x-2">
                            <Calendar className={`w-5 h-5 ${activeTheme.iconAccent}`} />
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
                                        ? `${activeTheme.dayClosed} cursor-not-allowed`
                                        : isSelected
                                            ? `${activeTheme.daySelected} cursor-pointer`
                                            : `${activeTheme.dayDefault} cursor-pointer`
                                        }`}
                                >
                                    <div className="flex items-center justify-between w-full mb-1">
                                        <span
                                            className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${!dayObj.isOpen
                                                ? activeTheme.dayBadgeClosed
                                                : isSelected
                                                    ? activeTheme.dayBadgeSelected
                                                    : activeTheme.dayBadgeDefault
                                                }`}
                                        >
                                            {!dayObj.isOpen ? 'Kapalı' : dayObj.isToday ? 'Bugün' : dayObj.weekBadge}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="font-bold text-base leading-tight">
                                            {dayObj.dayNumber} {dayObj.monthShort}
                                        </p>
                                        <p className={`text-xs mt-0.5 ${isSelected ? activeTheme.daySelectedSub : 'opacity-75'}`}>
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
                    <div className={`${activeTheme.cardBg} p-6 rounded-2xl transition-colors duration-300`}>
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
                                        className={`border-2 rounded-xl p-4 text-center transition-all ${getStatusStyle(dynamicStatus)} ${selectedMachine?.id === machine.id ? activeTheme.selectedRing : ''
                                            }`}
                                    >
                                        <p className="font-bold text-sm">{machine.name}</p>
                                        <p className="text-xs font-semibold uppercase mt-1">{dynamicStatus}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Kurutma Makineleri */}
                    <div className={`${activeTheme.cardBg} p-6 rounded-2xl transition-colors duration-300`}>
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
                                        className={`border-2 rounded-xl p-4 text-center transition-all ${getStatusStyle(dynamicStatus)} ${selectedMachine?.id === machine.id ? activeTheme.selectedRing : ''
                                            }`}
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
                    {activeAppointments.length > 0 && (
                        <div className={`${activeTheme.cardBg} p-6 rounded-2xl transition-colors duration-300`}>
                            <div className="flex justify-between items-center mb-4">
                                <h2 className={`text-lg font-bold ${activeTheme.brandText}`}>Aktif Randevularım</h2>
                                <span className="text-xs opacity-70">İptal: En az {dormRules.minCancelHours} saat önce</span>
                            </div>

                            <div className="space-y-3">
                                {activeAppointments.map((app) => (
                                    <div
                                        key={app.id}
                                        className={`p-4 rounded-xl border ${activeTheme.activeAppCard}`}
                                    >
                                        <div className="flex justify-between items-start mb-3">
                                            <div>
                                                <span className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded ${activeTheme.activeAppBadge}`}>
                                                    {app.weekBadge}
                                                </span>
                                                <p className="font-bold text-sm mt-1">{app.machineName}</p>
                                                <p className="text-xs opacity-75">{app.fullDateLabel} • Saat {app.slot}</p>
                                            </div>
                                            <span
                                                className={`text-xs font-bold px-2 py-1 rounded ${isDark ? 'bg-[#192820] text-[#9BD4B0]' : 'bg-green-100 text-green-700'
                                                    }`}
                                            >
                                                Aktif
                                            </span>
                                        </div>

                                        <div className="space-y-2">
                                            <button
                                                type="button"
                                                disabled={isSubmitting}
                                                onClick={() => handleEmptyMachine(app.id)}
                                                className={`w-full py-2 px-3 text-xs font-bold rounded-lg transition-colors cursor-pointer disabled:opacity-60 ${isDark
                                                    ? 'bg-[#9BD4B0] hover:bg-[#88C79F] text-[#111914]'
                                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                                    }`}
                                            >
                                                Makineyi Boşalttım (Çamaşırımı Aldım)
                                            </button>

                                            <button
                                                type="button"
                                                disabled={isSubmitting}
                                                onClick={() => handleCancelAppointment(app.id)}
                                                className={`w-full py-1.5 px-3 text-xs font-bold rounded-lg transition-colors flex items-center justify-center cursor-pointer disabled:opacity-60 ${isDark
                                                    ? 'bg-[#2B1B1D] hover:bg-[#382225] text-[#E5989E] border border-[#542B30]'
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

                    {pastAppointments.length > 0 && (
                        <div className={`${activeTheme.cardBg} p-6 rounded-2xl transition-colors duration-300`}>
                            <h2 className={`text-lg font-bold mb-4 ${activeTheme.brandText}`}>Geçmiş Randevularım</h2>
                            <div className="space-y-3">
                                {pastAppointments.map((app) => (
                                    <div key={app.id} className={`p-4 rounded-xl border ${activeTheme.activeAppCard}`}>
                                        <p className="font-bold text-sm">{app.machineName}</p>
                                        <p className="text-xs opacity-75">{app.fullDateLabel} • Saat {app.slot}</p>
                                        <p className="text-xs font-semibold mt-2">
                                            {app.status === 'IptalEdildi' ? 'İptal edildi' : 'Tamamlandı'}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {issues.length > 0 && (
                        <div className={`${activeTheme.cardBg} p-6 rounded-2xl transition-colors duration-300`}>
                            <h2 className={`text-lg font-bold mb-4 ${activeTheme.brandText}`}>Bildirilen Arızalarım</h2>
                            <div className="space-y-3">
                                {issues.map((issue) => (
                                    <div key={issue.id} className={`p-4 rounded-xl border ${activeTheme.activeAppCard}`}>
                                        <p className="font-bold text-sm">{issue.MachineName || issue.machineName}</p>
                                        <p className="text-xs opacity-75">{issue.IssueType || issue.issueType}</p>
                                        {(issue.Description || issue.description) && (
                                            <p className="text-xs mt-2 opacity-80">{issue.Description || issue.description}</p>
                                        )}
                                        <p className="text-xs font-semibold mt-2">{issue.statusLabel || issue.status || issue.Durum || 'Açık'}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* RANDEVU OLUŞTURMA KARTI */}
                    <div className={`${activeTheme.cardBg} p-6 rounded-2xl sticky top-6 transition-colors duration-300`}>
                        <h2 className="text-xl font-bold mb-6">Randevu Oluştur</h2>

                        {!selectedMachine ? (
                            <div className="text-center py-10 opacity-65">
                                <CheckCircle className={`w-12 h-12 mx-auto mb-3 ${activeTheme.iconAccent}`} />
                                <p className="text-sm">
                                    <strong>{selectedDayObj.fullLabel}</strong> için sol taraftan yeşil (Boş) bir makine seçin.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                <div className={`p-4 rounded-xl border ${activeTheme.infoBox}`}>
                                    <p className={`text-xs font-semibold ${activeTheme.infoBoxLabel}`}>
                                        {selectedDayObj.fullLabel} İçin Seçilen:
                                    </p>
                                    <p className="text-lg font-bold">{selectedMachine.name}</p>
                                </div>

                                <div>
                                    <p className="text-sm font-semibold mb-3 opacity-80">
                                        Saat Seçin ({selectedMachine.type === 'washing' ? '60 Dk. Yıkama' : '40 Dk. Kurutma'})
                                    </p>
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
                                                        ? isDark
                                                            ? 'bg-[#2B1B1D] border-[#8A3B42] text-[#E5989E] cursor-not-allowed'
                                                            : 'bg-red-100 border-red-400 text-red-700 cursor-not-allowed'
                                                        : isSelected
                                                            ? `${activeTheme.slotSelected} cursor-pointer`
                                                            : `${activeTheme.slotDefault} cursor-pointer`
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
                                    disabled={!selectedSlot || isQuotaEmpty || isSubmitting || emergencyStatus.isEmergency}
                                    className={`w-full py-3 rounded-xl font-bold transition-all ${!selectedSlot || isQuotaEmpty || isSubmitting || emergencyStatus.isEmergency
                                        ? `${activeTheme.disabledBtn} cursor-not-allowed`
                                        : `${activeTheme.primaryBtn} cursor-pointer`
                                        }`}
                                >
                                    {emergencyStatus.isEmergency
                                        ? 'Acil Durum Nedeniyle Kapalı'
                                        : isSubmitting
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
                theme={theme}
            />

            {/* ARIZA BİLDİRİM PENCERESİ */}
            <IssueReportModal
                isOpen={isIssueModalOpen}
                onClose={() => setIsIssueModalOpen(false)}
                onSubmitReport={handleIssueReportSubmit}
                theme={theme}
                machines={machines}
            />
        </div>
    );
}