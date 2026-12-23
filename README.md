# T1 Pusula: Tip 1 Diyabet Takip ve Yaşam Rehberi

- **Canlı site:** https://sude21.github.io/t1-pusula/
- **GitHub deposu:** https://github.com/sude21/t1-pusula

**CEN303 Web Mobil Programlama – Final Projesi** · Sudenur Demir · 221401041

---

## Proje hakkında

T1 Pusula, insülin pompası ve sürekli glikoz sensörü kullanan Tip 1 diyabetli bireyler için geliştirilmiş bir takip ve yaşam rehberi sitesidir. Projenin çıkış noktası, Tip 1 diyabetli olan abimin günlük hayatta karşılaştığı ihtiyaçlardır. Glikoz değerleri, pompa rezervuarı, infüzyon seti, sensör değişimleri ve malzeme stoğu genellikle farklı yerlerde ve akılda tutulmaya çalışılır. Bu proje, söz konusu bilgileri tek bir sitede toplamayı ve günlük kararları kolaylaştırmayı amaçlar.

Sitenin temel hedefleri şunlardır:

- Glikoz değerlerini, değişim yönünü ve hedef aralıkta kalma oranını tek bakışta göstermek
- Rezervuardaki insülinin ne zaman biteceğini, set ve sensörün ne zaman değişeceğini hatırlatmak
- İnfüzyon seti sorunlarını kaydederek hangi bölgede hangi sorunun sık yaşandığını ortaya koymak
- Set ve sensör bölgelerinin rotasyonla kullanılmasını desteklemek
- Malzeme stoğunun kaç gün yeteceğini hesaplamak
- Glikoz durumuna göre beslenme önerileri, paketli ürünlerin karbonhidrat bilgisi ve spor, okul, seyahat gibi sosyal hayat konularında pratik ipuçları sunmak

> ⚕️ Site kişisel takip amaçlıdır ve tıbbi tavsiye yerine geçmez. **İnsülin dozu hesaplayıcısı bilinçli olarak eklenmemiştir.** Doz kararları pompanın kendi sihirbazına ve hekime bırakılmıştır.

## Sayfalar

| Sayfa | İçerik |
|---|---|
| **Panel** (`index.html`) | Güncel glikoz değeri ve trend oku, hızlı ölçüm formu, son 24 saatlik grafik, 7 günlük hedefte kalma oranı, rezervuar tahmini, set/sensör geri sayımı, stok uyarıları ve hava durumuna göre insülin saklama önerisi |
| **Glikoz Günlüğü** (`glikoz.html`) | Ölçüm ekleme; arama, dönem, etiket ve durum filtreleri; istatistikler, grafik, CSV olarak indirme ve yazdırma |
| **Pompa & Set** (`pompa.html`) | Rezervuar doluluk göstergesi, infüzyon seti sorun kaydı ve sorun analizi (türe ve bölgeye göre grafik, ortalama set ömrü, erken değişen set oranı) |
| **Vücut Haritası** (`harita.html`) | Ön ve arka görünümlü, tıklanabilir vücut haritası. Bölgeler kullanım durumuna göre renklenir ve bir sonraki uygun bölge önerilir. Set ve sensör görünümleri arasında geçiş yapılabilir |
| **Takvim & Stok** (`takvim.html`) | Değişim kaydı, 14 günlük zaman çizelgesi, malzeme stok kartları ve kişisel ayarlar (hedef aralık, cihaz süreleri, şehir) |
| **Beslenme & Yaşam** (`yasam.html`) | Glikoz durumuna göre öneriler, Open Food Facts verisiyle karbonhidrat sayacı ve aranabilir günlük hayat rehberi (17 içerik, favoriler) |
| **Acil Kart** (`acil.html`) | Yazdırılabilir acil durum kartı ve çevredekiler için hipoglisemi bilgisi |

**Deneme için:** Takvim sayfasının en altındaki **"Örnek veri yükle"** düğmesi iki haftalık örnek kayıt oluşturur; böylece tüm sayfalar dolu hâlde incelenebilir.

## Kullanılan teknolojiler

- **HTML, CSS ve JavaScript.** Herhangi bir framework veya kütüphane kullanılmamıştır. Dışarıdan yalnızca Google Fonts üzerinden Nunito yazı tipi alınmıştır.
- **Veri saklama:** Tüm kayıtlar tarayıcının `localStorage` alanında tutulur ve hiçbir sunucuya gönderilmez.
- **Tasarım:** Mobil öncelikli, telefon, tablet ve masaüstüne uyumlu; karanlık mod ve yazdırma görünümü desteklenir.

