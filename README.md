# Ascend Esports

Turkuaz temalı, mobil uyumlu Standoff 2 takım sitesi. Ana sayfada takım tanıtımı, oyuncular, maç kayıtları, turnuvalar ve istatistikler bulunur. Site içeriği herkese açıktır; güncelleme yetkisi Supabase Row Level Security ile yalnızca belirlediğiniz yönetici hesabına verilir.

## Yerel önizleme

Proje derleme adımı gerektirmez. Depo klasöründe basit bir web sunucusu başlatın:

```bash
python3 -m http.server 8000
```

Ardından `http://localhost:8000` adresini açın. Supabase ayarlanana kadar sayfa örnek içerik gösterir.

## Güvenli yönetim panelini kurma

1. Supabase'de bir proje oluşturun ve **Authentication → Users** bölümünden kendiniz için e-posta/şifre ile bir kullanıcı ekleyin. Herkese açık kayıtları kapalı tutun.
2. Kullanıcının UUID'sini kopyalayın. Supabase **Project Settings → API** bölümünden proje URL'sini ve `anon`/publishable istemci anahtarını alın. `service_role`/secret anahtarını asla siteye eklemeyin.
3. `supabase/schema.sql` içindeki `REPLACE_WITH_ADMIN_USER_UUID` metnini bu UUID ile değiştirip Supabase **SQL Editor** üzerinden çalıştırın. Bu politika, veritabanında da yalnızca o kullanıcıya güncelleme izni verir.
4. `config.js` içindeki `supabaseUrl`, `supabaseAnonKey` ve `adminUserId` değerlerini doldurun. İstemci anahtarı tarayıcıda görünür; güvenlik, veritabanı RLS politikasına dayanır.
5. `index.html` sayfasını açın. Giriş ve içerik düzenleme ekranı `admin.html` adresindedir.

Yönetim ekranındaki listeler JSON biçimindedir. Oyuncu, maç veya turnuva alanını düzenlerken liste biçimini koruyun; geçersiz JSON kaydedilmez. Oyuncu kayıtlarında `kills`, `kd` ve `mvp` alanları istatistikleri gösterir. `matches` kayıtlarında galibiyet için `"result": "win"`, mağlubiyet için `"result": "loss"` kullanın.

## Yayına alma

Dosyaları herhangi bir statik site barındırıcısına yükleyebilirsiniz. `config.js` site URL'si ve herkese açık istemci anahtarını içerir; gizli anahtar içermez. Depo private kalabilir; yayınlama sağlayıcınızın özel depo ve ortam değişkeni ayarlarını kullanın. Supabase Authentication URL ayarlarında sitenizin canlı adresini izin verilen yönlendirme adreslerine ekleyin.

İlk içerik örnek amaçlıdır. Gerçek kadro, maç ve turnuva bilgilerini yönetim panelinden güncelleyin.
