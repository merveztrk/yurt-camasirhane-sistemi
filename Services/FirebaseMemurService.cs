using Google.Cloud.Firestore;
using YurtCamasirhaneAdmin.Models;

namespace YurtCamasirhaneAdmin.Services
{
    public class FirebaseMemurService : IMemurService
    {
        private readonly FirestoreDb _db;
        private readonly ILogger? _logger;

        public FirebaseMemurService(IConfiguration configuration, ILogger? logger = null)
        {
            _logger = logger;
            var projectId = configuration["Firebase:ProjectId"];
            if (string.IsNullOrWhiteSpace(projectId))
                throw new InvalidOperationException("Firebase:ProjectId appsettings.json icinde tanimli olmalidir.");

            var credentialsPath = Environment.GetEnvironmentVariable("GOOGLE_APPLICATION_CREDENTIALS");
            if (string.IsNullOrWhiteSpace(credentialsPath))
            {
                credentialsPath = Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "firebase-admin-key.json");
                credentialsPath = Path.GetFullPath(credentialsPath);
            }

            if (!File.Exists(credentialsPath))
                throw new FileNotFoundException("Firebase kimlik dosyasi bulunamadi.", credentialsPath);

            Environment.SetEnvironmentVariable("GOOGLE_APPLICATION_CREDENTIALS", credentialsPath);
            var builder = new FirestoreDbBuilder
            {
                ProjectId = projectId
            };
            _db = builder.Build();

            _logger?.LogInformation(
                "[VERI KAYNAGI] Firebase/Firestore aktif. ProjectId={ProjectId}, Kimlik dosyasi={CredentialsPath}",
                projectId, credentialsPath);

            BaglantiyiDogrulaVeHazirla();
        }

        private void BaglantiyiDogrulaVeHazirla()
        {
            try
            {
                var users = _db.Collection("users").GetSnapshotAsync().GetAwaiter().GetResult();
                _logger?.LogInformation(
                    "[VERI KAYNAGI] Firestore baglantisi dogrulandi. users koleksiyonunda {Count} kayit bulundu.",
                    users.Count);

                VarsayilanVerileriYukle();
            }
            catch (Exception ex)
            {
                _logger?.LogError(ex,
                    "[VERI KAYNAGI] Firestore baglantisi BASARISIZ. Servis hesabi anahtarini, ProjectId degerini ve Firestore erisim izinlerini kontrol edin.");
                throw;
            }
        }

        private void VarsayilanVerileriYukle()
        {
            var machines = _db.Collection("machines").Limit(1).GetSnapshotAsync().GetAwaiter().GetResult();
            if (machines.Count == 0)
            {
                var batch = _db.StartBatch();
                for (int i = 1; i <= 14; i++)
                {
                    batch.Set(_db.Collection("machines").Document($"CM-{i}"), new Dictionary<string, object>
                    {
                        ["Id"] = $"CM-{i}",
                        ["Ad"] = $"{i}. Çamaşır Makinesi",
                        ["Tip"] = "Camasir",
                        ["Durum"] = MakineDurumu.Bos.ToString(),
                        ["VarsayilanSureDakika"] = 60,
                        ["ArizaNotu"] = string.Empty
                    });
                }
                for (int i = 1; i <= 10; i++)
                {
                    batch.Set(_db.Collection("machines").Document($"KM-{i}"), new Dictionary<string, object>
                    {
                        ["Id"] = $"KM-{i}",
                        ["Ad"] = $"{i}. Kurutma Makinesi",
                        ["Tip"] = "Kurutma",
                        ["Durum"] = MakineDurumu.Bos.ToString(),
                        ["VarsayilanSureDakika"] = 40,
                        ["ArizaNotu"] = string.Empty
                    });
                }
                batch.CommitAsync().GetAwaiter().GetResult();
                _logger?.LogInformation("[VERI KAYNAGI] machines koleksiyonu bostu, 14 çamaşır + 10 kurutma makinesi olusturuldu.");
            }

            var settings = _db.Collection("systemSettings").Document("general").GetSnapshotAsync().GetAwaiter().GetResult();
            if (!settings.Exists)
            {
                _db.Collection("systemSettings").Document("general").SetAsync(new Dictionary<string, object>
                {
                    ["AcilDurumKapaliMi"] = false,
                    ["AcilDurumAciklamasi"] = string.Empty
                }).GetAwaiter().GetResult();
                _logger?.LogInformation("[VERI KAYNAGI] systemSettings/general belgesi olusturuldu.");
            }
        }

