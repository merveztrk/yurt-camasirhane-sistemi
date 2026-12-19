import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut
} from 'firebase/auth';
import {
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc,
    query,
    where
} from 'firebase/firestore';
import { auth, db } from '../firebase';

const statusTextToTurkish = (status) => {
    const value = String(status || 'Aktif');
    if (value === 'Aktif' || value === 'Tamamlandi' || value === 'IptalEdildi') {
        return value === 'IptalEdildi' ? 'IptalEdildi' : value;
    }
    return value;
};

export const registerStudentFirebase = async ({ fullName, email, password }) => {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(doc(db, 'users', credential.user.uid), {
        Id: credential.user.uid,
        AdSoyad: fullName,
        Eposta: email,
        Durum: 'OnayBekliyor',
        KayitTarihi: new Date()
    });
    await signOut(auth);
    return {
        success: true,
        message: 'Hesabınız idari onay aşamasındadır. Yurdunuzdaki yetkili personel tarafından onaylandıktan sonra sisteme giriş yapabilirsiniz. Gecikme durumunda yurt idaresi ile iletişime geçiniz.'
    };
};

export const loginStudentFirebase = async ({ email, password }) => {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const profile = await getDoc(doc(db, 'users', credential.user.uid));

    if (!profile.exists()) {
        await signOut(auth);
        return { success: false, message: 'Öğrenci profili bulunamadı.' };
    }

    const data = profile.data();
    if (data.Durum !== 'Onaylandi') {
        await signOut(auth);
        return { success: false, message: 'Kaydınız henüz onaylanmamış.' };
    }

    return {
        success: true,
        token: await credential.user.getIdToken(),
        user: {
            id: credential.user.uid,
            name: data.AdSoyad || credential.user.email?.split('@')[0] || '',
            email: credential.user.email || email
        }
    };
};

export const getMachinesFirebase = async () => {
    const snapshot = await getDocs(collection(db, 'machines'));
    return snapshot.docs.map((machineDoc) => {
        const data = machineDoc.data();
        const tip = data.Tip || (machineDoc.id.startsWith('KM') ? 'Kurutma' : 'Camasir');
        const durum = data.Durum || 'Bos';
        return {
            id: data.Id || machineDoc.id,
            name: data.Ad || '',
            type: tip === 'Kurutma' ? 'drying' : 'washing',
            status: String(durum).toLocaleLowerCase('tr')
        };
    });
};

export const createAppointmentFirebase = async (appointmentPayload) => {
    const user = auth.currentUser;
    if (!user) return { success: false, message: 'Lütfen tekrar giriş yapın.' };

    const reservations = collection(db, 'reservations');
    const existingSnapshot = await getDocs(reservations);
    const existing = existingSnapshot.docs.some((reservationDoc) => {
        const data = reservationDoc.data();
        return data.DateKey === appointmentPayload.dateKey
            && data.MachineId === appointmentPayload.machineId
            && data.Slot === appointmentPayload.slot
            && data.Durum === 'Aktif';
    });
    if (existing) return { success: false, message: 'Bu saat dilimi dolu.' };

    const profile = await getDoc(doc(db, 'users', user.uid));
    const id = Date.now();
    const appointment = {
        Id: id,
        OgrenciId: user.uid,
        OgrenciAdSoyad: profile.exists() ? (profile.data().AdSoyad || '') : '',
        DateKey: appointmentPayload.dateKey,
        FullDateLabel: appointmentPayload.fullDateLabel,
        WeekId: appointmentPayload.weekId,
        WeekBadge: appointmentPayload.weekBadge,
        Slot: appointmentPayload.slot,
        MachineId: appointmentPayload.machineId,
        MachineName: appointmentPayload.machineName,
        MachineType: appointmentPayload.machineType,
        Durum: 'Aktif',
        OlusturmaZamani: new Date()
    };
    await setDoc(doc(db, 'reservations', String(id)), appointment);

    return {
        success: true,
        appointment: {
            id,
            ...appointmentPayload,
            status: 'Aktif'
        }
    };
};

