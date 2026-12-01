'use strict';
/* ==========================================================================
   panel.js - Ana sayfa (Panel)
   - Güncel glikoz, trend oku, hızlı ölçüm formu
   - Son 24 saat grafiği, 7 günlük hedefte kalma oranı
   - Rezervuar, değişim geri sayımları, stok uyarıları
   - Open-Meteo API'sinden hava durumu (fetch + async/await) ve insülin saklama önerisi
   ========================================================================== */

const ayarlar = ayarlariGetir();

const selamlama = document.getElementById('selamlama');
const glikozKart = document.getElementById('glikozKart');
const sonGlikoz = document.getElementById('sonGlikoz');
const trendOku = document.getElementById('trendOku');
const durumRozeti = document.getElementById('durumRozeti');
const sonOlcumZamani = document.getElementById('sonOlcumZamani');
const trendAciklama = document.getElementById('trendAciklama');
const hizliOlcumFormu = document.getElementById('hizliOlcumFormu');
const hizliDeger = document.getElementById('hizliDeger');
const hizliEtiket = document.getElementById('hizliEtiket');

const panelGrafik = document.getElementById('panelGrafik');
const hedefAraligiMetni = document.getElementById('hedefAraligiMetni');

const hedefYuzdesi = document.getElementById('hedefYuzdesi');
const aralikCubugu = document.getElementById('aralikCubugu');
const aralikParcalari = {
  dusuk: document.getElementById('aralikDusuk'),
  hedef: document.getElementById('aralikHedef'),
  yuksek: document.getElementById('aralikYuksek')
};
const lejantDegerleri = {
  dusuk: document.getElementById('lejantDusuk'),
  hedef: document.getElementById('lejantHedef'),
  yuksek: document.getElementById('lejantYuksek')
};
const aralikOlcumSayisi = document.getElementById('aralikOlcumSayisi');

const rezervuarKalan = document.getElementById('rezervuarKalan');
const rezervuarDolum = document.getElementById('rezervuarDolum');
const rezervuarBitis = document.getElementById('rezervuarBitis');
const degisimListesi = document.getElementById('degisimListesi');
const stokUyarilari = document.getElementById('stokUyarilari');

const havaSehir = document.getElementById('havaSehir');
const havaDurum = document.getElementById('havaDurum');
const havaIcerik = document.getElementById('havaIcerik');
const havaDerece = document.getElementById('havaDerece');
const havaDetay = document.getElementById('havaDetay');
const havaOnerisi = document.getElementById('havaOnerisi');

const neYapmaliKart = document.getElementById('neYapmaliKart');
const neYapmaliMetin = document.getElementById('neYapmaliMetin');
const neYapmaliBaglanti = document.getElementById('neYapmaliBaglanti');

const DURUM_SINIFLARI = Object.keys(DURUM_ETIKETLERI).map((durum) => `durum-${durum}`);

const KISA_ONERILER = {
  'cok-dusuk': 'Değerin çok düşük! Hemen 15–20 g hızlı karbonhidrat al ve yanındakilere haber ver.',
  dusuk: '15-15 kuralını uygula: 15 g hızlı karbonhidrat al, 15 dakika sonra tekrar ölç.',
  hedef: 'Harika, hedef aralıktasın. Dengeli bir ara öğün için önerilere göz atabilirsin.',
  yuksek: 'Su iç, son öğünün pompaya girildiğini ve setin/hortumun sağlam olduğunu kontrol et.',
  'cok-yuksek': 'Keton ölç. Açıklanamayan yükseklikte set tıkanmış olabilir; doktorunun yüksek şeker planını uygula.'
};

/* ---------- Selamlama ---------- */
function selamlamayiGuncelle() {
  const acilKart = depodanOku(DEPO.acilKart, null);
  const saat = new Date().getHours();
  const zamanSelami = saat < 6 ? 'İyi geceler' : saat < 12 ? 'Günaydın' : saat < 18 ? 'İyi günler' : 'İyi akşamlar';
  const ad = acilKart && acilKart.adSoyad ? ` ${acilKart.adSoyad.split(' ')[0]}` : '';
  selamlama.textContent = `${zamanSelami}${ad} 👋`;
}

/* ---------- Güncel glikoz ---------- */
function glikozKartiniGuncelle() {
  const olcumler = listeGetir(DEPO.olcumler);
  const son = sonKayitGetir(DEPO.olcumler);

  glikozKart.classList.remove(...DURUM_SINIFLARI);
  neYapmaliKart.classList.remove(...DURUM_SINIFLARI);

  if (!son) {
    sonGlikoz.textContent = '–';
    trendOku.textContent = '';
    durumRozeti.textContent = 'Henüz ölçüm yok';
    sonOlcumZamani.textContent = '';
    trendAciklama.textContent = 'İlk ölçümünü aşağıdan ekleyebilirsin.';
    return;
  }

  const durum = glikozDurumu(son.deger, ayarlar);
  const trend = trendHesapla(olcumler);

  glikozKart.classList.add(`durum-${durum}`);
  sonGlikoz.textContent = String(son.deger);
  trendOku.textContent = trend.ok;
  durumRozeti.textContent = DURUM_ETIKETLERI[durum];
  sonOlcumZamani.textContent = `${goreceliZaman(son.zaman)} · ${OLCUM_ETIKETLERI[son.etiket] || ''}`;
  trendAciklama.textContent = `Trend: ${trend.aciklama}`;

  // Kritik değerlerde dikkat çekmesi için yanıp sönme efekti
  sonGlikoz.classList.toggle('yanip-sonen', durum === 'cok-dusuk' || durum === 'cok-yuksek');

  neYapmaliKart.classList.add(`durum-${durum}`);
  neYapmaliMetin.textContent = KISA_ONERILER[durum];
  neYapmaliBaglanti.href = `yasam.html?durum=${durum}`;
}

