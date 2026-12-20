using System.Globalization;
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
    [ApiController]
    [Route("api/admin")]
    [Authorize(Roles = "Memur")]
    public class AdminApiController : ControllerBase
    {
        private readonly IMemurService _memurService;
        private static readonly DateTime MinFilterDate = new(2025, 1, 1);
        private static readonly DateTime MaxFilterDate = new(2030, 12, 31);

        public AdminApiController(IMemurService memurService)
        {
            _memurService = memurService;
        }

        // --- MEMUR OTURUM ---

        [AllowAnonymous]
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] AdminLoginRequest req)
        {
            if (!_memurService.MemurGirisDogrula(req.Username, req.Password))
                return Unauthorized(new { success = false, message = "Kullanıcı adı veya şifre hatalı." });

            var claims = new List<Claim>
            {
                new(ClaimTypes.Name, req.Username.Trim()),
                new(ClaimTypes.Role, "Memur")
            };
            var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
            await HttpContext.SignInAsync(
                CookieAuthenticationDefaults.AuthenticationScheme,
                new ClaimsPrincipal(identity),
                new AuthenticationProperties { IsPersistent = false });

            return Ok(new { success = true, username = req.Username.Trim() });
        }

        [HttpPost("logout")]
        public async Task<IActionResult> Logout()
        {
            await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return Ok(new { success = true });
        }

        [AllowAnonymous]
        [HttpGet("me")]
        public IActionResult Me()
        {
            var isAuth = User.Identity?.IsAuthenticated == true && User.IsInRole("Memur");
            return Ok(new
            {
                authenticated = isAuth,
                username = isAuth ? User.Identity?.Name : null
            });
        }

        // --- ÖZET PANEL VE ACİL DURUM ---

        [HttpGet("summary")]
        public IActionResult Summary()
        {
            var ayarlar = _memurService.AyarlarGetir();
            var makineler = _memurService.TumMakineleriGetir();
            var ogrenciler = _memurService.TumOgrencileriGetir();
            var bugunKey = DateTime.Today.ToString("yyyy-MM-dd");
            var bugunRandevular = _memurService.TumRandevulariGetir(dateKey: bugunKey);
            var arizalar = _memurService.TumArizalariGetir();

            return Ok(new
            {
                isEmergency = ayarlar.AcilDurumKapaliMi,
                emergencyReason = ayarlar.AcilDurumAciklamasi ?? "",
                emergencyUpdatedAt = ayarlar.AcilDurumGuncellemeZamani?.ToString("dd.MM.yyyy HH:mm"),
                activeWashing = ayarlar.AcilDurumKapaliMi ? 0 : makineler.Count(m => m.Tip == MakineTipi.Camasir && m.Durum != MakineDurumu.Bakimda),
                maintenanceWashing = makineler.Count(m => m.Tip == MakineTipi.Camasir && m.Durum == MakineDurumu.Bakimda),
                activeDrying = ayarlar.AcilDurumKapaliMi ? 0 : makineler.Count(m => m.Tip == MakineTipi.Kurutma && m.Durum != MakineDurumu.Bakimda),
                maintenanceDrying = makineler.Count(m => m.Tip == MakineTipi.Kurutma && m.Durum == MakineDurumu.Bakimda),
                pendingStudents = ogrenciler.Count(o => o.Durum == KayitDurumu.OnayBekliyor),
                approvedStudents = ogrenciler.Count(o => o.Durum == KayitDurumu.Onaylandi),
                passiveStudents = ogrenciler.Count(o => o.Durum == KayitDurumu.Pasif),
                todayAppointments = bugunRandevular.Count,
                openIssues = arizalar.Count(a => a.Durum != ArizaDurumu.Cozuldu)
            });
        }

        [HttpPost("emergency")]
        public IActionResult UpdateEmergency([FromBody] EmergencyRequest req)
        {
            if (req.IsClosed)
            {
                var sonAciklama = req.PresetReason == "Diger"
                    ? (req.CustomReason?.Trim() ?? "")
                    : (req.PresetReason?.Trim() ?? req.CustomReason?.Trim() ?? "");

                if (sonAciklama.Length < 5 || !Regex.IsMatch(sonAciklama, @"[aeıioöuüAEIİOÖUÜ]"))
                    return BadRequest(new { success = false, message = "Lütfen geçerli ve anlamlı bir kapanma nedeni seçin veya yazın." });

                _memurService.AcilDurumGuncelle(true, sonAciklama);
                return Ok(new { success = true, message = $"Acil durum aktif edildi ({sonAciklama}). Tüm makineler kapatıldı." });
            }

            _memurService.AcilDurumGuncelle(false, null);
            return Ok(new { success = true, message = "Acil durum kaldırıldı. Çamaşırhane tekrar kullanıma açıldı." });
        }

        // --- ÖĞRENCİ ONAY VE PASİF/MEZUN YÖNETİMİ ---

        [HttpGet("students")]
        public IActionResult Students([FromQuery] string? status = "Tumu", [FromQuery] string? search = null)
        {
            var tum = _memurService.TumOgrencileriGetir();
            var filtreli = tum.AsEnumerable();

            filtreli = status switch
            {
                "Bekleyen" => filtreli.Where(o => o.Durum == KayitDurumu.OnayBekliyor),
                "Onaylanan" => filtreli.Where(o => o.Durum == KayitDurumu.Onaylandi),
                "Reddedilen" => filtreli.Where(o => o.Durum == KayitDurumu.Reddedildi),
                "Pasif" => filtreli.Where(o => o.Durum == KayitDurumu.Pasif),
                _ => filtreli
            };

            if (!string.IsNullOrWhiteSpace(search))
            {
                var q = search.Trim().ToLowerInvariant();
                filtreli = filtreli.Where(o => o.AdSoyad.ToLowerInvariant().Contains(q) || o.Eposta.ToLowerInvariant().Contains(q));
            }

            return Ok(new
            {
                counts = new
                {
                    all = tum.Count,
                    pending = tum.Count(o => o.Durum == KayitDurumu.OnayBekliyor),
                    approved = tum.Count(o => o.Durum == KayitDurumu.Onaylandi),
                    rejected = tum.Count(o => o.Durum == KayitDurumu.Reddedildi),
                    passive = tum.Count(o => o.Durum == KayitDurumu.Pasif)
                },
                items = filtreli.Select(o => new
                {
                    id = o.Id,
                    fullName = o.AdSoyad,
                    email = o.Eposta,
                    status = o.Durum.ToString(),
                    createdAt = o.KayitTarihi.ToString("dd.MM.yyyy HH:mm"),
                    updatedAt = o.DurumGuncellemeTarihi?.ToString("dd.MM.yyyy HH:mm")
                })
            });
        }

        [HttpPut("students/{id}/status")]
        public IActionResult UpdateStudentStatus(string id, [FromBody] StudentStatusRequest req)
        {
            if (!Enum.TryParse<KayitDurumu>(req.Status, true, out var durum))
                return BadRequest(new { success = false, message = "Geçersiz öğrenci durumu." });

            _memurService.OgrenciDurumGuncelle(id, durum);
            var mesaj = durum switch
            {
                KayitDurumu.Onaylandi => "Öğrenci kaydı onaylandı.",
                KayitDurumu.Reddedildi => "Öğrenci kaydı reddedildi.",
                KayitDurumu.Pasif => "Öğrenci pasif (Mezun / İlişiği Kesildi) durumuna alındı.",
                _ => "Öğrenci tekrar onay bekleyenlere alındı."
            };

            return Ok(new { success = true, message = mesaj });
        }

        [HttpGet("students/excel")]
        public IActionResult StudentsExcel([FromQuery] string? status = "Tumu")
        {
            var tum = _memurService.TumOgrencileriGetir();
            var filtreli = status switch
            {
                "Bekleyen" => tum.Where(o => o.Durum == KayitDurumu.OnayBekliyor).ToList(),
                "Onaylanan" => tum.Where(o => o.Durum == KayitDurumu.Onaylandi).ToList(),
                "Reddedilen" => tum.Where(o => o.Durum == KayitDurumu.Reddedildi).ToList(),
                "Pasif" => tum.Where(o => o.Durum == KayitDurumu.Pasif).ToList(),
                _ => tum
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
            return File(
                stream.ToArray(),
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                $"Beyhekim_Ogrenciler_{DateTime.Now:yyyyMMdd_HHmm}.xlsx");
        }

        // --- MAKİNE YÖNETİMİ (24 ADET) ---

        [HttpGet("machines")]
        public IActionResult Machines()
        {
            var ayarlar = _memurService.AyarlarGetir();
            var makineler = _memurService.TumMakineleriGetir()
                .Select(m => new
                {
                    id = m.Id,
                    name = m.Ad,
                    type = m.ApiTip,
                    status = m.Durum.ToString(),
                    apiStatus = m.ApiDurum,
                    durationMinutes = m.VarsayilanSureDakika,
                    issueNote = m.ArizaNotu ?? ""
                });

            return Ok(new
            {
                isEmergency = ayarlar.AcilDurumKapaliMi,
                emergencyReason = ayarlar.AcilDurumAciklamasi ?? "",
                items = makineler
            });
        }

        [HttpPut("machines/{id}/status")]
        public IActionResult UpdateMachineStatus(string id, [FromBody] MachineStatusRequest req)
        {
            if (!Enum.TryParse<MakineDurumu>(req.Status, true, out var durum))
                return BadRequest(new { success = false, message = "Geçersiz makine durumu." });

            _memurService.MakineDurumGuncelle(id, durum, req.IssueNote);
            return Ok(new { success = true, message = $"{id} makine durumu güncellendi." });
        }

        // --- ÖĞRENCİ RANDEVULARI VE 3 SEKMELİ EXCEL (TARİH DOĞRULAMALI) ---

        [HttpGet("appointments")]
        public IActionResult Appointments([FromQuery] string? date = null, [FromQuery] string? machineType = "all", [FromQuery] string? status = "Tumu")
        {
            if (!TarihDogrula(date, out var gecerliTarih, out var hata))
                return BadRequest(new { success = false, message = hata });

            RandevuDurumu? durum = status switch
            {
                "Aktif" => RandevuDurumu.Aktif,
                "Tamamlandi" => RandevuDurumu.Tamamlandi,
                "IptalEdildi" => RandevuDurumu.IptalEdildi,
                _ => null
            };

            var liste = _memurService.TumRandevulariGetir(gecerliTarih, machineType, durum)
                .Select(r => new
                {
                    id = r.Id,
                    studentName = r.OgrenciAdSoyad,
                    machineId = r.MachineId,
                    machineName = r.MachineName,
                    machineType = r.MachineType,
                    machineTypeLabel = r.MakineTipiMetni,
                    dateKey = r.DateKey,
                    fullDateLabel = r.FullDateLabel,
                    slot = r.Slot,
                    status = r.Durum.ToString(),
                    statusLabel = r.DurumMetni,
                    createdAt = r.OlusturmaZamani.ToString("dd.MM.yyyy HH:mm:ss"),
                    completedAt = r.BosaltmaZamani?.ToString("dd.MM.yyyy HH:mm:ss"),
                    cancelledAt = r.IptalZamani?.ToString("dd.MM.yyyy HH:mm:ss"),
                    note = r.IslemNotu ?? ""
                });

            return Ok(new { items = liste });
        }

        [HttpGet("appointments/excel")]
        public IActionResult AppointmentsExcel([FromQuery] string? date = null, [FromQuery] string? status = "Tumu")
        {
            if (!TarihDogrula(date, out var gecerliTarih, out var hata))
                return BadRequest(new { success = false, message = hata });

            RandevuDurumu? durum = status switch
            {
                "Aktif" => RandevuDurumu.Aktif,
                "Tamamlandi" => RandevuDurumu.Tamamlandi,
                "IptalEdildi" => RandevuDurumu.IptalEdildi,
                _ => null
            };

            var tum = _memurService.TumRandevulariGetir(gecerliTarih, "all", durum);
            var camasir = tum.Where(r => r.MachineType == "washing").ToList();
            var kurutma = tum.Where(r => r.MachineType == "drying").ToList();

            using var workbook = new XLWorkbook();
            RandevuSayfasiDoldur(workbook.Worksheets.Add("Tüm Randevular"), tum);
            RandevuSayfasiDoldur(workbook.Worksheets.Add("Çamaşır Makineleri"), camasir);
            RandevuSayfasiDoldur(workbook.Worksheets.Add("Kurutma Makineleri"), kurutma);

            using var stream = new MemoryStream();
            workbook.SaveAs(stream);
            var etiket = string.IsNullOrWhiteSpace(gecerliTarih) ? "TumTarihler" : gecerliTarih;
            return File(
                stream.ToArray(),
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                $"Beyhekim_Randevular_{etiket}_{DateTime.Now:yyyyMMdd_HHmm}.xlsx");
        }

        // --- ARIZA BİLDİRİMLERİ (SATIR DETAYI + DURUM SEÇİMİ + MAKİNE SENKRONU) ---

        [HttpGet("issues")]
        public IActionResult Issues([FromQuery] string? status = "Tumu")
        {
            var tum = _memurService.TumArizalariGetir();
            var makineler = _memurService.TumMakineleriGetir()
                .ToDictionary(m => m.Id, m => m.Durum.ToString());

            var filtreli = status switch
            {
                "Acik" => tum.Where(a => a.Durum == ArizaDurumu.Acik),
                "Inceleniyor" => tum.Where(a => a.Durum == ArizaDurumu.Inceleniyor),
                "Cozuldu" => tum.Where(a => a.Durum == ArizaDurumu.Cozuldu),
                _ => tum.AsEnumerable()
            };

            return Ok(new
            {
                counts = new
                {
                    all = tum.Count,
                    open = tum.Count(a => a.Durum == ArizaDurumu.Acik),
                    investigating = tum.Count(a => a.Durum == ArizaDurumu.Inceleniyor),
                    resolved = tum.Count(a => a.Durum == ArizaDurumu.Cozuldu)
                },
                items = filtreli.Select(a => new
                {
                    id = a.Id,
                    machineId = a.MachineId,
                    machineName = a.MachineName,
                    machineStatus = makineler.TryGetValue(a.MachineId, out var ms) ? ms : "Bos",
                    studentName = a.BildirenOgrenci,
                    issueType = a.IssueType,
                    description = a.Description,
                    createdAtTime = a.CreatedAt,
                    reportedAt = a.BildirimZamani.ToString("dd.MM.yyyy HH:mm"),
                    status = a.Durum.ToString(),
                    statusLabel = a.DurumMetni,
                    resolvedAt = a.CozumZamani?.ToString("dd.MM.yyyy HH:mm")
                })
            });
        }

        [HttpPut("issues/{id}/status")]
        public IActionResult UpdateIssueStatus(string id, [FromBody] IssueStatusRequest req)
        {
            if (!Enum.TryParse<ArizaDurumu>(req.Status, true, out var durum))
                return BadRequest(new { success = false, message = "Geçersiz arıza durumu." });

            var ok = _memurService.ArizaDurumGuncelle(id, durum, req.PutMachineInMaintenance, req.OpenMachine);
            if (!ok) return NotFound(new { success = false, message = "Arıza kaydı bulunamadı." });

            var mesaj = durum switch
            {
                ArizaDurumu.Cozuldu => "Arıza 'Çözüldü' olarak güncellendi. Başka açık arıza yoksa makine kullanıma açıldı.",
                ArizaDurumu.Inceleniyor => "Arıza 'İnceleniyor' durumuna alındı ve makine bakıma çekildi.",
                _ => "Arıza 'Açık' durumuna alındı ve makine bakıma çekildi."
            };

            return Ok(new { success = true, message = mesaj });
        }

        private static bool TarihDogrula(string? tarih, out string? gecerliTarih, out string hata)
        {
            gecerliTarih = null;
            hata = string.Empty;
            if (string.IsNullOrWhiteSpace(tarih)) return true;

            if (!DateTime.TryParseExact(tarih.Trim(), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed)
                || parsed < MinFilterDate || parsed > MaxFilterDate)
            {
                hata = "Lütfen 01.01.2025 ile 31.12.2030 arasında geçerli bir tarih girin.";
                return false;
            }

            gecerliTarih = parsed.ToString("yyyy-MM-dd");
            return true;
        }

        private static void RandevuSayfasiDoldur(IXLWorksheet ws, List<Randevu> liste)
        {
            var basliklar = new[]
            {
                "Randevu ID", "Öğrenci Ad Soyad", "Makine Kodu", "Makine Adı", "Makine Türü",
                "Randevu Tarihi", "Seans Saati", "Randevu Oluşturma Zamanı", "Durum",
                "Makine Boşaltma Zamanı", "İptal Zamanı", "İşlem Notu"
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

        public record AdminLoginRequest(string Username, string Password);
        public record EmergencyRequest(bool IsClosed, string? PresetReason, string? CustomReason);
        public record StudentStatusRequest(string Status);
        public record MachineStatusRequest(string Status, string? IssueNote);
        public record IssueStatusRequest(string Status, bool? PutMachineInMaintenance = null, bool? OpenMachine = null);
    }
}
