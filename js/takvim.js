'use strict';
/* ==========================================================================
   takvim.js - Değişim takvimi, malzeme stoğu ve ayarlar
   - Set / sensör / rezervuar durum kartları ve 14 günlük zaman çizelgesi
   - Değişim kayıt formu (türe göre bölge listesi değişir)
   - Stok kartları: +/- düğmeleri, "kaç gün yeter" hesabı, az/kritik uyarısı
   - Ayarlar formu (alanlar arası doğrulama), örnek veri yükleme, verileri silme
   ========================================================================== */

let ayarlar = ayarlariGetir();

const degisimKartlari = document.getElementById('degisimKartlari');
const degisimFormu = document.getElementById('degisimFormu');
const degisimTuruSecenekleri = document.querySelectorAll('input[name="degisimTuru"]');
const degisimBolgesi = document.getElementById('degisimBolgesi');
const degisimZamani = document.getElementById('degisimZamani');
const dolumAlani = document.getElementById('dolumAlani');
const dolumMiktari = document.getElementById('dolumMiktari');
const zamanCizelgesi = document.getElementById('zamanCizelgesi');
const stokKartlari = document.getElementById('stokKartlari');
const ayarFormu = document.getElementById('ayarFormu');
const sehirSecimi = document.getElementById('sehirSecimi');

const AYAR_ALANLARI = ['hedefAlt', 'hedefUst', 'setSuresiGun', 'sensorSuresiGun', 'rezervuarKapasite', 'gunlukInsulin'];
const OLAY_ADLARI = { set: '🩹 Set + rezervuar değişimi', sensor: '📡 Sensör değişimi', rezervuar: '💧 Rezervuar bitiyor (tahmini)' };

function seciliDegisimTuru() {
  return degisimFormu.querySelector('input[name="degisimTuru"]:checked').value;
}

/* ---------- Durum kartları ---------- */
function durumSatiriOlustur(baslik, metin, yuzde, seviye) {
  const satir = ogeOlustur('div', 'degisim-satiri');
  const ust = ogeOlustur('p');
  ust.append(ogeOlustur('strong', '', baslik));
  satir.append(ust, ogeOlustur('p', 'soluk', metin));

  if (yuzde !== null) {
    const ilerleme = ogeOlustur('div', 'ilerleme');
    const dolum = ogeOlustur('div', `ilerleme-dolum ${seviye}`);
    dolum.style.width = `${yuzde}%`;
    ilerleme.append(dolum);
    satir.append(ilerleme);
  }
  return satir;
}

function degisimSatiri(tur) {
  const baslik = tur === 'set' ? `🩹 İnfüzyon seti (${ayarlar.setSuresiGun} günde bir)` : `📡 Guardian sensör (${ayarlar.sensorSuresiGun} günde bir)`;
  const degisim = sonrakiDegisim(tur, ayarlar);
  if (!degisim) return durumSatiriOlustur(baslik, 'Henüz kayıt yok.', null, '');

  const bolgeAdi = BOLGELER[degisim.son.bolge] ? BOLGELER[degisim.son.bolge].ad : '-';
  const metin =
    degisim.kalanMs > 0
      ? `Takıldı: ${tarihSaatFormatla(degisim.son.zaman)} (${bolgeAdi}) · Değişim: ${tarihSaatFormatla(degisim.sonraki)} · ${sureMetni(degisim.kalanMs)} kaldı`
      : `⚠️ Değişim zamanı geçti! (${tarihSaatFormatla(degisim.sonraki)})`;
  const seviye = degisim.kalanMs <= 0 ? 'kritik' : degisim.kalanMs < 12 * SAAT_MS ? 'az' : '';
  return durumSatiriOlustur(baslik, metin, degisim.yuzde, seviye);
}

function durumKartlariniCiz() {
  const tahmin = rezervuarTahmini(ayarlar);
  const rezervuarSatiri = tahmin
    ? durumSatiriOlustur(
        '💧 Rezervuar',
        `≈ ${tahmin.kalan} ünite kaldı · tahmini bitiş ${tarihSaatFormatla(tahmin.bitis)}`,
        tahmin.yuzde,
        tahmin.yuzde < 15 ? 'kritik' : tahmin.yuzde < 30 ? 'az' : ''
      )
    : durumSatiriOlustur('💧 Rezervuar', 'Henüz kayıt yok.', null, '');

  degisimKartlari.replaceChildren(degisimSatiri('set'), degisimSatiri('sensor'), rezervuarSatiri);
}

