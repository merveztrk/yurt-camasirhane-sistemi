namespace YurtCamasirhaneAdmin.Models
{
    public enum MakineTipi { Camasir, Kurutma }
    public enum MakineDurumu { Aktif, Arizali, Bakimda }

    public class Makine
    {
        public int Id { get; set; }
        public string MakineKodu { get; set; } = string.Empty; // Örn: ÇM-01, KM-01
        public MakineTipi Tip { get; set; }
        public MakineDurumu Durum { get; set; } = MakineDurumu.Aktif;
        public int VarsayilanSureDakika { get; set; } = 60; // 40 veya 60 dk
        public string? ArizaNotu { get; set; }
    }
}