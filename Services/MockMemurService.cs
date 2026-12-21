using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using YurtCamasirhaneAdmin.Models;

namespace YurtCamasirhaneAdmin.Services
{
    public class MockMemurService : IMemurService
    {
        private readonly object _lock = new();

        private readonly List<Makine> _makineler = new();
        private readonly List<OgrenciKayit> _ogrenciler = new();
        private readonly List<Randevu> _randevular = new();
        private readonly List<ArizaBildirimi> _arizalar = new();
        private readonly List<BildirimKaydi> _bildirimler = new();
        private readonly Dictionary<string, string> _aktifTokenlar = new(); // token -> ogrenciId
        private readonly YurtGenelAyarlar _ayarlar = new();

        private int _sonRandevuId = 100;
        private int _sonArizaId = 50;
        private int _sonBildirimId = 1;

        public List<string> SeansSaatleri => new() { "08:00", "09:30", "11:00", "12:20", "14:00", "15:30" };

        public MockMemurService()
        {
            // 14 Çamaşır Makinesi (CM-1 .. CM-14)
            for (int i = 1; i <= 14; i++)
            {
                _makineler.Add(new Makine
                {
                    Id = $"CM-{i}",
                    Ad = $"{i}. Çamaşır Makinesi",
                    Tip = MakineTipi.Camasir,
                    Durum = i == 4 ? MakineDurumu.Bakimda : MakineDurumu.Bos,
                    VarsayilanSureDakika = 60,
                    ArizaNotu = i == 4 ? "Su tahliye pompası arızalı" : null
                });
            }

            // 10 Kurutma Makinesi (KM-1 .. KM-10)
            for (int i = 1; i <= 10; i++)
            {
                _makineler.Add(new Makine
                {
                    Id = $"KM-{i}",
                    Ad = $"{i}. Kurutma Makinesi",
                    Tip = MakineTipi.Kurutma,
                    Durum = MakineDurumu.Bos,
                    VarsayilanSureDakika = 40
                });
            }

            // Örnek Öğrenciler (KVKK uyumlu: yalnızca Ad Soyad + E-posta + Hash'li şifre, demo şifre: 123456)
            var demoHash = SifreHashle("123456");
            var ogr1 = new OgrenciKayit { AdSoyad = "Ayşe Kaya", Eposta = "ayse.kaya@ogr.selcuk.edu.tr", SifreHash = demoHash, Durum = KayitDurumu.OnayBekliyor, KayitTarihi = DateTime.Now.AddHours(-5) };
            var ogr2 = new OgrenciKayit { AdSoyad = "Fatma Demir", Eposta = "fatma.demir@ogr.selcuk.edu.tr", SifreHash = demoHash, Durum = KayitDurumu.OnayBekliyor, KayitTarihi = DateTime.Now.AddHours(-2) };
            var ogr3 = new OgrenciKayit { AdSoyad = "Zeynep Yıldız", Eposta = "zeynep.yildiz@ogr.selcuk.edu.tr", SifreHash = demoHash, Durum = KayitDurumu.Onaylandi, KayitTarihi = DateTime.Now.AddDays(-10), DurumGuncellemeTarihi = DateTime.Now.AddDays(-9) };
            var ogr4 = new OgrenciKayit { AdSoyad = "Elif Şahin", Eposta = "elif.sahin@ogr.selcuk.edu.tr", SifreHash = demoHash, Durum = KayitDurumu.Onaylandi, KayitTarihi = DateTime.Now.AddDays(-8), DurumGuncellemeTarihi = DateTime.Now.AddDays(-7) };
            var ogr5 = new OgrenciKayit { AdSoyad = "Merve Arslan", Eposta = "merve.arslan@ogr.selcuk.edu.tr", SifreHash = demoHash, Durum = KayitDurumu.Reddedildi, KayitTarihi = DateTime.Now.AddDays(-6), DurumGuncellemeTarihi = DateTime.Now.AddDays(-5) };
            var ogr6 = new OgrenciKayit { AdSoyad = "Seda Çelik", Eposta = "seda.celik@ogr.selcuk.edu.tr", SifreHash = demoHash, Durum = KayitDurumu.Pasif, KayitTarihi = DateTime.Now.AddMonths(-2), DurumGuncellemeTarihi = DateTime.Now.AddDays(-1) };

            _ogrenciler.AddRange(new[] { ogr1, ogr2, ogr3, ogr4, ogr5, ogr6 });

            // Örnek Öğrenci Randevuları (Memur paneli ve Excel çıktısı testi için)
            var acikGun = DateTime.Today.DayOfWeek == DayOfWeek.Sunday ? DateTime.Today.AddDays(1) : DateTime.Today;
            var dateKey = acikGun.ToString("yyyy-MM-dd");
            var weekId = HaftaPazartesiBul(acikGun);
            var tarihEtiketi = TarihEtiketiOlustur(acikGun);

                        _randevular.AddRange(new[]
            {
                new Randevu
                {
                    Id = (++_sonRandevuId).ToString(),
                    OgrenciId = ogr3.Id,
                    OgrenciAdSoyad = ogr3.AdSoyad,
                    DateKey = dateKey,
                    FullDateLabel = tarihEtiketi,
                    WeekId = weekId,
                    WeekBadge = "Bu Hafta",
                    Slot = "08:00",
                    MachineId = "CM-1",
                    MachineName = "1. Çamaşır Makinesi",
                    MachineType = "washing",
                    Durum = RandevuDurumu.Tamamlandi,
                    OlusturmaZamani = acikGun.AddDays(-1).AddHours(20).AddMinutes(15),
                    BosaltmaZamani = acikGun.AddHours(8).AddMinutes(52),
                    IslemNotu = "Öğrenci makineyi boşalttı"
                },
                new Randevu
                {
                    Id = (++_sonRandevuId).ToString(),
                    OgrenciId = ogr4.Id,
                    OgrenciAdSoyad = ogr4.AdSoyad,
                    DateKey = dateKey,
                    FullDateLabel = tarihEtiketi,
                    WeekId = weekId,
                    WeekBadge = "Bu Hafta",
                    Slot = "14:00",
                    MachineId = "CM-2",
                    MachineName = "2. Çamaşır Makinesi",
                    MachineType = "washing",
                    Durum = RandevuDurumu.Aktif,
                    OlusturmaZamani = acikGun.AddHours(9).AddMinutes(10)
                },
                new Randevu
                {
                    Id = (++_sonRandevuId).ToString(),
                    OgrenciId = ogr3.Id,
                    OgrenciAdSoyad = ogr3.AdSoyad,
                    DateKey = dateKey,
                    FullDateLabel = tarihEtiketi,
                    WeekId = weekId,
                    WeekBadge = "Bu Hafta",
                    Slot = "15:30",
                    MachineId = "KM-1",
                    MachineName = "1. Kurutma Makinesi",
                    MachineType = "drying",
                    Durum = RandevuDurumu.IptalEdildi,
                    OlusturmaZamani = acikGun.AddDays(-1).AddHours(18).AddMinutes(40),
                    IptalZamani = acikGun.AddHours(11).AddMinutes(20),
                    IslemNotu = "Öğrenci tarafından iptal edildi"
                }
            });

            // Örnek Arıza Bildirimi
            _arizalar.Add(new ArizaBildirimi
            {
                Id = (++_sonArizaId).ToString(),
                OgrenciId = ogr3.Id,
                MachineId = "CM-4",
                MachineName = "4. Çamaşır Makinesi",
                BildirenOgrenci = ogr3.AdSoyad,
                IssueType = "Su Boşaltmıyor",
                Description = "Yıkama bitince kapağı açılmadı, içinde su kaldı.",
                CreatedAt = DateTime.Now.AddHours(-2).ToString("HH:mm"),
                BildirimZamani = DateTime.Now.AddHours(-2),
                Durum = ArizaDurumu.Acik
            });
        }

