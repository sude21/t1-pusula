'use strict';
/* ==========================================================================
   ortak.js - Tüm sayfalarda ortak kullanılan kodlar
   1. Sabitler (depolama anahtarları, varsayılan ayarlar, bölgeler, sorun türleri)
   2. localStorage yardımcıları
   3. Hesaplamalar (glikoz durumu, trend, hedefte kalma, rezervuar, değişim zamanları, stok)
   4. Biçimlendirme (tarih, süre)
   5. Arayüz yardımcıları (durum kutusu, bildirim, grafik, form doğrulama, dosya indirme)
   6. Karanlık mod, mobil menü, aktif sayfa
   ========================================================================== */

/* ---------- 1. Sabitler ---------- */
const DEPO = {
  tema: 't1pusula.tema',
  ayarlar: 't1pusula.ayarlar',
  olcumler: 't1pusula.olcumler',
  rezervuar: 't1pusula.rezervuar',
  setler: 't1pusula.setler',
  sensorler: 't1pusula.sensorler',
  sorunlar: 't1pusula.sorunlar',
  stok: 't1pusula.stok',
  acilKart: 't1pusula.acilKart',
  favoriRehber: 't1pusula.favoriRehber'
};

const SAAT_MS = 60 * 60 * 1000;
const GUN_MS = 24 * SAAT_MS;
const BOLGE_DINLENME_GUNU = 7; // Aynı bölgenin tekrar kullanılmadan önce dinlenmesi önerilen süre

const VARSAYILAN_AYARLAR = {
  hedefAlt: 70,
  hedefUst: 180,
  setSuresiGun: 3,
  sensorSuresiGun: 7,
  rezervuarKapasite: 300,
  gunlukInsulin: 40,
  sehir: 'istanbul'
};

const SEHIRLER = {
  adana: { ad: 'Adana', enlem: 37.0, boylam: 35.32 },
  ankara: { ad: 'Ankara', enlem: 39.93, boylam: 32.86 },
  antalya: { ad: 'Antalya', enlem: 36.9, boylam: 30.7 },
  bursa: { ad: 'Bursa', enlem: 40.19, boylam: 29.06 },
  diyarbakir: { ad: 'Diyarbakır', enlem: 37.91, boylam: 40.24 },
  erzurum: { ad: 'Erzurum', enlem: 39.9, boylam: 41.27 },
  eskisehir: { ad: 'Eskişehir', enlem: 39.78, boylam: 30.52 },
  gaziantep: { ad: 'Gaziantep', enlem: 37.07, boylam: 37.38 },
  istanbul: { ad: 'İstanbul', enlem: 41.01, boylam: 28.97 },
  izmir: { ad: 'İzmir', enlem: 38.42, boylam: 27.14 },
  kayseri: { ad: 'Kayseri', enlem: 38.73, boylam: 35.49 },
  konya: { ad: 'Konya', enlem: 37.87, boylam: 32.48 },
  samsun: { ad: 'Samsun', enlem: 41.29, boylam: 36.33 },
  trabzon: { ad: 'Trabzon', enlem: 41.0, boylam: 39.72 }
};

/* Set / sensör takılabilecek vücut bölgeleri. "sol/sağ" kişinin kendi soludur. */
const BOLGELER = {
  'karin-sol-ust': { ad: 'Karın – sol üst', sensorUygun: true },
  'karin-sag-ust': { ad: 'Karın – sağ üst', sensorUygun: true },
  'karin-sol-alt': { ad: 'Karın – sol alt', sensorUygun: true },
  'karin-sag-alt': { ad: 'Karın – sağ alt', sensorUygun: true },
  'uyluk-sol': { ad: 'Uyluk – sol', sensorUygun: false },
  'uyluk-sag': { ad: 'Uyluk – sağ', sensorUygun: false },
  'kol-sol': { ad: 'Kol arkası – sol', sensorUygun: true },
  'kol-sag': { ad: 'Kol arkası – sağ', sensorUygun: true },
  'bel-sol': { ad: 'Bel yanı – sol', sensorUygun: false },
  'bel-sag': { ad: 'Bel yanı – sağ', sensorUygun: false },
  'kalca-sol': { ad: 'Kalça üstü – sol', sensorUygun: false },
  'kalca-sag': { ad: 'Kalça üstü – sağ', sensorUygun: false }
};

