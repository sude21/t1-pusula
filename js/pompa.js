'use strict';
/* ==========================================================================
   pompa.js - Rezervuar takibi ve infüzyon seti sorunları
   - Rezervuar dolum / kalan kaydı, görsel doluluk göstergesi
   - Set sorunu formu (radio, select, checkbox, textarea doğrulaması)
   - Analiz: türe ve bölgeye göre çubuk grafik, ortalama set ömrü, erken değişim oranı
   - Sorun geçmişi listesi, türe göre filtreleme
   ========================================================================== */

const ayarlar = ayarlariGetir();
const ERKEN_DEGISIM_TOLERANSI_SAAT = 6;

const rezervuarGorsel = document.getElementById('rezervuarGorsel');
const rezervuarSivi = document.getElementById('rezervuarSivi');
const rezervuarKalan = document.getElementById('rezervuarKalan');
const rezervuarAciklama = document.getElementById('rezervuarAciklama');
const rezervuarFormu = document.getElementById('rezervuarFormu');
const rezervuarMiktari = document.getElementById('rezervuarMiktari');

const sorunFormu = document.getElementById('sorunFormu');
const sorunTuru = document.getElementById('sorunTuru');
const sorunBolgesi = document.getElementById('sorunBolgesi');
const sorunZamani = document.getElementById('sorunZamani');
const setDegisti = document.getElementById('setDegisti');
const sorunNotu = document.getElementById('sorunNotu');

const icgoruMetni = document.getElementById('icgoruMetni');
const istToplamSorun = document.getElementById('istToplamSorun');
const istSon30 = document.getElementById('istSon30');
const istSetOmru = document.getElementById('istSetOmru');
const istErkenOrani = document.getElementById('istErkenOrani');
const turGrafigi = document.getElementById('turGrafigi');
const bolgeGrafigi = document.getElementById('bolgeGrafigi');

const sorunFiltresi = document.getElementById('sorunFiltresi');
const sorunListesi = document.getElementById('sorunListesi');

/* ---------- Rezervuar ---------- */
function rezervuariGuncelle() {
  const tahmin = rezervuarTahmini(ayarlar);
  rezervuarSivi.classList.remove('az', 'kritik');

  if (!tahmin) {
    rezervuarSivi.style.height = '0%';
    rezervuarKalan.textContent = '–';
    rezervuarAciklama.textContent = 'Henüz rezervuar kaydı yok. Aşağıdan ilk dolumu kaydet.';
    rezervuarGorsel.setAttribute('aria-label', 'Rezervuar kaydı yok');
    return;
  }

  rezervuarSivi.style.height = `${tahmin.yuzde}%`;
  if (tahmin.yuzde < 15) rezervuarSivi.classList.add('kritik');
  else if (tahmin.yuzde < 30) rezervuarSivi.classList.add('az');

  const kayitTuru = tahmin.kayit.tur === 'dolum' ? 'dolum' : 'pompadan okunan değer';
  rezervuarKalan.textContent = `≈ ${tahmin.kalan} ünite`;
  rezervuarAciklama.textContent =
    `Son kayıt: ${tahmin.kayit.miktar} ü (${kayitTuru}), ${goreceliZaman(tahmin.kayit.zaman)}. ` +
    `Günlük ~${ayarlar.gunlukInsulin} ü kullanımla tahmini bitiş: ${tarihSaatFormatla(tahmin.bitis)}. ` +
    'Kesin değer için pompanın ekranına bak.';
  rezervuarGorsel.setAttribute('aria-label', `Rezervuar yaklaşık yüzde ${Math.round(tahmin.yuzde)} dolu`);
}

rezervuarFormu.addEventListener('submit', (olay) => {
  olay.preventDefault();
  if (!formuDogrula(rezervuarFormu)) return;

  const tur = rezervuarFormu.querySelector('input[name="rezervuarTuru"]:checked').value;
  const miktar = Number(rezervuarMiktari.value);
  kayitEkle(DEPO.rezervuar, { zaman: new Date().toISOString(), miktar, tur });

  rezervuarFormu.reset();
  bildirimGoster(`Rezervuar kaydedildi: ${miktar} ünite.`);
  rezervuariGuncelle();
});

