// src/services/adminApi.js
const ADMIN_API_BASE = import.meta.env.VITE_ADMIN_API_BASE_URL || '/api/admin';

const adminFetch = async (path, options = {}) => {
    const response = await fetch(`${ADMIN_API_BASE}${path}`, {
        credentials: 'include',
        ...options,
        headers: {
            ...(options.body ? { 'Content-Type': 'application/json' } : {}),
            ...(options.headers || {})
        }
    });

    const data = await response.json().catch(() => ({}));
    if (response.status === 401 || response.status === 403) {
        return { success: false, unauthorized: true, message: data.message || 'Oturum gerekli.' };
    }
    if (!response.ok) {
        return { success: false, ...data, message: data.message || 'İşlem başarısız oldu.' };
    }
    return data;
};

export const getAdminSession = () => adminFetch('/me');

export const loginAdmin = (username, password) =>
    adminFetch('/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
    });

export const logoutAdmin = () =>
    adminFetch('/logout', { method: 'POST' });

export const getAdminSummary = () => adminFetch('/summary');

export const updateEmergencyStatus = ({ isClosed, presetReason, customReason }) =>
    adminFetch('/emergency', {
        method: 'POST',
        body: JSON.stringify({ isClosed, presetReason, customReason })
    });

export const getAdminStudents = (status = 'Tumu', search = '') => {
    const params = new URLSearchParams({ status });
    if (search.trim()) params.set('search', search.trim());
    return adminFetch(`/students?${params.toString()}`);
};

export const updateStudentStatus = (id, status) =>
    adminFetch(`/students/${encodeURIComponent(id)}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
    });

export const getStudentsExcelUrl = (status = 'Tumu') =>
    `${ADMIN_API_BASE}/students/excel?status=${encodeURIComponent(status)}`;

export const getAdminMachines = () => adminFetch('/machines');

export const updateMachineStatus = (id, status, issueNote) =>
    adminFetch(`/machines/${encodeURIComponent(id)}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, issueNote })
    });

export const getAdminAppointments = ({ date = '', machineType = 'all', status = 'Tumu' } = {}) => {
    const params = new URLSearchParams({ machineType, status });
    if (date) params.set('date', date);
    return adminFetch(`/appointments?${params.toString()}`);
};

export const getAppointmentsExcelUrl = ({ date = '', status = 'Tumu' } = {}) => {
    const params = new URLSearchParams({ status });
    if (date) params.set('date', date);
    return `${ADMIN_API_BASE}/appointments/excel?${params.toString()}`;
};

export const getAdminIssues = (status = 'Tumu') =>
    adminFetch(`/issues?status=${encodeURIComponent(status)}`);

export const updateIssueStatus = (id, { status, putMachineInMaintenance = null, openMachine = null }) =>
    adminFetch(`/issues/${encodeURIComponent(id)}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, putMachineInMaintenance, openMachine })
    });