### Kullanılan API'ler ve veri kaynakları

| Kaynak | Kullanım | Adres |
|---|---|---|
| **Open-Meteo** | Seçili şehrin sıcaklık, nem ve UV verisi ile insülin saklama uyarısı | `https://api.open-meteo.com/v1/forecast` |
| **Open Food Facts** | Ürün arama ve 100 g'daki karbonhidrat miktarı (ODbL lisanslı açık veri) | `https://search.openfoodfacts.org/search`, `https://world.openfoodfacts.org/api/v2/product/{barkod}` |
| **data.json** | Glikoz durumuna göre öneriler ve günlük hayat rehberi | Proje içindeki dosya |
| **Google Fonts** | Nunito yazı tipi | fonts.googleapis.com |

Her iki API de anahtarsızdır; depoda gizli bilgi bulunmaz. Öneri içerikleri genel kabul görmüş bilgilerle (ör. düşük şekerde 15-15 kuralı, 250 mg/dL üzerinde keton kontrolü) sınırlı tutulmuştur ve kişiye özel tedavi bilgisi içermez.

## Klasör yapısı

```
├── index.html, glikoz.html, pompa.html, harita.html, takvim.html, yasam.html, acil.html
├── data.json            → Duruma göre öneriler ve günlük hayat rehberi içerikleri
├── css/style.css        → Tek harici stil dosyası
├── js/
│   ├── ortak.js         → Ortak sabitler, localStorage, hesaplamalar, grafik, form doğrulama, tema, menü
│   ├── panel.js         → Ana sayfa ve hava durumu
│   ├── glikoz.js        → Glikoz günlüğü
│   ├── pompa.js         → Rezervuar ve set sorunu analizi
│   ├── harita.js        → Vücut haritası
│   ├── takvim.js        → Takvim, stok, ayarlar, örnek veri
│   ├── yasam.js         → Öneriler, karbonhidrat sayacı, rehber
│   └── acil.js          → Acil durum kartı
└── img/                 → logo.svg, mavi-halka.svg, ekran/ (ekran görüntüleri)
```

## Teknik gereksinimlerin karşılandığı yerler

### HTML
| Gereksinim | Konum |
|---|---|
| En az 3 sayfa ve ortak menü | 7 sayfa; her sayfada aynı `<nav class="ana-menu">` (ör. `index.html` 25. satır). Aktif sayfa `js/ortak.js` 678. satırdan itibaren işaretlenir |
| Anlamsal etiketler | `header` (tüm sayfalar 19), `nav` 25, `main` 53, `section` 54, `footer` (`index.html` 161), `article` (`acil.html` 140), `aside` (`harita.html` 126) |
| meta viewport | Tüm sayfalar, 5. satır |
| Doğrulama nitelikli form | `acil.html` 62–134: `required`, `minlength="3"` (66), `type="tel"` + `pattern` (105), `type="email"` (117). Diğer formlar: `glikoz.html` 62, `index.html` 73, `pompa.html`, `takvim.html` |
| Anlamlı `alt` metni | Logo: tüm sayfalar 22. Mavi halka: `acil.html` 142. Ürün görselleri: `js/yasam.js` 113 |

### CSS (`css/style.css`)
| Gereksinim | Satır |
|---|---|
| Tek harici stil dosyası | HTML'de satır içi stil yoktur |
| CSS değişkenleri (`:root`) | 7; karanlık mod değişkenleri 43 |
| Flexbox | 72 (`body`), 163 (`.ust-ic`), 634 (`.aralik-cubugu`) |
| CSS Grid | 456 (`.izgara`), 462 (`.izgara-otomatik`), 579 (`.panel-izgarasi`), 1067 (`.harita-duzeni`) |
| Medya sorguları | 1747 (`min-width: 768px`), 1796 (`min-width: 1024px`), 1849 (`@media print`) |
| Mobilde açılıp kapanan menü | 241–257; hamburger düğmesinin X'e dönüşmesi 228 |
| Transition / animasyon | Menü 251, rezervuar sıvısı 994; `@keyframes` 1694, 1700, 1711, 1721; `prefers-reduced-motion` 1735 |
| `:hover` ve `:focus` | `:focus-visible` 141, `.btn:hover` 323, `.bolge:hover` 1120, `input:focus` 1560 |

