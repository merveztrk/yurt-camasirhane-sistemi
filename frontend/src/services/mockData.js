// src/services/mockData.js

const TURKISH_DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const TURKISH_DAYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const TURKISH_MONTHS_SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

// Verilen tarihin ait olduğu haftanın Pazartesi gününü (YYYY-MM-DD) bulur
const getWeekMondayKey = (date) => {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff));
    const year = monday.getFullYear();
    const month = String(monday.getMonth() + 1).padStart(2, '0');
    const dayNum = String(monday.getDate()).padStart(2, '0');
    return `${year}-${month}-${dayNum}`;
};

// Bugünden itibaren 14 günlük gerçek takvim günlerini oluşturur
export const generateUpcomingDays = (totalDays = 14) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const currentWeekKey = getWeekMondayKey(today);
    const nextWeekDate = new Date(today);
    nextWeekDate.setDate(today.getDate() + 7);
    const nextWeekKey = getWeekMondayKey(nextWeekDate);

    const days = [];

    for (let i = 0; i < totalDays; i++) {
        const current = new Date(today);
        current.setDate(today.getDate() + i);

        const year = current.getFullYear();
        const month = String(current.getMonth() + 1).padStart(2, '0');
        const dayNum = String(current.getDate()).padStart(2, '0');
        const dateKey = `${year}-${month}-${dayNum}`;

        const dayOfWeek = current.getDay();
        const isOpen = dayOfWeek !== 0; // Pazar günü (0) kapalı
        const weekId = getWeekMondayKey(current);

        let weekBadge = 'Sonraki Hafta';
        if (weekId === currentWeekKey) weekBadge = 'Bu Hafta';
        else if (weekId === nextWeekKey) weekBadge = 'Gelecek Hafta';

        days.push({
            dateKey,
            dayNumber: current.getDate(),
            monthShort: TURKISH_MONTHS_SHORT[current.getMonth()],
            dayName: TURKISH_DAYS[dayOfWeek],
            dayShort: TURKISH_DAYS_SHORT[dayOfWeek],
            fullLabel: `${current.getDate()} ${TURKISH_MONTHS_SHORT[current.getMonth()]} ${TURKISH_DAYS[dayOfWeek]}`,
            isToday: i === 0,
            isOpen,
            weekId,
            weekBadge
        });
    }

    return days;
};

export const dormRules = {
    totalStudents: 393,
    weeklyQuota: 2, // Her hafta 2 yıkama + 2 kurutma hakkı
    quotaResetInfo: "Her Pazartesi gece 00:00'da yenilenir",

    // İlerde iptal süresini değiştirmek istersen sadece bu sayıyı güncelle (Saat cinsinden)
    minCancelHours: 1,

    workingSlots: [
        "08:00",
        "09:30",
        "11:00",
        "12:20",
        "14:00",
        "15:30"
    ],
    slotDuration: "40 Dakika Yıkama + Dinlendirme"
};

export const generateMachines = () => {
    const machines = [];

    for (let i = 1; i <= 14; i++) {
        machines.push({
            id: `CM-${i}`,
            name: `${i}. Çamaşır Makinesi`,
            type: 'washing',
            status: 'bos'
        });
    }

    for (let i = 1; i <= 10; i++) {
        machines.push({
            id: `KM-${i}`,
            name: `${i}. Kurutma Makinesi`,
            type: 'drying',
            status: 'bos'
        });
    }

    return machines;
};

export const machinesData = generateMachines();