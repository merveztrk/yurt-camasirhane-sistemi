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
        public int Id { get; set; }
        public string MachineId { get; set; } = string.Empty;
        public string MachineName { get; set; } = string.Empty;
        public string BildirenOgrenci { get; set; } = "Öğrenci";
        public string IssueType { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string CreatedAt { get; set; } = string.Empty; // Örn: 14:30
        public DateTime BildirimZamani { get; set; } = DateTime.Now;
        public ArizaDurumu Durum { get; set; } = ArizaDurumu.Acik;
        public DateTime? CozumZamani { get; set; }
    }

    public class BildirimKaydi
    {
        public int Id { get; set; }
        public string AliciOgrenciId { get; set; } = string.Empty;
        public string AliciAdSoyad { get; set; } = string.Empty;
        public string Mesaj { get; set; } = string.Empty;
        public DateTime OlusturmaZamani { get; set; } = DateTime.Now;
        public bool OkunduMu { get; set; } = false;
    }
}