        public List<string> SeansSaatleri => new() { "08:00", "09:30", "11:00", "12:20", "14:00", "15:30" };

        public bool MemurGirisDogrula(string kullaniciAdi, string sifre)
            => string.Equals(kullaniciAdi?.Trim(), "memur", StringComparison.OrdinalIgnoreCase) && sifre == "Beyhekim2026!";

        public YurtGenelAyarlar AyarlarGetir()
        {
            var snap = _db.Collection("systemSettings").Document("general").GetSnapshotAsync().GetAwaiter().GetResult();
            if (!snap.Exists) return new YurtGenelAyarlar();
            return new YurtGenelAyarlar
            {
                AcilDurumKapaliMi = GetBool(snap, "AcilDurumKapaliMi"),
                AcilDurumAciklamasi = GetNullableString(snap, "AcilDurumAciklamasi"),
                AcilDurumGuncellemeZamani = GetNullableDateTime(snap, "AcilDurumGuncellemeZamani")
            };
        }

        public void AcilDurumGuncelle(bool kapaliMi, string? aciklama)
        {
            var data = new Dictionary<string, object>
            {
                ["AcilDurumKapaliMi"] = kapaliMi,
                ["AcilDurumAciklamasi"] = kapaliMi ? aciklama?.Trim() ?? string.Empty : string.Empty,
                ["AcilDurumGuncellemeZamani"] = Timestamp.FromDateTime(DateTime.UtcNow)
            };
            _db.Collection("systemSettings").Document("general").SetAsync(data, SetOptions.MergeAll).GetAwaiter().GetResult();
        }

        public List<Makine> TumMakineleriGetir()
            => _db.Collection("machines").GetSnapshotAsync().GetAwaiter().GetResult()
                .Documents.Select(MakineFromSnapshot).OrderBy(x => x.Id).ToList();

        public void MakineDurumGuncelle(string makineId, MakineDurumu yeniDurum, string? arizaNotu)
        {
            var data = new Dictionary<string, object>
            {
                ["Durum"] = yeniDurum.ToString(),
                ["ArizaNotu"] = arizaNotu ?? string.Empty
            };
            _db.Collection("machines").Document(makineId).SetAsync(data, SetOptions.MergeAll).GetAwaiter().GetResult();
        }

        public List<OgrenciKayit> TumOgrencileriGetir()
            => _db.Collection("users").GetSnapshotAsync().GetAwaiter().GetResult()
                .Documents.Select(OgrenciFromSnapshot).ToList();

        public void OgrenciDurumGuncelle(string ogrenciId, KayitDurumu yeniDurum)
        {
            var data = new Dictionary<string, object>
            {
                ["Durum"] = yeniDurum.ToString(),
                ["DurumGuncellemeTarihi"] = Timestamp.FromDateTime(DateTime.UtcNow)
            };
            _db.Collection("users").Document(ogrenciId).SetAsync(data, SetOptions.MergeAll).GetAwaiter().GetResult();
        }