export const cancelAppointmentFirebase = async (appointmentId) => {
    const snapshot = await getDocs(collection(db, 'reservations'));
    const match = snapshot.docs.find((reservationDoc) => {
        const data = reservationDoc.data();
        return String(data.Id) === String(appointmentId) || reservationDoc.id === String(appointmentId);
    });
    if (!match) return { success: false, appointmentId, message: 'Randevu bulunamadı.' };
    await updateDoc(match.ref, { Durum: 'IptalEdildi', IptalZamani: new Date() });
    return { success: true, appointmentId };
};

const firestoreDateToIso = (value) => {
    if (!value) return null;
    if (typeof value.toDate === 'function') return value.toDate().toISOString();
    if (value instanceof Date) return value.toISOString();
    return null;
};

export const getAppointmentsFirebase = async () => {
    const user = auth.currentUser;
    if (!user) return [];

    const snapshot = await getDocs(query(
        collection(db, 'reservations'),
        where('OgrenciId', '==', user.uid)
    ));
    return snapshot.docs
        .map((reservationDoc) => {
            const data = reservationDoc.data();
            if (data.OgrenciId !== user.uid) return null;
            const id = data.Id ?? reservationDoc.id;
            const status = data.Durum === 'Aktif' ? 'Aktif'
                : data.Durum === 'IptalEdildi' ? 'IptalEdildi'
                    : data.Durum === 'Tamamlandi' ? 'Tamamlandi' : data.Durum || 'Aktif';
            return {
                id: typeof id === 'number' ? id : Number(id) || reservationDoc.id,
                dateKey: data.DateKey || '',
                fullDateLabel: data.FullDateLabel || data.FullDate || '',
                weekId: data.WeekId || '',
                weekBadge: data.WeekBadge || '',
                machineId: data.MachineId || '',
                machineName: data.MachineName || '',
                machineType: data.MachineType || '',
                slot: data.Slot || '',
                status,
                olusturmaZamani: firestoreDateToIso(data.OlusturmaZamani)
            };
        })
        .filter(Boolean)
        .sort((a, b) => String(b.dateKey).localeCompare(String(a.dateKey)));
};

export const reportIssueFirebase = async (report) => {
    const user = auth.currentUser;
    if (!user) return { success: false, message: 'Lütfen tekrar giriş yapın.' };

    const id = report.id || Date.now();
    await setDoc(doc(db, 'issues', String(id)), {
        Id: id,
        OgrenciId: user.uid,
        MachineId: report.machineId,
        MachineName: report.machineName,
        IssueType: report.issueType,
        Description: report.description || '',
        CreatedAt: report.createdAt,
        BildirimZamani: new Date(),
        Durum: 'Acik'
    });
    return { success: true, report: { id, ...report } };
};

export const getIssuesFirebase = async () => {
    const user = auth.currentUser;
    if (!user) return [];

    const snapshot = await getDocs(query(
        collection(db, 'issues'),
        where('OgrenciId', '==', user.uid)
    ));
    return snapshot.docs
        .map((issueDoc) => ({ id: issueDoc.id, ...issueDoc.data() }))
        .filter((issue) => issue.OgrenciId === user.uid)
        .sort((a, b) => String(b.BildirimZamani?.seconds || b.id).localeCompare(String(a.BildirimZamani?.seconds || a.id)));
};

export const emptyMachineFirebase = async (appointmentId) => {
    const snapshot = await getDocs(collection(db, 'reservations'));
    const match = snapshot.docs.find((reservationDoc) => {
        const data = reservationDoc.data();
        return String(data.Id) === String(appointmentId) || reservationDoc.id === String(appointmentId);
    });
    if (!match) return { success: false, appointmentId, message: 'Randevu bulunamadı.' };
    await updateDoc(match.ref, { Durum: 'Tamamlandi', BosaltmaZamani: new Date() });
    return { success: true, appointmentId };
};

export { statusTextToTurkish };
