import React, { useState } from 'react';
import { Mail, Lock, User, AlertCircle, Eye, EyeOff, Check, X, ShieldCheck, FileText } from 'lucide-react';
import { loginStudent, registerStudent } from '../../services/studentApi';

// KVKK Teknik Tedbirler Rehberine Uygun Parola Kuralları
const PASSWORD_RULES = [
    { id: 'length', label: 'En az 8 karakter', test: (pw) => pw.length >= 8 },
    { id: 'upper', label: 'En az 1 büyük harf (A-Z)', test: (pw) => /[A-ZÇĞİÖŞÜ]/.test(pw) },
    { id: 'lower', label: 'En az 1 küçük harf (a-z)', test: (pw) => /[a-zçğıöşü]/.test(pw) },
    { id: 'number', label: 'En az 1 rakam (0-9)', test: (pw) => /[0-9]/.test(pw) },
    { id: 'special', label: 'En az 1 özel karakter (!@#$%._-)', test: (pw) => /[!@#$%^&*(),.?":{}|<>_\-+=]/.test(pw) }
];

// Yaygın alan adı yazım hatalarını yakalayan e-posta doğrulayıcı
const validateEmail = (email) => {
    const trimmed = email.trim().toLowerCase();
    const emailRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

    if (!emailRegex.test(trimmed)) {
        return { valid: false, message: 'Lütfen geçerli bir e-posta adresi giriniz (Örn: ad.soyad@gmail.com).' };
    }

    const domainPart = trimmed.split('@')[1];
    const typoDomains = ['gmail.co', 'hotmail.co', 'outlook.co', 'yahoo.co', 'icloud.co', 'edu.t'];
    if (typoDomains.includes(domainPart)) {
        return { valid: false, message: `E-posta uzantısı hatalı görünüyor ("${domainPart}"). Lütfen ".com" veya ".tr" olarak düzeltiniz.` };
    }

    return { valid: true, message: '' };
};

export default function StudentAuth({ onLoginSuccess, onOpenAdmin }) {
    const [isLogin, setIsLogin] = useState(true);
    const [showWarning, setShowWarning] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    // 1. KVKK Aydınlatma Metni Onay Durumu
    const [kvkkAccepted, setKvkkAccepted] = useState(false);
    const [showKvkkModal, setShowKvkkModal] = useState(false);

    // 2. Kullanım Koşulları Onay Durumu
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [showTermsModal, setShowTermsModal] = useState(false);

    const isPasswordStrong = PASSWORD_RULES.every((rule) => rule.test(password));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMessage('');

        // 1. Ad-Soyad Kontrolü (Sadece Kayıt Ekranında)
        if (!isLogin) {
            const nameParts = fullName.trim().split(/\s+/);
            if (nameParts.length < 2 || nameParts.some((part) => part.length < 2)) {
                setErrorMessage('Lütfen adınızı ve soyadınızı tam olarak giriniz (Örn: Helin Uçar).');
                return;
            }
        }

        // 2. E-posta Format ve Uzantı Kontrolü
        const emailCheck = validateEmail(email);
        if (!emailCheck.valid) {
            setErrorMessage(emailCheck.message);
            return;
        }

        // 3. KVKK Güçlü Parola Kontrolü (Kayıt ekranında zorunlu, girişte boş bırakılamaz)
        if (!isLogin && !isPasswordStrong) {
            setErrorMessage(
                'KVKK güvenlik politikası gereği şifreniz en az 8 karakter olmalı; büyük harf, küçük harf, rakam ve özel karakter içermelidir.'
            );
            return;
        }
        if (isLogin && !password.trim()) {
            setErrorMessage('Lütfen şifrenizi giriniz.');
            return;
        }

        // 4. KVKK Aydınlatma Metni Onay Kontrolü (Sadece Kayıt Ekranında)
        if (!isLogin && !kvkkAccepted) {
            setErrorMessage('Kayıt talebi oluşturabilmek için KVKK Aydınlatma Metni onay kutusunu işaretlemelisiniz.');
            return;
        }

        // 5. Kullanım Koşulları Onay Kontrolü (Sadece Kayıt Ekranında)
        if (!isLogin && !termsAccepted) {
            setErrorMessage('Kayıt talebi oluşturabilmek için Kullanım Koşulları onay kutusunu işaretlemelisiniz.');
            return;
        }

        setIsLoading(true);
        try {
            if (!isLogin) {
                const res = await registerStudent({
                    fullName: fullName.trim(),
                    email: email.trim().toLowerCase(),
                    password
                });
                if (res.success) {
                    setShowWarning(true);
                } else {
                    setErrorMessage(res.message || 'Kayıt talebi oluşturulamadı.');
                }
            } else {
                const res = await loginStudent({
                    email: email.trim().toLowerCase(),
                    password
                });
                if (res.success && onLoginSuccess) {
                    onLoginSuccess(res.user);
                } else {
                    setErrorMessage(res.message || 'Giriş bilgileri doğrulanamadı.');
                }
            }
        } catch (error) {
            const code = error?.code || '';
            const firebaseMessages = {
                'auth/invalid-credential': 'E-posta veya şifre hatalı.',
                'auth/user-not-found': 'Bu e-posta adresine kayıtlı kullanıcı bulunamadı.',
                'auth/wrong-password': 'E-posta veya şifre hatalı.',
                'auth/invalid-email': 'Geçerli bir e-posta adresi giriniz.',
                'auth/email-already-in-use': 'Bu e-posta adresi zaten kayıtlı.',
                'auth/weak-password': 'Şifre en az 6 karakter olmalıdır.',
                'auth/operation-not-allowed': 'Firebase Console üzerinde E-posta/Şifre giriş sağlayıcısı etkin değil.',
                'auth/unauthorized-domain': 'Bu adres Firebase Authentication için yetkilendirilmemiş.',
                'auth/network-request-failed': 'Firebase ağına bağlanılamadı. İnternet bağlantınızı kontrol edin.',
                'permission-denied': 'Firestore erişim izni reddedildi.'
            };
            setErrorMessage(firebaseMessages[code] || error?.message || 'Sunucu bağlantısı sırasında bir sorun oluştu.');
        } finally {
            setIsLoading(false);
        }
    };

    const toggleMode = () => {
        setIsLogin(!isLogin);
        setShowWarning(false);
        setErrorMessage('');
        setPassword('');
    };

    return (
        <div className="min-h-screen bg-pink-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">

                {/* Üst Başlık */}
                <div className="text-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">
                        {isLogin ? 'Öğrenci Girişi' : 'Yeni Kayıt Talebi'}
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                        Beyhekim KYK Yurt Çamaşırhane Sistemi
                    </p>
                </div>

                {/* Doğrulama Hata Kutusu */}
                {errorMessage && (
                    <div className="bg-red-50 border-l-4 border-red-500 p-3.5 mb-5 rounded-r-md">
                        <div className="flex items-start">
                            <AlertCircle className="text-red-600 w-5 h-5 mr-2.5 mt-0.5 flex-shrink-0" />
                            <p className="text-xs text-red-700 font-medium leading-relaxed">
                                {errorMessage}
                            </p>
                        </div>
                    </div>
                )}

                {/* Zorunlu İdari Onay Uyarısı */}
                {showWarning && !isLogin && (
                    <div className="bg-amber-50 border-l-4 border-amber-500 p-4 mb-5 rounded-r-md">
                        <div className="flex items-start">
                            <AlertCircle className="text-amber-600 w-5 h-5 mr-3 mt-0.5 flex-shrink-0" />
                            <p className="text-sm text-amber-800 font-medium">
                                Hesabınız idari onay aşamasındadır. Yurdunuzdaki yetkili personel tarafından onaylandıktan sonra sisteme giriş yapabilirsiniz. Gecikme durumunda yurt idaresi ile iletişime geçiniz.
                            </p>
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    {!isLogin && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Ad Soyad</label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                                <input
                                    type="text"
                                    required
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 outline-none transition-all"
                                    placeholder="Örn: Helin Uçar"
                                />
                            </div>
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">E-posta Adresi</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 outline-none transition-all"
                                placeholder="Örn: ogrenci@gmail.com"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Şifre</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 outline-none transition-all"
                                placeholder="Örn: Yurt2026!"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                                title={showPassword ? 'Şifreyi Gizle' : 'Şifreyi Göster'}
                            >
                                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>

                        {/* Kayıt Ekranında Canlı Parola Güç Göstergesi */}
                        {!isLogin && (
                            <div className="mt-2.5 p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-1.5">
                                <p className="text-xs font-semibold text-gray-600">KVKK Parola Gereksinimleri:</p>
                                {PASSWORD_RULES.map((rule) => {
                                    const passed = rule.test(password);
                                    return (
                                        <div key={rule.id} className="flex items-center text-xs">
                                            {passed ? (
                                                <Check className="w-3.5 h-3.5 text-emerald-600 mr-1.5 flex-shrink-0" />
                                            ) : (
                                                <X className="w-3.5 h-3.5 text-gray-400 mr-1.5 flex-shrink-0" />
                                            )}
                                            <span className={passed ? 'text-emerald-700 font-medium' : 'text-gray-500'}>
                                                {rule.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* ALT ALTA İKİ AYRI ONAY KUTUSU (Sadece Kayıt Ekranında) */}
                    {!isLogin && (
                        <div className="space-y-2.5 pt-1">
                            {/* 1. KVKK Aydınlatma Metni */}
                            <div className="flex items-start space-x-2.5">
                                <input
                                    id="kvkk-checkbox"
                                    type="checkbox"
                                    checked={kvkkAccepted}
                                    onChange={(e) => setKvkkAccepted(e.target.checked)}
                                    className="mt-0.5 h-4 w-4 text-pink-600 border-gray-300 rounded focus:ring-pink-500 cursor-pointer flex-shrink-0"
                                />
                                <label htmlFor="kvkk-checkbox" className="text-xs text-gray-600 leading-relaxed">
                                    <button
                                        type="button"
                                        onClick={() => setShowKvkkModal(true)}
                                        className="text-pink-600 font-bold underline hover:text-pink-800 cursor-pointer"
                                    >
                                        6698 Sayılı KVKK Aydınlatma Metni
                                    </button>
                                    &apos;ni okudum; kişisel verilerimin veri minimizasyonu ilkesiyle işlenmesini onaylıyorum.
                                </label>
                            </div>

                            {/* 2. Kullanım Koşulları */}
                            <div className="flex items-start space-x-2.5">
                                <input
                                    id="terms-checkbox"
                                    type="checkbox"
                                    checked={termsAccepted}
                                    onChange={(e) => setTermsAccepted(e.target.checked)}
                                    className="mt-0.5 h-4 w-4 text-pink-600 border-gray-300 rounded focus:ring-pink-500 cursor-pointer flex-shrink-0"
                                />
                                <label htmlFor="terms-checkbox" className="text-xs text-gray-600 leading-relaxed">
                                    <button
                                        type="button"
                                        onClick={() => setShowTermsModal(true)}
                                        className="text-pink-600 font-bold underline hover:text-pink-800 cursor-pointer"
                                    >
                                        Beyhekim KYK Çamaşırhane Kullanım Koşulları
                                    </button>
                                    &apos;nı okudum, kabul ediyorum.
                                </label>
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isLoading}
                        className={`w-full font-bold py-3 rounded-lg transition-colors shadow-lg shadow-pink-200 ${isLoading
                            ? 'bg-pink-400 text-white cursor-wait'
                            : 'bg-pink-600 text-white hover:bg-pink-700 cursor-pointer'
                            }`}
                    >
                        {isLoading
                            ? 'İşleniyor...'
                            : isLogin
                                ? 'Giriş Yap'
                                : 'Kayıt Talebi Oluştur'}
                    </button>
                </form>

                <div className="mt-6 text-center">
                    <button
                        type="button"
                        onClick={toggleMode}
                        className="text-sm text-pink-600 hover:text-pink-800 hover:underline font-medium transition-colors cursor-pointer"
                    >
                        {isLogin ? 'Hesabın yok mu? Yeni Kayıt Ol' : 'Zaten hesabın var mı? Giriş Yap'}
                    </button>
                </div>

                {/* Memur Paneli Geçiş Bağlantısı */}
                <div className="mt-4 text-center">
                    <a
                        href="/Memur"
                        onClick={(e) => {
                            if (onOpenAdmin) {
                                e.preventDefault();
                                onOpenAdmin();
                            }
                        }}
                        className="text-xs text-gray-500 hover:text-pink-600 underline font-medium transition-colors"
                    >
                        Yetkili Personel / Memur Paneli Girişi →
                    </a>
                </div>

                {/* Alt KVKK Güvenlik Rozeti */}
                <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-center text-xs text-gray-400">
                    <ShieldCheck className="w-4 h-4 text-pink-500 mr-1.5" />
                    <span>6698 Sayılı KVKK Veri Minimizasyonu Uyumlu</span>
                </div>

            </div>

            {/* 1. KVKK AYDINLATMA METNİ PENCERESİ (MODAL) */}
            {showKvkkModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
                        <div className="flex items-center justify-between border-b pb-3">
                            <h3 className="text-lg font-bold text-gray-800 flex items-center">
                                <ShieldCheck className="w-5 h-5 text-pink-600 mr-2" />
                                KVKK Aydınlatma Metni
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowKvkkModal(false)}
                                className="text-gray-400 hover:text-gray-600 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="text-xs text-gray-600 space-y-2.5 max-h-64 overflow-y-auto pr-1 leading-relaxed">
                            <p>
                                <strong>1. Veri Sorumlusu:</strong> Beyhekim KYK Kız Öğrenci Yurdu Çamaşırhane Randevu Sistemi kapsamında kişisel verileriniz 6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;) uyarınca işlenmektedir.
                            </p>
                            <p>
                                <strong>2. Veri Minimizasyonu İlkesi:</strong> Sistemimizde T.C. Kimlik Numarası, telefon numarası, oda bilgisi veya konum verisi <strong>kesinlikle talep edilmemekte ve saklanmamaktadır</strong>. Yalnızca kimlik doğrulama ve randevu takibi için <em>Ad-Soyad</em> ve <em>E-posta</em> bilginiz işlenir.
                            </p>
                            <p>
                                <strong>3. Veri Güvenliği ve Saklama Süresi:</strong> Parolalarınız tek yönlü şifreleme (hash) algoritmalarıyla korunur. Kişisel verileriniz üçüncü kişi veya kurumlarla paylaşılmaz; yurt kaydınız sona erdiğinde sistemden kalıcı olarak silinir.
                            </p>
                        </div>

                        <div className="pt-2 flex justify-end space-x-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setKvkkAccepted(true);
                                    setShowKvkkModal(false);
                                }}
                                className="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold rounded-lg cursor-pointer"
                            >
                                Okudum, Onaylıyorum
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* 2. KULLANIM KOŞULLARI PENCERESİ (MODAL) */}
            {showTermsModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
                        <div className="flex items-center justify-between border-b pb-3">
                            <h3 className="text-lg font-bold text-gray-800 flex items-center">
                                <FileText className="w-5 h-5 text-pink-600 mr-2" />
                                Beyhekim KYK Kullanım Koşulları
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowTermsModal(false)}
                                className="text-gray-400 hover:text-gray-600 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="text-xs text-gray-600 space-y-2.5 max-h-64 overflow-y-auto pr-1 leading-relaxed">
                            <p>
                                <strong>1. Kota, Takvim ve İptal Kuralları:</strong> Her öğrencinin haftalık 2 yıkama ve 2 kurutma hakkı bulunmaktadır. Çamaşırhane Pazar günleri kapalıdır ve kotalar her Pazartesi gece 00:00&apos;da yenilenir. Randevu iptalleri başlangıç saatine en az 1 saat kala yapılmalıdır.
                            </p>
                            <p>
                                <strong>2. Zamanında Boşaltma Yükümlülüğü:</strong> Yıkama veya kurutma programı tamamlandığında çamaşırlar makinede bekletilmemeli, sıradaki öğrencinin mağdur olmaması için sistem üzerinden &quot;Makineyi Boşalttım&quot; onayı verilmelidir.
                            </p>
                            <p>
                                <strong>3. Hesap Devri Yasağı:</strong> Her öğrenci yalnızca yurt yönetimi tarafından onaylanmış kendi hesabını kullanabilir; haftalık kullanım hakları başka bir öğrenciye devredilemez.
                            </p>
                            <p>
                                <strong>4. Cihaz Kullanımı ve Arıza Bildirimi:</strong> Makinelere kapasite üstü yükleme yapılmamalı, ceplerde unutulan sert cisimlerden kaynaklı hasarlardan kaçınılmalı ve fark edilen arızalar sistemdeki &quot;Arıza Bildir&quot; bölümünden yönetime iletilmelidir.
                            </p>
                            <p>
                                <strong>5. İdari Yaptırım Yetkisi:</strong> Belirlenen kuralların ihlali veya sistemin suistimali durumunda yurt yönetimi öğrencinin randevu alma yetkisini geçici olarak askıya alma hakkını saklı tutar.
                            </p>
                        </div>

                        <div className="pt-2 flex justify-end space-x-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setTermsAccepted(true);
                                    setShowTermsModal(false);
                                }}
                                className="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold rounded-lg cursor-pointer"
                            >
                                Okudum, Kabul Ediyorum
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}