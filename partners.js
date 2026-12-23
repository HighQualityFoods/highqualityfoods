// partners.js — „Stolzer Partner von"-Bereich
// Rendert in ein Element mit id="hqf-partners". Neue Partner einfach unten in PARTNERS ergänzen.
(function () {
  var mount = document.getElementById('hqf-partners');
  if (!mount) return;

  var PARTNERS = [
    {
      name1: 'MAJORS', name2: 'GOLFBOX', color2: '#db6420',
      logo: 'partners/majors-golfbox.png',
      url: 'https://majorsgolfbox.de/'
    }
  ];

  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }

  // ── Styles (einmalig), die Schrift Poppins steht in /fonts/schriften.css ──
  if (!document.getElementById('hqf-partner-style')) {
    var css = document.createElement('style');
    css.id = 'hqf-partner-style';
    css.textContent = [
      '#hqf-partners{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:14px 28px;}',
      '#hqf-partners .hqf-p-kicker{font-weight:600;}',
      '#hqf-partners .hqf-p-list{display:flex;flex-wrap:wrap;gap:16px;}',
      '#hqf-partners .hqf-p-card{display:inline-flex;align-items:center;gap:14px;text-decoration:none;}',
      '#hqf-partners .hqf-p-card:hover .hqf-p-name{text-decoration:underline;text-underline-offset:.2em;}',
      '#hqf-partners .hqf-p-logo{width:44px;height:44px;border-radius:10px;flex-shrink:0;display:block;}',
      "#hqf-partners .hqf-p-name{font-family:'Poppins','Inter',sans-serif;font-weight:700;font-size:21px;letter-spacing:.5px;line-height:1.1;color:#1a2332;}",
      '#hqf-partners .hqf-p-sub{font-size:15px;color:#4f6272;margin-top:4px;}'
    ].join('');
    document.head.appendChild(css);
  }

  mount.innerHTML =
    '<div class="hqf-p-kicker">Stolzer Partner von</div>' +
    '<div class="hqf-p-list">' +
    PARTNERS.map(function (p) {
      return '<a class="hqf-p-card" href="' + esc(p.url) + '" target="_blank" rel="noopener">' +
        '<img class="hqf-p-logo" src="' + esc(p.logo) + '" alt="' + esc(p.name1 + ' ' + p.name2) + ' Logo" width="44" height="44" loading="lazy">' +
        '<span class="hqf-p-text">' +
          '<span class="hqf-p-name">' + esc(p.name1) + ' <span style="color:' + esc(p.color2) + '">' + esc(p.name2) + '</span></span>' +
          (p.sub ? '<span class="hqf-p-sub" style="display:block">' + esc(p.sub) + '</span>' : '') +
        '</span>' +
      '</a>';
    }).join('') +
    '</div>';
})();
