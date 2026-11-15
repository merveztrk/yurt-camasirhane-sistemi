namespace YurtCamasirhaneAdmin.Models
{
    public enum KayitDurumu { OnayBekliyor, Onaylandi, Reddedildi }

    public class OgrenciKayit
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();
        public string Ad { get; set; } = string.Empty;
        public string Soyad { get; set; } = string.Empty;
        public string OdaNo { get; set; } = string.Empty;
        public string? Blok { get; set; }
        public string? Eposta { get; set; }
        public string? Telefon { get; set; }
        public KayitDurumu Durum { get; set; } = KayitDurumu.OnayBekliyor;
        public int HaftalikKalanHak { get; set; } = 2;
    }
}