### JavaScript
| Gereksinim | Konum |
|---|---|
| Harici .js, satır içi olay yok | Tüm olaylar `addEventListener` ile bağlanmıştır |
| En az 3 farklı olay | `click` (`glikoz.js` 180), `submit` (`glikoz.js` 140), `input` (`glikoz.js` 163), `change` (`glikoz.js` 164), `keydown` (`ortak.js` 669, `harita.js` 175) |
| createElement ile dinamik içerik | `glikoz.js` 92, `yasam.js` 255 (`data.json` verisinden), `takvim.js` 124, `pompa.js` 90, `ortak.js` 389 (SVG grafik) |
| Arama / filtreleme | `glikoz.js` 57, `yasam.js` 286 |
| classList | Karanlık mod `ortak.js` 627, mobil menü `ortak.js` 655, glikoz durum rengi `panel.js` 96, harita bölgeleri `harita.js` 79 |
| fetch + async/await | Open-Meteo `panel.js` 222; Open Food Facts `yasam.js` 137 ve 170; `data.json` `ortak.js` 614 |
| Yükleniyor ve hata durumları | `ortak.js` 316 (`durumGoster`); kullanımı `panel.js` 254, `yasam.js` 345 |
| localStorage | `ortak.js` 114 ve 124; tema `ortak.js` 647; favoriler `yasam.js` 333; acil kart `acil.js` 70 |
| preventDefault ve doğrulama | `acil.js` 58–59, `glikoz.js` 140, `pompa.js` 64 ve 203, `panel.js` 259; ortak doğrulama `ortak.js` 476 ve 533; alanlar arası kontrol `takvim.js` 221 |
| Alan yanında hata mesajı | `ortak.js` 517; anlık yeniden doğrulama `ortak.js` 557 |
| Başarılı gönderim bildirimi | `ortak.js` 358 (`bildirimGoster`) |

### Güvenli kodlama
- Kullanıcı girdileri ekrana yalnızca `textContent` ile yazılır (ör. `glikoz.js` 103, `ortak.js` 373). Projede `innerHTML` kullanılmamıştır.
- API'den gelen görsel adresleri yalnızca `https://images.openfoodfacts.org/` ile başlıyorsa kullanılır (`yasam.js` 113).
- CSV dışa aktarımında `=`, `+`, `-`, `@` ile başlayan hücreler etkisizleştirilir (`ortak.js` 591).

## Ekran görüntüleri

| Sayfa | Masaüstü | Telefon |
|---|---|---|
| Panel | ![Panel masaüstü](img/ekran/index-masaustu.png) | ![Panel telefon](img/ekran/index-telefon.png) |
| Glikoz Günlüğü | ![Glikoz masaüstü](img/ekran/glikoz-masaustu.png) | ![Glikoz telefon](img/ekran/glikoz-telefon.png) |
| Pompa & Set | ![Pompa masaüstü](img/ekran/pompa-masaustu.png) | ![Pompa telefon](img/ekran/pompa-telefon.png) |
| Vücut Haritası | ![Harita masaüstü](img/ekran/harita-masaustu.png) | ![Harita telefon](img/ekran/harita-telefon.png) |
| Takvim & Stok | ![Takvim masaüstü](img/ekran/takvim-masaustu.png) | ![Takvim telefon](img/ekran/takvim-telefon.png) |
| Beslenme & Yaşam | ![Yaşam masaüstü](img/ekran/yasam-masaustu.png) | ![Yaşam telefon](img/ekran/yasam-telefon.png) |
| Acil Kart | ![Acil kart masaüstü](img/ekran/acil-masaustu.png) | ![Acil kart telefon](img/ekran/acil-telefon.png) |

Yukarıdaki görüntüler, sayfalar örnek veriyle doldurulduktan sonra alınmıştır.

### Gerçek telefonda görünüm

Aşağıdaki görüntüler, yayındaki sitenin (sude21.github.io/t1-pusula) bir Android telefonda açılmasıyla alınmıştır. Sayfalar örnek veri yüklenmeden, ilk açılış hâliyle gösterilmektedir.

| Panel | Mobil menü (açık) | Glikoz Günlüğü | Pompa & Set |
|---|---|---|---|
| <img src="img/ekran/gercek-telefon/panel.png" alt="Panel sayfası telefonda" width="200"> | <img src="img/ekran/gercek-telefon/mobil-menu.png" alt="Mobilde açılan menü" width="200"> | <img src="img/ekran/gercek-telefon/glikoz.png" alt="Glikoz günlüğü telefonda" width="200"> | <img src="img/ekran/gercek-telefon/pompa.png" alt="Pompa ve set sayfası telefonda" width="200"> |

