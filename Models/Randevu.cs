namespace YurtCamasirhaneAdmin.Models
{
    public enum RandevuDurumu
    {
        Aktif,
        Tamamlandi,
        IptalEdildi
    }

    public class Randevu
    {
        public string Id { get; set; } = string.Empty;
        public string OgrenciId { get; set; } = string.Empty;
        public string OgrenciAdSoyad { get; set; } = string.Empty;

        // Tarih ve hafta bilgileri
        public string DateKey { get; set; } = string.Empty;       // Örn: 2026-12-18
        public string FullDateLabel { get; set; } = string.Empty; // Örn: 18 Ara Cuma
        public string WeekId { get; set; } = string.Empty;        // O haftanın Pazartesi günü (yyyy-MM-dd)
        public string WeekBadge { get; set; } = "Bu Hafta";
        public string Slot { get; set; } = string.Empty;          // 08:00, 09:30, 11:00, 12:20, 14:00, 15:30

        // Makine bilgileri
        public string MachineId { get; set; } = string.Empty;     // CM-1, KM-1
        public string MachineName { get; set; } = string.Empty;   // 1. Çamaşır Makinesi
        public string MachineType { get; set; } = "washing";      // washing | drying

        // Durum ve tüm işlem zamanları
        public RandevuDurumu Durum { get; set; } = RandevuDurumu.Aktif;
        public DateTime OlusturmaZamani { get; set; } = DateTime.Now;
        public DateTime? BosaltmaZamani { get; set; }
        public DateTime? IptalZamani { get; set; }
        public string? IslemNotu { get; set; }

        public string DurumMetni => Durum switch
        {
            RandevuDurumu.Aktif => "Aktif",
            RandevuDurumu.Tamamlandi => "Tamamlandı",
            RandevuDurumu.IptalEdildi => "İptal Edildi",
            _ => "Bilinmiyor"
        };

        public string MakineTipiMetni => MachineType == "drying" ? "Kurutma" : "Çamaşır";
    }

    public class YurtGenelAyarlar
    {
        public bool AcilDurumKapaliMi { get; set; } = false;
        public string? AcilDurumAciklamasi { get; set; }
        public DateTime? AcilDurumGuncellemeZamani { get; set; }
    }
}