        public (bool Basarili, string Mesaj, OgrenciKayit? Ogrenci) OgrenciKayitTalebi(string adSoyad, string eposta, string sifre)
        {
            eposta = eposta.Trim().ToLowerInvariant();
            var existing = _db.Collection("users").WhereEqualTo("Eposta", eposta).GetSnapshotAsync().GetAwaiter().GetResult();
            if (existing.Count > 0) return (false, "Bu e-posta adresi zaten kayitli.", null);

            var ogrenci = new OgrenciKayit
            {
                AdSoyad = adSoyad.Trim(),
                Eposta = eposta,
                SifreHash = SifreHashle(sifre),
                Durum = KayitDurumu.OnayBekliyor,
                KayitTarihi = DateTime.Now
            };
            _db.Collection("users").Document(ogrenci.Id).SetAsync(OgrenciDictionary(ogrenci)).GetAwaiter().GetResult();
            return (true, "Kayit talebiniz alindi.", ogrenci);
        }

        public (bool Basarili, string Mesaj, string? Token, OgrenciKayit? Ogrenci) OgrenciGiris(string eposta, string sifre)
        {
            eposta = eposta.Trim().ToLowerInvariant();
            var snapshot = _db.Collection("users").WhereEqualTo("Eposta", eposta).GetSnapshotAsync().GetAwaiter().GetResult();
            var document = snapshot.Documents.FirstOrDefault();
            if (document == null) return (false, "Kullanici bulunamadi.", null, null);
            var ogrenci = OgrenciFromSnapshot(document);
            if (ogrenci.SifreHash != SifreHashle(sifre)) return (false, "E-posta veya sifre hatali.", null, null);
            if (ogrenci.Durum != KayitDurumu.Onaylandi) return (false, "Kayit onaylanmadi.", null, ogrenci);
            var token = Guid.NewGuid().ToString("N");
            _db.Collection("users").Document(ogrenci.Id).SetAsync(new Dictionary<string, object> { ["Token"] = token }, SetOptions.MergeAll).GetAwaiter().GetResult();
            return (true, "Giris basarili.", token, ogrenci);
        }

        public OgrenciKayit? TokenIleOgrenciBul(string? token)
        {
            if (string.IsNullOrWhiteSpace(token)) return null;
            var snapshot = _db.Collection("users").WhereEqualTo("Token", token).GetSnapshotAsync().GetAwaiter().GetResult();
            var document = snapshot.Documents.FirstOrDefault();
            return document == null ? null : OgrenciFromSnapshot(document);
        }

        public List<Randevu> TumRandevulariGetir(string? dateKey = null, string? machineType = null, RandevuDurumu? durum = null)
        {
            var query = _db.Collection("reservations").Limit(1000).GetSnapshotAsync().GetAwaiter().GetResult();
            IEnumerable<Randevu> result = query.Documents.Select(RandevuFromSnapshot);
            if (!string.IsNullOrWhiteSpace(dateKey)) result = result.Where(x => x.DateKey == dateKey);
            if (!string.IsNullOrWhiteSpace(machineType)) result = result.Where(x => x.MachineType == machineType);
            if (durum.HasValue) result = result.Where(x => x.Durum == durum.Value);
            return result.OrderByDescending(x => x.OlusturmaZamani).ToList();
        }

        public (int KalanYikama, int KalanKurutma) HaftalikKotaGetir(string ogrenciId, string weekId)
            => (0, 0);