const SORUN_TURLERI = {
  tikanma: 'Tıkanma (oklüzyon alarmı)',
  kivrilma: 'Kanül kıvrılması',
  sizinti: 'Sızıntı / ıslaklık',
  kizariklik: 'Kızarıklık / tahriş',
  agri: 'Ağrı / yanma',
  hava: 'Hortumda hava kabarcığı',
  kopma: 'Set yerinden çıktı',
  aciklanamayan: 'Açıklanamayan yüksek şeker'
};

const SORUN_SIDDETLERI = { hafif: 'Hafif', orta: 'Orta', ciddi: 'Ciddi' };

const OLCUM_ETIKETLERI = {
  aclik: 'Açlık',
  'yemek-once': 'Yemek öncesi',
  'yemek-sonra': 'Yemek sonrası',
  spor: 'Spor',
  uyku: 'Gece / uyku',
  diger: 'Diğer'
};

const DURUM_ETIKETLERI = {
  'cok-dusuk': 'Çok düşük',
  dusuk: 'Düşük',
  hedef: 'Hedef aralıkta',
  yuksek: 'Yüksek',
  'cok-yuksek': 'Çok yüksek'
};

const VARSAYILAN_STOK = { set: 0, rezervuar: 0, sensor: 0, insulin: 0, glikozTableti: 0 };

const STOK_KALEMLERI = [
  { id: 'set', ad: 'İnfüzyon seti', emoji: '🩹', gunlukKullanim: (a) => 1 / a.setSuresiGun },
  { id: 'rezervuar', ad: 'Rezervuar', emoji: '💧', gunlukKullanim: (a) => 1 / a.setSuresiGun },
  { id: 'sensor', ad: 'Guardian sensör', emoji: '📡', gunlukKullanim: (a) => 1 / a.sensorSuresiGun },
  { id: 'insulin', ad: 'İnsülin flakonu (1000 ü)', emoji: '💉', gunlukKullanim: (a) => a.gunlukInsulin / 1000 },
  { id: 'glikozTableti', ad: 'Glikoz tableti', emoji: '🍬', gunlukKullanim: null, azEsik: 10 }
];

/* ---------- 2. localStorage yardımcıları ---------- */
function depodanOku(anahtar, varsayilanDeger) {
  try {
    const hamVeri = localStorage.getItem(anahtar);
    return hamVeri === null ? varsayilanDeger : JSON.parse(hamVeri);
  } catch (hata) {
    console.warn('localStorage okunamadı:', hata);
    return varsayilanDeger;
  }
}

function depoyaYaz(anahtar, deger) {
  try {
    localStorage.setItem(anahtar, JSON.stringify(deger));
  } catch (hata) {
    console.warn('localStorage yazılamadı:', hata);
  }
}

function listeGetir(anahtar) {
  const liste = depodanOku(anahtar, []);
  return Array.isArray(liste) ? liste : [];
}

function kayitEkle(anahtar, kayit) {
  const liste = listeGetir(anahtar);
  liste.push({ id: kimlikUret(), ...kayit });
  depoyaYaz(anahtar, liste);
}

function kayitSil(anahtar, kimlik) {
  depoyaYaz(anahtar, listeGetir(anahtar).filter((kayit) => kayit.id !== kimlik));
}

function kimlikUret() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function ayarlariGetir() {
  return { ...VARSAYILAN_AYARLAR, ...depodanOku(DEPO.ayarlar, {}) };
}

function stokGetir() {
  return { ...VARSAYILAN_STOK, ...depodanOku(DEPO.stok, {}) };
}

function stokGuncelle(kalemId, fark) {
  const stok = stokGetir();
  stok[kalemId] = Math.max(0, (stok[kalemId] || 0) + fark);
  depoyaYaz(DEPO.stok, stok);
  return stok;
}