        // --- Memur Girişi ---
        // DIKKAT: Burasi yalnizca UseFirebase=false iken, yerel gelistirme/demo icin calisir.
        // Canli sistemde FirebaseMemurService kullanilir ve giris bilgileri
        // Memur__KullaniciAdi / Memur__Sifre ortam degiskenlerinden okunur.
        public bool MemurGirisDogrula(string kullaniciAdi, string sifre)
        {
            return string.Equals(kullaniciAdi?.Trim(), "demo", StringComparison.OrdinalIgnoreCase)
                && sifre == "demo1234";
        }

        // --- Acil Durum ---
        public YurtGenelAyarlar AyarlarGetir() => _ayarlar;

        public void AcilDurumGuncelle(bool kapaliMi, string? aciklama)
        {
            lock (_lock)
            {
                _ayarlar.AcilDurumKapaliMi = kapaliMi;
                _ayarlar.AcilDurumAciklamasi = kapaliMi ? aciklama?.Trim() : null;
                _ayarlar.AcilDurumGuncellemeZamani = DateTime.Now;

                                // Acil kapanış açıldığında bugünkü aktif randevuları iptal et, kotayı iade et ve bildirim üret
                if (kapaliMi)
                {
                    SuresiGecenRandevulariKapat();
                    var bugunKey = DateTime.Today.ToString("yyyy-MM-dd");
                    var etkilenenler = _randevular
                        .Where(r => r.Durum == RandevuDurumu.Aktif && r.DateKey == bugunKey)
                        .ToList();

                    foreach (var r in etkilenenler)
                    {
                        r.Durum = RandevuDurumu.IptalEdildi;
                        r.IptalZamani = DateTime.Now;
                        r.IslemNotu = $"Acil durum kapanışı nedeniyle iptal edildi ({_ayarlar.AcilDurumAciklamasi})";

                        _bildirimler.Add(new BildirimKaydi
                        {
                            Id = (_sonBildirimId++).ToString(),
                            AliciOgrenciId = r.OgrenciId,
                            AliciAdSoyad = r.OgrenciAdSoyad,
                            Mesaj = $"Acil Durum Kapanışı: {r.MachineName} ({r.FullDateLabel} {r.Slot}) randevunuz iptal edildi ve kotanız iade edildi. Neden: {_ayarlar.AcilDurumAciklamasi}",
                            OlusturmaZamani = DateTime.Now
                        });
                    }
                }
            }
        }


