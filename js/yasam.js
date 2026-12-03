'use strict';
/* ==========================================================================
   yasam.js - Beslenme önerileri, karbonhidrat sayacı, günlük hayat rehberi
   - data.json: duruma göre öneriler ve rehber içerikleri (fetch + async/await)
   - Open Food Facts API: ürün arama ve ürün detayından karbonhidrat bilgisi
   - Rehberde arama (input), kategori filtresi (click), favoriler (localStorage)
   ========================================================================== */

const URUN_ARAMA_ADRESI = 'https://search.openfoodfacts.org/search';
const URUN_DETAY_ADRESI = 'https://world.openfoodfacts.org/api/v2/product/';
const GUVENLI_GORSEL_ONEKI = 'https://images.openfoodfacts.org/';

const ayarlar = ayarlariGetir();

const durumKaynagi = document.getElementById('durumKaynagi');
const durumCipleri = document.querySelectorAll('[data-durum]');
const oneriDurum = document.getElementById('oneriDurum');
const oneriKart = document.getElementById('oneriKart');
const oneriBaslik = document.getElementById('oneriBaslik');
const oneriOzet = document.getElementById('oneriOzet');
const oneriAdimlar = document.getElementById('oneriAdimlar');
const besinBaslik = document.getElementById('besinBaslik');
const oneriBesinler = document.getElementById('oneriBesinler');
const oneriUyari = document.getElementById('oneriUyari');

const urunAramaFormu = document.getElementById('urunAramaFormu');
const urunArama = document.getElementById('urunArama');
const urunDurum = document.getElementById('urunDurum');
const urunSonuclari = document.getElementById('urunSonuclari');

const rehberArama = document.getElementById('rehberArama');
const rehberCipleri = document.getElementById('rehberCipleri');
const rehberSayisi = document.getElementById('rehberSayisi');
const rehberDurum = document.getElementById('rehberDurum');
const rehberListesi = document.getElementById('rehberListesi');

let veri = null;
let aktifDurum = 'hedef';
let aktifKategori = 'tumu';
let favoriRehberler = depodanOku(DEPO.favoriRehber, []);

/* ==========================================================================
   1. Duruma göre öneriler
   ========================================================================== */
function baslangicDurumunuBelirle() {
  const urlDurumu = new URLSearchParams(window.location.search).get('durum');
  if (DURUM_ETIKETLERI[urlDurumu]) {
    durumKaynagi.textContent = 'Panelden gelen duruma göre seçildi. İstersen başka bir durum seçebilirsin.';
    return urlDurumu;
  }

  const sonOlcum = sonKayitGetir(DEPO.olcumler);
  if (sonOlcum) {
    durumKaynagi.textContent = `Son ölçümüne göre seçildi: ${sonOlcum.deger} mg/dL (${goreceliZaman(sonOlcum.zaman)}).`;
    return glikozDurumu(sonOlcum.deger, ayarlar);
  }

  durumKaynagi.textContent = 'Kayıtlı ölçüm yok; bir durum seçerek önerileri görebilirsin.';
  return 'hedef';
}

function oneriyiGoster() {
  const oneri = veri.oneriler[aktifDurum];

  durumCipleri.forEach((cip) => {
    const seciliMi = cip.dataset.durum === aktifDurum;
    cip.classList.toggle('aktif', seciliMi);
    cip.setAttribute('aria-pressed', String(seciliMi));
  });

  oneriKart.classList.remove(...Object.keys(DURUM_ETIKETLERI).map((durum) => `durum-${durum}`));
  oneriKart.classList.add(`durum-${aktifDurum}`);
  oneriBaslik.textContent = oneri.baslik;
  oneriOzet.textContent = oneri.ozet;

  oneriAdimlar.replaceChildren(...oneri.adimlar.map((adim) => ogeOlustur('li', '', adim)));

  oneriBesinler.replaceChildren();
  oneri.besinler.forEach((besin) => {
    const kutu = ogeOlustur('div', 'besin');
    kutu.append(ogeOlustur('strong', '', besin.ad), ogeOlustur('span', '', `${besin.miktar} · ≈ ${besin.karbonhidrat} g karbonhidrat`));
    oneriBesinler.append(kutu);
  });
  besinBaslik.classList.toggle('gizli', oneri.besinler.length === 0);

  oneriUyari.textContent = oneri.uyari || '';
  oneriUyari.classList.toggle('gizli', !oneri.uyari);
  oneriKart.classList.remove('gizli');
}

