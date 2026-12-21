using System.Globalization;
using Google.Cloud.Firestore;
using YurtCamasirhaneAdmin.Models;

namespace YurtCamasirhaneAdmin.Services
{
    public class FirebaseMemurService : IMemurService
    {
        private readonly FirestoreDb _db;
        private readonly ILogger? _logger;
        private readonly string? _memurKullaniciAdi;
        private readonly string? _memurSifre;

        public FirebaseMemurService(IConfiguration configuration, ILogger? logger = null)
        {
            _logger = logger;

            // Memur giris bilgileri kodda tutulmaz; ortam degiskeni veya gizli ayar dosyasindan okunur.
            // Render / sunucu tarafinda: Memur__KullaniciAdi ve Memur__Sifre
            _memurKullaniciAdi = configuration["Memur:KullaniciAdi"];
            _memurSifre = configuration["Memur:Sifre"];
            if (string.IsNullOrWhiteSpace(_memurKullaniciAdi) || string.IsNullOrWhiteSpace(_memurSifre))
            {
                _logger?.LogWarning(
                    "[MEMUR GIRISI] Memur:KullaniciAdi veya Memur:Sifre tanimli degil. " +
                    "Bu ayarlar tanimlanana kadar memur girisi kabul edilmeyecek. " +
                    "Sunucuda Memur__KullaniciAdi ve Memur__Sifre ortam degiskenlerini tanimlayin.");
            }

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
        {
            // Ayar tanimli degilse hicbir giris kabul edilmez (koda gomulu yedek sifre yoktur).
            if (string.IsNullOrWhiteSpace(_memurKullaniciAdi) || string.IsNullOrWhiteSpace(_memurSifre))
            {
                _logger?.LogWarning("[MEMUR GIRISI] Giris denemesi reddedildi: Memur ayarlari tanimli degil.");
                return false;
            }

            return string.Equals(kullaniciAdi?.Trim(), _memurKullaniciAdi.Trim(), StringComparison.OrdinalIgnoreCase)
                && sifre == _memurSifre;
        }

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
                .Documents.Select(MakineFromSnapshot)
                .OrderBy(x => x.Tip == MakineTipi.Camasir ? 0 : 1)
                .ThenBy(x => MakineSiraNo(x.Id))
                .ToList();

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
            var temizToken = token.Replace("Bearer ", "", StringComparison.OrdinalIgnoreCase).Trim();
            if (string.IsNullOrWhiteSpace(temizToken)) return null;

            var snapshot = _db.Collection("users").WhereEqualTo("Token", temizToken).GetSnapshotAsync().GetAwaiter().GetResult();
            var document = snapshot.Documents.FirstOrDefault();
            if (document == null) return null;

            var ogrenci = OgrenciFromSnapshot(document);
            return ogrenci.Durum == KayitDurumu.Onaylandi ? ogrenci : null;
        }

        public List<Randevu> TumRandevulariGetir(string? dateKey = null, string? machineType = null, RandevuDurumu? durum = null, string? ogrenciId = null)
        {
            Query query = _db.Collection("reservations");
            if (!string.IsNullOrWhiteSpace(ogrenciId))
                query = query.WhereEqualTo("OgrenciId", ogrenciId);
            else if (!string.IsNullOrWhiteSpace(dateKey))
                query = query.WhereEqualTo("DateKey", dateKey);

            var snap = query.GetSnapshotAsync().GetAwaiter().GetResult();
            IEnumerable<Randevu> result = snap.Documents.Select(RandevuFromSnapshot);
            if (!string.IsNullOrWhiteSpace(dateKey)) result = result.Where(x => x.DateKey == dateKey);
            if (!string.IsNullOrWhiteSpace(machineType) && !machineType.Equals("all", StringComparison.OrdinalIgnoreCase))
                result = result.Where(x => x.MachineType.Equals(machineType, StringComparison.OrdinalIgnoreCase));
            if (durum.HasValue) result = result.Where(x => x.Durum == durum.Value);

            return result.OrderByDescending(x => x.DateKey).ThenBy(x => x.Slot).ThenByDescending(x => x.OlusturmaZamani).ToList();
        }