/* ---------- Sorun analizi ---------- */
function sayilariGrupla(liste, alan) {
  return liste.reduce((sayilar, kayit) => {
    sayilar[kayit[alan]] = (sayilar[kayit[alan]] || 0) + 1;
    return sayilar;
  }, {});
}

function enCokOlan(sayilar) {
  return Object.entries(sayilar).sort((a, b) => b[1] - a[1])[0] || null;
}

/** Sayıları yatay çubuk grafik olarak çizer (createElement + genişlik yüzdesi). */
function cubukGrafikCiz(liste, sayilar, etiketler) {
  liste.replaceChildren();
  const siraliSayilar = Object.entries(sayilar).sort((a, b) => b[1] - a[1]);

  if (siraliSayilar.length === 0) {
    liste.append(ogeOlustur('li', 'soluk', 'Henüz kayıt yok.'));
    return;
  }

  const enBuyuk = siraliSayilar[0][1];
  siraliSayilar.forEach(([anahtar, adet]) => {
    const satir = ogeOlustur('li', 'cubuk-satir');
    const iz = ogeOlustur('div', 'cubuk-iz');
    const dolum = ogeOlustur('div', 'cubuk-dolum');
    iz.append(dolum);
    satir.append(ogeOlustur('span', '', etiketler[anahtar] ? etiketler[anahtar].ad || etiketler[anahtar] : anahtar), iz, ogeOlustur('span', 'cubuk-sayi', String(adet)));
    liste.append(satir);
    // Genişlik bir sonraki karede verilir; böylece CSS geçişi (transition) çalışır
    requestAnimationFrame(() => {
      dolum.style.width = `${(adet / enBuyuk) * 100}%`;
    });
  });
}

/** Ardışık set değişimleri arasındaki süreleri (saat) döndürür. */
function setOmurleriniHesapla() {
  const setler = zamanaGoreSirala(listeGetir(DEPO.setler));
  const omurler = [];
  for (let i = 1; i < setler.length; i++) {
    omurler.push((new Date(setler[i].zaman) - new Date(setler[i - 1].zaman)) / SAAT_MS);
  }
  return omurler;
}

function analiziGuncelle() {
  const sorunlar = listeGetir(DEPO.sorunlar);
  const son30 = sorunlar.filter((sorun) => Date.now() - new Date(sorun.zaman) <= 30 * GUN_MS);
  const turSayilari = sayilariGrupla(sorunlar, 'tur');
  const bolgeSayilari = sayilariGrupla(sorunlar, 'bolge');

  istToplamSorun.textContent = String(sorunlar.length);
  istSon30.textContent = String(son30.length);

  const omurler = setOmurleriniHesapla();
  if (omurler.length > 0) {
    const erkenSayisi = omurler.filter((saat) => saat < ayarlar.setSuresiGun * 24 - ERKEN_DEGISIM_TOLERANSI_SAAT).length;
    istSetOmru.textContent = `${(ortalamaHesapla(omurler) / 24).toFixed(1)} gün`;
    istErkenOrani.textContent = `%${Math.round((erkenSayisi / omurler.length) * 100)}`;
  } else {
    istSetOmru.textContent = '–';
    istErkenOrani.textContent = '–';
  }

  cubukGrafikCiz(turGrafigi, turSayilari, SORUN_TURLERI);
  cubukGrafikCiz(bolgeGrafigi, bolgeSayilari, BOLGELER);

  // İçgörü cümlesi
  if (sorunlar.length === 0) {
    icgoruMetni.textContent = 'Henüz set sorunu kaydı yok. Sorun yaşadıkça kaydet; burada örüntüler belirecek.';
    return;
  }
  const [enSikTur, turAdedi] = enCokOlan(turSayilari);
  const [enSorunluBolge, bolgeAdedi] = enCokOlan(bolgeSayilari);
  let metin = `En sık sorun: ${SORUN_TURLERI[enSikTur]} (${turAdedi} kez). En çok sorun yaşanan bölge: ${BOLGELER[enSorunluBolge].ad} (${bolgeAdedi} kez).`;
  if (bolgeAdedi >= 3) metin += ' Bu bölgeyi bir süre dinlendirmek iyi olabilir.';
  if ((turSayilari.tikanma || 0) + (turSayilari.kivrilma || 0) >= 3) {
    metin += ' Tıkanma/kıvrılma sık görülüyor; set türünü ve takma açısını doktorunla veya pompa eğitmeninle konuşabilirsin.';
  }
  icgoruMetni.textContent = metin;
}

