using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;
using YurtCamasirhaneAdmin.Models;
using YurtCamasirhaneAdmin.Services;

namespace YurtCamasirhaneAdmin.Controllers
{
    public class MemurController : Controller
    {
        private readonly IMemurService _memurService;

        public MemurController(IMemurService memurService)
        {
            _memurService = memurService;
        }

        public IActionResult Index()
        {
            var ayarlar = _memurService.AyarlarGetir();
            var makineler = _memurService.TumMakineleriGetir();
            var ogrenciler = _memurService.TumOgrencileriGetir();
            var bugunNobetler = _memurService.RandevulariGetir(DateTime.Today);

            ViewBag.Ayarlar = ayarlar;
            ViewBag.AktifCamasir = ayarlar.AcilDurumKapaliMi ? 0 : makineler.Count(m => m.Tip == MakineTipi.Camasir && m.Durum == MakineDurumu.Aktif);
            ViewBag.ArizaliCamasir = makineler.Count(m => m.Tip == MakineTipi.Camasir && m.Durum != MakineDurumu.Aktif);
            ViewBag.AktifKurutma = ayarlar.AcilDurumKapaliMi ? 0 : makineler.Count(m => m.Tip == MakineTipi.Kurutma && m.Durum == MakineDurumu.Aktif);
            ViewBag.ArizaliKurutma = makineler.Count(m => m.Tip == MakineTipi.Kurutma && m.Durum != MakineDurumu.Aktif);
            ViewBag.OnayBekleyenSayisi = ogrenciler.Count(o => o.Durum == KayitDurumu.OnayBekliyor);
            ViewBag.ToplamOnayliOgrenci = ogrenciler.Count(o => o.Durum == KayitDurumu.Onaylandi);
            ViewBag.BugunNobetSayisi = bugunNobetler.Count;

            return View();
        }

        [HttpPost]
        public IActionResult AcilDurumDegistir(bool kapaliMi, string? hazirNeden, string? ozelAciklama)
        {
            if (kapaliMi)
            {
                string sonAciklama = hazirNeden == "Diger" ? (ozelAciklama?.Trim() ?? "") : (hazirNeden ?? "");

                // Anlamsız/çok kısa metin kontrolü (en az 5 karakter ve sesli harf içermeli)
                if (sonAciklama.Length < 5 || !Regex.IsMatch(sonAciklama, @"[aeıioöuüAEIİOÖUÜ]"))
                {
                    TempData["Hata"] = "Lütfen geçerli ve anlamlı bir kapanma nedeni seçin veya yazın.";
                    return RedirectToAction("Index");
                }

                _memurService.AcilDurumGuncelle(true, sonAciklama);
                TempData["Mesaj"] = $"Acil durum aktif edildi ({sonAciklama}). Tüm makineler kapatıldı.";
            }
            else
            {
                _memurService.AcilDurumGuncelle(false, null);
                TempData["Mesaj"] = "Acil durum kaldırıldı. Çamaşırhane tekrar kullanıma açıldı.";
            }

            return RedirectToAction("Index");
        }

        public IActionResult Ogrenciler(string? durumFiltre, string? arama)
        {
            var tumListe = _memurService.TumOgrencileriGetir();

            ViewBag.BekleyenSayisi = tumListe.Count(o => o.Durum == KayitDurumu.OnayBekliyor);
            ViewBag.OnayliSayisi = tumListe.Count(o => o.Durum == KayitDurumu.Onaylandi);
            ViewBag.ReddedilenSayisi = tumListe.Count(o => o.Durum == KayitDurumu.Reddedildi);
            ViewBag.AktifFiltre = durumFiltre ?? "Tumu";
            ViewBag.Arama = arama;

            var filtreli = tumListe.AsEnumerable();

            if (durumFiltre == "Bekleyen")
                filtreli = filtreli.Where(o => o.Durum == KayitDurumu.OnayBekliyor);
            else if (durumFiltre == "Onaylanan")
                filtreli = filtreli.Where(o => o.Durum == KayitDurumu.Onaylandi);
            else if (durumFiltre == "Reddedilen")
                filtreli = filtreli.Where(o => o.Durum == KayitDurumu.Reddedildi);

            if (!string.IsNullOrWhiteSpace(arama))
            {
                var q = arama.Trim().ToLower();
                filtreli = filtreli.Where(o =>
                    o.Ad.ToLower().Contains(q) ||
                    o.Soyad.ToLower().Contains(q) ||
                    o.OdaNo.ToLower().Contains(q) ||
                    (o.Blok != null && o.Blok.ToLower().Contains(q)));
            }

            return View(filtreli.ToList());
        }