        public (int KalanYikama, int KalanKurutma) HaftalikKotaGetir(string ogrenciId, string weekId)
        {
            var hesaplananWeekId = string.IsNullOrWhiteSpace(weekId) ? HaftaPazartesiBul(DateTime.Today) : weekId;
            var snap = _db.Collection("reservations").WhereEqualTo("OgrenciId", ogrenciId).GetSnapshotAsync().GetAwaiter().GetResult();
            var hafta = snap.Documents.Select(RandevuFromSnapshot)
                .Where(r => r.WeekId == hesaplananWeekId && r.Durum != RandevuDurumu.IptalEdildi)
                .ToList();

            var yikama = hafta.Count(r => r.MachineType == "washing");
            var kurutma = hafta.Count(r => r.MachineType == "drying");
            return (Math.Max(0, 2 - yikama), Math.Max(0, 2 - kurutma));
        }

        public (bool Basarili, string Mesaj, Randevu? Randevu) RandevuOlustur(
            string ogrenciId, string dateKey, string? fullDateLabel, string? weekId, string? weekBadge,
            string machineId, string slot)
        {
            if (!DateTime.TryParseExact(dateKey, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var secilenTarih))
                return (false, "Geçersiz tarih formatı.", null);
            if (secilenTarih.Date < DateTime.Today || secilenTarih.Date > DateTime.Today.AddDays(13))
                return (false, "Randevu yalnızca bugünden itibaren 14 günlük dönem içinde alınabilir.", null);
            if (secilenTarih.DayOfWeek == DayOfWeek.Sunday)
                return (false, "Çamaşırhane Pazar günleri kapalıdır.", null);
            if (!SeansSaatleri.Contains(slot))
                return (false, "Geçersiz seans saati seçildi.", null);

            var hesaplananWeekId = string.IsNullOrWhiteSpace(weekId) ? HaftaPazartesiBul(secilenTarih) : weekId;

            return _db.RunTransactionAsync(async tx =>
            {
                var settingsSnap = await tx.GetSnapshotAsync(_db.Collection("systemSettings").Document("general"));
                var machineSnap = await tx.GetSnapshotAsync(_db.Collection("machines").Document(machineId));
                var studentSnap = await tx.GetSnapshotAsync(_db.Collection("users").Document(ogrenciId));
                var daySnap = await tx.GetSnapshotAsync(_db.Collection("reservations").WhereEqualTo("DateKey", dateKey));
                var studentResSnap = await tx.GetSnapshotAsync(_db.Collection("reservations").WhereEqualTo("OgrenciId", ogrenciId));

                if (settingsSnap.Exists && GetBool(settingsSnap, "AcilDurumKapaliMi"))
                    return (false, $"Çamaşırhane acil durum nedeniyle kapalıdır: {GetString(settingsSnap, "AcilDurumAciklamasi")}", (Randevu?)null);

                if (!machineSnap.Exists) return (false, "Makine bulunamadı.", null);
                var makine = MakineFromSnapshot(machineSnap);
                if (makine.Durum == MakineDurumu.Bakimda) return (false, $"{makine.Ad} şu an bakımda olduğu için randevu alınamaz.", null);

                if (!studentSnap.Exists) return (false, "Öğrenci bulunamadı.", null);
                var ogrenci = OgrenciFromSnapshot(studentSnap);
                if (ogrenci.Durum != KayitDurumu.Onaylandi) return (false, "Onaylı öğrenci hesabı bulunamadı.", null);

                var cakisiyorMu = daySnap.Documents.Select(RandevuFromSnapshot)
                    .Any(r => r.MachineId == makine.Id && r.Slot == slot && r.Durum == RandevuDurumu.Aktif);
                if (cakisiyorMu) return (false, "Bu saat dilimi az önce başka bir öğrenci tarafından dolduruldu.", null);

                var makineTipi = makine.ApiTip;
                var haftaKullanim = studentResSnap.Documents.Select(RandevuFromSnapshot)
                    .Where(r => r.WeekId == hesaplananWeekId && r.MachineType == makineTipi && r.Durum != RandevuDurumu.IptalEdildi)
                    .ToList();

                if (haftaKullanim.Count >= 2)
                    return (false, $"Bu haftaki 2 adet {(makineTipi == "washing" ? "yıkama" : "kurutma")} kotanızı doldurdunuz.", null);

                int gunlukLimit = (secilenTarih.DayOfWeek == DayOfWeek.Friday || secilenTarih.DayOfWeek == DayOfWeek.Saturday) ? 1 : 2;
                if (haftaKullanim.Count(r => r.DateKey == dateKey) >= gunlukLimit)
                    return (false, "Bu gün için günlük randevu limitinize ulaştınız.", null);

                var randevu = new Randevu
                {
                    Id = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds().ToString(),
                    OgrenciId = ogrenci.Id,
                    OgrenciAdSoyad = ogrenci.AdSoyad,
                    DateKey = dateKey,
                    FullDateLabel = string.IsNullOrWhiteSpace(fullDateLabel) ? TarihEtiketiOlustur(secilenTarih) : fullDateLabel,
                    WeekId = hesaplananWeekId,
                    WeekBadge = string.IsNullOrWhiteSpace(weekBadge) ? "Bu Hafta" : weekBadge,
                    Slot = slot,
                    MachineId = makine.Id,
                    MachineName = makine.Ad,
                    MachineType = makineTipi,
                    Durum = RandevuDurumu.Aktif,
                    OlusturmaZamani = DateTime.Now
                };

                tx.Set(_db.Collection("reservations").Document(randevu.Id), RandevuDictionary(randevu));
                return (true, "Randevu oluşturuldu.", randevu);
            }).GetAwaiter().GetResult();
        }

