'use strict';
/* ==========================================================================
   glikoz.js - Glikoz günlüğü
   - Ölçüm ekleme formu (preventDefault + JS doğrulama)
   - Arama (input), dönem/etiket filtresi (change), durum çipleri (click)
   - Kayıt listesi createElement ile; notlar textContent ile yazılır
   - Seçili dönem için istatistik ve grafik, CSV indirme ve yazdırma
   ========================================================================== */

const ayarlar = ayarlariGetir();

const olcumFormu = document.getElementById('olcumFormu');
const olcumDegeri = document.getElementById('olcumDegeri');
const olcumZamani = document.getElementById('olcumZamani');
const olcumEtiketi = document.getElementById('olcumEtiketi');
const olcumNotu = document.getElementById('olcumNotu');

const olcumArama = document.getElementById('olcumArama');
const donemSecimi = document.getElementById('donemSecimi');
const etiketFiltresi = document.getElementById('etiketFiltresi');
const durumCipleri = document.querySelectorAll('.cipler .cip');
const kayitSayisi = document.getElementById('kayitSayisi');
const olcumListesi = document.getElementById('olcumListesi');
const glikozGrafik = document.getElementById('glikozGrafik');

const istatistikAlanlari = {
  ortalama: document.getElementById('istOrtalama'),
  enDusuk: document.getElementById('istEnDusuk'),
  enYuksek: document.getElementById('istEnYuksek'),
  hedef: document.getElementById('istHedef'),
  sayi: document.getElementById('istOlcumSayisi')
};

const DURUM_GRUPLARI = {
  tumu: null,
  dusuk: ['cok-dusuk', 'dusuk'],
  hedef: ['hedef'],
  yuksek: ['yuksek', 'cok-yuksek']
};

let aktifDurumFiltresi = 'tumu';

/* ---------- Filtreleme ---------- */
function donemBaslangici() {
  if (donemSecimi.value === 'tumu') {
    const ilk = zamanaGoreSirala(listeGetir(DEPO.olcumler))[0];
    return ilk ? new Date(ilk.zaman).getTime() : Date.now() - 7 * GUN_MS;
  }
  return Date.now() - Number(donemSecimi.value) * SAAT_MS;
}

function donemOlcumleri() {
  const baslangic = donemBaslangici();
  return listeGetir(DEPO.olcumler).filter((olcum) => new Date(olcum.zaman).getTime() >= baslangic);
}

function filtrelenmisOlcumler() {
  const arananMetin = olcumArama.value.trim().toLocaleLowerCase('tr');
  const durumGrubu = DURUM_GRUPLARI[aktifDurumFiltresi];

  return donemOlcumleri().filter((olcum) => {
    const etiketUygun = etiketFiltresi.value === 'tumu' || olcum.etiket === etiketFiltresi.value;
    const durumUygun = !durumGrubu || durumGrubu.includes(glikozDurumu(olcum.deger, ayarlar));
    const aramaUygun =
      arananMetin === '' ||
      String(olcum.deger).includes(arananMetin) ||
      (olcum.not || '').toLocaleLowerCase('tr').includes(arananMetin) ||
      (OLCUM_ETIKETLERI[olcum.etiket] || '').toLocaleLowerCase('tr').includes(arananMetin);
    return etiketUygun && durumUygun && aramaUygun;
  });
}

/* ---------- İstatistik ---------- */
function istatistikleriGuncelle(olcumler) {
  if (olcumler.length === 0) {
    ['ortalama', 'enDusuk', 'enYuksek', 'hedef'].forEach((alan) => {
      istatistikAlanlari[alan].textContent = '–';
    });
    istatistikAlanlari.sayi.textContent = 'Bu dönemde ölçüm yok.';
    return;
  }

  const degerler = olcumler.map((olcum) => olcum.deger);
  istatistikAlanlari.ortalama.textContent = String(Math.round(ortalamaHesapla(degerler)));
  istatistikAlanlari.enDusuk.textContent = String(Math.min(...degerler));
  istatistikAlanlari.enYuksek.textContent = String(Math.max(...degerler));
  istatistikAlanlari.hedef.textContent = `%${aralikDagilimi(olcumler, ayarlar).hedef}`;
  istatistikAlanlari.sayi.textContent = `${olcumler.length} ölçüm · değerler mg/dL · hedef ${ayarlar.hedefAlt}–${ayarlar.hedefUst}`;
}

/* ---------- Liste ---------- */
function olcumSatiriOlustur(olcum) {
  const durum = glikozDurumu(olcum.deger, ayarlar);
  const satir = ogeOlustur('li', `kayit durum-${durum}`);

  const deger = ogeOlustur('span', 'kayit-deger', String(olcum.deger));
  deger.setAttribute('aria-label', `${olcum.deger} mg/dL, ${DURUM_ETIKETLERI[durum]}`);

  const bilgi = ogeOlustur('div', 'kayit-bilgi');
  const ustSatir = ogeOlustur('p');
  ustSatir.append(ogeOlustur('strong', '', tarihSaatFormatla(olcum.zaman)), ' ', ogeOlustur('span', 'etiket', OLCUM_ETIKETLERI[olcum.etiket] || 'Diğer'));
  bilgi.append(ustSatir);
  if (olcum.not) bilgi.append(ogeOlustur('p', 'kayit-not', olcum.not)); // kullanıcı girdisi: textContent

  const silDugmesi = ogeOlustur('button', 'ikon-dugme yazdirma-gizle', '🗑');
  silDugmesi.type = 'button';
  silDugmesi.dataset.kimlik = olcum.id;
  silDugmesi.setAttribute('aria-label', `${tarihSaatFormatla(olcum.zaman)} tarihli ölçümü sil`);

  satir.append(deger, bilgi, silDugmesi);
  return satir;
}

