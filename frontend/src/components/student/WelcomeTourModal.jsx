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

export default function WelcomeTourModal({ isOpen, onClose, isDarkMode }) {
    const [currentStep, setCurrentStep] = useState(0);

    if (!isOpen) return null;

    const stepData = TOUR_STEPS[currentStep];
    const StepIcon = stepData.icon;
    const isLastStep = currentStep === TOUR_STEPS.length - 1;

    const handleFinish = () => {
        localStorage.setItem('beyhekim_kyk_tour_seen', 'true');
        setCurrentStep(0);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div
                className={`rounded-2xl max-w-md w-full p-6 shadow-2xl transition-colors duration-300 ${isDarkMode ? 'bg-gray-800 text-gray-100 border border-gray-700' : 'bg-white text-gray-800'
                    }`}
            >
                {/* Üst Başlık ve Kapat Butonu */}
                <div className="flex items-center justify-between border-b pb-3 border-gray-200 dark:border-gray-700">
                    <div className="flex items-center space-x-2">
                        <Sparkles className="w-5 h-5 text-pink-600" />
                        <span className="text-xs font-bold uppercase tracking-wider text-pink-600">
                            Kullanım Rehberi ({stepData.stepNumber} / {TOUR_STEPS.length})
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={handleFinish}
                        className="text-gray-400 hover:text-gray-600 cursor-pointer"
                        title="Kapat"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Adım İçeriği */}
                <div className="py-6 text-center space-y-4">
                    <div
                        className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${isDarkMode ? 'bg-pink-950/70 text-pink-400 border border-pink-800' : 'bg-pink-100 text-pink-600'
                            }`}
                    >
                        <StepIcon className="w-8 h-8" />
                    </div>

                    <h3 className="text-xl font-bold">{stepData.title}</h3>

                    <p className={`text-sm leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        {stepData.description}
                    </p>

                    <div
                        className={`p-3 rounded-xl text-xs font-medium border text-left ${isDarkMode
                                ? 'bg-pink-950/40 border-pink-800/80 text-pink-200'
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
                            className={`h-2 rounded-full transition-all ${idx === currentStep ? 'w-6 bg-pink-600' : isDarkMode ? 'w-2 bg-gray-600' : 'w-2 bg-pink-200'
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
                            className={`flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${isDarkMode
                                    ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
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
                            className="flex items-center px-5 py-2.5 bg-pink-600 hover:bg-pink-700 text-white text-sm font-bold rounded-xl shadow-md shadow-pink-200/50 cursor-pointer transition-colors"
                        >
                            İleri <ChevronRight className="w-4 h-4 ml-1" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handleFinish}
                            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl shadow-md cursor-pointer transition-colors"
                        >
                            Anladım, Başlayalım
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}