        [HttpPost]
        public IActionResult OgrenciDurum(string id, KayitDurumu durum, string? durumFiltre)
        {
            _memurService.OgrenciDurumGuncelle(id, durum);
            TempData["Mesaj"] = durum == KayitDurumu.Onaylandi ? "Öğrenci kaydı onaylandı." :
                                (durum == KayitDurumu.Reddedildi ? "Öğrenci kaydı reddedildi." : "Öğrenci tekrar onay bekleyenlere alındı.");
            return RedirectToAction("Ogrenciler", new { durumFiltre });
        }

        public IActionResult Makineler()
        {
            var ayarlar = _memurService.AyarlarGetir();
            ViewBag.AcilDurumKapaliMi = ayarlar.AcilDurumKapaliMi;
            ViewBag.AcilDurumAciklamasi = ayarlar.AcilDurumAciklamasi;
            var makineler = _memurService.TumMakineleriGetir();
            return View(makineler);
        }

        [HttpPost]
        public IActionResult MakineDurum(int id, MakineDurumu durum, string? arizaNotu)
        {
            _memurService.MakineDurumGuncelle(id, durum, arizaNotu);
            TempData["Mesaj"] = "Makine durumu güncellendi.";
            return RedirectToAction("Makineler");
        }

        public IActionResult Randevular(DateTime? tarih)
        {
            var secilenTarih = tarih ?? DateTime.Today;
            ViewBag.SecilenTarih = secilenTarih;
            ViewBag.Seanslar = _memurService.SeansSaatleri;
            ViewBag.Personeller = _memurService.YurtTimePersonelGetir();
            var nobetler = _memurService.RandevulariGetir(secilenTarih);
            return View(nobetler);
        }

        [HttpPost]
        public IActionResult YurtTimePersonelEkle(string yeniAdSoyad, DateTime tarih)
        {
            if (_memurService.YurtTimePersonelEkle(yeniAdSoyad))
                TempData["Mesaj"] = $"{yeniAdSoyad.Trim()} dönemlik Yurt-Time listesine eklendi.";
            else
                TempData["Hata"] = "Geçersiz isim! Lütfen en az 2 kelimeden oluşan geçerli bir Ad Soyad girin (Örn: Seda Yılmaz).";

            return RedirectToAction("Randevular", new { tarih = tarih.ToString("yyyy-MM-dd") });
        }

        [HttpPost]
        public IActionResult YurtTimePersonelSil(string adSoyad, DateTime tarih)
        {
            _memurService.YurtTimePersonelSil(adSoyad);
            TempData["Mesaj"] = $"{adSoyad} Yurt-Time görevli listesinden çıkarıldı.";
            return RedirectToAction("Randevular", new { tarih = tarih.ToString("yyyy-MM-dd") });
        }

        [HttpPost]
        public IActionResult YurtTimeEkle(DateTime tarih, string seansSaati, string ogrenciAdSoyad)
        {
            if (_memurService.YurtTimeGorevEkle(tarih, seansSaati, ogrenciAdSoyad))
                TempData["Mesaj"] = $"{ogrenciAdSoyad} için {tarih:dd.MM.yyyy} - {seansSaati} nöbeti atandı.";
            else
                TempData["Hata"] = "Atama yapılamadı. Seçilen öğrenci bu tarih ve saatte zaten görevli veya listede yok.";

            return RedirectToAction("Randevular", new { tarih = tarih.ToString("yyyy-MM-dd") });
        }

        [HttpPost]
        public IActionResult RandevuDurum(string id, RandevuDurumu durum, DateTime tarih)
        {
            _memurService.RandevuDurumGuncelle(id, durum);
            TempData["Mesaj"] = "Yurt-Time nöbet durumu güncellendi.";
            return RedirectToAction("Randevular", new { tarih = tarih.ToString("yyyy-MM-dd") });
        }

        [HttpPost]
        public IActionResult YurtTimeSil(string id, DateTime tarih)
        {
            _memurService.YurtTimeGorevSil(id);
            TempData["Mesaj"] = "Nöbet kaydı silindi.";
            return RedirectToAction("Randevular", new { tarih = tarih.ToString("yyyy-MM-dd") });
        }
    }
}