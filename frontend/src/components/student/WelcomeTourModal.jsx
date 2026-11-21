import React, { useState } from 'react';
import { Calendar, CheckCircle2, Bell, X, ChevronRight, ChevronLeft, Sparkles } from 'lucide-react';

const TOUR_STEPS = [
    {
        stepNumber: 1,
        title: '14 Günlük Takvim ve Haftalık Kota',
        description:
            'Pazar günleri hariç önümüzdeki 14 gün için istediğin tarihe randevu alabilirsin. Her hafta 2 Yıkama + 2 Kurutma hakkın bulunur ve kotalar her Pazartesi gece 00:00\'da otomatik yenilenir.',
        highlight: 'Bu haftaki hakkın dolsa bile beklemeden gelecek haftanın tarihlerine şimdiden randevu alabilirsin.',
        icon: Calendar
    },
    {
        stepNumber: 2,
        title: 'Makine Renkleri ve Saat Kilitleme',
        description:
            'Yeşil makineler boş, Kırmızı makineler dolu, Sarı makineler ise bakımdadır. Boş bir makineye tıklayıp sana uygun saat dilimini onayladığında o saat senin için kilitlenir.',
        highlight: 'Yıkama ve kurutma işlemlerini aynı gün veya farklı günlerde bağımsız olarak planlayabilirsin.',
        icon: CheckCircle2
    },
    {
        stepNumber: 3,
        title: 'Makineyi Boşalttım ve İptal Kuralı',
        description:
            'İşlemin bittiğinde "Makineyi Boşalttım" butonuna basarak sıradaki arkadaşına anlık tarayıcı bildirimi gitmesini sağlayabilirsin. Planın değişirse randevuna en az 1 saat kala iptal edip hakkını geri alabilirsin.',
        highlight: 'Arızalı bir makine fark edersen üst menüdeki "Arıza Bildir" butonundan yönetime haber verebilirsin.',
        icon: Bell
    }
];

export default function WelcomeTourModal({ isOpen, onClose, theme = 'pink' }) {
    const [currentStep, setCurrentStep] = useState(0);

    if (!isOpen) return null;

    const isDark = theme === 'dark';
    const isLightGreen = theme === 'light';

    const stepData = TOUR_STEPS[currentStep];
    const StepIcon = stepData.icon;
    const isLastStep = currentStep === TOUR_STEPS.length - 1;

    const handleFinish = () => {
        localStorage.setItem('beyhekim_kyk_tour_seen', 'true');
        setCurrentStep(0);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div
                className={`rounded-2xl max-w-md w-full p-6 shadow-2xl transition-colors duration-300 ${isDark
                    ? 'bg-[#1C1F1D] text-[#F1F5F2] border border-[#2D332F]'
                    : 'bg-white text-gray-800'
                    }`}
            >
                {/* Üst Başlık ve Kapat Butonu */}
                <div className={`flex items-center justify-between border-b pb-3 ${isDark ? 'border-[#2D332F]' : 'border-gray-200'}`}>
                    <div className="flex items-center space-x-2">
                        <Sparkles
                            className={`w-5 h-5 ${isDark ? 'text-[#9BD4B0]' : isLightGreen ? 'text-[#4E966C]' : 'text-pink-600'
                                }`}
                        />
                        <span
                            className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-[#9BD4B0]' : isLightGreen ? 'text-[#4E966C]' : 'text-pink-600'
                                }`}
                        >
                            Kullanım Rehberi ({stepData.stepNumber} / {TOUR_STEPS.length})
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={handleFinish}
                        className="text-gray-400 hover:text-gray-500 cursor-pointer"
                        title="Kapat"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Adım İçeriği */}
                <div className="py-6 text-center space-y-4">
                    <div
                        className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${isDark
                            ? 'bg-[#252A27] text-[#9BD4B0] border border-[#343C37]'
                            : isLightGreen
                                ? 'bg-[#E6F2EA] text-[#4E966C]'
                                : 'bg-pink-100 text-pink-600'
                            }`}
                    >
                        <StepIcon className="w-8 h-8" />
                    </div>

                    <h3 className="text-xl font-bold">{stepData.title}</h3>

                    <p className={`text-sm leading-relaxed ${isDark ? 'text-[#B8C4BC]' : 'text-gray-600'}`}>
                        {stepData.description}
                    </p>

                    <div
                        className={`p-3 rounded-xl text-xs font-medium border text-left ${isDark
                            ? 'bg-[#252A27] border-[#343C37] text-[#D4E6DA]'
                            : isLightGreen
                                ? 'bg-[#F0F7F2] border-[#CBE0D2] text-[#2F6345]'
                                : 'bg-pink-50 border-pink-200 text-pink-800'
                            }`}
                    >
                        💡 {stepData.highlight}
                    </div>
                </div>

                {/* İlerleme Noktaları */}
                <div className="flex justify-center space-x-2 mb-6">
                    {TOUR_STEPS.map((_, idx) => (
                        <span
                            key={idx}
                            className={`h-2 rounded-full transition-all ${idx === currentStep
                                ? isDark
                                    ? 'w-6 bg-[#9BD4B0]'
                                    : isLightGreen
                                        ? 'w-6 bg-[#559E74]'
                                        : 'w-6 bg-pink-600'
                                : isDark
                                    ? 'w-2 bg-[#343C37]'
                                    : isLightGreen
                                        ? 'w-2 bg-[#D1E3D7]'
                                        : 'w-2 bg-pink-200'
                                }`}
                        />
                    ))}
                </div>

                {/* Alt Navigasyon Butonları */}
                <div className="flex items-center justify-between gap-3">
                    {currentStep > 0 ? (
                        <button
                            type="button"
                            onClick={() => setCurrentStep(currentStep - 1)}
                            className={`flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${isDark
                                ? 'bg-[#252A27] text-[#D4DDD7] hover:bg-[#2F3632]'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                        >
                            <ChevronLeft className="w-4 h-4 mr-1" /> Geri
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handleFinish}
                            className="text-xs font-semibold opacity-60 hover:opacity-100 cursor-pointer px-2 py-2"
                        >
                            Turu Atla
                        </button>
                    )}

                    {!isLastStep ? (
                        <button
                            type="button"
                            onClick={() => setCurrentStep(currentStep + 1)}
                            className={`flex items-center px-5 py-2.5 text-sm font-bold rounded-xl shadow-md cursor-pointer transition-colors ${isDark
                                ? 'bg-[#9BD4B0] hover:bg-[#88C79F] text-[#111914]'
                                : isLightGreen
                                    ? 'bg-[#559E74] hover:bg-[#468761] text-white'
                                    : 'bg-pink-600 hover:bg-pink-700 text-white'
                                }`}
                        >
                            İleri <ChevronRight className="w-4 h-4 ml-1" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handleFinish}
                            className={`px-5 py-2.5 text-sm font-bold rounded-xl shadow-md cursor-pointer transition-colors ${isDark
                                ? 'bg-[#9BD4B0] hover:bg-[#88C79F] text-[#111914]'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                }`}
                        >
                            Anladım, Başlayalım
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}