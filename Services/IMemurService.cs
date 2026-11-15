using YurtCamasirhaneAdmin.Models;

namespace YurtCamasirhaneAdmin.Services
{
    public interface IMemurService
    {
        List<string> SeansSaatleri { get; }
        YurtGenelAyarlar AyarlarGetir();
        void AcilDurumGuncelle(bool kapaliMi, string? aciklama);

        // Makine İşlemleri
        List<Makine> TumMakineleriGetir();
        void MakineDurumGuncelle(int makineId, MakineDurumu yeniDurum, string? arizaNotu);

        // Öğrenci Onay İşlemleri
        List<OgrenciKayit> TumOgrencileriGetir();
        void OgrenciDurumGuncelle(string ogrenciId, KayitDurumu yeniDurum);

        // Dönemlik Yurt-Time Görevli Listesi
        List<string> YurtTimePersonelGetir();
        bool YurtTimePersonelEkle(string adSoyad);
        void YurtTimePersonelSil(string adSoyad);

        // Yurt-Time Nöbet Çizelgesi
        List<Randevu> RandevulariGetir(DateTime tarih);
        bool YurtTimeGorevEkle(DateTime tarih, string seansSaati, string ogrenciAdSoyad);
        void RandevuDurumGuncelle(string randevuId, RandevuDurumu yeniDurum);
        void YurtTimeGorevSil(string randevuId);
    }
}