        public (bool Basarili, string Mesaj, Randevu? Randevu) RandevuOlustur(
            string ogrenciId, string dateKey, string? fullDateLabel, string? weekId, string? weekBadge,
            string machineId, string slot)
        {
            var machine = _db.Collection("machines").Document(machineId).GetSnapshotAsync().GetAwaiter().GetResult();
            if (!machine.Exists) return (false, "Makine bulunamadi.", null);
            var makine = MakineFromSnapshot(machine);
            var ogrenciSnapshot = _db.Collection("users").Document(ogrenciId).GetSnapshotAsync().GetAwaiter().GetResult();
            if (!ogrenciSnapshot.Exists) return (false, "Ogrenci bulunamadi.", null);
            var ogrenci = OgrenciFromSnapshot(ogrenciSnapshot);

            var duplicate = _db.Collection("reservations")
                .WhereEqualTo("DateKey", dateKey).WhereEqualTo("MachineId", machineId).WhereEqualTo("Slot", slot)
                .GetSnapshotAsync().GetAwaiter().GetResult();
            if (duplicate.Count > 0) return (false, "Bu seans dolu.", null);

            var randevu = new Randevu
            {
                Id = (int)(DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() % int.MaxValue),
                OgrenciId = ogrenciId,
                OgrenciAdSoyad = ogrenci.AdSoyad,
                DateKey = dateKey,
                FullDateLabel = fullDateLabel ?? string.Empty,
                WeekId = weekId ?? string.Empty,
                WeekBadge = weekBadge ?? string.Empty,
                Slot = slot,
                MachineId = machineId,
                MachineName = makine.Ad,
                MachineType = makine.ApiTip == "washing" ? "washing" : "drying",
                Durum = RandevuDurumu.Aktif,
                OlusturmaZamani = DateTime.Now
            };
            _db.Collection("reservations").Document(randevu.Id.ToString()).SetAsync(RandevuDictionary(randevu)).GetAwaiter().GetResult();
            return (true, "Randevu olusturuldu.", randevu);
        }

        public (bool Basarili, string Mesaj, Randevu? Randevu) RandevuIptalEt(int randevuId, bool memurYetkisi = false)
        {
            var document = FindReservation(randevuId);
            if (document == null) return (false, "Randevu bulunamadi.", null);
            var randevu = RandevuFromSnapshot(document);
            randevu.Durum = RandevuDurumu.IptalEdildi;
            randevu.IptalZamani = DateTime.Now;
            document.Reference.SetAsync(RandevuDictionary(randevu), SetOptions.MergeAll).GetAwaiter().GetResult();
            return (true, "Randevu iptal edildi.", randevu);
        }

        public (bool Basarili, string Mesaj, Randevu? Randevu, BildirimKaydi? TetiklenenBildirim) MakineBosalt(int randevuId, bool memurYetkisi = false)
        {
            var document = FindReservation(randevuId);
            if (document == null) return (false, "Randevu bulunamadi.", null, null);
            var randevu = RandevuFromSnapshot(document);
            randevu.Durum = RandevuDurumu.Tamamlandi;
            randevu.BosaltmaZamani = DateTime.Now;
            document.Reference.SetAsync(RandevuDictionary(randevu), SetOptions.MergeAll).GetAwaiter().GetResult();
            return (true, "Makine bosaltildi.", randevu, null);
        }

        public List<ArizaBildirimi> TumArizalariGetir()
            => GetSystemLists("Arizalar").Select(ArizaFromDictionary).ToList();

        public ArizaBildirimi ArizaBildir(string machineId, string? machineName, string issueType, string description, string? createdAt, string? bildirenOgrenci)
        {
            var ariza = new ArizaBildirimi
            {
                Id = NextId("Arizalar"),
                MachineId = machineId,
                MachineName = machineName ?? string.Empty,
                BildirenOgrenci = bildirenOgrenci ?? "Öğrenci",
                IssueType = issueType,
                Description = description,
                CreatedAt = createdAt ?? DateTime.Now.ToString("HH:mm"),
                BildirimZamani = DateTime.Now
            };
            var data = GetSystemLists("Arizalar").Concat(new[] { ArizaToDictionary(ariza) }).ToList();
            SetSystemList("Arizalar", data);
            return ariza;
        }

