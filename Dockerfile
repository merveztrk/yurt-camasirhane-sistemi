# ---------- 1. Asama: Derleme ----------
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

# Once sadece proje dosyasini kopyala ki NuGet paketleri cache'lensin
COPY YurtCamasirhaneAdmin.csproj ./
RUN dotnet restore YurtCamasirhaneAdmin.csproj

# Geri kalan kaynak kodu kopyala ve yayina hazirla
COPY . .
RUN dotnet publish YurtCamasirhaneAdmin.csproj -c Release -o /app/publish /p:UseAppHost=false

# ---------- 2. Asama: Calistirma ----------
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish ./

ENV ASPNETCORE_ENVIRONMENT=Production

# Render calisma aninda $PORT degiskenini verir; yoksa 8080 kullanilir.
ENTRYPOINT ["sh", "-c", "dotnet YurtCamasirhaneAdmin.dll --urls http://0.0.0.0:${PORT:-8080}"]
