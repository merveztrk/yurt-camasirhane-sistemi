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
                    id = sonuc.Ogrenci.Id,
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
                    status = m.ApiDurum,  // bos | dolu | bakimda
                    durationMinutes = m.VarsayilanSureDakika,
                    issueNote = m.ArizaNotu ?? ""
                });

            return Ok(makineler);
        }

        // Ek (KVKK uyumlu): Öğrencinin kendi randevuları
        [HttpGet("appointments")]
        public IActionResult GetAppointments([FromQuery] string? dateKey)
        {
            var ogrenci = IstektenOgrenciBul();
            if (ogrenci == null)
                return Unauthorized(new { success = false, message = "Oturum doğrulanamadı." });

            var liste = _memurService.TumRandevulariGetir(dateKey: dateKey, ogrenciId: ogrenci.Id)
                .Select(RandevuDtoOlustur);

            return Ok(liste);
        }

        // Ek (KVKK uyumlu): Dolu saat dilimleri (öğrenci isimleri gizli)
        [HttpGet("appointments/occupied")]
        public IActionResult GetOccupiedSlots([FromQuery] string? dateKey)
        {
            var ogrenci = IstektenOgrenciBul();
            if (ogrenci == null)
                return Unauthorized(new { success = false, message = "Oturum doğrulanamadı." });

            var doluSlotlar = _memurService.TumRandevulariGetir(dateKey: dateKey, durum: RandevuDurumu.Aktif)
                .Select(r => new
                {
                    dateKey = r.DateKey,
                    machineId = r.MachineId,
                    slot = r.Slot
                });

            return Ok(doluSlotlar);
        }

        // Ek: Seçili haftanın kalan kotası
        [HttpGet("quota")]
        public IActionResult GetQuota([FromQuery] string weekId)
        {
            var ogrenci = IstektenOgrenciBul();
            if (ogrenci == null)
                return Unauthorized(new { success = false, message = "Oturum doğrulanamadı." });

            var (washing, drying) = _memurService.HaftalikKotaGetir(ogrenci.Id, weekId);
            return Ok(new { weekId, washing, drying });
        }

        // 4. POST /api/appointments
        [HttpPost("appointments")]
        public IActionResult CreateAppointment([FromBody] AppointmentRequest req)
        {
            var ogrenci = IstektenOgrenciBul();
            if (ogrenci == null)
                return Unauthorized(new { success = false, message = "Oturum doğrulanamadı. Lütfen tekrar giriş yapınız." });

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
        [HttpPut("appointments/{id}/cancel")]
        public IActionResult CancelAppointment(string id)
        {
            var ogrenci = IstektenOgrenciBul();
            if (ogrenci == null)
                return Unauthorized(new { success = false, message = "Oturum doğrulanamadı." });

            var sonuc = _memurService.RandevuIptalEt(id, memurYetkisi: false, ogrenciId: ogrenci.Id);
            if (!sonuc.Basarili)
                return Ok(new { success = false, message = sonuc.Mesaj });

            return Ok(new { success = true, appointmentId = id });
        }

        // 6. PUT /api/appointments/{id}/complete ("Makineyi Boşalttım")
        [HttpPut("appointments/{id}/complete")]
        public IActionResult CompleteAppointment(string id)
        {
            var ogrenci = IstektenOgrenciBul();
            if (ogrenci == null)
                return Unauthorized(new { success = false, message = "Oturum doğrulanamadı." });

            var sonuc = _memurService.MakineBosalt(id, memurYetkisi: false, ogrenciId: ogrenci.Id);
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
            var ogrenci = IstektenOgrenciBul();
            if (ogrenci == null)
                return Unauthorized(new { success = false, message = "Oturum doğrulanamadı." });

            var rapor = _memurService.ArizaBildir(
                req.MachineId,
                req.MachineName,
                req.IssueType,
                req.Description,
                req.CreatedAt,
                ogrenci.AdSoyad,
                ogrenci.Id);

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
                    createdAt = rapor.CreatedAt,
                    status = rapor.Durum.ToString(),
                    statusLabel = rapor.DurumMetni
                }
            });
        }

        // Ek: Öğrencinin kendi arıza bildirimleri (memurun durum güncellemesi görünür)
        [HttpGet("issues")]
        public IActionResult GetMyIssues()
        {
            var ogrenci = IstektenOgrenciBul();
            if (ogrenci == null)
                return Unauthorized(new { success = false, message = "Oturum doğrulanamadı." });

            var liste = _memurService.TumArizalariGetir(ogrenciId: ogrenci.Id)
                .Select(a => new
                {
                    id = a.Id,
                    machineId = a.MachineId,
                    machineName = a.MachineName,
                    issueType = a.IssueType,
                    description = a.Description,
                    createdAt = a.CreatedAt,
                    reportedAt = a.BildirimZamani.ToString("dd.MM.yyyy HH:mm"),
                    status = a.Durum.ToString(),
                    statusLabel = a.DurumMetni,
                    resolvedAt = a.CozumZamani?.ToString("dd.MM.yyyy HH:mm")
                });

            return Ok(liste);
        }

        // Ek: Öğrencinin bildirimleri ("Makineniz boşaldı", acil kapanış, bakım iptali)
        [HttpGet("notifications")]
        public IActionResult GetMyNotifications()
        {
            var ogrenci = IstektenOgrenciBul();
            if (ogrenci == null)
                return Unauthorized(new { success = false, message = "Oturum doğrulanamadı." });

            var liste = _memurService.TumBildirimleriGetir(ogrenciId: ogrenci.Id)
                .Select(b => new
                {
                    id = b.Id,
                    message = b.Mesaj,
                    createdAt = b.OlusturmaZamani.ToString("dd.MM.yyyy HH:mm"),
                    isRead = b.OkunduMu
                });

            return Ok(liste);
        }

        [HttpPut("notifications/{id}/read")]
        public IActionResult MarkNotificationRead(string id)
        {
            var ogrenci = IstektenOgrenciBul();
            if (ogrenci == null)
                return Unauthorized(new { success = false, message = "Oturum doğrulanamadı." });

            var ok = _memurService.BildirimOkunduIsaretle(id, ogrenci.Id);
            return Ok(new { success = ok });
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

        private OgrenciKayit? IstektenOgrenciBul()
        {
            var authHeader = Request.Headers.Authorization.FirstOrDefault();
            return _memurService.TokenIleOgrenciBul(authHeader);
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
            status = r.Durum.ToString(),      // Aktif | Tamamlandi | IptalEdildi
            statusLabel = r.DurumMetni,        // Aktif | Tamamlandı | İptal Edildi
            createdAt = r.OlusturmaZamani.ToString("dd.MM.yyyy HH:mm"),
            completedAt = r.BosaltmaZamani?.ToString("dd.MM.yyyy HH:mm"),
            cancelledAt = r.IptalZamani?.ToString("dd.MM.yyyy HH:mm"),
            note = r.IslemNotu ?? ""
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