        public void ArizaDurumGuncelle(int arizaId, ArizaDurumu yeniDurum, bool makineyiBakimaAl = false, bool makineyiAc = false)
        {
            var list = GetSystemLists("Arizalar").Select(ArizaFromDictionary).ToList();
            var ariza = list.FirstOrDefault(x => x.Id == arizaId);
            if (ariza == null) return;
            ariza.Durum = yeniDurum;
            if (yeniDurum == ArizaDurumu.Cozuldu) ariza.CozumZamani = DateTime.Now;
            SetSystemList("Arizalar", list.Select(ArizaToDictionary).ToList());
            if (makineyiBakimaAl) MakineDurumGuncelle(ariza.MachineId, MakineDurumu.Bakimda, ariza.Description);
            if (makineyiAc) MakineDurumGuncelle(ariza.MachineId, MakineDurumu.Bos, null);
        }

        public List<BildirimKaydi> TumBildirimleriGetir()
            => GetSystemLists("Bildirimler").Select(BildirimFromDictionary).OrderByDescending(x => x.OlusturmaZamani).ToList();

        private DocumentSnapshot? FindReservation(int id)
        {
            var snapshot = _db.Collection("reservations").Document(id.ToString()).GetSnapshotAsync().GetAwaiter().GetResult();
            return snapshot.Exists ? snapshot : null;
        }

        private static Makine MakineFromSnapshot(DocumentSnapshot snapshot)
        {
            var tip = GetString(snapshot, "Tip");
            var durum = GetString(snapshot, "Durum");
            return new Makine
            {
                Id = snapshot.Id,
                Ad = GetString(snapshot, "Ad"),
                Tip = tip == "Kurutma" ? MakineTipi.Kurutma : MakineTipi.Camasir,
                Durum = Enum.TryParse<MakineDurumu>(durum, out var parsed) ? parsed : MakineDurumu.Bos,
                VarsayilanSureDakika = GetInt(snapshot, "VarsayilanSureDakika"),
                ArizaNotu = GetNullableString(snapshot, "ArizaNotu")
            };
        }

        private static OgrenciKayit OgrenciFromSnapshot(DocumentSnapshot snapshot)
            => new()
            {
                Id = snapshot.ContainsField("Id") ? GetString(snapshot, "Id") : snapshot.Id,
                AdSoyad = GetString(snapshot, "AdSoyad"),
                Eposta = GetString(snapshot, "Eposta"),
                SifreHash = GetString(snapshot, "SifreHash"),
                Durum = Enum.TryParse<KayitDurumu>(GetString(snapshot, "Durum"), out var durum) ? durum : KayitDurumu.OnayBekliyor,
                KayitTarihi = GetDateTime(snapshot, "KayitTarihi"),
                DurumGuncellemeTarihi = GetNullableDateTime(snapshot, "DurumGuncellemeTarihi")
            };

        private static Dictionary<string, object> OgrenciDictionary(OgrenciKayit ogrenci) => new()
        {
            ["Id"] = ogrenci.Id,
            ["AdSoyad"] = ogrenci.AdSoyad,
            ["Eposta"] = ogrenci.Eposta,
            ["SifreHash"] = ogrenci.SifreHash,
            ["Durum"] = ogrenci.Durum.ToString(),
            ["KayitTarihi"] = Timestamp.FromDateTime(ogrenci.KayitTarihi.ToUniversalTime()),
            ["DurumGuncellemeTarihi"] = ogrenci.DurumGuncellemeTarihi.HasValue
                ? Timestamp.FromDateTime(ogrenci.DurumGuncellemeTarihi.Value.ToUniversalTime()) : null!
        };

