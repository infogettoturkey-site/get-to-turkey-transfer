# Get to Turkey Transfer

Bu klasör bağımsız bir GitHub Pages projesidir. Çalışma zamanında sunucu, paket kurulumu, canlı tarife API’si veya ödeme altyapısı gerektirmez. Ana sitenin mevcut yayın dizini ayrıdır.

## Build ve önizleme

Node.js 22 veya üstüyle bu klasörde çalıştırın.

```sh
node build.mjs
python -m http.server 8080 --directory dist --bind 127.0.0.1
```

Önizleme adresi [http://127.0.0.1:8080/](http://127.0.0.1:8080/). Yayın dosyaları `dist/` içindedir. `build-report.json` sayfa, sitemap, veri ve yayın hazırlığı sayılarını içerir. Build yalnızca daha önce kendi işaretini yazdığı `dist/` çıktısını yeniden oluşturur.

Türkçe anasayfa `/`, İngilizce anasayfa `/en/` adresindedir. Örneğin Çukurova sayfası `/airports/cov/` ve `/en/airports/cov/` adreslerinde üretilir. Göreli bağlantılar GitHub Pages proje yolu altında önizlemeye izin verir. Canonical ve paylaşım adresleri her zaman yapılandırılmış HTTPS alan adını kullanır.

## İçerik ve ayarlar

- `config.mjs` WhatsApp hattını, alan adını, ana siteyi ve fiyat para birimini yönetir. Varsayılan numara ana sitedeki mevcut acente hattıdır. Transfer taleplerini alacak hat buysa aynen bırakın. Ayrı hat kullanılıyorsa uluslararası biçimde ve artı işaretsiz girin.
- Varsayılan para birimi EUR, TRY veya USD olabilir. Kullanıcı da formdan teklif para birimini seçebilir. TRY ve USD için dönüşüm göstermek isterseniz `ratesPerEUR` ve `ratesDate` alanlarına tarihli kuru girin. Kurlar boşken piyasa referansı EUR olarak kalır ve seçilen para birimi teklif mesajına eklenir.
- `src/data/transport.mjs` illeri, havalimanlarını, araçları, hizmetleri ve örnek rotaları yönetir. Sarı, turkuaz ve lüks taksi sınıfları yerel mevcudiyete bağlıdır. Belirtilen kapasite ve sınıflar teklif aşamasında teyit edilir. Shuttle güzergâhı ve saati ayrıca sorulur.
- Havalimanı kapsamı [DHMİ’nin Kasım 2026 istatistik tablosundaki](https://www.dhmi.gov.tr/Sayfalar/Istatistikler.aspx) pozitif yolcu trafiği bildiren meydanlardan oluşturuldu. Kod eşlemesi `src/data/dhmi-2026-11.txt` dosyasında denetlenir. Geçici kapanışlar ayrı gösterilir. Bingöl için [DHMİ pist duyurusu](https://dhmi.gov.tr/Sayfalar/Havalimani/Bingol/HaberDetay.aspx?q=1183), Yüksekova için [Aralık 2026 bütçe görüşmesine ilişkin açıklama](https://www.hakkariilsesigazetesi.com/yuksekova-havalimani-ne-zaman-acilacak-bakan-acikladi) esas alındı. Yıllık yolcu trafiği bir havalimanında her gün ticari sefer olduğu anlamına gelmez. Yeni rapor çıktığında kod listesini ve meydan durumlarını birlikte güncelleyin.
- Referans fiyatlar mevcut ilanlardan türetilen yaklaşık planlama aralıklarıdır. Üç rotadaki ilan bağlantıları rota detayında yer alır.
- Yeni dil için `src/shared.mjs` dil listesine bir kayıt ve `src/i18n/` klasörüne aynı anahtarları içeren JSON dosyası ekleyin. Build her rota için HTML’yi ve hreflang bağlantılarını üretir. Tarayıcıda yalnızca kullanılan dilin etkileşim paketi istek üzerine yüklenir. Önceden hesaplanan arama dizini oturum sırasında diller arasında paylaşılır.

## GitHub Pages ve DNS

1. Bu klasörün içeriğini ayrı bir GitHub deposunun köküne yerleştirin. GitHub Free için herkese açık bir depo kullanın. `Settings → Pages → Build and deployment → Source` alanında **GitHub Actions** seçin. `main` dalına gönderim veya **Publish Transfer to GitHub Pages** iş akışını elle başlatma statik çıktıyı dağıtır.
2. Pages ayarlarında **Custom domain** alanına `transfer.gettoturkey.com` girin. Güzel Hosting’de `transfer` için GitHub Pages depo sahibinin varsayılan `<sahip>.github.io` adresine işaret eden CNAME kaydı ekleyin. Hedefe depo adı veya URL yolu eklemeyin. [GitHub özel alan adı kılavuzu](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
3. DNS doğrulanınca **Enforce HTTPS** seçeneğini açın. GitHub Actions yayınında özel alan adının kaynağı Pages ayarıdır. Build ayrıca dal tabanlı yayınla uyumlu CNAME dosyası üretir.
4. Erişim doğrulanınca Search Console’da `https://transfer.gettoturkey.com/` URL önekini veya yetkili alan adı mülkünü kullanarak `https://transfer.gettoturkey.com/sitemap.xml` adresini gönderin. [Google sitemap kılavuzu](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

## Görseller

Kıyı yolu transfer görseli bu proje için üretildi. Rota fotoğrafları ana sitedeki görsellerin optimize edilmiş kopyalarıdır.

- İstanbul, [Hikmet Toprak, Pexels](https://www.pexels.com/photo/scenic-view-of-istanbul-bosphorus-and-mosque-35235829/)
- Antalya, [Erik Karits, Pexels](https://www.pexels.com/photo/duden-waterfalls-in-antalya-15417836/)
- Fethiye, [Cemgazi Yoldaş, Pexels](https://www.pexels.com/photo/aerial-view-of-oludeniz-in-mugla-province-turkey-5892261/)
- Kapadokya, [Igor Sporynin, Unsplash](https://unsplash.com/photos/2IRmvGcS7oo)