durumCipleri.forEach((cip) => {
  cip.addEventListener('click', () => {
    aktifDurum = cip.dataset.durum;
    if (veri) oneriyiGoster();
  });
});

/* ==========================================================================
   2. Karbonhidrat sayacı (Open Food Facts API)
   ========================================================================== */
function markaMetni(markalar) {
  if (!markalar) return '';
  const liste = Array.isArray(markalar) ? markalar : String(markalar).split(',');
  // "xx:Eti" gibi dil önekleri temizlenir
  return liste.map((marka) => marka.replace(/^[a-z]{2}:/, '').trim()).join(', ');
}

function urunKartiOlustur(urun) {
  const ad = urun.product_name_tr || urun.product_name || 'İsimsiz ürün';
  const kart = ogeOlustur('article', 'kart urun-kart');

  // Görsel adresi yalnızca Open Food Facts görsel sunucusundan geliyorsa kullanılır
  if (typeof urun.image_small_url === 'string' && urun.image_small_url.startsWith(GUVENLI_GORSEL_ONEKI)) {
    const gorsel = document.createElement('img');
    gorsel.className = 'urun-gorsel';
    gorsel.src = urun.image_small_url;
    gorsel.alt = `${ad} ürününün paket görseli`;
    gorsel.loading = 'lazy';
    kart.append(gorsel);
  } else {
    const yerTutucu = ogeOlustur('div', 'urun-gorsel-yok', '🛒');
    yerTutucu.setAttribute('aria-hidden', 'true');
    kart.append(yerTutucu);
  }

  kart.append(ogeOlustur('h3', '', ad));
  const marka = markaMetni(urun.brands);
  if (marka) kart.append(ogeOlustur('p', 'soluk', marka));

  const dugme = ogeOlustur('button', 'btn btn-kucuk', 'Karbonhidratı göster');
  dugme.type = 'button';
  dugme.dataset.kod = urun.code;
  kart.append(dugme, ogeOlustur('div', 'karbonhidrat-sonuc gizli'));
  return kart;
}

async function urunAra(arananMetin) {
  urunSonuclari.replaceChildren();
  durumGoster(urunDurum, 'yukleniyor', `"${arananMetin}" aranıyor…`);

  const parametreler = new URLSearchParams({
    q: arananMetin,
    page_size: '12',
    fields: 'code,product_name,product_name_tr,brands,image_small_url'
  });

  try {
    const yanit = await fetch(`${URUN_ARAMA_ADRESI}?${parametreler}`);
    if (!yanit.ok) throw new Error(`Ürün veritabanı yanıt vermedi (${yanit.status}). Biraz sonra tekrar dene.`);
    const sonuc = await yanit.json();
    const urunler = (sonuc.hits || []).filter((urun) => urun.code);

    if (urunler.length === 0) {
      durumGoster(urunDurum, 'hata', `"${arananMetin}" için ürün bulunamadı. Farklı bir yazımla dene (ör. marka adı).`);
      return;
    }

    durumuTemizle(urunDurum);
    urunler.forEach((urun) => urunSonuclari.append(urunKartiOlustur(urun)));
  } catch (hata) {
    console.error('Ürün araması başarısız:', hata);
    durumGoster(urunDurum, 'hata', hataMesajiOlustur(hata), () => urunAra(arananMetin));
  }
}

function karbonhidratHesapla(yuzGramdaki, gram) {
  return Math.round((yuzGramdaki * gram) / 10) / 10;
}