/* ---------- Grafik ve hedefte kalma ---------- */
function grafigiGuncelle() {
  hedefAraligiMetni.textContent = `Hedef: ${ayarlar.hedefAlt}–${ayarlar.hedefUst} mg/dL`;
  glikozGrafigiCiz(panelGrafik, listeGetir(DEPO.olcumler), Date.now() - 24 * SAAT_MS, Date.now(), ayarlar);
}

function aralikKartiniGuncelle() {
  const dagilim = aralikDagilimi(sonSureninOlcumleri(24 * 7), ayarlar);

  ['dusuk', 'hedef', 'yuksek'].forEach((parca) => {
    aralikParcalari[parca].style.width = `${dagilim[parca]}%`;
    lejantDegerleri[parca].textContent = `%${dagilim[parca]}`;
  });

  hedefYuzdesi.textContent = `%${dagilim.hedef}`;
  aralikCubugu.setAttribute('aria-label', `Düşük %${dagilim.dusuk}, hedefte %${dagilim.hedef}, yüksek %${dagilim.yuksek}`);
  aralikOlcumSayisi.textContent = dagilim.sayi
    ? `Son 7 gündeki ${dagilim.sayi} ölçüme göre. Uluslararası öneri: zamanın %70'inden fazlası hedefte.`
    : 'Son 7 günde ölçüm yok.';
}

/* ---------- Rezervuar ---------- */
function rezervuariGuncelle() {
  const tahmin = rezervuarTahmini(ayarlar);
  if (!tahmin) {
    rezervuarKalan.textContent = '–';
    rezervuarDolum.style.width = '0%';
    rezervuarBitis.textContent = 'Henüz rezervuar kaydı yok. Pompa sayfasından ekleyebilirsin.';
    return;
  }

  rezervuarKalan.textContent = `≈ ${tahmin.kalan} ü`;
  rezervuarDolum.style.width = `${tahmin.yuzde}%`;
  rezervuarDolum.classList.toggle('az', tahmin.yuzde < 30 && tahmin.yuzde >= 15);
  rezervuarDolum.classList.toggle('kritik', tahmin.yuzde < 15);
  rezervuarBitis.textContent = `Tahmini bitiş: ${tarihSaatFormatla(tahmin.bitis)} (${sureMetni(tahmin.bitis - Date.now())} sonra)`;
}

/* ---------- Değişim geri sayımları ---------- */
function degisimSatiriOlustur(baslik, degisim) {
  const satir = ogeOlustur('div', 'degisim-satiri');
  const ust = ogeOlustur('p');
  ust.append(ogeOlustur('strong', '', baslik));
  satir.append(ust);

  if (!degisim) {
    satir.append(ogeOlustur('p', 'soluk', 'Kayıt yok. Takvim sayfasından ilk değişimi kaydet.'));
    return satir;
  }

  const metin =
    degisim.kalanMs > 0
      ? `${sureMetni(degisim.kalanMs)} kaldı · ${tarihSaatFormatla(degisim.sonraki)}`
      : `⚠️ Değişim zamanı geçti (${tarihSaatFormatla(degisim.sonraki)})`;
  satir.append(ogeOlustur('p', 'soluk', metin));

  const ilerleme = ogeOlustur('div', 'ilerleme');
  const dolum = ogeOlustur('div', 'ilerleme-dolum');
  dolum.style.width = `${degisim.yuzde}%`;
  dolum.classList.toggle('az', degisim.kalanMs > 0 && degisim.kalanMs < 12 * SAAT_MS);
  dolum.classList.toggle('kritik', degisim.kalanMs <= 0);
  ilerleme.append(dolum);
  satir.append(ilerleme);
  return satir;
}

function degisimleriGuncelle() {
  degisimListesi.replaceChildren(
    degisimSatiriOlustur('🩹 İnfüzyon seti', sonrakiDegisim('set', ayarlar)),
    degisimSatiriOlustur('📡 Guardian sensör', sonrakiDegisim('sensor', ayarlar))
  );
}