function zamanaGoreSirala(liste) {
  return [...liste].sort((a, b) => new Date(a.zaman) - new Date(b.zaman));
}

function sonKayitGetir(anahtar) {
  const sirali = zamanaGoreSirala(listeGetir(anahtar));
  return sirali[sirali.length - 1] || null;
}

/* ---------- 3. Hesaplamalar ---------- */

/** Glikoz değerini durum sınıfına çevirir. */
function glikozDurumu(deger, ayarlar = ayarlariGetir()) {
  if (deger < 54) return 'cok-dusuk';
  if (deger < ayarlar.hedefAlt) return 'dusuk';
  if (deger <= ayarlar.hedefUst) return 'hedef';
  if (deger <= 250) return 'yuksek';
  return 'cok-yuksek';
}

/** Son iki ölçümden değişim hızını (mg/dL/dk) ve trend okunu hesaplar. */
function trendHesapla(olcumler) {
  const sirali = zamanaGoreSirala(olcumler);
  if (sirali.length < 2) return { ok: '–', aciklama: 'Trend için en az iki ölçüm gerekir' };

  const son = sirali[sirali.length - 1];
  const onceki = sirali[sirali.length - 2];
  const dakika = (new Date(son.zaman) - new Date(onceki.zaman)) / 60000;
  if (dakika <= 0 || dakika > 60) return { ok: '–', aciklama: 'Son iki ölçüm arasında 1 saatten fazla var' };

  const hiz = (son.deger - onceki.deger) / dakika;
  if (hiz >= 2) return { ok: '↑', aciklama: 'Hızla yükseliyor' };
  if (hiz >= 1) return { ok: '↗', aciklama: 'Yükseliyor' };
  if (hiz > -1) return { ok: '→', aciklama: 'Sabit' };
  if (hiz > -2) return { ok: '↘', aciklama: 'Düşüyor' };
  return { ok: '↓', aciklama: 'Hızla düşüyor' };
}

/** Ölçümlerin hedefin altında / içinde / üstünde kalma yüzdeleri. */
function aralikDagilimi(olcumler, ayarlar = ayarlariGetir()) {
  const sayi = olcumler.length;
  if (sayi === 0) return { sayi: 0, dusuk: 0, hedef: 0, yuksek: 0 };

  const dusuk = olcumler.filter((o) => o.deger < ayarlar.hedefAlt).length;
  const yuksek = olcumler.filter((o) => o.deger > ayarlar.hedefUst).length;
  const yuzde = (adet) => Math.round((adet / sayi) * 100);

  return { sayi, dusuk: yuzde(dusuk), yuksek: yuzde(yuksek), hedef: 100 - yuzde(dusuk) - yuzde(yuksek) };
}

function ortalamaHesapla(sayilar) {
  if (sayilar.length === 0) return 0;
  return sayilar.reduce((toplam, sayi) => toplam + sayi, 0) / sayilar.length;
}

function sonSureninOlcumleri(saat) {
  const baslangic = Date.now() - saat * SAAT_MS;
  return listeGetir(DEPO.olcumler).filter((o) => new Date(o.zaman).getTime() >= baslangic);
}

/** Son rezervuar kaydından, günlük ortalama insülin kullanımına göre kalan miktarı tahmin eder. */
function rezervuarTahmini(ayarlar = ayarlariGetir()) {
  const kayit = sonKayitGetir(DEPO.rezervuar);
  if (!kayit) return null;

  const gecenGun = (Date.now() - new Date(kayit.zaman)) / GUN_MS;
  const kalan = Math.max(0, kayit.miktar - ayarlar.gunlukInsulin * gecenGun);
  return {
    kayit,
    kalan: Math.round(kalan),
    yuzde: Math.min(100, (kalan / ayarlar.rezervuarKapasite) * 100),
    bitis: new Date(Date.now() + (kalan / ayarlar.gunlukInsulin) * GUN_MS)
  };
}

