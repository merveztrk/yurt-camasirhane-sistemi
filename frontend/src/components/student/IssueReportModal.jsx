import React, { useState } from 'react';
import { Wrench, AlertTriangle, X, ShieldAlert } from 'lucide-react';
import { machinesData } from '../../services/mockData';

const ISSUE_CATEGORIES = [
    'Su Akıtıyor / Tahliye Etmiyor',
    'Kapağı Açılmıyor / Kilitli Kaldı',
    'Sıkma veya Kurutma Yapmıyor',
    'Elektrik / Ekran Hatası Veriyor',
    'Aşırı Ses / Sarsıntı Yapıyor',
    'Diğer Teknik Sorun'
];

export default function IssueReportModal({ isOpen, onClose, onSubmitReport, theme = 'pink', machines = machinesData }) {
    const [selectedMachineId, setSelectedMachineId] = useState(machines[0]?.id || 'CM-1');
    const [issueType, setIssueType] = useState(ISSUE_CATEGORIES[0]);
    const [description, setDescription] = useState('');

    if (!isOpen) return null;

    const isDark = theme === 'dark';

    const handleSubmit = (e) => {
        e.preventDefault();
        const machineObj = machines.find((m) => m.id === selectedMachineId);

        onSubmitReport({
            id: Date.now(),
            machineId: selectedMachineId,
            machineName: machineObj ? machineObj.name : selectedMachineId,
            issueType,
            description: description.trim(),
            createdAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
        });

        setDescription('');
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
                {/* Başlık */}
                <div className={`flex items-center justify-between border-b pb-3 ${isDark ? 'border-[#2D332F]' : 'border-gray-200'}`}>
                    <h3 className={`text-lg font-bold flex items-center ${isDark ? 'text-[#E6C67A]' : 'text-amber-600'}`}>
                        <Wrench className="w-5 h-5 mr-2" />
                        Makine Arıza Bildirimi
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-500 cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                    {/* Makine Seçimi */}
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wide opacity-75 mb-1.5">
                            Arızalı Makineyi Seçin
                        </label>
                        <select
                            value={selectedMachineId}
                            onChange={(e) => setSelectedMachineId(e.target.value)}
                            className={`w-full p-2.5 rounded-xl border text-sm font-medium outline-none ${isDark
                                ? 'bg-[#252A27] border-[#343C37] text-[#F1F5F2]'
                                : 'bg-gray-50 border-gray-300 text-gray-800'
                                }`}
                        >
                            <optgroup label="Çamaşır Makineleri (14 Adet)">
                                {machines
                                    .filter((m) => m.type === 'washing')
                                    .map((m) => (
                                        <option key={m.id} value={m.id}>
                                            {m.name} ({m.id})
                                        </option>
                                    ))}
                            </optgroup>
                            <optgroup label="Kurutma Makineleri (10 Adet)">
                                {machines
                                    .filter((m) => m.type === 'drying')
                                    .map((m) => (
                                        <option key={m.id} value={m.id}>
                                            {m.name} ({m.id})
                                        </option>
                                    ))}
                            </optgroup>
                        </select>
                    </div>

                    {/* Sorun Türü */}
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wide opacity-75 mb-1.5">
                            Sorun Türü
                        </label>
                        <select
                            value={issueType}
                            onChange={(e) => setIssueType(e.target.value)}
                            className={`w-full p-2.5 rounded-xl border text-sm font-medium outline-none ${isDark
                                ? 'bg-[#252A27] border-[#343C37] text-[#F1F5F2]'
                                : 'bg-gray-50 border-gray-300 text-gray-800'
                                }`}
                        >
                            {ISSUE_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Kısa Açıklama */}
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wide opacity-75 mb-1.5">
                            Ek Açıklama (İsteğe Bağlı)
                        </label>
                        <textarea
                            rows="3"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Örn: Ekranda E18 hatası veriyor ve suyu boşaltmıyor..."
                            className={`w-full p-3 rounded-xl border text-sm outline-none resize-none ${isDark
                                ? 'bg-[#252A27] border-[#343C37] text-[#F1F5F2] placeholder-[#7C8A81]'
                                : 'bg-gray-50 border-gray-300 text-gray-800 placeholder-gray-400'
                                }`}
                        />
                    </div>

                    {/* KVKK ve Bilgilendirme Notu */}
                    <div
                        className={`p-3 rounded-xl text-xs flex items-start space-x-2 border ${isDark
                            ? 'bg-[#292418] border-[#4A3F25] text-[#E6C67A]'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                            }`}
                    >
                        <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
                        <span>
                            Bildiriminiz doğrudan yurt yönetimine iletilecektir. Lütfen açıklama alanına oda numarası veya telefon gibi kişisel veriler yazmayınız.
                        </span>
                    </div>

                    {/* Gönder Butonları */}
                    <div className="flex justify-end space-x-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className={`px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${isDark
                                ? 'bg-[#252A27] text-[#B8C4BC] hover:bg-[#2F3632]'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                        >
                            Vazgeç
                        </button>
                        <button
                            type="submit"
                            className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-md flex items-center cursor-pointer transition-colors"
                        >
                            <AlertTriangle className="w-4 h-4 mr-1.5" /> Yönetime Bildir
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}