function listeyiCiz() {
  const olcumler = filtrelenmisOlcumler().sort((a, b) => new Date(b.zaman) - new Date(a.zaman));
  olcumListesi.replaceChildren();

  if (olcumler.length === 0) {
    olcumListesi.append(ogeOlustur('li', 'bos-mesaj', 'Filtrelere uyan ölçüm bulunamadı.'));
  } else {
    olcumler.forEach((olcum) => olcumListesi.append(olcumSatiriOlustur(olcum)));
  }
  kayitSayisi.textContent = `${olcumler.length} kayıt listeleniyor`;
}

function sayfayiGuncelle() {
  const donemdekiler = donemOlcumleri();
  istatistikleriGuncelle(donemdekiler);
  glikozGrafigiCiz(glikozGrafik, donemdekiler, donemBaslangici(), Date.now(), ayarlar);
  listeyiCiz();
}

/* ---------- Form ---------- */
function formuHazirla() {
  olcumFormu.reset();
  olcumZamani.value = yerelTarihSaatDegeri();
  olcumZamani.max = yerelTarihSaatDegeri();
}

olcumFormu.addEventListener('submit', (olay) => {
  olay.preventDefault();
  if (!formuDogrula(olcumFormu)) return;

  const deger = Number(olcumDegeri.value);
  kayitEkle(DEPO.olcumler, {
    deger,
    zaman: new Date(olcumZamani.value).toISOString(),
    etiket: olcumEtiketi.value,
    not: olcumNotu.value.trim()
  });

  const durum = glikozDurumu(deger, ayarlar);
  const ekMesaj = durum === 'hedef' ? '' : ' Öneriler için Yaşam sayfasına göz at.';
  bildirimGoster(`Ölçüm kaydedildi: ${deger} mg/dL (${DURUM_ETIKETLERI[durum]}).${ekMesaj}`, durum === 'hedef' ? 'basarili' : 'hata');

  formuHazirla();
  sayfayiGuncelle();
});

canliDogrulamaBagla(olcumFormu);

/* ---------- Olay dinleyicileri ---------- */
olcumArama.addEventListener('input', listeyiCiz);
donemSecimi.addEventListener('change', sayfayiGuncelle);
etiketFiltresi.addEventListener('change', listeyiCiz);

durumCipleri.forEach((cip) => {
  cip.addEventListener('click', () => {
    aktifDurumFiltresi = cip.dataset.durum;
    durumCipleri.forEach((digerCip) => {
      const seciliMi = digerCip === cip;
      digerCip.classList.toggle('aktif', seciliMi);
      digerCip.setAttribute('aria-pressed', String(seciliMi));
    });
    listeyiCiz();
  });
});

// Silme düğmeleri: olay devri (event delegation)
olcumListesi.addEventListener('click', (olay) => {
  const dugme = olay.target.closest('button[data-kimlik]');
  if (!dugme) return;
  if (!window.confirm('Bu ölçüm silinsin mi?')) return;
  kayitSil(DEPO.olcumler, dugme.dataset.kimlik);
  bildirimGoster('Ölçüm silindi.');
  sayfayiGuncelle();
});

document.getElementById('csvDugme').addEventListener('click', () => {
  const olcumler = filtrelenmisOlcumler().sort((a, b) => new Date(a.zaman) - new Date(b.zaman));
  if (olcumler.length === 0) {
    bildirimGoster('İndirilecek kayıt yok.', 'hata');
    return;
  }
  const satirlar = olcumler.map((olcum) => {
    const tarih = new Date(olcum.zaman);
    return [
      tarih.toLocaleDateString('tr-TR'),
      tarih.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
      olcum.deger,
      DURUM_ETIKETLERI[glikozDurumu(olcum.deger, ayarlar)],
      OLCUM_ETIKETLERI[olcum.etiket] || '',
      olcum.not || ''
    ];
  });
  csvIndir(['Tarih', 'Saat', 'Glikoz (mg/dL)', 'Durum', 'Etiket', 'Not'], satirlar, `glikoz-gunlugu-${new Date().toISOString().slice(0, 10)}.csv`);
});

document.getElementById('yazdirDugme').addEventListener('click', () => window.print());

/* ---------- Başlangıç ---------- */
secenekleriDoldur(olcumEtiketi, OLCUM_ETIKETLERI, 'Seçiniz…');
secenekleriDoldur(etiketFiltresi, OLCUM_ETIKETLERI);
formuHazirla();
sayfayiGuncelle();