async function karbonhidratGoster(dugme) {
  const kart = dugme.closest('.urun-kart');
  const sonucKutusu = kart.querySelector('.karbonhidrat-sonuc');
  const kod = dugme.dataset.kod;

  dugme.disabled = true;
  dugme.textContent = 'Yükleniyor…';

  try {
    const yanit = await fetch(`${URUN_DETAY_ADRESI}${encodeURIComponent(kod)}?fields=nutriments,serving_quantity`);
    if (!yanit.ok) throw new Error(`Ürün bilgisi alınamadı (${yanit.status}).`);
    const sonuc = await yanit.json();
    const besinDegerleri = sonuc.product && sonuc.product.nutriments ? sonuc.product.nutriments : {};
    const yuzGramdaki = Number(besinDegerleri.carbohydrates_100g);

    sonucKutusu.replaceChildren();
    if (besinDegerleri.carbohydrates_100g === undefined || Number.isNaN(yuzGramdaki)) {
      sonucKutusu.append(ogeOlustur('p', '', 'Bu ürün için karbonhidrat bilgisi girilmemiş. Paketteki etikete bak.'));
    } else {
      const ek = [];
      if (besinDegerleri.sugars_100g !== undefined) ek.push(`şeker ${besinDegerleri.sugars_100g} g`);
      if (besinDegerleri.fiber_100g !== undefined) ek.push(`lif ${besinDegerleri.fiber_100g} g`);
      sonucKutusu.append(ogeOlustur('p', '', `100 g'da ${yuzGramdaki} g karbonhidrat${ek.length ? ` (${ek.join(', ')})` : ''}`));

      const alanId = `gram-${kod}`;
      const etiket = ogeOlustur('label', '', 'Yediğin miktar (g): ');
      etiket.htmlFor = alanId;
      const gramAlani = document.createElement('input');
      gramAlani.type = 'number';
      gramAlani.id = alanId;
      gramAlani.min = '1';
      gramAlani.max = '2000';
      gramAlani.value = String(Number(sonuc.product.serving_quantity) || 100);

      const hesap = ogeOlustur('p', '');
      hesap.setAttribute('aria-live', 'polite');
      const hesabiGuncelle = () => {
        const gram = Number(gramAlani.value);
        hesap.textContent = gram > 0 ? `≈ ${karbonhidratHesapla(yuzGramdaki, gram)} g karbonhidrat` : 'Geçerli bir gram değeri gir.';
      };
      gramAlani.addEventListener('input', hesabiGuncelle);
      hesabiGuncelle();

      sonucKutusu.append(etiket, gramAlani, hesap);
    }
    sonucKutusu.classList.remove('gizli');
    dugme.remove();
  } catch (hata) {
    console.error('Ürün detayı alınamadı:', hata);
    dugme.disabled = false;
    dugme.textContent = '↻ Tekrar dene';
    bildirimGoster(hataMesajiOlustur(hata), 'hata');
  }
}

urunAramaFormu.addEventListener('submit', (olay) => {
  olay.preventDefault();
  if (!formuDogrula(urunAramaFormu)) return;
  urunAra(urunArama.value.trim());
});

canliDogrulamaBagla(urunAramaFormu);

urunSonuclari.addEventListener('click', (olay) => {
  const dugme = olay.target.closest('button[data-kod]');
  if (dugme) karbonhidratGoster(dugme);
});

/* ==========================================================================
   3. Günlük hayat rehberi
   ========================================================================== */
function rehberCipleriniOlustur() {
  const kategoriler = { tumu: 'Tümü', ...veri.rehberKategorileri, favori: '★ Favorilerim' };
  rehberCipleri.replaceChildren();

  Object.entries(kategoriler).forEach(([anahtar, ad]) => {
    const cip = ogeOlustur('button', 'cip', ad);
    cip.type = 'button';
    cip.dataset.kategori = anahtar;
    cip.classList.toggle('aktif', anahtar === aktifKategori);
    cip.setAttribute('aria-pressed', String(anahtar === aktifKategori));
    rehberCipleri.append(cip);
  });
}

function rehberKartiOlustur(madde) {
  const kart = ogeOlustur('article', 'kart rehber-kart');

  const ust = ogeOlustur('div', 'rehber-ust');
  const emoji = ogeOlustur('span', 'rehber-emoji', madde.emoji);
  emoji.setAttribute('aria-hidden', 'true');

  const favoriMi = favoriRehberler.includes(madde.id);
  const favoriDugme = ogeOlustur('button', 'favori-dugme', favoriMi ? '★' : '☆');
  favoriDugme.type = 'button';
  favoriDugme.dataset.rehberId = madde.id;
  favoriDugme.classList.toggle('favori', favoriMi);
  favoriDugme.setAttribute('aria-pressed', String(favoriMi));
  favoriDugme.setAttribute('aria-label', `"${madde.baslik}" yazısını favorilere ekle`);
  ust.append(emoji, favoriDugme);

  const detay = document.createElement('details');
  detay.append(ogeOlustur('summary', '', `İpuçları (${madde.ipuclari.length})`));
  detay.append(ogeOlustur('ul'));
  madde.ipuclari.forEach((ipucu) => detay.lastElementChild.append(ogeOlustur('li', '', ipucu)));

  kart.append(
    ust,
    ogeOlustur('h3', '', madde.baslik),
    ogeOlustur('span', 'etiket', veri.rehberKategorileri[madde.kategori] || madde.kategori),
    ogeOlustur('p', '', madde.ozet),
    detay
  );
  return kart;
}