                    // --- Makineler ---
        public List<Makine> TumMakineleriGetir()
        {
            lock (_lock)
            {
                SuresiGecenRandevulariKapat();
                var bugunKey = DateTime.Today.ToString("yyyy-MM-dd");
                foreach (var m in _makineler)
                {
                    if (m.Durum == MakineDurumu.Bakimda) continue;

                    var bugunAktifSayisi = _randevular.Count(r =>
                        r.MachineId == m.Id &&
                        r.DateKey == bugunKey &&
                        r.Durum == RandevuDurumu.Aktif);

                    m.Durum = bugunAktifSayisi >= SeansSaatleri.Count
                        ? MakineDurumu.Dolu
                        : MakineDurumu.Bos;
                }
                return _makineler.ToList();
            }
        }

        public void MakineDurumGuncelle(string makineId, MakineDurumu yeniDurum, string? arizaNotu)
        {
            lock (_lock)
            {
                var makine = _makineler.FirstOrDefault(m => m.Id.Equals(makineId, StringComparison.OrdinalIgnoreCase));
                if (makine == null) return;

                SuresiGecenRandevulariKapat();
                makine.Durum = yeniDurum;
                if (yeniDurum == MakineDurumu.Bakimda)
                {
                    var not = string.IsNullOrWhiteSpace(arizaNotu) ? "Bakıma alındı" : arizaNotu.Trim();
                    makine.ArizaNotu = not;
                    MakineAktifRandevulariniIptalEt(makine.Id, $"Makine bakıma alındı ({not})");
                }
                else
                {
                    makine.ArizaNotu = null;
                    if (yeniDurum == MakineDurumu.Bos)
                    {
                        foreach (var a in _arizalar.Where(x => x.MachineId == makine.Id && x.Durum != ArizaDurumu.Cozuldu))
                        {
                            a.Durum = ArizaDurumu.Cozuldu;
                            a.CozumZamani = DateTime.Now;
                        }
                    }
                }
            }
        }

        // --- Öğrenciler (KVKK + Onay + Pasif) ---
        public List<OgrenciKayit> TumOgrencileriGetir()
        {
            lock (_lock)
            {
                return _ogrenciler.OrderByDescending(o => o.KayitTarihi).ToList();
            }
        }