/** Set veya sensör için sonraki değişim zamanını hesaplar. tur: 'set' | 'sensor' */
function sonrakiDegisim(tur, ayarlar = ayarlariGetir()) {
  const son = sonKayitGetir(tur === 'set' ? DEPO.setler : DEPO.sensorler);
  if (!son) return null;

  const sureMs = (tur === 'set' ? ayarlar.setSuresiGun : ayarlar.sensorSuresiGun) * GUN_MS;
  const takilma = new Date(son.zaman).getTime();
  const sonraki = new Date(takilma + sureMs);
  return {
    son,
    sonraki,
    kalanMs: sonraki.getTime() - Date.now(),
    yuzde: Math.min(100, Math.max(0, ((Date.now() - takilma) / sureMs) * 100))
  };
}

/** Set veya sensör değişimini kaydeder ve stoktan düşer. */
function degisimKaydet(tur, bolge, zaman = new Date().toISOString(), rezervuarDolumu = 0) {
  if (tur === 'set') {
    kayitEkle(DEPO.setler, { zaman, bolge });
    stokGuncelle('set', -1);
    stokGuncelle('rezervuar', -1);
    if (rezervuarDolumu > 0) kayitEkle(DEPO.rezervuar, { zaman, miktar: rezervuarDolumu, tur: 'dolum' });
  } else {
    kayitEkle(DEPO.sensorler, { zaman, bolge });
    stokGuncelle('sensor', -1);
  }
}

/** Stok kaleminin kaç gün yeteceğini ve seviyesini döndürür. */
function stokDurumu(kalem, adet, ayarlar = ayarlariGetir()) {
  if (kalem.gunlukKullanim) {
    const gunYeter = Math.floor(adet / kalem.gunlukKullanim(ayarlar));
    const seviye = gunYeter < 7 ? 'kritik' : gunYeter < 14 ? 'az' : 'iyi';
    return { gunYeter, seviye };
  }
  const seviye = adet < 5 ? 'kritik' : adet < kalem.azEsik ? 'az' : 'iyi';
  return { gunYeter: null, seviye };
}

