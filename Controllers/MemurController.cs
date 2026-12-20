using System.Security.Claims;
using System.Text.RegularExpressions;
using ClosedXML.Excel;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using YurtCamasirhaneAdmin.Models;
using YurtCamasirhaneAdmin.Services;

namespace YurtCamasirhaneAdmin.Controllers
{
    [Authorize]
    public class MemurController : Controller
    {
        private readonly IMemurService _memurService;

        public MemurController(IMemurService memurService)
        {
            _memurService = memurService;
        }

        // --- MEMUR GİRİŞ / ÇIKIŞ ---

        [AllowAnonymous]
        [HttpGet]
        public IActionResult Giris()
        {
            if (User.Identity?.IsAuthenticated == true)
                return RedirectToAction("Index");

            return View();
        }

        [AllowAnonymous]
        [HttpPost]
        public async Task<IActionResult> Giris(string kullaniciAdi, string sifre)
        {
            if (!_memurService.MemurGirisDogrula(kullaniciAdi, sifre))
            {
                ViewBag.Hata = "Kullanıcı adı veya şifre hatalı.";
                return View();
            }

            var claims = new List<Claim>
            {
                new(ClaimTypes.Name, kullaniciAdi.Trim()),
                new(ClaimTypes.Role, "Memur")
            };

            var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
            await HttpContext.SignInAsync(
                CookieAuthenticationDefaults.AuthenticationScheme,
                new ClaimsPrincipal(identity),
                new AuthenticationProperties { IsPersistent = false });

            return RedirectToAction("Index");
        }

        [HttpPost]
        public async Task<IActionResult> Cikis()
        {
            await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return RedirectToAction("Giris");
        }

        // --- ÖZET PANEL ---

        public IActionResult Index()
        {
            var ayarlar = _memurService.AyarlarGetir();
            var makineler = _memurService.TumMakineleriGetir();
            var ogrenciler = _memurService.TumOgrencileriGetir();
            var bugunKey = DateTime.Today.ToString("yyyy-MM-dd");
            var bugunRandevular = _memurService.TumRandevulariGetir(dateKey: bugunKey);
            var arizalar = _memurService.TumArizalariGetir();

            ViewBag.Ayarlar = ayarlar;
            ViewBag.AktifCamasir = ayarlar.AcilDurumKapaliMi ? 0 : makineler.Count(m => m.Tip == MakineTipi.Camasir && m.Durum != MakineDurumu.Bakimda);
            ViewBag.BakimdaCamasir = makineler.Count(m => m.Tip == MakineTipi.Camasir && m.Durum == MakineDurumu.Bakimda);
            ViewBag.AktifKurutma = ayarlar.AcilDurumKapaliMi ? 0 : makineler.Count(m => m.Tip == MakineTipi.Kurutma && m.Durum != MakineDurumu.Bakimda);
            ViewBag.BakimdaKurutma = makineler.Count(m => m.Tip == MakineTipi.Kurutma && m.Durum == MakineDurumu.Bakimda);
            ViewBag.OnayBekleyenSayisi = ogrenciler.Count(o => o.Durum == KayitDurumu.OnayBekliyor);
            ViewBag.ToplamOnayliOgrenci = ogrenciler.Count(o => o.Durum == KayitDurumu.Onaylandi);
            ViewBag.PasifOgrenciSayisi = ogrenciler.Count(o => o.Durum == KayitDurumu.Pasif);
            ViewBag.BugunRandevuSayisi = bugunRandevular.Count;
            ViewBag.AcikArizaSayisi = arizalar.Count(a => a.Durum != ArizaDurumu.Cozuldu);

            return View();

        }

