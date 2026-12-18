namespace YurtCamasirhaneAdmin.Models
{
    public enum MakineTipi
    {
        Camasir,
        Kurutma
    }

    public enum MakineDurumu
    {
        Bos,
        Dolu,
        Bakimda
    }

    public class Makine
    {
        public string Id { get; set; } = string.Empty; // CM-1..CM-14 ve KM-1..KM-10
        public string Ad { get; set; } = string.Empty; // Örn: 1. Çamaşır Makinesi
        public MakineTipi Tip { get; set; }
        public MakineDurumu Durum { get; set; } = MakineDurumu.Bos;
        public int VarsayilanSureDakika { get; set; } = 60; // 40 veya 60 dk
        public string? ArizaNotu { get; set; }

        public string ApiTip => Tip == MakineTipi.Camasir ? "washing" : "drying";
        public string ApiDurum => Durum.ToString().ToLowerInvariant(); // bos, dolu, bakimda
    }
}
