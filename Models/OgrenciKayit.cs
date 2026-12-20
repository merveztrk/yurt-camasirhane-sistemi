namespace YurtCamasirhaneAdmin.Models
{
    public enum KayitDurumu
    {
        OnayBekliyor,
        Onaylandi,
        Reddedildi,
        Pasif // Mezun olan veya yurtla ilişiği kesilen öğrenciler
    }

    public class OgrenciKayit
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();
        public string AdSoyad { get; set; } = string.Empty;
        public string Eposta { get; set; } = string.Empty;
        public string SifreHash { get; set; } = string.Empty;
        public string? Token { get; set; }
        public KayitDurumu Durum { get; set; } = KayitDurumu.OnayBekliyor;
        public DateTime KayitTarihi { get; set; } = DateTime.Now;
        public DateTime? DurumGuncellemeTarihi { get; set; }
    }
}
