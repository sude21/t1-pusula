'use strict';
/* ==========================================================================
   acil.js - Acil durum kartı
   - Form gönderiminde preventDefault + JS doğrulama (required, minlength,
     type="email", tel deseni, onay kutusu)
   - Hata mesajları alanın altında, başarıda bildirim
   - Bilgiler localStorage'da saklanır; kart createElement + textContent ile çizilir
   ========================================================================== */

const acilFormu = document.getElementById('acilFormu');
const acilKart = document.getElementById('acilKart');
const kartBilgileri = document.getElementById('kartBilgileri');
const kartBos = document.getElementById('kartBos');
const yazdirDugme = document.getElementById('yazdirDugme');
const temizleDugme = document.getElementById('temizleDugme');

const KART_ALANLARI = [
  { id: 'adSoyad', etiket: 'Ad Soyad' },
  { id: 'kanGrubu', etiket: 'Kan grubu' },
  { id: 'insulinTuru', etiket: 'İnsülin' },
  { id: 'cihazlar', etiket: 'Cihazlar' },
  { id: 'acilKisi', etiket: 'Acil kişi' },
  { id: 'acilTelefon', etiket: 'Telefon' },
  { id: 'doktor', etiket: 'Doktor' },
  { id: 'doktorEposta', etiket: 'Doktor e-posta' },
  { id: 'ekNotlar', etiket: 'Notlar' }
];

/** Kartı kayıtlı bilgilere göre çizer. Kullanıcı girdileri yalnızca textContent ile yazılır. */
function kartiCiz(bilgiler) {
  kartBilgileri.replaceChildren();

  if (!bilgiler) {
    acilKart.classList.add('gizli');
    kartBos.classList.remove('gizli');
    yazdirDugme.disabled = true;
    return;
  }

  KART_ALANLARI.forEach(({ id, etiket }) => {
    if (!bilgiler[id]) return;
    kartBilgileri.append(ogeOlustur('dt', '', etiket), ogeOlustur('dd', '', bilgiler[id]));
  });

  acilKart.classList.remove('gizli');
  kartBos.classList.add('gizli');
  yazdirDugme.disabled = false;
}

function formuDoldur(bilgiler) {
  if (!bilgiler) return;
  KART_ALANLARI.forEach(({ id }) => {
    if (typeof bilgiler[id] === 'string') document.getElementById(id).value = bilgiler[id];
  });
}

/* ---------- Olay dinleyicileri ---------- */
acilFormu.addEventListener('submit', (olay) => {
  olay.preventDefault();
  if (!formuDogrula(acilFormu)) {
    bildirimGoster('Lütfen işaretli alanları düzelt.', 'hata');
    return;
  }

  const bilgiler = {};
  KART_ALANLARI.forEach(({ id }) => {
    bilgiler[id] = document.getElementById(id).value.trim();
  });

  depoyaYaz(DEPO.acilKart, bilgiler);
  kartiCiz(bilgiler);
  bildirimGoster(`Kart oluşturuldu, ${bilgiler.adSoyad.split(' ')[0]}! Yazdırabilir veya ekran görüntüsü alabilirsin.`);
  acilKart.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

canliDogrulamaBagla(acilFormu);

temizleDugme.addEventListener('click', () => {
  if (!window.confirm('Kart bilgileri silinsin mi?')) return;
  localStorage.removeItem(DEPO.acilKart);
  acilFormu.reset();
  formHatalariniTemizle(acilFormu);
  kartiCiz(null);
  bildirimGoster('Kart bilgileri silindi.');
});

yazdirDugme.addEventListener('click', () => window.print());

/* ---------- Başlangıç ---------- */
const kayitliBilgiler = depodanOku(DEPO.acilKart, null);
formuDoldur(kayitliBilgiler);
kartiCiz(kayitliBilgiler);