/* ---------- 14 günlük zaman çizelgesi ---------- */
function olaylariUret(tur) {
  const degisim = sonrakiDegisim(tur, ayarlar);
  if (!degisim) return [];

  const sureMs = (tur === 'set' ? ayarlar.setSuresiGun : ayarlar.sensorSuresiGun) * GUN_MS;
  const sinir = Date.now() + 14 * GUN_MS;
  const olaylar = [];
  let zaman = degisim.sonraki.getTime();

  if (zaman < Date.now()) {
    olaylar.push({ zaman, tur, gecikti: true });
    zaman = Date.now() + sureMs;
  }
  while (zaman <= sinir) {
    olaylar.push({ zaman, tur, gecikti: false });
    zaman += sureMs;
  }
  return olaylar;
}

function zamanCizelgesiniCiz() {
  const olaylar = [...olaylariUret('set'), ...olaylariUret('sensor')];
  const tahmin = rezervuarTahmini(ayarlar);
  if (tahmin && tahmin.bitis.getTime() <= Date.now() + 14 * GUN_MS) {
    olaylar.push({ zaman: tahmin.bitis.getTime(), tur: 'rezervuar', gecikti: false });
  }
  olaylar.sort((a, b) => a.zaman - b.zaman);

  zamanCizelgesi.replaceChildren();
  if (olaylar.length === 0) {
    zamanCizelgesi.append(ogeOlustur('li', 'zaman-olay soluk', 'Takvim oluşması için ilk set ve sensör değişimini kaydet.'));
    return;
  }

  olaylar.forEach((olay) => {
    const madde = ogeOlustur('li', 'zaman-olay');
    madde.classList.toggle('sensor', olay.tur === 'sensor');
    madde.classList.toggle('gecikti', olay.gecikti);

    const tarih = ogeOlustur('p');
    tarih.append(ogeOlustur('strong', '', `${tarihFormatla(olay.zaman)} · ${new Date(olay.zaman).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`));
    madde.append(tarih, ogeOlustur('p', 'soluk', `${OLAY_ADLARI[olay.tur]}${olay.gecikti ? ' (gecikti!)' : ''}`));
    zamanCizelgesi.append(madde);
  });
}

/* ---------- Stok kartları ---------- */
function stokKartlariniCiz() {
  const stok = stokGetir();
  stokKartlari.replaceChildren();

  STOK_KALEMLERI.forEach((kalem) => {
    const adet = stok[kalem.id];
    const { gunYeter, seviye } = stokDurumu(kalem, adet, ayarlar);

    const kart = ogeOlustur('article', `kart stok-kart ${seviye}`);
    const ust = ogeOlustur('div', 'stok-ust');
    const emoji = ogeOlustur('span', 'stok-emoji', kalem.emoji);
    emoji.setAttribute('aria-hidden', 'true');
    ust.append(emoji, ogeOlustur('h3', '', kalem.ad));

    const sayac = ogeOlustur('div', 'sayac');
    const azaltDugmesi = ogeOlustur('button', 'sayac-dugme', '−');
    azaltDugmesi.type = 'button';
    azaltDugmesi.dataset.kalem = kalem.id;
    azaltDugmesi.dataset.fark = '-1';
    azaltDugmesi.setAttribute('aria-label', `${kalem.ad} sayısını azalt`);

    const deger = ogeOlustur('output', 'sayac-deger', String(adet));
    deger.setAttribute('aria-live', 'polite');

    const artirDugmesi = ogeOlustur('button', 'sayac-dugme', '+');
    artirDugmesi.type = 'button';
    artirDugmesi.dataset.kalem = kalem.id;
    artirDugmesi.dataset.fark = '1';
    artirDugmesi.setAttribute('aria-label', `${kalem.ad} sayısını artır`);

    sayac.append(azaltDugmesi, deger, artirDugmesi);

    const aciklama =
      gunYeter !== null
        ? `≈ ${gunYeter} gün yeter${seviye === 'iyi' ? '' : ' · sipariş zamanı!'}`
        : `Hipo için en az ${kalem.azEsik} adet bulundur${seviye === 'iyi' ? '' : ' · azaldı!'}`;

    kart.append(ust, sayac, ogeOlustur('p', 'soluk', aciklama));
    stokKartlari.append(kart);
  });
}

/* ---------- Değişim formu ---------- */
function bolgeSecenekleriniDoldur() {
  const tur = seciliDegisimTuru();
  const uygunBolgeler = Object.fromEntries(
    Object.entries(BOLGELER).filter(([, bolge]) => tur === 'set' || bolge.sensorUygun)
  );
  degisimBolgesi.replaceChildren();
  secenekleriDoldur(degisimBolgesi, uygunBolgeler, 'Seçiniz…');
  dolumAlani.classList.toggle('gizli', tur !== 'set');
  dolumMiktari.disabled = tur !== 'set';
}