| Vücut Haritası | Takvim & Stok | Beslenme & Yaşam | Acil Kart |
|---|---|---|---|
| <img src="img/ekran/gercek-telefon/harita.png" alt="Vücut haritası telefonda" width="200"> | <img src="img/ekran/gercek-telefon/takvim.png" alt="Takvim ve stok sayfası telefonda" width="200"> | <img src="img/ekran/gercek-telefon/yasam.png" alt="Beslenme ve yaşam sayfası telefonda" width="200"> | <img src="img/ekran/gercek-telefon/acil.png" alt="Acil kart sayfası telefonda" width="200"> |

## Yerelde çalıştırma

`data.json` dosyası `fetch` ile okunduğundan, `index.html` dosyaya çift tıklanarak açıldığında bazı bölümler yüklenmez. Proje VS Code **Live Server** eklentisiyle açılmalıdır (sağ tık → *Open with Live Server*).

## Geliştirme süreci ve yapay zekâ kullanım beyanı

### Planlama ve içerik

Projenin konusu, kapsamı ve özellik listesi tarafımdan belirlenmiştir. Glikoz paneli, pompa ve rezervuar takibi, infüzyon seti sorun analizi, vücut haritası, değişim takvimi ve malzeme takibi, duruma göre beslenme önerileri ve sosyal hayat rehberi bölümleri, abimin günlük ihtiyaçlarından yola çıkılarak planlanmıştır.

Öneri ve rehber içerikleri (`data.json`) abimle birlikte gözden geçirilmiş; kendi deneyimine ve yapılan araştırmaya göre düzenlenmiştir.

### Yapay zekâ desteği

Kodlama aşamasında yapay zekâ aracı olarak **Claude (Anthropic)** kullanılmıştır. Bu destek, HTML, CSS ve JavaScript dosyalarının ilk sürümünün yazılmasında kullanılmıştır. Ayrıca kendi belirlediğim bölümlere ek olarak öneri istenmiş; gelen öneriler arasından karbonhidrat sayacı, hava durumu uyarısı ve acil kart, abimin ihtiyaçlarına uygun bulunarak tarafımdan seçilip projeye dahil edilmiştir. Oluşturulan kod tarafımdan incelenmiş ve test edilmiştir.

Test sürecinde tespit edilen sorunlar ve yapılan düzeltmeler:

- **Mobilde yatay taşma:** Telefon genişliğinde bazı kartların ve tabloların ekrandan taştığı görüldü. Grid sütunları `minmax(0, 1fr)` olacak şekilde, kartlar `min-width: 0` ile düzenlendi; geniş tablolar kaydırılabilir bir kapsayıcıya alındı.
- **Karbonhidrat sayacı:** Open Food Facts'in eski arama adresinin hata (503) verdiği ve yeni arama servisinin besin değeri döndürmediği fark edildi. Arama ve ürün detayı iki ayrı istek hâline getirilerek karbonhidrat bilgisi ürün detayından alınacak şekilde değiştirildi.
- **Satır içi stil:** HTML içinde kalan iki `style` niteliği, yönergedeki "tek harici stil dosyası" kuralına uymak için `style.css` içindeki sınıflara taşındı.
- **Güvenlik:** Takvim sayfasında adres çubuğundaki `#` değerinin doğrudan seçici olarak kullanıldığı bir kod bloğu, hatalı veya kötü niyetli bir adresle sayfayı bozabileceği için kaldırıldı.
- **İçerik:** Öneri ve rehber metinleri abimin kullandığı cihazlara (Medtronic Guardian sensör, tüplü pompa) ve mg/dL birimine göre uyarlandı.

### Test

Site, aşağıdaki yöntemlerle test edilmiştir:

- **VS Code Live Server:** Tüm sayfalar yerel sunucuda açılarak formlar, filtreler, karanlık mod ve `data.json` yüklemesi denenmiştir.
- **Tarayıcı geliştirici araçları (F12 → cihaz görünümü):** Sayfalar telefon, tablet ve masaüstü genişliklerinde incelenmiş; menünün mobilde açılıp kapandığı ve taşma olmadığı kontrol edilmiştir. Konsolda hata olmadığı doğrulanmıştır.
- **Gerçek cihaz:** Yayındaki site telefondan açılarak tüm sayfalar denenmiştir (ekran görüntüleri: "Gerçek telefonda görünüm" bölümü).
- **Hata durumları:** İnternet bağlantısı kesilerek API'lerin hata mesajı ve "Tekrar dene" düğmesi kontrol edilmiştir.

### Yayına alma

Proje anlamlı parçalara bölünerek düzenli commit'lerle GitHub'a yüklenmiş ve GitHub Pages üzerinden yayına alınmıştır.