function rehberiGuncelle() {
  const arananMetin = rehberArama.value.trim().toLocaleLowerCase('tr');

  const sonuclar = veri.rehber.filter((madde) => {
    const kategoriUygun =
      aktifKategori === 'tumu' || (aktifKategori === 'favori' ? favoriRehberler.includes(madde.id) : madde.kategori === aktifKategori);
    const metin = `${madde.baslik} ${madde.ozet} ${madde.ipuclari.join(' ')}`.toLocaleLowerCase('tr');
    return kategoriUygun && (arananMetin === '' || metin.includes(arananMetin));
  });

  rehberListesi.replaceChildren();
  if (sonuclar.length === 0) {
    const mesaj =
      aktifKategori === 'favori' && favoriRehberler.length === 0
        ? 'Henüz favorin yok. Kartlardaki ☆ simgesiyle ekleyebilirsin.'
        : 'Aramana uygun içerik bulunamadı.';
    rehberListesi.append(ogeOlustur('p', 'bos-mesaj', mesaj));
  } else {
    sonuclar.forEach((madde) => rehberListesi.append(rehberKartiOlustur(madde)));
  }
  rehberSayisi.textContent = `${sonuclar.length} içerik listeleniyor`;
}

rehberArama.addEventListener('input', () => {
  if (veri) rehberiGuncelle();
});

rehberCipleri.addEventListener('click', (olay) => {
  const cip = olay.target.closest('.cip');
  if (!cip) return;
  aktifKategori = cip.dataset.kategori;
  rehberCipleri.querySelectorAll('.cip').forEach((digerCip) => {
    const seciliMi = digerCip === cip;
    digerCip.classList.toggle('aktif', seciliMi);
    digerCip.setAttribute('aria-pressed', String(seciliMi));
  });
  rehberiGuncelle();
});

rehberListesi.addEventListener('click', (olay) => {
  const dugme = olay.target.closest('.favori-dugme');
  if (!dugme) return;

  const rehberId = dugme.dataset.rehberId;
  favoriRehberler = favoriRehberler.includes(rehberId)
    ? favoriRehberler.filter((id) => id !== rehberId)
    : [...favoriRehberler, rehberId];
  depoyaYaz(DEPO.favoriRehber, favoriRehberler);

  const favoriMi = favoriRehberler.includes(rehberId);
  dugme.classList.toggle('favori', favoriMi);
  dugme.setAttribute('aria-pressed', String(favoriMi));
  dugme.textContent = favoriMi ? '★' : '☆';
  if (aktifKategori === 'favori') rehberiGuncelle();
});

/* ==========================================================================
   Başlangıç: data.json yüklenir
   ========================================================================== */
async function icerikleriYukle() {
  durumGoster(oneriDurum, 'yukleniyor', 'Öneriler yükleniyor…');
  durumGoster(rehberDurum, 'yukleniyor', 'Rehber yükleniyor…');

  try {
    veri = await veriDosyasiniGetir();
    durumuTemizle(oneriDurum);
    durumuTemizle(rehberDurum);
    oneriyiGoster();
    rehberCipleriniOlustur();
    rehberiGuncelle();
  } catch (hata) {
    console.error('data.json okunamadı:', hata);
    durumGoster(oneriDurum, 'hata', hataMesajiOlustur(hata), icerikleriYukle);
    durumGoster(rehberDurum, 'hata', hataMesajiOlustur(hata), icerikleriYukle);
  }
}

aktifDurum = baslangicDurumunuBelirle();
icerikleriYukle();
