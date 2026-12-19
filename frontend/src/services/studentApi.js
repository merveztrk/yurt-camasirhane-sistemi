// src/services/studentApi.js
import { machinesData } from './mockData';
import {
    registerStudentFirebase,
    loginStudentFirebase,
    getMachinesFirebase,
    createAppointmentFirebase,
    cancelAppointmentFirebase,
    getAppointmentsFirebase,
    emptyMachineFirebase,
    reportIssueFirebase,
    getIssuesFirebase
} from './firebaseService';

const USE_FIREBASE = true;
const USE_MOCK = false;
const API_BASE_URL = 'http://localhost:5000/api';

// Gerçek sunucu gecikmesini simüle eden yardımcı fonksiyon
const simulateNetworkDelay = (ms = 250) =>
    new Promise((resolve) => setTimeout(resolve, ms));

// 1. Öğrenci Giriş Servisi
export const loginStudent = async ({ email, password }) => {
    if (USE_FIREBASE) return loginStudentFirebase({ email, password });
    if (USE_MOCK) {
        await simulateNetworkDelay();
        const cleanEmail = email.trim().toLowerCase();
        return {
            success: true,
            token: 'mock-jwt-token-beyhekim',
            user: {
                name: cleanEmail.split('@')[0],
                email: cleanEmail
            }
        };
    }

    const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });
    return response.json();
};

// 2. Öğrenci Yeni Kayıt Talebi Servisi (KVKK Veri Minimizasyonu Uyumlu)
export const registerStudent = async ({ fullName, email, password }) => {
    if (USE_FIREBASE) return registerStudentFirebase({ fullName, email, password });
    if (USE_MOCK) {
        await simulateNetworkDelay();
        return {
            success: true,
            message:
                'Hesabınız idari onay aşamasındadır. Yurdunuzdaki yetkili personel tarafından onaylandıktan sonra sisteme giriş yapabilirsiniz. Gecikme durumunda yurt idaresi ile iletişime geçiniz.'
        };
    }

    const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password })
    });
    return response.json();
};

// 3. Makineleri Listeleme Servisi (14 Çamaşır + 10 Kurutma)
export const getMachines = async () => {
    if (USE_FIREBASE) return getMachinesFirebase();
    if (USE_MOCK) {
        await simulateNetworkDelay(150);
        return machinesData;
    }

    const response = await fetch(`${API_BASE_URL}/machines`);
    return response.json();
};

// 4. Randevu Oluşturma Servisi
export const createAppointment = async (appointmentPayload) => {
    if (USE_FIREBASE) return createAppointmentFirebase(appointmentPayload);
    if (USE_MOCK) {
        await simulateNetworkDelay();
        return {
            success: true,
            appointment: {
                id: Date.now(),
                ...appointmentPayload,
                status: 'Aktif'
            }
        };
    }

    const response = await fetch(`${API_BASE_URL}/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appointmentPayload)
    });
    return response.json();
};

// 5. Randevu İptali ve Kota İadesi Servisi
export const cancelAppointment = async (appointmentId) => {
    if (USE_FIREBASE) return cancelAppointmentFirebase(appointmentId);
    if (USE_MOCK) {
        await simulateNetworkDelay();
        return { success: true, appointmentId };
    }

    const response = await fetch(`${API_BASE_URL}/appointments/${appointmentId}/cancel`, {
        method: 'PUT'
    });
    return response.json();
};

export const getAppointments = async () => {
    if (USE_FIREBASE) return getAppointmentsFirebase();
    return [];
};

export const getIssues = async () => {
    if (USE_FIREBASE) return getIssuesFirebase();
    return [];
};

// 6. "Makineyi Boşalttım" ve Tarayıcı Bildirimi Tetikleme Servisi
export const emptyMachine = async (appointmentId) => {
    if (USE_FIREBASE) return emptyMachineFirebase(appointmentId);
    if (USE_MOCK) {
        await simulateNetworkDelay();
        return { success: true, appointmentId };
    }

    const response = await fetch(`${API_BASE_URL}/appointments/${appointmentId}/complete`, {
        method: 'PUT'
    });
    return response.json();
};

// 7. Makine Arıza Bildirimi Servisi
export const reportIssue = async (reportPayload) => {
    if (USE_FIREBASE) return reportIssueFirebase(reportPayload);
    if (USE_MOCK) {
        await simulateNetworkDelay();
        return {
            success: true,
            report: {
                id: Date.now(),
                ...reportPayload
            }
        };
    }

    const response = await fetch(`${API_BASE_URL}/issues`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reportPayload)
    });
    return response.json();
};