/* ---------- Stok uyarıları ---------- */
function stokUyarilariniGuncelle() {
  const stok = stokGetir();
  stokUyarilari.replaceChildren();

  if (depodanOku(DEPO.stok, null) === null) {
    stokUyarilari.append(ogeOlustur('li', '', 'Stok bilgisi henüz girilmedi. Takvim sayfasından malzeme sayılarını ekleyebilirsin.'));
    return;
  }

  STOK_KALEMLERI.forEach((kalem) => {
    const { gunYeter, seviye } = stokDurumu(kalem, stok[kalem.id], ayarlar);
    if (seviye === 'iyi') return;

    const ek = gunYeter !== null ? ` (≈ ${gunYeter} gün yeter)` : '';
    const madde = ogeOlustur('li', seviye === 'kritik' ? 'kritik' : '', `${kalem.emoji} ${kalem.ad}: ${stok[kalem.id]} adet${ek}`);
    stokUyarilari.append(madde);
  });

  if (stokUyarilari.children.length === 0) {
    stokUyarilari.append(ogeOlustur('li', 'tamam', '✅ Tüm malzemeler en az 2 hafta yetecek düzeyde.'));
  }
}

/* ---------- Hava durumu (Open-Meteo API) ---------- */
function havaOnerisiOlustur(anlik, enYuksek, uvIndeksi) {
  if (enYuksek >= 30) {
    return '🔥 Sıcak bir gün: yüksek sıcaklık insülinin etkisini azaltabilir. Pompayı ve yedek insülini doğrudan güneşten koru, yedekleri soğutucu çantada taşı. Sıcakta insülin daha hızlı emilebileceği için düşük şekere de dikkat et.';
  }
  if (anlik <= 2) {
    return '❄️ Soğuk hava: donmuş insülin kullanılamaz. Pompayı ve insülin kalemlerini kıyafetinin altında, vücuduna yakın taşı.';
  }
  if (uvIndeksi >= 6) {
    return '☀️ UV yüksek: pompayı ve sensörü doğrudan güneşe maruz bırakma, gölgede kalmaya çalış.';
  }
  return '🌤️ Hava ılıman; insülin saklama açısından özel bir risk görünmüyor. Yedek insülini yine de güneşten ve ısıdan uzak tut.';
}

async function havaDurumunuYukle() {
  const sehir = SEHIRLER[ayarlar.sehir] || SEHIRLER.istanbul;
  havaSehir.textContent = sehir.ad;
  havaIcerik.classList.add('gizli');
  durumGoster(havaDurum, 'yukleniyor', 'Hava durumu alınıyor…');

  const parametreler = new URLSearchParams({
    latitude: sehir.enlem,
    longitude: sehir.boylam,
    current: 'temperature_2m,relative_humidity_2m',
    daily: 'temperature_2m_max,uv_index_max',
    timezone: 'auto',
    forecast_days: '1'
  });

  try {
    const yanit = await fetch(`https://api.open-meteo.com/v1/forecast?${parametreler}`);
    if (!yanit.ok) throw new Error(`Hava durumu servisi yanıt vermedi (${yanit.status}).`);
    const veri = await yanit.json();

    const anlik = Math.round(veri.current.temperature_2m);
    const enYuksek = Math.round(veri.daily.temperature_2m_max[0]);
    const uvIndeksi = veri.daily.uv_index_max[0];

    havaDerece.textContent = `${anlik}°C`;
    havaDetay.textContent = `Bugün en yüksek ${enYuksek}°C · Nem %${veri.current.relative_humidity_2m} · UV ${uvIndeksi}`;
    havaOnerisi.textContent = havaOnerisiOlustur(anlik, enYuksek, uvIndeksi);

    durumuTemizle(havaDurum);
    havaIcerik.classList.remove('gizli');
  } catch (hata) {
    console.error('Hava durumu alınamadı:', hata);
    durumGoster(havaDurum, 'hata', hataMesajiOlustur(hata), havaDurumunuYukle);
  }
}

/* ---------- Hızlı ölçüm formu ---------- */
hizliOlcumFormu.addEventListener('submit', (olay) => {
  olay.preventDefault();
  if (!formuDogrula(hizliOlcumFormu)) return;

  const deger = Number(hizliDeger.value);
  kayitEkle(DEPO.olcumler, { deger, zaman: new Date().toISOString(), etiket: hizliEtiket.value, not: '' });

  hizliOlcumFormu.reset();
  const durum = glikozDurumu(deger, ayarlar);
  bildirimGoster(`${deger} mg/dL kaydedildi (${DURUM_ETIKETLERI[durum]}).`, durum === 'hedef' ? 'basarili' : 'hata');
  paneliGuncelle();
});

canliDogrulamaBagla(hizliOlcumFormu);

/* ---------- Başlangıç ---------- */
function paneliGuncelle() {
  selamlamayiGuncelle();
  glikozKartiniGuncelle();
  grafigiGuncelle();
  aralikKartiniGuncelle();
  rezervuariGuncelle();
  degisimleriGuncelle();
  stokUyarilariniGuncelle();
}

secenekleriDoldur(hizliEtiket, OLCUM_ETIKETLERI, 'Seçiniz…');
paneliGuncelle();
havaDurumunuYukle();

// Geri sayımlar ve "x dk önce" metinleri her dakika yenilenir
setInterval(paneliGuncelle, 60 * 1000);
