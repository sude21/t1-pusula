'use strict';
/* ==========================================================================
   harita.js - İnteraktif vücut haritası
   - SVG bölgelerine durumlarına göre classList ile renk sınıfı verilir
   - Bölge seçimi: click ve klavye (Enter / Boşluk) olayları
   - Set / sensör görünümü arasında geçiş (change)
   - En uzun süre dinlenmiş bölge "önerilen" olarak işaretlenir
   ========================================================================== */

const bolgeOgeleri = document.querySelectorAll('.bolge');
const gorunumSecenekleri = document.querySelectorAll('input[name="gorunum"]');
const detayBaslik = document.getElementById('detayBaslik');
const detayIcerik = document.getElementById('detayIcerik');
const oneriMetni = document.getElementById('oneriMetni');
const bolgeTablosu = document.getElementById('bolgeTablosu');

const BOLGE_DURUM_SINIFLARI = ['dinlenmis', 'yakin', 'sorunlu', 'aktif-bolge', 'uygun-degil', 'onerilen', 'secili'];
const BOLGE_DURUM_METINLERI = {
  'aktif-bolge': 'Şu an kullanımda',
  dinlenmis: 'Dinlenmiş, kullanılabilir',
  yakin: `Son ${BOLGE_DINLENME_GUNU} günde kullanıldı`,
  sorunlu: 'Son 30 günde 2+ sorun',
  'uygun-degil': 'Sensör için önerilmez'
};

let gorunum = 'set';
let seciliBolge = null;

function cihazAdi() {
  return gorunum === 'set' ? 'set' : 'sensör';
}

/* ---------- Bölge istatistikleri ---------- */
function bolgeIstatistikleriniHesapla() {
  const anahtar = gorunum === 'set' ? DEPO.setler : DEPO.sensorler;
  const kayitlar = listeGetir(anahtar);
  const aktifKayit = sonKayitGetir(anahtar);
  const sorunlar = listeGetir(DEPO.sorunlar);
  const otuzGunOnce = Date.now() - 30 * GUN_MS;

  const bolgeler = {};
  Object.keys(BOLGELER).forEach((bolgeId) => {
    const bolgeKayitlari = kayitlar.filter((kayit) => kayit.bolge === bolgeId);
    const sonKullanim = bolgeKayitlari.reduce((enYeni, kayit) => Math.max(enYeni, new Date(kayit.zaman).getTime()), 0) || null;
    const sorunSayisi =
      gorunum === 'set'
        ? sorunlar.filter((sorun) => sorun.bolge === bolgeId && new Date(sorun.zaman).getTime() >= otuzGunOnce).length
        : 0;
    const uygunMu = gorunum === 'set' || BOLGELER[bolgeId].sensorUygun;

    let durum;
    if (!uygunMu) durum = 'uygun-degil';
    else if (aktifKayit && aktifKayit.bolge === bolgeId) durum = 'aktif-bolge';
    else if (sorunSayisi >= 2) durum = 'sorunlu';
    else if (sonKullanim && Date.now() - sonKullanim < BOLGE_DINLENME_GUNU * GUN_MS) durum = 'yakin';
    else durum = 'dinlenmis';

    bolgeler[bolgeId] = { sonKullanim, kullanimSayisi: bolgeKayitlari.length, sorunSayisi, durum };
  });

  // Öneri: dinlenmiş bölgeler arasında en uzun süredir kullanılmayan (hiç kullanılmamış olan önce)
  const adaylar = Object.entries(bolgeler)
    .filter(([, bilgi]) => bilgi.durum === 'dinlenmis')
    .sort((a, b) => (a[1].sonKullanim || 0) - (b[1].sonKullanim || 0));

  return { bolgeler, onerilen: adaylar.length > 0 ? adaylar[0][0] : null };
}

/* ---------- Çizim ---------- */
function haritayiCiz() {
  const { bolgeler, onerilen } = bolgeIstatistikleriniHesapla();

  bolgeOgeleri.forEach((oge) => {
    const bolgeId = oge.dataset.bolge;
    const bilgi = bolgeler[bolgeId];
    const etiket = `${BOLGELER[bolgeId].ad}: ${BOLGE_DURUM_METINLERI[bilgi.durum]}${bolgeId === onerilen ? ' (önerilen)' : ''}`;

    oge.classList.remove(...BOLGE_DURUM_SINIFLARI);
    oge.classList.add(bilgi.durum);
    oge.classList.toggle('onerilen', bolgeId === onerilen);
    oge.classList.toggle('secili', bolgeId === seciliBolge);
    oge.setAttribute('aria-label', etiket);
    oge.setAttribute('aria-pressed', String(bolgeId === seciliBolge));
    oge.querySelector('title').textContent = etiket;
  });

  oneriMetni.textContent = onerilen
    ? `💡 Bir sonraki ${cihazAdi()} için önerilen bölge: ${BOLGELER[onerilen].ad}`
    : 'Şu an tamamen dinlenmiş bölge yok. En uzun süredir kullanılmayan bölgeyi tercih et.';

  detayiCiz(bolgeler);
  tabloyuCiz(bolgeler, onerilen);
}