/* ---------- Sorun geçmişi ---------- */
function sorunSatiriOlustur(sorun) {
  const satir = ogeOlustur('li', 'kayit');
  const siddet = ogeOlustur('span', 'etiket', SORUN_SIDDETLERI[sorun.siddet] || '-');

  const bilgi = ogeOlustur('div', 'kayit-bilgi');
  bilgi.append(ogeOlustur('p', '', SORUN_TURLERI[sorun.tur] || sorun.tur));
  const ayrinti = `${BOLGELER[sorun.bolge] ? BOLGELER[sorun.bolge].ad : '-'} · ${tarihSaatFormatla(sorun.zaman)}${sorun.setDegisti ? ' · set erken değiştirildi' : ''}`;
  bilgi.append(ogeOlustur('p', 'soluk', ayrinti));
  if (sorun.not) bilgi.append(ogeOlustur('p', 'kayit-not', sorun.not)); // kullanıcı girdisi: textContent

  const silDugmesi = ogeOlustur('button', 'ikon-dugme', '🗑');
  silDugmesi.type = 'button';
  silDugmesi.dataset.kimlik = sorun.id;
  silDugmesi.setAttribute('aria-label', 'Sorun kaydını sil');

  satir.append(siddet, bilgi, silDugmesi);
  return satir;
}

function sorunListesiniCiz() {
  const sorunlar = listeGetir(DEPO.sorunlar)
    .filter((sorun) => sorunFiltresi.value === 'tumu' || sorun.tur === sorunFiltresi.value)
    .sort((a, b) => new Date(b.zaman) - new Date(a.zaman));

  sorunListesi.replaceChildren();
  if (sorunlar.length === 0) {
    sorunListesi.append(ogeOlustur('li', 'bos-mesaj', 'Gösterilecek sorun kaydı yok.'));
    return;
  }
  sorunlar.forEach((sorun) => sorunListesi.append(sorunSatiriOlustur(sorun)));
}

/* ---------- Sorun formu ---------- */
function sorunFormunuHazirla() {
  sorunFormu.reset();
  sorunZamani.value = yerelTarihSaatDegeri();
  // Varsayılan bölge: şu an takılı olan set
  const aktifSet = sonKayitGetir(DEPO.setler);
  if (aktifSet) sorunBolgesi.value = aktifSet.bolge;
}

sorunFormu.addEventListener('submit', (olay) => {
  olay.preventDefault();
  if (!formuDogrula(sorunFormu)) return;

  kayitEkle(DEPO.sorunlar, {
    zaman: new Date(sorunZamani.value).toISOString(),
    tur: sorunTuru.value,
    bolge: sorunBolgesi.value,
    siddet: sorunFormu.querySelector('input[name="siddet"]:checked').value,
    setDegisti: setDegisti.checked,
    not: sorunNotu.value.trim()
  });

  bildirimGoster(setDegisti.checked ? 'Sorun kaydedildi. Yeni seti Takvim sayfasından kaydetmeyi unutma.' : 'Sorun kaydedildi.');
  sorunFormunuHazirla();
  analiziGuncelle();
  sorunListesiniCiz();
});

/* ---------- Olay dinleyicileri ---------- */
canliDogrulamaBagla(rezervuarFormu);
canliDogrulamaBagla(sorunFormu);

sorunFiltresi.addEventListener('change', sorunListesiniCiz);

sorunListesi.addEventListener('click', (olay) => {
  const dugme = olay.target.closest('button[data-kimlik]');
  if (!dugme || !window.confirm('Bu sorun kaydı silinsin mi?')) return;
  kayitSil(DEPO.sorunlar, dugme.dataset.kimlik);
  bildirimGoster('Kayıt silindi.');
  analiziGuncelle();
  sorunListesiniCiz();
});

/* ---------- Başlangıç ---------- */
rezervuarMiktari.max = String(ayarlar.rezervuarKapasite);
secenekleriDoldur(sorunTuru, SORUN_TURLERI, 'Seçiniz…');
secenekleriDoldur(sorunBolgesi, BOLGELER, 'Seçiniz…');
secenekleriDoldur(sorunFiltresi, SORUN_TURLERI);
sorunFormunuHazirla();
rezervuariGuncelle();
analiziGuncelle();
sorunListesiniCiz();