        private static Randevu RandevuFromSnapshot(DocumentSnapshot snapshot)
            => new()
            {
                Id = GetInt(snapshot, "Id"),
                OgrenciId = GetString(snapshot, "OgrenciId"),
                OgrenciAdSoyad = GetString(snapshot, "OgrenciAdSoyad"),
                DateKey = GetString(snapshot, "DateKey"),
                FullDateLabel = GetString(snapshot, "FullDateLabel"),
                WeekId = GetString(snapshot, "WeekId"),
                WeekBadge = GetString(snapshot, "WeekBadge"),
                Slot = GetString(snapshot, "Slot"),
                MachineId = GetString(snapshot, "MachineId"),
                MachineName = GetString(snapshot, "MachineName"),
                MachineType = GetString(snapshot, "MachineType"),
                Durum = Enum.TryParse<RandevuDurumu>(GetString(snapshot, "Durum"), out var durum) ? durum : RandevuDurumu.Aktif,
                OlusturmaZamani = GetDateTime(snapshot, "OlusturmaZamani"),
                BosaltmaZamani = GetNullableDateTime(snapshot, "BosaltmaZamani"),
                IptalZamani = GetNullableDateTime(snapshot, "IptalZamani"),
                IslemNotu = GetNullableString(snapshot, "IslemNotu")
            };

        private static Dictionary<string, object> RandevuDictionary(Randevu r) => new()
        {
            ["Id"] = r.Id,
            ["OgrenciId"] = r.OgrenciId,
            ["OgrenciAdSoyad"] = r.OgrenciAdSoyad,
            ["DateKey"] = r.DateKey,
            ["FullDateLabel"] = r.FullDateLabel,
            ["WeekId"] = r.WeekId,
            ["WeekBadge"] = r.WeekBadge,
            ["Slot"] = r.Slot,
            ["MachineId"] = r.MachineId,
            ["MachineName"] = r.MachineName,
            ["MachineType"] = r.MachineType,
            ["Durum"] = r.Durum.ToString(),
            ["OlusturmaZamani"] = Timestamp.FromDateTime(r.OlusturmaZamani.ToUniversalTime()),
            ["BosaltmaZamani"] = r.BosaltmaZamani.HasValue ? Timestamp.FromDateTime(r.BosaltmaZamani.Value.ToUniversalTime()) : null!,
            ["IptalZamani"] = r.IptalZamani.HasValue ? Timestamp.FromDateTime(r.IptalZamani.Value.ToUniversalTime()) : null!,
            ["IslemNotu"] = r.IslemNotu ?? string.Empty
        };

        private List<Dictionary<string, object>> GetSystemLists(string field)
        {
            var snapshot = _db.Collection("systemSettings").Document("general").GetSnapshotAsync().GetAwaiter().GetResult();
            if (!snapshot.Exists || !snapshot.ContainsField(field)) return new();
            return snapshot.GetValue<List<Dictionary<string, object>>>(field);
        }

        private void SetSystemList(string field, List<Dictionary<string, object>> values)
        {
            _db.Collection("systemSettings").Document("general")
                .SetAsync(new Dictionary<string, object> { [field] = values }, SetOptions.MergeAll).GetAwaiter().GetResult();
        }

        private int NextId(string field) => GetSystemLists(field).Count == 0 ? 1 : GetSystemLists(field).Select(ArizaFromDictionary).Select(x => x.Id).DefaultIfEmpty(0).Max() + 1;

        private static Dictionary<string, object> ArizaToDictionary(ArizaBildirimi a) => new()
        {
            ["Id"] = a.Id,
            ["MachineId"] = a.MachineId,
            ["MachineName"] = a.MachineName,
            ["BildirenOgrenci"] = a.BildirenOgrenci,
            ["IssueType"] = a.IssueType,
            ["Description"] = a.Description,
            ["CreatedAt"] = a.CreatedAt,
            ["BildirimZamani"] = Timestamp.FromDateTime(a.BildirimZamani.ToUniversalTime()),
            ["Durum"] = a.Durum.ToString(),
            ["CozumZamani"] = a.CozumZamani.HasValue ? Timestamp.FromDateTime(a.CozumZamani.Value.ToUniversalTime()) : null!
        };