        [HttpPost]
        public IActionResult AcilDurumDegistir(bool kapaliMi, string? hazirNeden, string? ozelAciklama)
        {
            if (kapaliMi)
            {
                string sonAciklama = hazirNeden == "Diger" ? (ozelAciklama?.Trim() ?? "") : (hazirNeden ?? "");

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

        // --- ÖĞRENCİ ONAY VE PASİF/MEZUN YÖNETİMİ (KVKK UYUMLU) ---

        public IActionResult Ogrenciler(string? durumFiltre, string? arama)
        {
            var tumListe = _memurService.TumOgrencileriGetir();

            ViewBag.BekleyenSayisi = tumListe.Count(o => o.Durum == KayitDurumu.OnayBekliyor);
            ViewBag.OnayliSayisi = tumListe.Count(o => o.Durum == KayitDurumu.Onaylandi);
            ViewBag.ReddedilenSayisi = tumListe.Count(o => o.Durum == KayitDurumu.Reddedildi);
            ViewBag.PasifSayisi = tumListe.Count(o => o.Durum == KayitDurumu.Pasif);
            ViewBag.AktifFiltre = durumFiltre ?? "Tumu";
            ViewBag.Arama = arama;

            var filtreli = tumListe.AsEnumerable();

            if (durumFiltre == "Bekleyen")
                filtreli = filtreli.Where(o => o.Durum == KayitDurumu.OnayBekliyor);
            else if (durumFiltre == "Onaylanan")
                filtreli = filtreli.Where(o => o.Durum == KayitDurumu.Onaylandi);
            else if (durumFiltre == "Reddedilen")
                filtreli = filtreli.Where(o => o.Durum == KayitDurumu.Reddedildi);
            else if (durumFiltre == "Pasif")
                filtreli = filtreli.Where(o => o.Durum == KayitDurumu.Pasif);

            if (!string.IsNullOrWhiteSpace(arama))
            {
                var q = arama.Trim().ToLowerInvariant();
                filtreli = filtreli.Where(o =>
                    o.AdSoyad.ToLowerInvariant().Contains(q) ||
                    o.Eposta.ToLowerInvariant().Contains(q));
            }

            return View(filtreli.ToList());
        }

        [HttpPost]
        public IActionResult OgrenciDurum(string id, KayitDurumu durum, string? durumFiltre)
        {
            _memurService.OgrenciDurumGuncelle(id, durum);
            TempData["Mesaj"] = durum switch
            {
                KayitDurumu.Onaylandi => "Öğrenci kaydı onaylandı.",
                KayitDurumu.Reddedildi => "Öğrenci kaydı reddedildi.",
                KayitDurumu.Pasif => "Öğrenci pasif (Mezun / İlişiği Kesildi) durumuna alındı.",
                _ => "Öğrenci tekrar onay bekleyenlere alındı."
            };
                        return RedirectToAction("Ogrenciler", new { durumFiltre });
        }

        [HttpGet]
        public IActionResult OgrenciExcelIndir(string? durumFiltre)
        {
            var tumListe = _memurService.TumOgrencileriGetir();

            var filtreli = durumFiltre switch
            {
                "Bekleyen" => tumListe.Where(o => o.Durum == KayitDurumu.OnayBekliyor).ToList(),
                "Onaylanan" => tumListe.Where(o => o.Durum == KayitDurumu.Onaylandi).ToList(),
                "Reddedilen" => tumListe.Where(o => o.Durum == KayitDurumu.Reddedildi).ToList(),
                "Pasif" => tumListe.Where(o => o.Durum == KayitDurumu.Pasif).ToList(),
                _ => tumListe
            };

            using var workbook = new XLWorkbook();
            var ws = workbook.Worksheets.Add("Öğrenci Listesi");

            var basliklar = new[] { "Ad Soyad", "E-posta", "Durum", "Kayıt Tarihi", "Son Durum Güncelleme" };
            for (int col = 0; col < basliklar.Length; col++)
            {
                var cell = ws.Cell(1, col + 1);
                cell.Value = basliklar[col];
                cell.Style.Font.Bold = true;
                cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#559E74");
                cell.Style.Font.FontColor = XLColor.White;
            }

            int row = 2;
            foreach (var o in filtreli)
            {
                var durumMetni = o.Durum switch
                {
                    KayitDurumu.OnayBekliyor => "Onay Bekliyor",
                    KayitDurumu.Onaylandi => "Onaylandı",
                    KayitDurumu.Reddedildi => "Reddedildi",
                    KayitDurumu.Pasif => "Pasif (Mezun / İlişik Kesik)",
                    _ => "Bilinmiyor"
                };

                ws.Cell(row, 1).Value = o.AdSoyad;
                ws.Cell(row, 2).Value = o.Eposta;
                ws.Cell(row, 3).Value = durumMetni;
                ws.Cell(row, 4).Value = o.KayitTarihi.ToString("dd.MM.yyyy HH:mm");
                ws.Cell(row, 5).Value = o.DurumGuncellemeTarihi?.ToString("dd.MM.yyyy HH:mm") ?? "-";
                row++;
            }

            ws.Columns().AdjustToContents();

            using var stream = new MemoryStream();
            workbook.SaveAs(stream);

            var dosyaAdi = $"Beyhekim_Ogrenciler_{DateTime.Now:yyyyMMdd_HHmm}.xlsx";
            return File(stream.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", dosyaAdi);
        }

        // --- MAKİNE YÖNETİMİ (CM-1..14, KM-1..10) ---
        public IActionResult Makineler()
        {
            var ayarlar = _memurService.AyarlarGetir();
            ViewBag.AcilDurumKapaliMi = ayarlar.AcilDurumKapaliMi;
            ViewBag.AcilDurumAciklamasi = ayarlar.AcilDurumAciklamasi;
            var makineler = _memurService.TumMakineleriGetir();
            return View(makineler);
        }

        [HttpPost]
        public IActionResult MakineDurum(string id, MakineDurumu durum, string? arizaNotu)
        {
            _memurService.MakineDurumGuncelle(id, durum, arizaNotu);
            TempData["Mesaj"] = $"{id} makine durumu güncellendi.";
            return RedirectToAction("Makineler");
        }

        // --- ÖĞRENCİ RANDEVULARI VE EXCEL ÇIKTISI ---

        public IActionResult Randevular(string? tarih, string? makineTipi, string? durumFiltre)
        {
            RandevuDurumu? durum = durumFiltre switch
            {
                "Aktif" => RandevuDurumu.Aktif,
                "Tamamlandi" => RandevuDurumu.Tamamlandi,
                "IptalEdildi" => RandevuDurumu.IptalEdildi,
                _ => null
            };

            var randevular = _memurService.TumRandevulariGetir(tarih, makineTipi, durum);

            ViewBag.SecilenTarih = tarih ?? "";
            ViewBag.MakineTipi = makineTipi ?? "all";
            ViewBag.DurumFiltre = durumFiltre ?? "Tumu";

                        return View(randevular);
        }

        [HttpGet]
        public IActionResult RandevuExcelIndir(string? tarih, string? durumFiltre)
        {
            RandevuDurumu? durum = durumFiltre switch
            {
                "Aktif" => RandevuDurumu.Aktif,
                "Tamamlandi" => RandevuDurumu.Tamamlandi,
                "IptalEdildi" => RandevuDurumu.IptalEdildi,
                _ => null
            };

            var tumRandevular = _memurService.TumRandevulariGetir(tarih, "all", durum);
            var camasirlar = tumRandevular.Where(r => r.MachineType == "washing").ToList();
            var kurutmalar = tumRandevular.Where(r => r.MachineType == "drying").ToList();

            using var workbook = new XLWorkbook();
            RandevuSayfasiDoldur(workbook.Worksheets.Add("Tüm Randevular"), tumRandevular);
            RandevuSayfasiDoldur(workbook.Worksheets.Add("Çamaşır Makineleri"), camasirlar);
            RandevuSayfasiDoldur(workbook.Worksheets.Add("Kurutma Makineleri"), kurutmalar);

            using var stream = new MemoryStream();
            workbook.SaveAs(stream);

            var etiket = string.IsNullOrWhiteSpace(tarih) ? "TumTarihler" : tarih;
            var dosyaAdi = $"Beyhekim_Randevular_{etiket}_{DateTime.Now:yyyyMMdd_HHmm}.xlsx";
            return File(stream.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", dosyaAdi);
        }

        private static void RandevuSayfasiDoldur(IXLWorksheet ws, List<Randevu> liste)
        {
            var basliklar = new[]
            {
                "Randevu ID",
                "Öğrenci Ad Soyad",
                "Makine Kodu",
                "Makine Adı",
                "Makine Türü",
                "Randevu Tarihi",
                "Seans Saati",
                "Randevu Oluşturma Zamanı",
                "Durum",
                "Makine Boşaltma Zamanı",
                "İptal Zamanı",
                "İşlem Notu"
            };

            for (int col = 0; col < basliklar.Length; col++)
            {
                var cell = ws.Cell(1, col + 1);
                cell.Value = basliklar[col];
                cell.Style.Font.Bold = true;
                cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#0D6EFD");
                cell.Style.Font.FontColor = XLColor.White;
            }

            int row = 2;
            foreach (var r in liste)
            {
                ws.Cell(row, 1).Value = r.Id;
                ws.Cell(row, 2).Value = r.OgrenciAdSoyad;
                ws.Cell(row, 3).Value = r.MachineId;
                ws.Cell(row, 4).Value = r.MachineName;
                ws.Cell(row, 5).Value = r.MakineTipiMetni;
                ws.Cell(row, 6).Value = $"{r.DateKey} ({r.FullDateLabel})";
                ws.Cell(row, 7).Value = r.Slot;
                ws.Cell(row, 8).Value = r.OlusturmaZamani.ToString("dd.MM.yyyy HH:mm:ss");
                ws.Cell(row, 9).Value = r.DurumMetni;
                ws.Cell(row, 10).Value = r.BosaltmaZamani?.ToString("dd.MM.yyyy HH:mm:ss") ?? "-";
                ws.Cell(row, 11).Value = r.IptalZamani?.ToString("dd.MM.yyyy HH:mm:ss") ?? "-";
                ws.Cell(row, 12).Value = r.IslemNotu ?? "-";
                row++;
            }

            ws.Columns().AdjustToContents();
        }

        // --- ARIZA BİLDİRİMLERİ YÖNETİMİ ---

        public IActionResult Arizalar(string? durumFiltre)
        {
            var tumArizalar = _memurService.TumArizalariGetir();
            ViewBag.AcikSayisi = tumArizalar.Count(a => a.Durum == ArizaDurumu.Acik);
            ViewBag.IncelenenSayisi = tumArizalar.Count(a => a.Durum == ArizaDurumu.Inceleniyor);
            ViewBag.CozulenSayisi = tumArizalar.Count(a => a.Durum == ArizaDurumu.Cozuldu);
            ViewBag.AktifFiltre = durumFiltre ?? "Tumu";

            var filtreli = tumArizalar.AsEnumerable();
            if (durumFiltre == "Acik")
                filtreli = filtreli.Where(a => a.Durum == ArizaDurumu.Acik);
            else if (durumFiltre == "Inceleniyor")
                filtreli = filtreli.Where(a => a.Durum == ArizaDurumu.Inceleniyor);
            else if (durumFiltre == "Cozuldu")
                filtreli = filtreli.Where(a => a.Durum == ArizaDurumu.Cozuldu);

            return View(filtreli.ToList());
        }

        [HttpPost]
        public IActionResult ArizaIslem(string id, ArizaDurumu durum, bool makineyiBakimaAl = false, bool makineyiAc = false, string? durumFiltre = null)
        {
            _memurService.ArizaDurumGuncelle(id, durum, makineyiBakimaAl, makineyiAc);
            TempData["Mesaj"] = makineyiBakimaAl
                ? "Arıza incelemeye alındı ve ilgili makine 'Bakımda' durumuna çekildi."
                : (makineyiAc
                    ? "Arıza çözüldü olarak işaretlendi ve makine tekrar kullanıma açıldı."
                    : "Arıza durumu güncellendi.");

            return RedirectToAction("Arizalar", new { durumFiltre });
        }
    }
}
