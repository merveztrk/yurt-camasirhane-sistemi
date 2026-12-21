# Yurt Çamaşırhane Randevu Sistemi

Beyhekim KYK Kız Öğrenci Yurdu çamaşırhanesi için geliştirilmiş randevu ve yönetim sistemi.
Öğrenciler telefon tarayıcısından randevu alır, yurt idaresi kayıtları, makineleri,
randevuları ve arıza bildirimlerini tek panelden yönetir.

## Yapı

| Katman | Teknoloji | Açıklama |
|---|---|---|
| Ön yüz | React + Vite + Tailwind CSS | Tek uygulama iki arayüzü sunar: `/` öğrenci ekranı, `/Memur` idare paneli |
| Arka yüz | C# ASP.NET Core 9 Web API | Oturum yönetimi, kural denetimi, Excel raporlama |
| Veri | Firebase Firestore | Bulut veritabanı |

Yayına alırken `Dockerfile` React'i derleyip `wwwroot` içine koyar; tek servis her ikisini de sunar.

## Çalıştırma (yerel)

```bash
# Arka yüz (demo veriyle, Firebase'e bağlanmadan)
UseFirebase=false dotnet run

# Ön yüz
cd frontend
npm install
npm run dev
```

Demo modunda idare paneli girişi: kullanıcı adı `demo`, şifre `demo1234`.
Bu bilgiler yalnızca yerel demo içindir, canlı sistemde geçerli değildir.

## Gerekli ayarlar (canlı sistem)

Aşağıdaki değerler **koda yazılmaz**, sunucuda ortam değişkeni olarak tanımlanır.
Tanımlanmazsa idare paneline giriş kabul edilmez.

| Ortam değişkeni | Açıklama |
|---|---|
| `Memur__KullaniciAdi` | İdare paneli kullanıcı adı |
| `Memur__Sifre` | İdare paneli şifresi |
| `GOOGLE_APPLICATION_CREDENTIALS` | Firebase servis hesabı anahtar dosyasının yolu |

Not: `Memur` ile devamı arasında **çift alt çizgi** vardır; .NET iç içe ayarları bu şekilde okur.

Firebase servis hesabı anahtarı (`firebase-admin-key.json`) depoya eklenmez;
sunucuya gizli dosya olarak yüklenir.
