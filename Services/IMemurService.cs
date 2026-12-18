using YurtCamasirhaneAdmin.Models;

namespace YurtCamasirhaneAdmin.Services
{
    public interface IMemurService
    {
        List<string> SeansSaatleri { get; }

        // Memur Giriş ve Acil Durum
        bool MemurGirisDogrula(string kullaniciAdi, string sifre);
        YurtGenelAyarlar AyarlarGetir();
        void AcilDurumGuncelle(bool kapaliMi, string? aciklama);

        // Makine İşlemleri (CM-1..14, KM-1..10)
        List<Makine> TumMakineleriGetir();
        void MakineDurumGuncelle(string makineId, MakineDurumu yeniDurum, string? arizaNotu);

        // Öğrenci Kayıt, Giriş ve Onay İşlemleri (KVKK Uyumlu)
        List<OgrenciKayit> TumOgrencileriGetir();
        void OgrenciDurumGuncelle(string ogrenciId, KayitDurumu yeniDurum);
        (bool Basarili, string Mesaj, OgrenciKayit? Ogrenci) OgrenciKayitTalebi(string adSoyad, string eposta, string sifre);
        (bool Basarili, string Mesaj, string? Token, OgrenciKayit? Ogrenci) OgrenciGiris(string eposta, string sifre);
        OgrenciKayit? TokenIleOgrenciBul(string? token);

        // Öğrenci Randevu İşlemleri ve Kota Motoru
        List<Randevu> TumRandevulariGetir(string? dateKey = null, string? machineType = null, RandevuDurumu? durum = null);
        (int KalanYikama, int KalanKurutma) HaftalikKotaGetir(string ogrenciId, string weekId);
        (bool Basarili, string Mesaj, Randevu? Randevu) RandevuOlustur(
            string ogrenciId,
            string dateKey,
            string? fullDateLabel,
            string? weekId,
            string? weekBadge,
            string machineId,
            string slot);
        (bool Basarili, string Mesaj, Randevu? Randevu) RandevuIptalEt(int randevuId, bool memurYetkisi = false);
        (bool Basarili, string Mesaj, Randevu? Randevu, BildirimKaydi? TetiklenenBildirim) MakineBosalt(int randevuId, bool memurYetkisi = false);

        // Arıza Bildirim Yönetimi
        List<ArizaBildirimi> TumArizalariGetir();
        ArizaBildirimi ArizaBildir(string machineId, string? machineName, string issueType, string description, string? createdAt, string? bildirenOgrenci);
        void ArizaDurumGuncelle(int arizaId, ArizaDurumu yeniDurum, bool makineyiBakimaAl = false, bool makineyiAc = false);

        // Bildirim Kayıtları
        List<BildirimKaydi> TumBildirimleriGetir();
    }
}