        public void OgrenciDurumGuncelle(string ogrenciId, KayitDurumu yeniDurum)
        {
            lock (_lock)
            {
                var ogr = _ogrenciler.FirstOrDefault(o => o.Id == ogrenciId);
                if (ogr == null) return;

                ogr.Durum = yeniDurum;
                ogr.DurumGuncellemeTarihi = DateTime.Now;

                                // Pasif veya Reddedilen öğrencinin açık oturumlarını kapat ve aktif randevularını iptal et
                if (yeniDurum == KayitDurumu.Pasif || yeniDurum == KayitDurumu.Reddedildi)
                {
                    var silinecekTokenlar = _aktifTokenlar
                        .Where(kv => kv.Value == ogrenciId)
                        .Select(kv => kv.Key)
                        .ToList();

                    foreach (var t in silinecekTokenlar)
                        _aktifTokenlar.Remove(t);

                    var aktifRandevular = _randevular
                        .Where(r => r.OgrenciId == ogrenciId && r.Durum == RandevuDurumu.Aktif)
                        .ToList();

                    foreach (var r in aktifRandevular)
                    {
                        r.Durum = RandevuDurumu.IptalEdildi;
                        r.IptalZamani = DateTime.Now;
                        r.IslemNotu = yeniDurum == KayitDurumu.Pasif
                            ? "Öğrenci pasif/mezun yapıldığı için iptal edildi"
                            : "Kayıt reddedildiği için iptal edildi";
                    }
                }
            }
        }

        public (bool Basarili, string Mesaj, OgrenciKayit? Ogrenci) OgrenciKayitTalebi(string adSoyad, string eposta, string sifre)
        {
            lock (_lock)
            {
                var temizAd = adSoyad?.Trim() ?? "";
                var temizEposta = eposta?.Trim().ToLowerInvariant() ?? "";

                if (temizAd.Length < 3 || string.IsNullOrWhiteSpace(temizEposta) || string.IsNullOrWhiteSpace(sifre) || sifre.Length < 6)
                    return (false, "Ad soyad, geçerli bir e-posta ve en az 6 karakterlik şifre girilmelidir.", null);

                if (_ogrenciler.Any(o => o.Eposta.Equals(temizEposta, StringComparison.OrdinalIgnoreCase)))
                    return (false, "Bu e-posta adresiyle daha önce kayıt talebi oluşturulmuş.", null);

                var yeni = new OgrenciKayit
                {
                    AdSoyad = temizAd,
                    Eposta = temizEposta,
                    SifreHash = SifreHashle(sifre),
                    Durum = KayitDurumu.OnayBekliyor,
                    KayitTarihi = DateTime.Now
                };

                _ogrenciler.Add(yeni);
                return (true, "Hesabınız idari onay aşamasındadır. Yurdunuzdaki yetkili personel tarafından onaylandıktan sonra sisteme giriş yapabilirsiniz. Gecikme durumunda yurt idaresi ile iletişime geçiniz.", yeni);
            }
        }

        public (bool Basarili, string Mesaj, string? Token, OgrenciKayit? Ogrenci) OgrenciGiris(string eposta, string sifre)
        {
            lock (_lock)
            {
                var temizEposta = eposta?.Trim().ToLowerInvariant() ?? "";
                var ogr = _ogrenciler.FirstOrDefault(o => o.Eposta.Equals(temizEposta, StringComparison.OrdinalIgnoreCase));

                if (ogr == null || ogr.SifreHash != SifreHashle(sifre ?? ""))
                    return (false, "E-posta veya şifre hatalı.", null, null);

                if (ogr.Durum == KayitDurumu.OnayBekliyor)
                    return (false, "Hesabınız henüz memur tarafından onaylanmadı. Lütfen yurt idaresi onayını bekleyin.", null, null);

                if (ogr.Durum == KayitDurumu.Reddedildi)
                    return (false, "Kayıt talebiniz yurt idaresi tarafından reddedilmiştir.", null, null);

                if (ogr.Durum == KayitDurumu.Pasif)
                    return (false, "Hesabınız pasif durumdadır (Mezun / Yurtla ilişiği kesilmiş).", null, null);

                var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(24));
                _aktifTokenlar[token] = ogr.Id;

                return (true, "Giriş başarılı.", token, ogr);
            }
        }

        public OgrenciKayit? TokenIleOgrenciBul(string? token)
        {
            if (string.IsNullOrWhiteSpace(token)) return null;
            var temizToken = token.Replace("Bearer ", "", StringComparison.OrdinalIgnoreCase).Trim();

            lock (_lock)
            {
                if (_aktifTokenlar.TryGetValue(temizToken, out var ogrenciId))
                {
                    var ogr = _ogrenciler.FirstOrDefault(o => o.Id == ogrenciId && o.Durum == KayitDurumu.Onaylandi);
                    return ogr;
                }
                return null;
            }
        }