function degisimFormunuHazirla() {
  degisimFormu.reset();
  bolgeSecenekleriniDoldur();
  degisimZamani.value = yerelTarihSaatDegeri();
  formHatalariniTemizle(degisimFormu);
}

degisimTuruSecenekleri.forEach((secenek) => secenek.addEventListener('change', bolgeSecenekleriniDoldur));

degisimFormu.addEventListener('submit', (olay) => {
  olay.preventDefault();
  if (!formuDogrula(degisimFormu)) return;

  const tur = seciliDegisimTuru();
  const dolum = tur === 'set' && dolumMiktari.value ? Number(dolumMiktari.value) : 0;
  degisimKaydet(tur, degisimBolgesi.value, new Date(degisimZamani.value).toISOString(), dolum);

  bildirimGoster(`${tur === 'set' ? 'Set' : 'Sensör'} değişimi kaydedildi: ${BOLGELER[degisimBolgesi.value].ad}.`);
  degisimFormunuHazirla();
  sayfayiGuncelle();
});

canliDogrulamaBagla(degisimFormu);

/* ---------- Stok düğmeleri (olay devri) ---------- */
stokKartlari.addEventListener('click', (olay) => {
  const dugme = olay.target.closest('.sayac-dugme');
  if (!dugme) return;
  stokGuncelle(dugme.dataset.kalem, Number(dugme.dataset.fark));
  stokKartlariniCiz();
  // Yeniden çizimden sonra odağı aynı düğmede tut (klavye kullanıcıları için)
  const ayniDugme = stokKartlari.querySelector(`.sayac-dugme[data-kalem="${dugme.dataset.kalem}"][data-fark="${dugme.dataset.fark}"]`);
  if (ayniDugme) ayniDugme.focus();
});

/* ---------- Ayarlar ---------- */
function ayarFormunuDoldur() {
  AYAR_ALANLARI.forEach((alanId) => {
    document.getElementById(alanId).value = ayarlar[alanId];
  });
  sehirSecimi.value = ayarlar.sehir;
}

function ayarlarArasiKontrol() {
  const hedefAlt = document.getElementById('hedefAlt');
  const hedefUst = document.getElementById('hedefUst');
  if (Number(hedefAlt.value) >= Number(hedefUst.value)) {
    return [[hedefUst, 'Üst sınır, alt sınırdan büyük olmalı.']];
  }
  return [];
}

ayarFormu.addEventListener('submit', (olay) => {
  olay.preventDefault();
  if (!formuDogrula(ayarFormu, ayarlarArasiKontrol)) return;

  const yeniAyarlar = { sehir: sehirSecimi.value };
  AYAR_ALANLARI.forEach((alanId) => {
    yeniAyarlar[alanId] = Number(document.getElementById(alanId).value);
  });
  depoyaYaz(DEPO.ayarlar, yeniAyarlar);
  ayarlar = ayarlariGetir();

  dolumMiktari.max = String(ayarlar.rezervuarKapasite);
  bildirimGoster('Ayarlar kaydedildi.');
  sayfayiGuncelle();
});

canliDogrulamaBagla(ayarFormu);

/* ---------- Örnek veri ---------- */
function rastgele(enAz, enCok) {
  return Math.round(enAz + Math.random() * (enCok - enAz));
}

