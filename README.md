# AI EDU

Yapay zekâ destekli eğitim ve İngilizce öğrenme platformu.

## Geliştirme

```powershell
npm install
npm run dev:backend
npm run dev:frontend
```

Backend için `.env.example` dosyasını `.env` olarak kopyalayın ve güçlü bir
`JWT_SECRET` değeri tanımlayın.

## İlk yönetici hesabı

İlk yönetici hesabı yalnızca terminal üzerinden oluşturulur. Şifre komut satırına
yazılmaz; komut çalıştırıldıktan sonra gizli parola istemi gösterilir.

```powershell
npm run setup-admin --workspace backend -- --full-name="Ad Soyad" --email="admin@example.com" --level=C1
```

Veritabanında zaten bir yönetici varsa kurulum komutu reddedilir. Normal kullanıcı
kayıtları yönetici yetkisi alamaz.

## Öğrenci hesap yönetimi

Admin panelinden yeni öğrenci hesabı oluşturulabilir. Sistem 12 karakterlik
kriptografik geçici şifre üretir, bcrypt ile hashler ve şifreyi yalnızca
oluşturma ekranında tek sefer gösterir. Öğrenci ilk girişte geçici şifresini
değiştirmelidir.

Geçici şifre oturumu 15 dakika süreli, HTTP-only password-change cookie
içerisinde tutulur. Normal oturum yalnızca şifre değiştirildikten sonra
oluşturulur.

Admin panelinden:

- Öğrenci arama ve aktif/pasif/rol filtreleme
- Hesap oluşturma ve İngilizce seviyesini belirleme
- Şifre sıfırlama
- Hesap düzenleme ve silme
- Öğrenci/aktif/pasif istatistikleri
- Şifre/hash içermeyen CSV dışa aktarma

yapılabilir.

## Test ve build

```powershell
npm test
npm run typecheck
npm run build
```
