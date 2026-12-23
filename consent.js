// consent.js — Cookie-Banner. Google Analytics wird NUR nach Zustimmung geladen.
// Einbinden auf jeder Seite statt des direkten GA-Snippets: <script src="/consent.js" defer></script>
// Footer-Link zum erneuten Öffnen: <a href="#" onclick="hqfCookieSettings();return false;">Cookie-Einstellungen</a>
(function () {
  var GA_ID = 'G-HXETZ7G0E4';
  var KEY = 'hqf-consent-v1';

  function getChoice() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function setChoice(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  // Entfernt GA-Cookies (_ga, _ga_XXXX) bei Ablehnung/Widerruf
  function clearGACookies() {
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (n.indexOf('_ga') !== 0) return;
      ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }

  var gaLoaded = false;
  function loadGA() {
    if (gaLoaded) return;
    gaLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', GA_ID);
  }

  function injectStyle() {
    if (document.getElementById('hqf-cc-style')) return;
    var css = document.createElement('style');
    css.id = 'hqf-cc-style';
    css.textContent = [
      "#hqf-cc{position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:1180px;margin:0 auto;padding:16px 18px;border-radius:18px;background:#1a2332;color:#fff;font-family:Inter,sans-serif;}",
      "#hqf-cc .t{font:700 17px/1.2 'Inter Tight',Inter,sans-serif;letter-spacing:-.02em;margin-bottom:4px;}",
      '#hqf-cc p{font-size:13.5px;line-height:1.45;color:#dbe3ea;margin:0 0 12px;}',
      '#hqf-cc a{color:inherit;}',
      '#hqf-cc .b{display:flex;gap:10px;}',
      // Beide Antworten sehen gleich aus: keine wird bevorzugt
      '#hqf-cc button{flex:1;padding:12px 18px;border:none;border-radius:999px;background:#fff;color:#1a2332;font:600 14px Inter,sans-serif;white-space:nowrap;cursor:pointer;}',
      '#hqf-cc button:focus-visible{outline:3px solid #fff;outline-offset:3px;}',
      '@media (min-width:860px){#hqf-cc{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:28px;}#hqf-cc .t,#hqf-cc p{margin:0;}}'
    ].join('');
    document.head.appendChild(css);
  }

  function showBanner() {
    if (document.getElementById('hqf-cc')) return;
    injectStyle();
    var el = document.createElement('div');
    el.id = 'hqf-cc';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Cookie-Einstellungen');
    el.innerHTML =
      '<div class="t">Kurz zu Cookies</div>' +
      '<p>Mit deiner Zustimmung nutze ich Google Analytics, um zu verstehen, wie die Seite genutzt wird. Dabei werden Cookies gesetzt und Daten an Google übertragen. Ohne Zustimmung funktioniert alles genauso. Mehr in der <a href="/impressum.html#datenschutz">Datenschutzerklärung</a>.</p>' +
      '<div class="b"><button type="button" class="no">Nur notwendige</button><button type="button" class="yes">Akzeptieren</button></div>';
    document.body.appendChild(el);
    el.querySelector('.no').onclick = function () { setChoice('denied'); clearGACookies(); el.remove(); };
    el.querySelector('.yes').onclick = function () { setChoice('granted'); el.remove(); loadGA(); };
  }

  // Zum erneuten Öffnen (Footer-Link). Ein Widerruf greift nach dem nächsten Seitenaufruf vollständig.
  window.hqfCookieSettings = function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    showBanner();
  };

  function init() {
    var c = getChoice();
    if (c === 'granted') loadGA();
    else if (c !== 'denied') {
      // Erst nach dem ersten Scrollen (oder 20 s), damit er den Button im Kopf nicht verdeckt.
      // Bis zur Antwort lädt ohnehin kein Tracking.
      var schau = function () { if (window.scrollY > 200) zeig(); };
      var zeig = function () { window.removeEventListener('scroll', schau); if (!getChoice()) showBanner(); };
      window.addEventListener('scroll', schau, { passive: true });
      setTimeout(zeig, 20000);
      schau();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