function ornekVeriOlustur() {
  const simdi = Date.now();
  const olcumSaatleri = [7, 10, 13, 16, 19, 23];
  const olcumTabanlari = [125, 165, 140, 120, 175, 135];
  const olcumEtiketleri = ['aclik', 'yemek-sonra', 'yemek-once', 'spor', 'yemek-sonra', 'uyku'];
  const ornekNotlar = ['Antrenman sonrası', 'Pizza akşamı', 'Sınav stresi', 'Uzun yürüyüş', 'Arkadaşlarla kafe'];
  const olcumler = [];

  for (let gun = 13; gun >= 0; gun--) {
    olcumSaatleri.forEach((saat, sira) => {
      const zaman = new Date(simdi - gun * GUN_MS);
      zaman.setHours(saat, rastgele(0, 50), 0, 0);
      if (zaman.getTime() > simdi - 60 * 60000) return;

      let deger = olcumTabanlari[sira] + rastgele(-35, 35);
      if (Math.random() < 0.07) deger = rastgele(55, 68);
      if (Math.random() < 0.07) deger = rastgele(240, 300);
      const not = Math.random() < 0.12 ? ornekNotlar[rastgele(0, ornekNotlar.length - 1)] : '';
      olcumler.push({ id: kimlikUret(), deger, zaman: zaman.toISOString(), etiket: olcumEtiketleri[sira], not });
    });
  }
  // Trend okunun görünmesi için yakın zamanlı iki ölçüm
  olcumler.push({ id: kimlikUret(), deger: 142, zaman: new Date(simdi - 35 * 60000).toISOString(), etiket: 'diger', not: '' });
  olcumler.push({ id: kimlikUret(), deger: 128, zaman: new Date(simdi - 10 * 60000).toISOString(), etiket: 'diger', not: 'Kahve molası' });

  const setBolgeleri = ['karin-sol-ust', 'karin-sag-alt', 'uyluk-sol', 'karin-sol-alt', 'kalca-sag'];
  const setler = setBolgeleri.map((bolge, sira) => ({
    id: kimlikUret(),
    bolge,
    zaman: new Date(simdi - (1 + sira * 3) * GUN_MS - rastgele(0, 6) * SAAT_MS).toISOString()
  }));

  const sensorler = [
    { id: kimlikUret(), bolge: 'kol-sol', zaman: new Date(simdi - 3 * GUN_MS).toISOString() },
    { id: kimlikUret(), bolge: 'karin-sag-ust', zaman: new Date(simdi - 10 * GUN_MS).toISOString() }
  ];

  const sorunlar = [
    { id: kimlikUret(), tur: 'tikanma', bolge: 'karin-sol-alt', siddet: 'ciddi', setDegisti: true, not: 'Gece alarm verdi, şeker 280', zaman: new Date(simdi - 9 * GUN_MS).toISOString() },
    { id: kimlikUret(), tur: 'kizariklik', bolge: 'karin-sol-alt', siddet: 'orta', setDegisti: false, not: '', zaman: new Date(simdi - 8 * GUN_MS).toISOString() },
    { id: kimlikUret(), tur: 'sizinti', bolge: 'uyluk-sol', siddet: 'hafif', setDegisti: false, not: 'Spor sonrası bant gevşedi', zaman: new Date(simdi - 6 * GUN_MS).toISOString() },
    { id: kimlikUret(), tur: 'kivrilma', bolge: 'kalca-sag', siddet: 'orta', setDegisti: true, not: '', zaman: new Date(simdi - 12 * GUN_MS).toISOString() }
  ];

  depoyaYaz(DEPO.olcumler, olcumler);
  depoyaYaz(DEPO.setler, setler);
  depoyaYaz(DEPO.sensorler, sensorler);
  depoyaYaz(DEPO.sorunlar, sorunlar);
  depoyaYaz(DEPO.rezervuar, [{ id: kimlikUret(), zaman: new Date(simdi - GUN_MS).toISOString(), miktar: 180, tur: 'dolum' }]);
  depoyaYaz(DEPO.stok, { set: 8, rezervuar: 9, sensor: 2, insulin: 3, glikozTableti: 24 });
}

document.getElementById('ornekVeriDugme').addEventListener('click', () => {
  if (!window.confirm('İki haftalık örnek veri yüklenecek ve mevcut kayıtların üzerine yazılacak. Devam edilsin mi?')) return;
  ornekVeriOlustur();
  bildirimGoster('Örnek veriler yüklendi. Diğer sayfalara da göz at!');
  sayfayiGuncelle();
});

document.getElementById('verileriSilDugme').addEventListener('click', () => {
  if (!window.confirm('Tüm ölçüm, set, sensör, sorun ve stok kayıtları silinecek. Bu işlem geri alınamaz. Emin misin?')) return;
  [DEPO.olcumler, DEPO.setler, DEPO.sensorler, DEPO.sorunlar, DEPO.rezervuar, DEPO.stok].forEach((anahtar) => localStorage.removeItem(anahtar));
  bildirimGoster('Tüm kayıtlar silindi.');
  sayfayiGuncelle();
});

/* ---------- Başlangıç ---------- */
function sayfayiGuncelle() {
  durumKartlariniCiz();
  zamanCizelgesiniCiz();
  stokKartlariniCiz();
}

secenekleriDoldur(sehirSecimi, SEHIRLER);
dolumMiktari.max = String(ayarlar.rezervuarKapasite);
ayarFormunuDoldur();
degisimFormunuHazirla();
sayfayiGuncelle();