        private static ArizaBildirimi ArizaFromDictionary(Dictionary<string, object> d) => new()
        {
            Id = Convert.ToInt32(d.GetValueOrDefault("Id")),
            MachineId = d.GetValueOrDefault("MachineId")?.ToString() ?? string.Empty,
            MachineName = d.GetValueOrDefault("MachineName")?.ToString() ?? string.Empty,
            BildirenOgrenci = d.GetValueOrDefault("BildirenOgrenci")?.ToString() ?? "Öğrenci",
            IssueType = d.GetValueOrDefault("IssueType")?.ToString() ?? string.Empty,
            Description = d.GetValueOrDefault("Description")?.ToString() ?? string.Empty,
            CreatedAt = d.GetValueOrDefault("CreatedAt")?.ToString() ?? string.Empty,
            BildirimZamani = d.GetValueOrDefault("BildirimZamani") is Timestamp ts ? ts.ToDateTime() : DateTime.Now,
            Durum = Enum.TryParse<ArizaDurumu>(d.GetValueOrDefault("Durum")?.ToString(), out var durum) ? durum : ArizaDurumu.Acik,
            CozumZamani = d.GetValueOrDefault("CozumZamani") is Timestamp cozum ? cozum.ToDateTime() : null
        };

        private static Dictionary<string, object> BildirimDictionary(BildirimKaydi b) => new()
        {
            ["Id"] = b.Id,
            ["AliciOgrenciId"] = b.AliciOgrenciId,
            ["AliciAdSoyad"] = b.AliciAdSoyad,
            ["Mesaj"] = b.Mesaj,
            ["OlusturmaZamani"] = Timestamp.FromDateTime(b.OlusturmaZamani.ToUniversalTime()),
            ["OkunduMu"] = b.OkunduMu
        };

        private static BildirimKaydi BildirimFromDictionary(Dictionary<string, object> d) => new()
        {
            Id = Convert.ToInt32(d.GetValueOrDefault("Id")),
            AliciOgrenciId = d.GetValueOrDefault("AliciOgrenciId")?.ToString() ?? string.Empty,
            AliciAdSoyad = d.GetValueOrDefault("AliciAdSoyad")?.ToString() ?? string.Empty,
            Mesaj = d.GetValueOrDefault("Mesaj")?.ToString() ?? string.Empty,
            OlusturmaZamani = d.GetValueOrDefault("OlusturmaZamani") is Timestamp ts ? ts.ToDateTime() : DateTime.Now,
            OkunduMu = d.GetValueOrDefault("OkunduMu") as bool? ?? false
        };

        private static string SifreHashle(string sifre)
        {
            using var sha = System.Security.Cryptography.SHA256.Create();
            var bytes = sha.ComputeHash(System.Text.Encoding.UTF8.GetBytes($"BeyhekimKYK_Salt_{sifre}"));
            return Convert.ToHexString(bytes);
        }

        private static bool GetBool(DocumentSnapshot snapshot, string field)
            => snapshot.ContainsField(field) && snapshot.GetValue<bool>(field);
        private static string GetString(DocumentSnapshot snapshot, string field)
            => snapshot.ContainsField(field) ? snapshot.GetValue<object>(field)?.ToString() ?? string.Empty : string.Empty;
        private static string? GetNullableString(DocumentSnapshot snapshot, string field)
            => snapshot.ContainsField(field) ? snapshot.GetValue<object>(field)?.ToString() : null;
        private static int GetInt(DocumentSnapshot snapshot, string field)
            => snapshot.ContainsField(field) ? Convert.ToInt32(snapshot.GetValue<object>(field)) : 0;
        private static DateTime GetDateTime(DocumentSnapshot snapshot, string field)
            => snapshot.ContainsField(field) && snapshot.GetValue<object>(field) is Timestamp timestamp
                ? timestamp.ToDateTime().ToLocalTime() : DateTime.MinValue;
        private static DateTime? GetNullableDateTime(DocumentSnapshot snapshot, string field)
            => snapshot.ContainsField(field) && snapshot.GetValue<object>(field) is Timestamp timestamp
                ? timestamp.ToDateTime().ToLocalTime() : null;
    }
}