function detayiCiz(bolgeler) {
  detayIcerik.replaceChildren();

  if (!seciliBolge) {
    detayBaslik.textContent = 'Bir bölge seç';
    detayIcerik.append(ogeOlustur('p', 'soluk', "Haritada bir bölgeye tıkla ya da Tab tuşuyla gelip Enter'a bas."));
    return;
  }

  const bilgi = bolgeler[seciliBolge];
  detayBaslik.textContent = BOLGELER[seciliBolge].ad;

  const liste = document.createElement('dl');
  const satirlar = [
    ['Durum', BOLGE_DURUM_METINLERI[bilgi.durum]],
    ['Son kullanım', bilgi.sonKullanim ? `${tarihFormatla(bilgi.sonKullanim)} (${goreceliZaman(bilgi.sonKullanim)})` : 'Hiç kullanılmadı'],
    ['Toplam kullanım', `${bilgi.kullanimSayisi} kez`]
  ];
  if (gorunum === 'set') satirlar.push(['Son 30 gün sorun', String(bilgi.sorunSayisi)]);
  satirlar.forEach(([baslik, deger]) => liste.append(ogeOlustur('dt', '', baslik), ogeOlustur('dd', '', deger)));
  detayIcerik.append(liste);

  // Bu bölgedeki son sorunlar
  if (gorunum === 'set') {
    const bolgeSorunlari = zamanaGoreSirala(listeGetir(DEPO.sorunlar).filter((sorun) => sorun.bolge === seciliBolge)).reverse().slice(0, 3);
    if (bolgeSorunlari.length > 0) {
      detayIcerik.append(ogeOlustur('h3', '', 'Son sorunlar'));
      const sorunListesi = ogeOlustur('ul');
      bolgeSorunlari.forEach((sorun) => {
        sorunListesi.append(ogeOlustur('li', '', `${SORUN_TURLERI[sorun.tur]} · ${tarihFormatla(sorun.zaman)}`));
      });
      detayIcerik.append(sorunListesi);
    }
  }

  if (bilgi.durum === 'uygun-degil') {
    detayIcerik.append(ogeOlustur('p', 'uyari-notu', 'Guardian sensör için üretici karın ve kol arkasını önerir; bu bölge sensör için uygun değil.'));
    return;
  }
  if (bilgi.durum === 'aktif-bolge') return;

  const dugme = ogeOlustur('button', 'btn', `📍 Buraya yeni ${cihazAdi()} takıldı`);
  dugme.type = 'button';
  dugme.addEventListener('click', () => {
    if ((bilgi.durum === 'sorunlu' || bilgi.durum === 'yakin') && !window.confirm(`Bu bölge henüz dinlenmedi (${BOLGE_DURUM_METINLERI[bilgi.durum]}). Yine de kaydedilsin mi?`)) {
      return;
    }
    degisimKaydet(gorunum, seciliBolge);
    bildirimGoster(`Yeni ${cihazAdi()} kaydedildi: ${BOLGELER[seciliBolge].ad}. Stoktan 1 adet düşüldü.`);
    haritayiCiz();
  });
  detayIcerik.append(dugme);
}

function tabloyuCiz(bolgeler, onerilen) {
  bolgeTablosu.replaceChildren();
  Object.entries(bolgeler)
    .sort((a, b) => (b[1].sonKullanim || 0) - (a[1].sonKullanim || 0))
    .forEach(([bolgeId, bilgi]) => {
      const satir = document.createElement('tr');
      const durumMetni = `${BOLGE_DURUM_METINLERI[bilgi.durum]}${bolgeId === onerilen ? ' ⭐' : ''}`;
      [
        BOLGELER[bolgeId].ad,
        durumMetni,
        bilgi.sonKullanim ? goreceliZaman(bilgi.sonKullanim) : '—',
        String(bilgi.kullanimSayisi),
        gorunum === 'set' ? String(bilgi.sorunSayisi) : '—'
      ].forEach((hucreMetni) => satir.append(ogeOlustur('td', '', hucreMetni)));
      bolgeTablosu.append(satir);
    });
}

/* ---------- Olay dinleyicileri ---------- */
function bolgeSec(bolgeId) {
  seciliBolge = bolgeId;
  haritayiCiz();
}

bolgeOgeleri.forEach((oge) => {
  oge.addEventListener('click', () => bolgeSec(oge.dataset.bolge));
  oge.addEventListener('keydown', (olay) => {
    if (olay.key === 'Enter' || olay.key === ' ') {
      olay.preventDefault();
      bolgeSec(oge.dataset.bolge);
    }
  });
});

gorunumSecenekleri.forEach((secenek) => {
  secenek.addEventListener('change', () => {
    gorunum = secenek.value;
    haritayiCiz();
  });
});

/* ---------- Başlangıç ---------- */
haritayiCiz();
