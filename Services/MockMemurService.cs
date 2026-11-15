using System.Text.RegularExpressions;
using YurtCamasirhaneAdmin.Models;

namespace YurtCamasirhaneAdmin.Services
{
    public class MockMemurService : IMemurService
    {
        private readonly List<Makine> _makineler = new();
        private readonly List<OgrenciKayit> _ogrenciler = new();
        private readonly List<string> _yurtTimePersonel = new();
        private readonly List<Randevu> _randevular = new();
        private readonly YurtGenelAyarlar _ayarlar = new();

        public List<string> SeansSaatleri => new() { "08:00", "09:30", "11:00", "12:20", "14:00", "15:30" };

        public MockMemurService()
        {
            for (int i = 1; i <= 14; i++)
            {
                _makineler.Add(new Makine
                {
                    Id = i,
                    MakineKodu = $"ÇM-{i:D2}",
                    Tip = MakineTipi.Camasir,
                    Durum = i == 4 ? MakineDurumu.Arizali : MakineDurumu.Aktif,
                    VarsayilanSureDakika = 60,
                    ArizaNotu = i == 4 ? "Su tahliye pompası arızalı" : null
                });
            }

            for (int i = 1; i <= 10; i++)
            {
                _makineler.Add(new Makine
                {
                    Id = 100 + i,
                    MakineKodu = $"KM-{i:D2}",
                    Tip = MakineTipi.Kurutma,
                    Durum = MakineDurumu.Aktif,
                    VarsayilanSureDakika = 40
                });
            }

            _ogrenciler.AddRange(new[]
            {
                new OgrenciKayit { Ad = "Ayşe", Soyad = "Kaya", Blok = "A Blok", OdaNo = "204", Durum = KayitDurumu.OnayBekliyor },
                new OgrenciKayit { Ad = "Fatma", Soyad = "Demir", Blok = "B Blok", OdaNo = "312", Durum = KayitDurumu.OnayBekliyor },
                new OgrenciKayit { Ad = "Zeynep", Soyad = "Yıldız", Blok = "A Blok", OdaNo = "108", Durum = KayitDurumu.Onaylandi },
                new OgrenciKayit { Ad = "Elif", Soyad = "Şahin", Blok = "C Blok", OdaNo = "415", Durum = KayitDurumu.Onaylandi },
                new OgrenciKayit { Ad = "Merve", Soyad = "Arslan", Blok = "B Blok", OdaNo = "102", Durum = KayitDurumu.Reddedildi }
            });

            // Dönemlik kayıtlı Yurt-Time öğrencileri
            _yurtTimePersonel.AddRange(new[] { "Seda Yılmaz", "Büşra Kaya", "Melisa Özkan" });

            var bugun = DateTime.Today;
            var yarin = DateTime.Today.AddDays(1);
            _randevular.AddRange(new[]
            {
                new Randevu { Tarih = bugun, SeansSaati = "08:00", OgrenciAdSoyad = "Seda Yılmaz", Durum = RandevuDurumu.Tamamlandi },
                new Randevu { Tarih = bugun, SeansSaati = "11:00", OgrenciAdSoyad = "Büşra Kaya", Durum = RandevuDurumu.Aktif },
                new Randevu { Tarih = bugun, SeansSaati = "14:00", OgrenciAdSoyad = "Seda Yılmaz", Durum = RandevuDurumu.Aktif },
                new Randevu { Tarih = yarin, SeansSaati = "09:30", OgrenciAdSoyad = "Melisa Özkan", Durum = RandevuDurumu.Aktif }
            });
        }

        public YurtGenelAyarlar AyarlarGetir() => _ayarlar;

        public void AcilDurumGuncelle(bool kapaliMi, string? aciklama)
        {
            _ayarlar.AcilDurumKapaliMi = kapaliMi;
            _ayarlar.AcilDurumAciklamasi = kapaliMi ? aciklama?.Trim() : null;
        }

        public List<Makine> TumMakineleriGetir() => _makineler;

        public void MakineDurumGuncelle(int makineId, MakineDurumu yeniDurum, string? arizaNotu)
        {
            var makine = _makineler.FirstOrDefault(m => m.Id == makineId);
            if (makine != null)
            {
                makine.Durum = yeniDurum;
                makine.ArizaNotu = yeniDurum == MakineDurumu.Aktif ? null : (string.IsNullOrWhiteSpace(arizaNotu) ? "Belirtilmemiş" : arizaNotu.Trim());
            }
        }

        public List<OgrenciKayit> TumOgrencileriGetir() => _ogrenciler;

        public void OgrenciDurumGuncelle(string ogrenciId, KayitDurumu yeniDurum)
        {
            var ogr = _ogrenciler.FirstOrDefault(o => o.Id == ogrenciId);
            if (ogr != null) ogr.Durum = yeniDurum;
        }

        public List<string> YurtTimePersonelGetir() => _yurtTimePersonel;

        public bool YurtTimePersonelEkle(string adSoyad)
        {
            if (string.IsNullOrWhiteSpace(adSoyad)) return false;
            var temiz = Regex.Replace(adSoyad.Trim(), @"\s+", " ");

            // Sadece harf ve boşluk içermeli, en az 5 karakter ve en az 2 kelime (Ad Soyad) olmalı
            if (temiz.Length < 5 || !temiz.Contains(' ') || !Regex.IsMatch(temiz, @"^[a-zA-ZçğıöşüÇĞİÖŞÜ\s]+$"))
                return false;

            if (_yurtTimePersonel.Any(p => p.Equals(temiz, StringComparison.OrdinalIgnoreCase)))
                return false;

            _yurtTimePersonel.Add(temiz);
            return true;
        }

        public void YurtTimePersonelSil(string adSoyad)
        {
            _yurtTimePersonel.RemoveAll(p => p.Equals(adSoyad, StringComparison.OrdinalIgnoreCase));
        }

        public List<Randevu> RandevulariGetir(DateTime tarih) =>
            _randevular.Where(r => r.Tarih.Date == tarih.Date).OrderBy(r => r.SeansSaati).ToList();

        public bool YurtTimeGorevEkle(DateTime tarih, string seansSaati, string ogrenciAdSoyad)
        {
            if (!_yurtTimePersonel.Contains(ogrenciAdSoyad) || !SeansSaatleri.Contains(seansSaati))
                return false;

            // Aynı gün ve saatte aynı öğrenciye mükerrer atamayı engelle
            if (_randevular.Any(r => r.Tarih.Date == tarih.Date && r.SeansSaati == seansSaati && r.OgrenciAdSoyad == ogrenciAdSoyad))
                return false;

            _randevular.Add(new Randevu
            {
                Tarih = tarih.Date,
                SeansSaati = seansSaati,
                OgrenciAdSoyad = ogrenciAdSoyad,
                Durum = RandevuDurumu.Aktif
            });
            return true;
        }

        public void RandevuDurumGuncelle(string randevuId, RandevuDurumu yeniDurum)
        {
            var randevu = _randevular.FirstOrDefault(r => r.Id == randevuId);
            if (randevu != null) randevu.Durum = yeniDurum;
        }

        public void YurtTimeGorevSil(string randevuId)
        {
            var randevu = _randevular.FirstOrDefault(r => r.Id == randevuId);
            if (randevu != null) _randevular.Remove(randevu);
        }
    }
}