        // --- Randevular ve Kota Motoru ---
                public List<Randevu> TumRandevulariGetir(string? dateKey = null, string? machineType = null, RandevuDurumu? durum = null, string? ogrenciId = null)
        {
            lock (_lock)
            {
                SuresiGecenRandevulariKapat();
                var sorgu = _randevular.AsEnumerable();

                if (!string.IsNullOrWhiteSpace(ogrenciId))
                    sorgu = sorgu.Where(r => r.OgrenciId == ogrenciId);

                if (!string.IsNullOrWhiteSpace(dateKey))
                    sorgu = sorgu.Where(r => r.DateKey == dateKey);

                if (!string.IsNullOrWhiteSpace(machineType) && machineType != "all")
                    sorgu = sorgu.Where(r => r.MachineType.Equals(machineType, StringComparison.OrdinalIgnoreCase));

                if (durum.HasValue)
                    sorgu = sorgu.Where(r => r.Durum == durum.Value);

                return sorgu
                    .OrderByDescending(r => r.DateKey)
                    .ThenBy(r => r.Slot)
                    .ThenByDescending(r => r.OlusturmaZamani)
                    .ToList();
            }
        }

        public (int KalanYikama, int KalanKurutma) HaftalikKotaGetir(string ogrenciId, string weekId)
        {
            lock (_lock)
            {
                SuresiGecenRandevulariKapat();
                var kullanilanYikama = _randevular.Count(r =>
                    r.OgrenciId == ogrenciId &&
                    r.WeekId == weekId &&
                    r.MachineType == "washing" &&
                    r.Durum != RandevuDurumu.IptalEdildi);

                var kullanilanKurutma = _randevular.Count(r =>
                    r.OgrenciId == ogrenciId &&
                    r.WeekId == weekId &&
                    r.MachineType == "drying" &&
                    r.Durum != RandevuDurumu.IptalEdildi);

                return (Math.Max(0, 2 - kullanilanYikama), Math.Max(0, 2 - kullanilanKurutma));
            }
        }

