// src/services/studentApi.js
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_KEY = 'beyhekim_student_token';
const USER_KEY = 'beyhekim_student_user';

export const getSavedStudentSession = () => {
    try {
        const token = localStorage.getItem(TOKEN_KEY);
        const rawUser = localStorage.getItem(USER_KEY);
        if (!token || !rawUser) return null;
        return JSON.parse(rawUser);
    } catch {
        return null;
    }
};

export const clearStudentSession = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
};

const getAuthHeaders = (withJson = false) => {
    const headers = {};
    if (withJson) headers['Content-Type'] = 'application/json';
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
};

const parseResponse = async (response) => {
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) {
        clearStudentSession();
        return { success: false, unauthorized: true, message: data.message || 'Oturum süresi doldu. Lütfen tekrar giriş yapın.' };
    }
    return data;
};

// 1. Öğrenci Giriş Servisi
export const loginStudent = async ({ email, password }) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });
    const data = await parseResponse(response);
    if (data.success && data.token && data.user) {
        localStorage.setItem(TOKEN_KEY, data.token);
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    }
    return data;
};

// 2. Öğrenci Yeni Kayıt Talebi Servisi (KVKK Veri Minimizasyonu Uyumlu)
export const registerStudent = async ({ fullName, email, password }) => {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password })
    });
    return parseResponse(response);
};

// 3. Makineleri Listeleme Servisi (14 Çamaşır + 10 Kurutma)
export const getMachines = async () => {
    const response = await fetch(`${API_BASE_URL}/machines`, {
        headers: getAuthHeaders()
    });
    const data = await parseResponse(response);
    return Array.isArray(data) ? data : [];
};

// Ek: Öğrencinin Kendi Randevuları
export const getAppointments = async () => {
    const response = await fetch(`${API_BASE_URL}/appointments`, {
        headers: getAuthHeaders()
    });
    const data = await parseResponse(response);
    return Array.isArray(data) ? data : [];
};

// Ek: Dolu Saat Dilimleri (KVKK gereği diğer öğrenci isimleri gizli)
export const getOccupiedSlots = async (dateKey = '') => {
    const qs = dateKey ? `?dateKey=${encodeURIComponent(dateKey)}` : '';
    const response = await fetch(`${API_BASE_URL}/appointments/occupied${qs}`, {
        headers: getAuthHeaders()
    });
    const data = await parseResponse(response);
    return Array.isArray(data) ? data : [];
};

// Ek: Seçili Haftanın Kalan Kotası
export const getQuota = async (weekId) => {
    const response = await fetch(`${API_BASE_URL}/quota?weekId=${encodeURIComponent(weekId)}`, {
        headers: getAuthHeaders()
    });
    return parseResponse(response);
};

// 4. Randevu Oluşturma Servisi
export const createAppointment = async (appointmentPayload) => {
    const response = await fetch(`${API_BASE_URL}/appointments`, {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify(appointmentPayload)
    });
    return parseResponse(response);
};

// 5. Randevu İptali ve Kota İadesi Servisi
export const cancelAppointment = async (appointmentId) => {
    const response = await fetch(`${API_BASE_URL}/appointments/${encodeURIComponent(appointmentId)}/cancel`, {
        method: 'PUT',
        headers: getAuthHeaders()
    });
    return parseResponse(response);
};

// 6. "Makineyi Boşalttım" ve Tarayıcı Bildirimi Tetikleme Servisi
export const emptyMachine = async (appointmentId) => {
    const response = await fetch(`${API_BASE_URL}/appointments/${encodeURIComponent(appointmentId)}/complete`, {
        method: 'PUT',
        headers: getAuthHeaders()
    });
    return parseResponse(response);
};

// 7. Makine Arıza Bildirimi Servisi
export const reportIssue = async (reportPayload) => {
    const response = await fetch(`${API_BASE_URL}/issues`, {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify(reportPayload)
    });
    return parseResponse(response);
};

// Ek: Öğrencinin Bildirdiği Arızalar (Memur güncellemesi anlık görünür)
export const getIssues = async () => {
    const response = await fetch(`${API_BASE_URL}/issues`, {
        headers: getAuthHeaders()
    });
    const data = await parseResponse(response);
    return Array.isArray(data) ? data : [];
};

// Ek: Öğrenci Bildirimleri ("Makineniz boşaldı", acil kapanış, bakım iptali)
export const getNotifications = async () => {
    const response = await fetch(`${API_BASE_URL}/notifications`, {
        headers: getAuthHeaders()
    });
    const data = await parseResponse(response);
    return Array.isArray(data) ? data : [];
};

export const markNotificationRead = async (notificationId) => {
    const response = await fetch(`${API_BASE_URL}/notifications/${encodeURIComponent(notificationId)}/read`, {
        method: 'PUT',
        headers: getAuthHeaders()
    });
    return parseResponse(response);
};

// 8. Acil Durum Kontrolü
export const getEmergencyStatus = async () => {
    const response = await fetch(`${API_BASE_URL}/system/emergency-status`);
    return parseResponse(response);
};
