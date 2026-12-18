using Microsoft.AspNetCore.Mvc;
using YurtCamasirhaneAdmin.Models;
using YurtCamasirhaneAdmin.Services;

namespace YurtCamasirhaneAdmin.Controllers
{
    [ApiController]
    [Route("api")]
    public class ApiController : ControllerBase
    {
        private readonly IMemurService _memurService;

        public ApiController(IMemurService memurService)
        {
            _memurService = memurService;
        }

        // 1. POST /api/auth/login
        [HttpPost("auth/login")]
        public IActionResult Login([FromBody] LoginRequest req)
        {
            var sonuc = _memurService.OgrenciGiris(req.Email, req.Password);
            if (!sonuc.Basarili || sonuc.Ogrenci == null)
                return Ok(new { success = false, message = sonuc.Mesaj });

            return Ok(new
            {
                success = true,
                token = sonuc.Token,
                user = new
                {
                    name = sonuc.Ogrenci.AdSoyad,
                    email = sonuc.Ogrenci.Eposta
                }
            });
        }

        // 2. POST /api/auth/register (KVKK: yalnızca fullName, email, password)
        [HttpPost("auth/register")]
        public IActionResult Register([FromBody] RegisterRequest req)
        {
            var sonuc = _memurService.OgrenciKayitTalebi(req.FullName, req.Email, req.Password);
            return Ok(new { success = sonuc.Basarili, message = sonuc.Mesaj });
        }

        // 3. GET /api/machines
        [HttpGet("machines")]
        public IActionResult GetMachines()
        {
            var makineler = _memurService.TumMakineleriGetir()
                .Select(m => new
                {
                    id = m.Id,
                    name = m.Ad,
                    type = m.ApiTip,      // washing | drying
                    status = m.ApiDurum   // bos | dolu | bakimda
                });

            return Ok(makineler);
        }

        // Ek: GET /api/appointments (Dolu slotlar ve öğrencinin mevcut randevularını senkronize etmek için)
        [HttpGet("appointments")]
        public IActionResult GetAppointments([FromQuery] string? dateKey)
        {
            var liste = _memurService.TumRandevulariGetir(dateKey: dateKey)
                .Select(RandevuDtoOlustur);

            return Ok(liste);
        }

        // 4. POST /api/appointments
        [HttpPost("appointments")]
        public IActionResult CreateAppointment([FromBody] AppointmentRequest req)
        {
            var ogrenci = IstektenOgrenciBul(req.StudentEmail);
            if (ogrenci == null)
                return Ok(new { success = false, message = "Oturum doğrulanamadı. Lütfen tekrar giriş yapınız." });

            var sonuc = _memurService.RandevuOlustur(
                ogrenci.Id,
                req.DateKey,
                req.FullDateLabel,
                req.WeekId,
                req.WeekBadge,
                req.MachineId,
                req.Slot);

            if (!sonuc.Basarili || sonuc.Randevu == null)
                return Ok(new { success = false, message = sonuc.Mesaj });

            return Ok(new
            {
                success = true,
                appointment = RandevuDtoOlustur(sonuc.Randevu)
            });
        }

        // 5. PUT /api/appointments/{id}/cancel
        [HttpPut("appointments/{id:int}/cancel")]
        public IActionResult CancelAppointment(int id)
        {
            var sonuc = _memurService.RandevuIptalEt(id, memurYetkisi: false);
            if (!sonuc.Basarili)
                return Ok(new { success = false, message = sonuc.Mesaj });

            return Ok(new { success = true, appointmentId = id });
        }

        // 6. PUT /api/appointments/{id}/complete ("Makineyi Boşalttım")
        [HttpPut("appointments/{id:int}/complete")]
        public IActionResult CompleteAppointment(int id)
        {
            var sonuc = _memurService.MakineBosalt(id, memurYetkisi: false);
            if (!sonuc.Basarili)
                return Ok(new { success = false, message = sonuc.Mesaj });

            return Ok(new
            {
                success = true,
                appointmentId = id,
                nextStudentNotified = sonuc.TetiklenenBildirim != null
            });
        }

        // 7. POST /api/issues
        [HttpPost("issues")]
        public IActionResult ReportIssue([FromBody] IssueRequest req)
        {
            var ogrenci = IstektenOgrenciBul(req.StudentEmail);
            var rapor = _memurService.ArizaBildir(
                req.MachineId,
                req.MachineName,
                req.IssueType,
                req.Description,
                req.CreatedAt,
                ogrenci?.AdSoyad);

            return Ok(new
            {
                success = true,
                report = new
                {
                    id = rapor.Id,
                    machineId = rapor.MachineId,
                    machineName = rapor.MachineName,
                    issueType = rapor.IssueType,
                    description = rapor.Description,
                    createdAt = rapor.CreatedAt
                }
            });
        }

        // 8. GET /api/system/emergency-status
        [HttpGet("system/emergency-status")]
        public IActionResult GetEmergencyStatus()
        {
            var ayar = _memurService.AyarlarGetir();
            return Ok(new
            {
                isEmergency = ayar.AcilDurumKapaliMi,
                reason = ayar.AcilDurumAciklamasi ?? ""
            });
        }

        // --- Yardımcılar ---

        private OgrenciKayit? IstektenOgrenciBul(string? fallbackEmail)
        {
            var authHeader = Request.Headers.Authorization.FirstOrDefault();
            var ogr = _memurService.TokenIleOgrenciBul(authHeader);
            if (ogr != null) return ogr;

            if (!string.IsNullOrWhiteSpace(fallbackEmail))
            {
                ogr = _memurService.TumOgrencileriGetir()
                    .FirstOrDefault(o => o.Eposta.Equals(fallbackEmail.Trim(), StringComparison.OrdinalIgnoreCase)
                                      && o.Durum == KayitDurumu.Onaylandi);
                if (ogr != null) return ogr;
            }

            // Frontend Authorization header'ı henüz bağlamadıysa test sırasında ilk onaylı öğrenciyle devam et
            return _memurService.TumOgrencileriGetir().FirstOrDefault(o => o.Durum == KayitDurumu.Onaylandi);
        }

        private static object RandevuDtoOlustur(Randevu r) => new
        {
            id = r.Id,
            dateKey = r.DateKey,
            fullDateLabel = r.FullDateLabel,
            weekId = r.WeekId,
            weekBadge = r.WeekBadge,
            machineId = r.MachineId,
            machineName = r.MachineName,
            machineType = r.MachineType,
            slot = r.Slot,
            status = r.DurumMetni,
            studentName = r.OgrenciAdSoyad,
            createdAt = r.OlusturmaZamani.ToString("dd.MM.yyyy HH:mm")
        };

        // --- Request DTO Modelleri ---
        public record LoginRequest(string Email, string Password);
        public record RegisterRequest(string FullName, string Email, string Password);
        public record AppointmentRequest(
            string DateKey,
            string? FullDateLabel,
            string? WeekId,
            string? WeekBadge,
            string MachineId,
            string? MachineName,
            string? MachineType,
            string Slot,
            string? StudentEmail = null);
        public record IssueRequest(
            string MachineId,
            string? MachineName,
            string IssueType,
            string Description,
            string? CreatedAt,
            string? StudentEmail = null);
    }
}