        public (bool Basarili, string Mesaj, Randevu? Randevu) RandevuIptalEt(string randevuId, bool memurYetkisi = false, string? ogrenciId = null)
        {
            var document = FindReservation(randevuId);
            if (document == null) return (false, "Randevu bulunamadı.", null);
            var randevu = RandevuFromSnapshot(document);

            if (!memurYetkisi && !string.IsNullOrWhiteSpace(ogrenciId) && randevu.OgrenciId != ogrenciId)
                return (false, "Yalnızca kendi randevunuzu iptal edebilirsiniz.", null);
            if (randevu.Durum != RandevuDurumu.Aktif)
                return (false, "Yalnızca aktif randevular iptal edilebilir.", null);

            if (!memurYetkisi &&
                DateTime.TryParseExact(randevu.DateKey, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var tarih) &&
                TimeSpan.TryParse(randevu.Slot, out var saat))
            {
                if (tarih.Date.Add(saat) - DateTime.Now < TimeSpan.FromHours(1))
                    return (false, "Randevu saatine 1 saatten az kaldığı için iptal edilemez.", null);
            }

            randevu.Durum = RandevuDurumu.IptalEdildi;
            randevu.IptalZamani = DateTime.Now;
            randevu.IslemNotu = memurYetkisi ? "Memur tarafından iptal edildi" : "Öğrenci tarafından iptal edildi";
            document.Reference.SetAsync(RandevuDictionary(randevu), SetOptions.MergeAll).GetAwaiter().GetResult();
            return (true, "Randevu iptal edildi ve ilgili haftanın kotası iade edildi.", randevu);
        }

        public (bool Basarili, string Mesaj, Randevu? Randevu, BildirimKaydi? TetiklenenBildirim) MakineBosalt(string randevuId, bool memurYetkisi = false, string? ogrenciId = null)
        {
            var document = FindReservation(randevuId);
            if (document == null) return (false, "Randevu bulunamadı.", null, null);
            var randevu = RandevuFromSnapshot(document);

            if (!memurYetkisi && !string.IsNullOrWhiteSpace(ogrenciId) && randevu.OgrenciId != ogrenciId)
                return (false, "Yalnızca kendi randevunuzu tamamlayabilirsiniz.", null, null);
            if (randevu.Durum != RandevuDurumu.Aktif)
                return (false, "Bu randevu zaten tamamlanmış veya iptal edilmiş.", null, null);

            randevu.Durum = RandevuDurumu.Tamamlandi;
            randevu.BosaltmaZamani = DateTime.Now;
            randevu.IslemNotu = memurYetkisi ? "Memur tarafından tamamlandı" : "Öğrenci makineyi boşalttı";
            document.Reference.SetAsync(RandevuDictionary(randevu), SetOptions.MergeAll).GetAwaiter().GetResult();

            var siradaki = _db.Collection("reservations").WhereEqualTo("DateKey", randevu.DateKey)
                .GetSnapshotAsync().GetAwaiter().GetResult().Documents.Select(RandevuFromSnapshot)
                .Where(r => r.MachineId == randevu.MachineId && r.Durum == RandevuDurumu.Aktif && string.CompareOrdinal(r.Slot, randevu.Slot) > 0)
                .OrderBy(r => r.Slot)
                .FirstOrDefault();

            BildirimKaydi? bildirim = null;
            if (siradaki != null)
            {
                bildirim = new BildirimKaydi
                {
                    Id = Guid.NewGuid().ToString("N"),
                    AliciOgrenciId = siradaki.OgrenciId,
                    AliciAdSoyad = siradaki.OgrenciAdSoyad,
                    Mesaj = $"{randevu.MachineName} boşaldı! ({siradaki.Slot} seansınız için makine hazır.)",
                    OlusturmaZamani = DateTime.Now
                };
                _db.Collection("notifications").Document(bildirim.Id).SetAsync(BildirimDictionary(bildirim)).GetAwaiter().GetResult();
            }

            return (true, "Makine boşaltıldı olarak kaydedildi.", randevu, bildirim);
        }

