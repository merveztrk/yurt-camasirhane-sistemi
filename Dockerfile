FROM node:22-alpine AS frontend-build
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:9.0 AS backend-build
WORKDIR /src
COPY YurtCamasirhaneAdmin.csproj ./
RUN dotnet restore YurtCamasirhaneAdmin.csproj
COPY . .
COPY --from=frontend-build /src/frontend/dist ./wwwroot
RUN dotnet publish YurtCamasirhaneAdmin.csproj \
    -c Release \
    -o /app/publish \
    /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app
ENV ASPNETCORE_HTTP_PORTS=8080
COPY --from=backend-build /app/publish .
EXPOSE 8080
ENTRYPOINT ["dotnet", "YurtCamasirhaneAdmin.dll"]
