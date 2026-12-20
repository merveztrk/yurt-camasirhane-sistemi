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
        List<Randevu> TumRandevulariGetir(string? dateKey = null, string? machineType = null, RandevuDurumu? durum = null, string? ogrenciId = null);
        (int KalanYikama, int KalanKurutma) HaftalikKotaGetir(string ogrenciId, string weekId);
        (bool Basarili, string Mesaj, Randevu? Randevu) RandevuOlustur(
            string ogrenciId,
            string dateKey,
            string? fullDateLabel,
            string? weekId,
            string? weekBadge,
            string machineId,
            string slot);
        (bool Basarili, string Mesaj, Randevu? Randevu) RandevuIptalEt(string randevuId, bool memurYetkisi = false, string? ogrenciId = null);
        (bool Basarili, string Mesaj, Randevu? Randevu, BildirimKaydi? TetiklenenBildirim) MakineBosalt(string randevuId, bool memurYetkisi = false, string? ogrenciId = null);

        // Arıza Bildirim Yönetimi
        List<ArizaBildirimi> TumArizalariGetir(string? ogrenciId = null);
        ArizaBildirimi ArizaBildir(string machineId, string? machineName, string issueType, string description, string? createdAt, string? bildirenOgrenci, string? ogrenciId = null);
        bool ArizaDurumGuncelle(string arizaId, ArizaDurumu yeniDurum, bool? makineyiBakimaAl = null, bool? makineyiAc = null);

        // Bildirim Kayıtları
        List<BildirimKaydi> TumBildirimleriGetir(string? ogrenciId = null);
        bool BildirimOkunduIsaretle(string bildirimId, string ogrenciId);
    }
}