        public List<ArizaBildirimi> TumArizalariGetir(string? ogrenciId = null)
        {
            Query query = _db.Collection("issues");
            if (!string.IsNullOrWhiteSpace(ogrenciId))
                query = query.WhereEqualTo("OgrenciId", ogrenciId);

            return query.GetSnapshotAsync().GetAwaiter().GetResult()
                .Documents.Select(ArizaFromSnapshot)
                .OrderByDescending(x => x.BildirimZamani)
                .ToList();
        }

        public ArizaBildirimi ArizaBildir(string machineId, string? machineName, string issueType, string description, string? createdAt, string? bildirenOgrenci, string? ogrenciId = null)
        {
            var ariza = new ArizaBildirimi
            {
                Id = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds().ToString(),
                OgrenciId = ogrenciId ?? string.Empty,
                MachineId = machineId,
                MachineName = string.IsNullOrWhiteSpace(machineName) ? machineId : machineName,
                BildirenOgrenci = string.IsNullOrWhiteSpace(bildirenOgrenci) ? "Öğrenci" : bildirenOgrenci,
                IssueType = issueType,
                Description = description ?? string.Empty,
                CreatedAt = string.IsNullOrWhiteSpace(createdAt) ? DateTime.Now.ToString("HH:mm") : createdAt,
                BildirimZamani = DateTime.Now,
                Durum = ArizaDurumu.Acik
            };
            _db.Collection("issues").Document(ariza.Id).SetAsync(ArizaToDictionary(ariza)).GetAwaiter().GetResult();
            return ariza;
        }

        public bool ArizaDurumGuncelle(string arizaId, ArizaDurumu yeniDurum, bool? makineyiBakimaAl = null, bool? makineyiAc = null)
        {
            var doc = FindIssue(arizaId);
            if (doc == null) return false;

            var ariza = ArizaFromSnapshot(doc);
            ariza.Durum = yeniDurum;
            ariza.CozumZamani = yeniDurum == ArizaDurumu.Cozuldu ? DateTime.Now : null;

            var guncelleme = new Dictionary<string, object> { ["Durum"] = ariza.Durum.ToString() };
            guncelleme["CozumZamani"] = ariza.CozumZamani.HasValue
                ? Timestamp.FromDateTime(ariza.CozumZamani.Value.ToUniversalTime())
                : FieldValue.Delete;

            doc.Reference.SetAsync(guncelleme, SetOptions.MergeAll).GetAwaiter().GetResult();

            bool bakimaAl = makineyiBakimaAl ?? (yeniDurum == ArizaDurumu.Acik || yeniDurum == ArizaDurumu.Inceleniyor);
            bool ac = makineyiAc ?? (yeniDurum == ArizaDurumu.Cozuldu);

            if (bakimaAl && yeniDurum != ArizaDurumu.Cozuldu)
            {
                var not = string.IsNullOrWhiteSpace(ariza.Description) ? ariza.IssueType : $"{ariza.IssueType} - {ariza.Description}";
                MakineDurumGuncelle(ariza.MachineId, MakineDurumu.Bakimda, not);
            }
            else if (ac && yeniDurum == ArizaDurumu.Cozuldu)
            {
                var baskaAcikVarMi = _db.Collection("issues").WhereEqualTo("MachineId", ariza.MachineId)
                    .GetSnapshotAsync().GetAwaiter().GetResult().Documents.Select(ArizaFromSnapshot)
                    .Any(a => a.Id != ariza.Id && a.Durum != ArizaDurumu.Cozuldu);

                if (!baskaAcikVarMi)
                    MakineDurumGuncelle(ariza.MachineId, MakineDurumu.Bos, string.Empty);
            }

            return true;
        }