/* ---------- 4. Biçimlendirme ---------- */
function tarihSaatFormatla(tarih) {
  return new Date(tarih).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function tarihFormatla(tarih) {
  return new Date(tarih).toLocaleDateString('tr-TR', { weekday: 'short', day: '2-digit', month: 'short' });
}

function goreceliZaman(tarih) {
  const dakika = Math.round((Date.now() - new Date(tarih)) / 60000);
  if (dakika < 1) return 'az önce';
  if (dakika < 60) return `${dakika} dk önce`;
  if (dakika < 24 * 60) return `${Math.floor(dakika / 60)} sa önce`;
  return `${Math.floor(dakika / (24 * 60))} gün önce`;
}

function sureMetni(milisaniye) {
  if (milisaniye <= 0) return 'süresi geçti';
  const gun = Math.floor(milisaniye / GUN_MS);
  const saat = Math.floor((milisaniye % GUN_MS) / SAAT_MS);
  if (gun > 0) return `${gun} gün ${saat} saat`;
  if (saat > 0) return `${saat} saat`;
  return `${Math.max(1, Math.round(milisaniye / 60000))} dakika`;
}

/** <input type="datetime-local"> için yerel saatle "YYYY-AA-GGTSS:DD" değeri üretir. */
function yerelTarihSaatDegeri(tarih = new Date()) {
  const yerel = new Date(tarih.getTime() - tarih.getTimezoneOffset() * 60000);
  return yerel.toISOString().slice(0, 16);
}

/* ---------- 5. Arayüz yardımcıları ---------- */

/** Bir kutunun içine "yükleniyor" veya "hata" durumunu çizer. */
function durumGoster(kutu, tur, mesaj, tekrarDeneFonksiyonu) {
  kutu.replaceChildren();
  kutu.classList.remove('gizli');

  const sarmal = document.createElement('div');
  sarmal.className = tur === 'hata' ? 'durum hata-kutusu' : 'durum';
  sarmal.setAttribute('role', tur === 'hata' ? 'alert' : 'status');

  if (tur === 'yukleniyor') {
    const ikon = document.createElement('div');
    ikon.className = 'yukleniyor-ikon';
    ikon.setAttribute('aria-hidden', 'true');
    sarmal.append(ikon);
  }

  const metin = document.createElement('p');
  metin.textContent = mesaj;
  sarmal.append(metin);

  if (tur === 'hata' && typeof tekrarDeneFonksiyonu === 'function') {
    const dugme = document.createElement('button');
    dugme.type = 'button';
    dugme.className = 'btn btn-kucuk';
    dugme.textContent = '↻ Tekrar dene';
    dugme.addEventListener('click', tekrarDeneFonksiyonu);
    sarmal.append(dugme);
  }

  kutu.append(sarmal);
}

function durumuTemizle(kutu) {
  kutu.replaceChildren();
  kutu.classList.add('gizli');
}

function hataMesajiOlustur(hata) {
  if (hata instanceof TypeError) return 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.';
  return hata.message || 'Beklenmeyen bir hata oluştu.';
}

/** Ekranın altında kısa süreli bildirim gösterir. */
function bildirimGoster(mesaj, tur = 'basarili') {
  const bildirim = document.createElement('div');
  bildirim.className = `bildirim bildirim-${tur}`;
  bildirim.setAttribute('role', 'status');
  bildirim.textContent = mesaj;
  document.body.append(bildirim);

  requestAnimationFrame(() => bildirim.classList.add('gorunur'));
  setTimeout(() => {
    bildirim.classList.remove('gorunur');
    setTimeout(() => bildirim.remove(), 400);
  }, 3000);
}

/** Basit metin öğesi oluşturur: ogeOlustur('p', 'aciklama', 'Merhaba') */
function ogeOlustur(etiket, sinif, metin) {
  const oge = document.createElement(etiket);
  if (sinif) oge.className = sinif;
  if (metin !== undefined) oge.textContent = metin;
  return oge;
}

/* ----- Glikoz grafiği (SVG, createElementNS ile dinamik) ----- */
const SVG_NS = 'http://www.w3.org/2000/svg';

function svgOgesi(etiket, nitelikler = {}) {
  const oge = document.createElementNS(SVG_NS, etiket);
  Object.entries(nitelikler).forEach(([ad, deger]) => oge.setAttribute(ad, String(deger)));
  return oge;
}

function glikozGrafigiCiz(kutu, olcumler, baslangic, bitis, ayarlar = ayarlariGetir()) {
  kutu.replaceChildren();
  const veri = zamanaGoreSirala(olcumler).filter((olcum) => {
    const zaman = new Date(olcum.zaman).getTime();
    return zaman >= baslangic && zaman <= bitis;
  });

  if (veri.length === 0) {
    kutu.append(ogeOlustur('p', 'bos-mesaj', 'Bu zaman aralığında ölçüm yok.'));
    return;
  }

  const genislik = 600;
  const yukseklik = 240;
  const kenar = { sol: 42, sag: 12, ust: 12, alt: 28 };
  const degerler = veri.map((olcum) => olcum.deger);
  const yEnAz = Math.min(40, Math.min(...degerler) - 10);
  const yEnCok = Math.max(300, Math.max(...degerler) + 20);

  const xKonum = (zaman) => kenar.sol + ((zaman - baslangic) / (bitis - baslangic)) * (genislik - kenar.sol - kenar.sag);
  const yKonum = (deger) => kenar.ust + (1 - (deger - yEnAz) / (yEnCok - yEnAz)) * (yukseklik - kenar.ust - kenar.alt);

  const svg = svgOgesi('svg', {
    viewBox: `0 0 ${genislik} ${yukseklik}`,
    class: 'grafik',
    role: 'img',
    'aria-label': `Glikoz grafiği, ${veri.length} ölçüm. Son değer ${degerler[degerler.length - 1]} mg/dL.`
  });

  // Hedef aralık bandı
  svg.append(
    svgOgesi('rect', {
      x: kenar.sol,
      y: yKonum(ayarlar.hedefUst),
      width: genislik - kenar.sol - kenar.sag,
      height: yKonum(ayarlar.hedefAlt) - yKonum(ayarlar.hedefUst),
      class: 'grafik-hedef'
    })
  );

  // Yatay referans çizgileri ve etiketleri
  [ayarlar.hedefAlt, ayarlar.hedefUst, 250].forEach((deger) => {
    svg.append(svgOgesi('line', { x1: kenar.sol, x2: genislik - kenar.sag, y1: yKonum(deger), y2: yKonum(deger), class: 'grafik-izgara' }));
    const etiket = svgOgesi('text', { x: kenar.sol - 6, y: yKonum(deger) + 4, 'text-anchor': 'end', class: 'grafik-yazi' });
    etiket.textContent = String(deger);
    svg.append(etiket);
  });

  // Zaman ekseni etiketleri
  const kisaAralikMi = bitis - baslangic <= 1.5 * GUN_MS;
  for (let i = 0; i <= 4; i++) {
    const zaman = baslangic + (i * (bitis - baslangic)) / 4;
    const hizalama = i === 0 ? 'start' : i === 4 ? 'end' : 'middle';
    const etiket = svgOgesi('text', { x: xKonum(zaman), y: yukseklik - 8, 'text-anchor': hizalama, class: 'grafik-yazi' });
    etiket.textContent = kisaAralikMi
      ? new Date(zaman).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
      : new Date(zaman).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
    svg.append(etiket);
  }

  // Çizgi
  const yol = veri
    .map((olcum, sira) => `${sira === 0 ? 'M' : 'L'}${xKonum(new Date(olcum.zaman).getTime()).toFixed(1)},${yKonum(olcum.deger).toFixed(1)}`)
    .join(' ');
  svg.append(svgOgesi('path', { d: yol, class: 'grafik-cizgi' }));

  // Noktalar (üzerine gelince değer görünür)
  veri.forEach((olcum) => {
    const nokta = svgOgesi('circle', {
      cx: xKonum(new Date(olcum.zaman).getTime()),
      cy: yKonum(olcum.deger),
      r: veri.length > 60 ? 2.5 : 4,
      class: `grafik-nokta durum-${glikozDurumu(olcum.deger, ayarlar)}`
    });
    const ipucu = svgOgesi('title');
    ipucu.textContent = `${olcum.deger} mg/dL · ${tarihSaatFormatla(olcum.zaman)}`;
    nokta.append(ipucu);
    svg.append(nokta);
  });

  kutu.append(svg);
}

/* ----- Form doğrulama (tüm formlarda ortak) ----- */
const EPOSTA_DESENI = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Bir alan için hata mesajı döndürür; hata yoksa boş metin. */
function alanHatasiBul(alan) {
  if (alan.type === 'checkbox') {
    return alan.required && !alan.checked ? 'Devam etmek için bu kutuyu işaretlemelisin.' : '';
  }
  if (alan.type === 'radio') {
    const grup = alan.form.querySelectorAll(`input[name="${alan.name}"]`);
    return alan.required && ![...grup].some((secenek) => secenek.checked) ? 'Lütfen bir seçenek işaretle.' : '';
  }

  const deger = alan.value.trim();

  if (deger === '') {
    if (!alan.required) return '';
    return alan.tagName === 'SELECT' ? 'Lütfen bir seçim yap.' : 'Bu alan zorunludur.';
  }
  if (alan.type === 'email' && !EPOSTA_DESENI.test(deger)) {
    return 'Geçerli bir e-posta adresi gir (ör. ad@ornek.com).';
  }
  if (alan.type === 'number') {
    const sayi = Number(deger);
    if (Number.isNaN(sayi)) return 'Geçerli bir sayı gir.';
    if (alan.min !== '' && sayi < Number(alan.min)) return `En az ${alan.min} olmalı.`;
    if (alan.max !== '' && sayi > Number(alan.max)) return `En fazla ${alan.max} olabilir.`;
    if (alan.step === '1' && !Number.isInteger(sayi)) return 'Tam sayı girmelisin.';
  }
  if (alan.type === 'datetime-local' && alan.dataset.gecmis === 'true' && new Date(deger) > new Date(Date.now() + 5 * 60000)) {
    return 'Gelecekteki bir zaman seçilemez.';
  }
  if (alan.minLength > 0 && deger.length < alan.minLength) {
    return `En az ${alan.minLength} karakter olmalı (şu an ${deger.length}).`;
  }
  if (alan.maxLength > 0 && deger.length > alan.maxLength) {
    return `En fazla ${alan.maxLength} karakter olabilir.`;
  }
  if (alan.pattern && !new RegExp(`^(?:${alan.pattern})$`).test(deger)) {
    return alan.dataset.desenMesaji || 'Biçim hatalı.';
  }
  return '';
}

/** Hata mesajını alanın yanındaki <span id="[alan]Hata"> içine yazar. */
function alanHatasiniGoster(alan, mesaj) {
  const anahtar = alan.type === 'radio' ? alan.name : alan.id;
  const hataKutusu = document.getElementById(`${anahtar}Hata`);
  if (hataKutusu) hataKutusu.textContent = mesaj;

  const isaretlenecekler = alan.type === 'radio' ? alan.form.querySelectorAll(`input[name="${alan.name}"]`) : [alan];
  isaretlenecekler.forEach((oge) => {
    oge.classList.toggle('hatali', mesaj !== '');
    oge.setAttribute('aria-invalid', String(mesaj !== ''));
  });
}

/**
 * Formdaki tüm alanları doğrular. ekKontrol(form) isteğe bağlıdır ve
 * [[alan, mesaj], ...] biçiminde ek hatalar döndürebilir (ör. alanlar arası karşılaştırma).
 */
function formuDogrula(form, ekKontrol) {
  const hatalar = new Map();
  form.querySelectorAll('input, select, textarea').forEach((alan) => {
    if (alan.type === 'submit' || alan.type === 'button' || alan.disabled) return;
    hatalar.set(alan, alanHatasiBul(alan));
  });

  if (typeof ekKontrol === 'function') {
    ekKontrol(form).forEach(([alan, mesaj]) => {
      if (!hatalar.get(alan)) hatalar.set(alan, mesaj);
    });
  }

  let ilkHataliAlan = null;
  hatalar.forEach((mesaj, alan) => {
    alanHatasiniGoster(alan, mesaj);
    if (mesaj && !ilkHataliAlan) ilkHataliAlan = alan;
  });

  if (ilkHataliAlan) ilkHataliAlan.focus();
  return ilkHataliAlan === null;
}

/** Hatalı işaretlenmiş alanları kullanıcı düzelttikçe anında yeniden doğrular. */
function canliDogrulamaBagla(form) {
  const yenidenDogrula = (olay) => {
    const alan = olay.target;
    if (alan.classList && alan.classList.contains('hatali')) alanHatasiniGoster(alan, alanHatasiBul(alan));
  };
  form.addEventListener('input', yenidenDogrula);
  form.addEventListener('change', yenidenDogrula);
}

function formHatalariniTemizle(form) {
  form.querySelectorAll('.hatali').forEach((alan) => {
    alan.classList.remove('hatali');
    alan.removeAttribute('aria-invalid');
  });
  form.querySelectorAll('.alan-hata').forEach((kutu) => {
    kutu.textContent = '';
  });
}

/** <select> içine seçenekleri createElement ile ekler. */
function secenekleriDoldur(secim, nesne, ilkSecenekMetni) {
  if (ilkSecenekMetni) {
    const ilk = ogeOlustur('option', '', ilkSecenekMetni);
    ilk.value = '';
    secim.append(ilk);
  }
  Object.entries(nesne).forEach(([deger, etiket]) => {
    const secenek = ogeOlustur('option', '', typeof etiket === 'string' ? etiket : etiket.ad);
    secenek.value = deger;
    secim.append(secenek);
  });
}

/* ----- Dosya indirme (CSV) ----- */
function csvHucresi(deger) {
  let metin = String(deger ?? '');
  // CSV enjeksiyonuna karşı: =, +, -, @ ile başlayan metinlerin başına ' eklenir
  if (/^[=+\-@]/.test(metin)) metin = `'${metin}`;
  return `"${metin.replace(/"/g, '""')}"`;
}

function csvIndir(basliklar, satirlar, dosyaAdi) {
  const icerik = [basliklar, ...satirlar].map((satir) => satir.map(csvHucresi).join(';')).join('\r\n');
  const blob = new Blob(['﻿' + icerik], { type: 'text/csv;charset=utf-8' });
  const adres = URL.createObjectURL(blob);
  const baglanti = document.createElement('a');
  baglanti.href = adres;
  baglanti.download = dosyaAdi;
  document.body.append(baglanti);
  baglanti.click();
  baglanti.remove();
  URL.revokeObjectURL(adres);
}

/* ----- data.json (önbellekli) ----- */
let veriOnbellegi = null;

async function veriDosyasiniGetir() {
  if (veriOnbellegi) return veriOnbellegi;
  const yanit = await fetch('data.json');
  if (!yanit.ok) throw new Error(`Veri dosyası okunamadı (${yanit.status}).`);
  veriOnbellegi = await yanit.json();
  return veriOnbellegi;
}

/* ---------- 6. Karanlık mod ---------- */
const temaDugmesi = document.getElementById('temaDugmesi');

function temayiUygula(tema) {
  const koyuMu = tema === 'koyu';
  document.body.classList.toggle('dark', koyuMu);
  if (temaDugmesi) {
    temaDugmesi.querySelector('span').textContent = koyuMu ? '☀️' : '🌙';
    temaDugmesi.setAttribute('aria-pressed', String(koyuMu));
    temaDugmesi.setAttribute('aria-label', koyuMu ? 'Açık moda geç' : 'Karanlık moda geç');
  }
}

function baslangicTemasi() {
  const kayitliTema = depodanOku(DEPO.tema, null);
  if (kayitliTema) return kayitliTema;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'koyu' : 'acik';
}

temayiUygula(baslangicTemasi());

if (temaDugmesi) {
  temaDugmesi.addEventListener('click', () => {
    const yeniTema = document.body.classList.contains('dark') ? 'acik' : 'koyu';
    temayiUygula(yeniTema);
    depoyaYaz(DEPO.tema, yeniTema);
  });
}

/* ---------- Mobil menü ---------- */
const menuDugmesi = document.getElementById('menuDugmesi');
const anaMenu = document.getElementById('anaMenu');

function menuyuAyarla(acikMi) {
  anaMenu.classList.toggle('acik', acikMi);
  menuDugmesi.classList.toggle('acik', acikMi);
  menuDugmesi.setAttribute('aria-expanded', String(acikMi));
  menuDugmesi.setAttribute('aria-label', acikMi ? 'Menüyü kapat' : 'Menüyü aç');
}

if (menuDugmesi && anaMenu) {
  menuDugmesi.addEventListener('click', () => menuyuAyarla(!anaMenu.classList.contains('acik')));

  anaMenu.addEventListener('click', (olay) => {
    if (olay.target.closest('a')) menuyuAyarla(false);
  });

  document.addEventListener('keydown', (olay) => {
    if (olay.key === 'Escape' && anaMenu.classList.contains('acik')) {
      menuyuAyarla(false);
      menuDugmesi.focus();
    }
  });
}

/* ---------- Aktif sayfa ve alt bilgi ---------- */
const gecerliSayfa = window.location.pathname.split('/').pop() || 'index.html';
document.querySelectorAll('.ana-menu a').forEach((baglanti) => {
  if (baglanti.getAttribute('href') === gecerliSayfa) {
    baglanti.classList.add('aktif');
    baglanti.setAttribute('aria-current', 'page');
  }
});

const yilAlani = document.getElementById('yil');
if (yilAlani) yilAlani.textContent = String(new Date().getFullYear());