        public (bool Basarili, string Mesaj, Randevu? Randevu) RandevuOlustur(
            string ogrenciId,
            string dateKey,
            string? fullDateLabel,
            string? weekId,
            string? weekBadge,
            string machineId,
            string slot)
        {
            lock (_lock)
            {
                SuresiGecenRandevulariKapat();
                if (_ayarlar.AcilDurumKapaliMi)
                    return (false, $"Çamaşırhane acil durum nedeniyle kapalıdır: {_ayarlar.AcilDurumAciklamasi}", null);

                var ogrenci = _ogrenciler.FirstOrDefault(o => o.Id == ogrenciId && o.Durum == KayitDurumu.Onaylandi);
                if (ogrenci == null)
                    return (false, "Onaylı öğrenci hesabı bulunamadı.", null);

                if (!DateTime.TryParseExact(dateKey, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var secilenTarih))
                    return (false, "Geçersiz tarih formatı.", null);

                if (secilenTarih.Date < DateTime.Today || secilenTarih.Date > DateTime.Today.AddDays(13))
                    return (false, "Randevu yalnızca bugünden itibaren 14 günlük dönem içinde alınabilir.", null);

                if (secilenTarih.DayOfWeek == DayOfWeek.Sunday)
                    return (false, "Çamaşırhane Pazar günleri kapalıdır.", null);

                if (!SeansSaatleri.Contains(slot))
                    return (false, "Geçersiz seans saati seçildi.", null);

                var makine = _makineler.FirstOrDefault(m => m.Id.Equals(machineId, StringComparison.OrdinalIgnoreCase));
                if (makine == null)
                    return (false, "Makine bulunamadı.", null);

                if (makine.Durum == MakineDurumu.Bakimda)
                    return (false, $"{makine.Ad} şu an bakımda olduğu için randevu alınamaz.", null);

                // Eşzamanlı çakışma kilidi: aynı tarih + makine + seans
                var cakisiyorMu = _randevular.Any(r =>
                    r.DateKey == dateKey &&
                    r.MachineId == makine.Id &&
                    r.Slot == slot &&
                    r.Durum == RandevuDurumu.Aktif);

                if (cakisiyorMu)
                    return (false, "Bu saat dilimi az önce başka bir öğrenci tarafından dolduruldu.", null);

                var hesaplananWeekId = string.IsNullOrWhiteSpace(weekId) ? HaftaPazartesiBul(secilenTarih) : weekId;
                var makineTipi = makine.ApiTip; // washing | drying

                // 1. Haftalık kota kontrolü (Haftada 2 yıkama + 2 kurutma)
                var haftalikKullanim = _randevular.Count(r =>
                    r.OgrenciId == ogrenci.Id &&
                    r.WeekId == hesaplananWeekId &&
                    r.MachineType == makineTipi &&
                    r.Durum != RandevuDurumu.IptalEdildi);

                if (haftalikKullanim >= 2)
                {
                    var turAd = makineTipi == "washing" ? "yıkama" : "kurutma";
                    return (false, $"Bu haftaki 2 adet {turAd} kotanızı doldurdunuz.", null);
                }

                // 2. Günlere göre günlük kota kontrolü (Pzt-Per: 2 hak, Cum-Cmt: 1 hak)
                int gunlukLimit = (secilenTarih.DayOfWeek == DayOfWeek.Friday || secilenTarih.DayOfWeek == DayOfWeek.Saturday)
                    ? 1
                    : 2;

                var gunlukKullanim = _randevular.Count(r =>
                    r.OgrenciId == ogrenci.Id &&
                    r.DateKey == dateKey &&
                    r.MachineType == makineTipi &&
                    r.Durum != RandevuDurumu.IptalEdildi);

                if (gunlukKullanim >= gunlukLimit)
                {
                    var gunGrubu = gunlukLimit == 1 ? "Cuma ve Cumartesi günleri günlük en fazla 1" : "Pazartesi–Perşembe günleri günlük en fazla 2";
                    var turAd = makineTipi == "washing" ? "yıkama" : "kurutma";
                    return (false, $"{gunGrubu} {turAd} randevusu alabilirsiniz.", null);
                }

                var yeniRandevu = new Randevu
                {
                    Id = (++_sonRandevuId).ToString(),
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

                _randevular.Add(yeniRandevu);
                return (true, "Randevu oluşturuldu.", yeniRandevu);
            }
        }

        public (bool Basarili, string Mesaj, Randevu? Randevu) RandevuIptalEt(string randevuId, bool memurYetkisi = false, string? ogrenciId = null)
        {
            lock (_lock)
            {
                var randevu = _randevular.FirstOrDefault(r => r.Id == randevuId);
                if (randevu == null)
                    return (false, "Randevu bulunamadı.", null);

                if (!memurYetkisi && !string.IsNullOrWhiteSpace(ogrenciId) && randevu.OgrenciId != ogrenciId)
                    return (false, "Yalnızca kendi randevunuzu iptal edebilirsiniz.", null);

                if (randevu.Durum != RandevuDurumu.Aktif)
                    return (false, "Yalnızca aktif randevular iptal edilebilir.", null);

                                if (!memurYetkisi &&
                    DateTime.TryParseExact(randevu.DateKey, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var tarih) &&
                    TimeSpan.TryParse(randevu.Slot, out var saat))
                {
                    var seansBaslangic = tarih.Date.Add(saat);
                    if (seansBaslangic - DateTime.Now < TimeSpan.FromHours(1))
                        return (false, "Randevu saatine 1 saatten az kaldığı için iptal edilemez.", null);
                }

                randevu.Durum = RandevuDurumu.IptalEdildi;
                randevu.IptalZamani = DateTime.Now;
                randevu.IslemNotu = memurYetkisi ? "Memur tarafından iptal edildi" : "Öğrenci tarafından iptal edildi";

                return (true, "Randevu iptal edildi ve ilgili haftanın kotası iade edildi.", randevu);
            }
        }

        public (bool Basarili, string Mesaj, Randevu? Randevu, BildirimKaydi? TetiklenenBildirim) MakineBosalt(string randevuId, bool memurYetkisi = false, string? ogrenciId = null)
        {
            lock (_lock)
            {
                var randevu = _randevular.FirstOrDefault(r => r.Id == randevuId);
                if (randevu == null)
                    return (false, "Randevu bulunamadı.", null, null);

                if (!memurYetkisi && !string.IsNullOrWhiteSpace(ogrenciId) && randevu.OgrenciId != ogrenciId)
                    return (false, "Yalnızca kendi randevunuzu tamamlayabilirsiniz.", null, null);

                if (randevu.Durum != RandevuDurumu.Aktif)
                    return (false, "Bu randevu zaten tamamlanmış veya iptal edilmiş.", null, null);

                randevu.Durum = RandevuDurumu.Tamamlandi;
                randevu.BosaltmaZamani = DateTime.Now;
                randevu.IslemNotu = memurYetkisi ? "Memur tarafından tamamlandı" : "Öğrenci makineyi boşalttı";

                var siradaki = _randevular
                    .Where(r => r.DateKey == randevu.DateKey
                             && r.MachineId == randevu.MachineId
                             && r.Durum == RandevuDurumu.Aktif
                             && string.CompareOrdinal(r.Slot, randevu.Slot) > 0)
                    .OrderBy(r => r.Slot)
                    .FirstOrDefault();

                BildirimKaydi? bildirim = null;
                if (siradaki != null)
                {
                    bildirim = new BildirimKaydi
                    {
                        Id = (_sonBildirimId++).ToString(),
                        AliciOgrenciId = siradaki.OgrenciId,
                        AliciAdSoyad = siradaki.OgrenciAdSoyad,
                        Mesaj = $"{randevu.MachineName} boşaldı! ({siradaki.Slot} seansınız için makine hazır.)",
                        OlusturmaZamani = DateTime.Now
                    };
                    _bildirimler.Add(bildirim);
                }

                return (true, "Makine boşaltıldı olarak kaydedildi.", randevu, bildirim);
            }
        }

        // --- Arıza Bildirimleri ---
        public List<ArizaBildirimi> TumArizalariGetir(string? ogrenciId = null)
        {
            lock (_lock)
            {
                var sorgu = _arizalar.AsEnumerable();
                if (!string.IsNullOrWhiteSpace(ogrenciId))
                    sorgu = sorgu.Where(a => a.OgrenciId == ogrenciId);

                return sorgu.OrderByDescending(a => a.BildirimZamani).ToList();
            }
        }

        public ArizaBildirimi ArizaBildir(string machineId, string? machineName, string issueType, string description, string? createdAt, string? bildirenOgrenci, string? ogrenciId = null)
        {
            lock (_lock)
            {
                var makine = _makineler.FirstOrDefault(m => m.Id.Equals(machineId, StringComparison.OrdinalIgnoreCase));
                var yeniAriza = new ArizaBildirimi
                {
                    Id = (++_sonArizaId).ToString(),
                    OgrenciId = ogrenciId ?? string.Empty,
                    MachineId = makine?.Id ?? machineId,
                    MachineName = makine?.Ad ?? (string.IsNullOrWhiteSpace(machineName) ? machineId : machineName),
                    BildirenOgrenci = string.IsNullOrWhiteSpace(bildirenOgrenci) ? "Öğrenci" : bildirenOgrenci,
                    IssueType = string.IsNullOrWhiteSpace(issueType) ? "Genel Arıza" : issueType.Trim(),
                    Description = description?.Trim() ?? "",
                    CreatedAt = string.IsNullOrWhiteSpace(createdAt) ? DateTime.Now.ToString("HH:mm") : createdAt,
                    BildirimZamani = DateTime.Now,
                    Durum = ArizaDurumu.Acik
                };

                _arizalar.Add(yeniAriza);
                return yeniAriza;
            }
        }

        public bool ArizaDurumGuncelle(string arizaId, ArizaDurumu yeniDurum, bool? makineyiBakimaAl = null, bool? makineyiAc = null)
        {
            lock (_lock)
            {
                var ariza = _arizalar.FirstOrDefault(a => a.Id == arizaId);
                if (ariza == null) return false;

                ariza.Durum = yeniDurum;
                ariza.CozumZamani = yeniDurum == ArizaDurumu.Cozuldu ? DateTime.Now : null;

                var makine = _makineler.FirstOrDefault(m => m.Id.Equals(ariza.MachineId, StringComparison.OrdinalIgnoreCase));
                if (makine == null) return true;

                bool bakimaAl = makineyiBakimaAl ?? (yeniDurum == ArizaDurumu.Acik || yeniDurum == ArizaDurumu.Inceleniyor);
                bool ac = makineyiAc ?? (yeniDurum == ArizaDurumu.Cozuldu);

                if (bakimaAl && yeniDurum != ArizaDurumu.Cozuldu)
                {
                    SuresiGecenRandevulariKapat();
                    makine.Durum = MakineDurumu.Bakimda;
                    makine.ArizaNotu = string.IsNullOrWhiteSpace(ariza.Description)
                        ? ariza.IssueType
                        : $"{ariza.IssueType} - {ariza.Description}";
                    MakineAktifRandevulariniIptalEt(makine.Id, $"Arıza bildirimi üzerine bakıma alındı ({ariza.IssueType})");
                }
                else if (ac && yeniDurum == ArizaDurumu.Cozuldu)
                {
                    bool baskaAcikVarMi = _arizalar.Any(a =>
                        a.Id != ariza.Id &&
                        a.MachineId.Equals(ariza.MachineId, StringComparison.OrdinalIgnoreCase) &&
                        a.Durum != ArizaDurumu.Cozuldu);

                    if (!baskaAcikVarMi)
                    {
                        makine.Durum = MakineDurumu.Bos;
                        makine.ArizaNotu = null;
                    }
                }

                return true;
            }
        }

        public List<BildirimKaydi> TumBildirimleriGetir(string? ogrenciId = null)
        {
            lock (_lock)
            {
                var sorgu = _bildirimler.AsEnumerable();
                if (!string.IsNullOrWhiteSpace(ogrenciId))
                    sorgu = sorgu.Where(b => b.AliciOgrenciId == ogrenciId);

                return sorgu.OrderByDescending(b => b.OlusturmaZamani).ToList();
            }
        }

        public bool BildirimOkunduIsaretle(string bildirimId, string ogrenciId)
        {
            lock (_lock)
            {
                var bildirim = _bildirimler.FirstOrDefault(b => b.Id == bildirimId && b.AliciOgrenciId == ogrenciId);
                if (bildirim == null) return false;
                bildirim.OkunduMu = true;
                return true;
            }
        }

        // --- Yardımcı Metotlar ---
                // --- Yardımcı Metotlar ---
        private void SuresiGecenRandevulariKapat()
        {
            var simdi = DateTime.Now;
            foreach (var r in _randevular)
            {
                if (r.Durum != RandevuDurumu.Aktif) continue;

                if (DateTime.TryParseExact(r.DateKey, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var tarih) &&
                    TimeSpan.TryParse(r.Slot, out var saat))
                {
                    int sureDakika = r.MachineType == "washing" ? 60 : 40;
                    var bitisZamani = tarih.Date.Add(saat).AddMinutes(sureDakika);

                    if (simdi >= bitisZamani)
                    {
                        r.Durum = RandevuDurumu.Tamamlandi;
                        r.BosaltmaZamani = bitisZamani;
                        r.IslemNotu = "Seans süresi dolduğu için otomatik tamamlandı";
                    }
                }
            }
        }

        private void MakineAktifRandevulariniIptalEt(string makineId, string sebep)
        {
            var bugunKey = DateTime.Today.ToString("yyyy-MM-dd");
            var etkilenenler = _randevular
                .Where(r => r.MachineId.Equals(makineId, StringComparison.OrdinalIgnoreCase)
                         && r.Durum == RandevuDurumu.Aktif
                         && string.CompareOrdinal(r.DateKey, bugunKey) >= 0)
                .ToList();

            foreach (var r in etkilenenler)
            {
                r.Durum = RandevuDurumu.IptalEdildi;
                r.IptalZamani = DateTime.Now;
                r.IslemNotu = sebep;

                _bildirimler.Add(new BildirimKaydi
                {
                    Id = (_sonBildirimId++).ToString(),
                    AliciOgrenciId = r.OgrenciId,
                    AliciAdSoyad = r.OgrenciAdSoyad,
                    Mesaj = $"{r.MachineName} ({r.FullDateLabel} {r.Slot}) randevunuz iptal edildi ve kotanız iade edildi. Neden: {sebep}",
                    OlusturmaZamani = DateTime.Now
                });
            }
        }

        private static string SifreHashle(string sifre)
        {
            var bytes = SHA256.HashData(Encoding.UTF8.GetBytes($"BeyhekimKYK_Salt_{sifre}"));
            return Convert.ToHexString(bytes);
        }

        private static string HaftaPazartesiBul(DateTime tarih)
        {
            int fark = (7 + (tarih.DayOfWeek - DayOfWeek.Monday)) % 7;
            return tarih.Date.AddDays(-fark).ToString("yyyy-MM-dd");
        }

        private static string TarihEtiketiOlustur(DateTime tarih)
        {
            var tr = new CultureInfo("tr-TR");
            return tarih.ToString("d MMM dddd", tr);
        }
    }
}

