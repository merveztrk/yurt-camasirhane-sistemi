using Microsoft.AspNetCore.Authentication.Cookies;
using YurtCamasirhaneAdmin.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllersWithViews();
var useFirebase = builder.Configuration.GetValue<bool>("UseFirebase");
builder.Services.AddSingleton<IMemurService>(sp =>
{
    var logger = sp.GetRequiredService<ILoggerFactory>().CreateLogger("VeriKaynagi");
    if (!useFirebase)
    {
        logger.LogWarning("[VERI KAYNAGI] UseFirebase=false -> MockMemurService kullaniliyor. Firebase kayitlari GORUNMEZ. appsettings.json icinde UseFirebase:true yapip uygulamayi yeniden baslatin.");
        return new MockMemurService();
    }
    return new FirebaseMemurService(builder.Configuration, logger);
});

// Memur Paneli Cookie Oturumu
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.LoginPath = "/Memur/Giris";
        options.LogoutPath = "/Memur/Cikis";
        options.AccessDeniedPath = "/Memur/Giris";
        options.ExpireTimeSpan = TimeSpan.FromHours(8);
    });

// Geliştirme aşamasında React (http://localhost:5173) için CORS izni
builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactDevCors", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "https://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

// Veri kaynagi (Firebase/Mock) uygulama acilirken hazirlansin ki
// baglanti/kimlik hatalari ilk istekte degil, terminalde hemen gorunsun.
app.Services.GetRequiredService<IMemurService>();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");
    app.UseHsts();
}

app.UseHttpsRedirection();

// Canlıda React build (dist/) wwwroot içine kopyalandığında "/" öğrenci ekranını açar
app.UseDefaultFiles();
app.UseStaticFiles();

app.UseRouting();
app.UseCors("ReactDevCors");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Memur}/{action=Index}/{id?}");

app.Run();
