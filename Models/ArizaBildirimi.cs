namespace YurtCamasirhaneAdmin.Models
{
    public enum ArizaDurumu
    {
        Acik,
        Inceleniyor,
        Cozuldu
    }

    public class ArizaBildirimi
    {
        public string Id { get; set; } = string.Empty;
        public string OgrenciId { get; set; } = string.Empty;
        public string MachineId { get; set; } = string.Empty;
        public string MachineName { get; set; } = string.Empty;
        public string BildirenOgrenci { get; set; } = "Öğrenci";
        public string IssueType { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string CreatedAt { get; set; } = string.Empty; // Örn: 14:30
        public DateTime BildirimZamani { get; set; } = DateTime.Now;
        public ArizaDurumu Durum { get; set; } = ArizaDurumu.Acik;
        public DateTime? CozumZamani { get; set; }
        public string DurumMetni => Durum switch
        {
            ArizaDurumu.Acik => "Açık",
            ArizaDurumu.Inceleniyor => "İnceleniyor",
            ArizaDurumu.Cozuldu => "Çözüldü",
            _ => "Açık"
        };
    }

    public class BildirimKaydi
    {
        public string Id { get; set; } = string.Empty;
        public string AliciOgrenciId { get; set; } = string.Empty;
        public string AliciAdSoyad { get; set; } = string.Empty;
        public string Mesaj { get; set; } = string.Empty;
        public DateTime OlusturmaZamani { get; set; } = DateTime.Now;
        public bool OkunduMu { get; set; } = false;
    }
}
