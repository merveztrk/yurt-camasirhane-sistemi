namespace YurtCamasirhaneAdmin.Models
{
    public enum RandevuDurumu
    {
        Aktif,       // Planlandı
        Tamamlandi,  // Nöbete Geldi
        Gelmedi,     // Gelmedi
        IptalEdildi  // İptal
    }

    public class Randevu
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();
        public DateTime Tarih { get; set; }
        public string SeansSaati { get; set; } = string.Empty; // 08:00, 09:30, 11:00, 12:20, 14:00, 15:30
        public string OgrenciAdSoyad { get; set; } = string.Empty;
        public RandevuDurumu Durum { get; set; } = RandevuDurumu.Aktif;
    }

    public class YurtGenelAyarlar
    {
        public bool AcilDurumKapaliMi { get; set; } = false;
        public string? AcilDurumAciklamasi { get; set; }
    }
}