        public List<BildirimKaydi> TumBildirimleriGetir(string? ogrenciId = null)
        {
            Query query = _db.Collection("notifications");
            if (!string.IsNullOrWhiteSpace(ogrenciId))
                query = query.WhereEqualTo("AliciOgrenciId", ogrenciId);

            return query.GetSnapshotAsync().GetAwaiter().GetResult()
                .Documents.Select(BildirimFromSnapshot)
                .OrderByDescending(x => x.OlusturmaZamani)
                .ToList();
        }

        public bool BildirimOkunduIsaretle(string bildirimId, string ogrenciId)
        {
            var doc = _db.Collection("notifications").Document(bildirimId).GetSnapshotAsync().GetAwaiter().GetResult();
            if (!doc.Exists || GetString(doc, "AliciOgrenciId") != ogrenciId) return false;
            doc.Reference.SetAsync(new Dictionary<string, object> { ["OkunduMu"] = true }, SetOptions.MergeAll).GetAwaiter().GetResult();
            return true;
        }

        private DocumentSnapshot? FindReservation(string id)
        {
            var snapshot = _db.Collection("reservations").Document(id).GetSnapshotAsync().GetAwaiter().GetResult();
            return snapshot.Exists ? snapshot : null;
        }

        private DocumentSnapshot? FindIssue(string id)
        {
            var snapshot = _db.Collection("issues").Document(id).GetSnapshotAsync().GetAwaiter().GetResult();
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
                Token = GetNullableString(snapshot, "Token"),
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
                Id = snapshot.ContainsField("Id") && !string.IsNullOrWhiteSpace(GetString(snapshot, "Id")) ? GetString(snapshot, "Id") : snapshot.Id,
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

        private static Dictionary<string, object> ArizaToDictionary(ArizaBildirimi a) => new()
        {
            ["Id"] = a.Id,
            ["OgrenciId"] = a.OgrenciId,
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

        private static ArizaBildirimi ArizaFromSnapshot(DocumentSnapshot s) => new()
        {
            Id = s.ContainsField("Id") && !string.IsNullOrWhiteSpace(GetString(s, "Id")) ? GetString(s, "Id") : s.Id,
            OgrenciId = GetString(s, "OgrenciId"),
            MachineId = GetString(s, "MachineId"),
            MachineName = GetString(s, "MachineName"),
            BildirenOgrenci = string.IsNullOrWhiteSpace(GetString(s, "BildirenOgrenci")) ? "Öğrenci" : GetString(s, "BildirenOgrenci"),
            IssueType = GetString(s, "IssueType"),
            Description = GetString(s, "Description"),
            CreatedAt = GetString(s, "CreatedAt"),
            BildirimZamani = GetDateTime(s, "BildirimZamani"),
            Durum = Enum.TryParse<ArizaDurumu>(GetString(s, "Durum"), out var durum) ? durum : ArizaDurumu.Acik,
            CozumZamani = GetNullableDateTime(s, "CozumZamani")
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

        private static BildirimKaydi BildirimFromSnapshot(DocumentSnapshot s) => new()
        {
            Id = s.ContainsField("Id") && !string.IsNullOrWhiteSpace(GetString(s, "Id")) ? GetString(s, "Id") : s.Id,
            AliciOgrenciId = GetString(s, "AliciOgrenciId"),
            AliciAdSoyad = GetString(s, "AliciAdSoyad"),
            Mesaj = GetString(s, "Mesaj"),
            OlusturmaZamani = GetDateTime(s, "OlusturmaZamani"),
            OkunduMu = GetBool(s, "OkunduMu")
        };

        private static int MakineSiraNo(string id)
            => int.TryParse(id.Split('-').LastOrDefault(), out var n) ? n : int.MaxValue;

        private static string HaftaPazartesiBul(DateTime tarih)
        {
            int fark = (7 + (tarih.DayOfWeek - DayOfWeek.Monday)) % 7;
            return tarih.Date.AddDays(-fark).ToString("yyyy-MM-dd");
        }

        private static string TarihEtiketiOlustur(DateTime tarih)
            => tarih.ToString("d MMM dddd", new CultureInfo("tr-TR"));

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
