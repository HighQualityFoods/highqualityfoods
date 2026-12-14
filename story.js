// story.js — Erfahrungsbericht „Ralf“ (Startseite + Ernährungsplan)
// Rendert in ein Element mit id="hqf-story". Braucht site.css (Farb-Variablen).
// Hinweis: Nur mit Ralfs schriftlicher Einwilligung live schalten. Kein kg-Wert in Überschriften.
(function () {
  var mount = document.getElementById('hqf-story');
  if (!mount) return;

  // Ralfs Montagswerte aus dem Logbuch: [Datum, kg, Tag seit Start, Notiz]
  var data = [
    ['02.11.', 100.4, 0, 'Start'],
    ['09.11.', 98.3, 7, ''],
    ['16.11.', 96.0, 14, ''],
    ['23.11.', 94.5, 21, ''],
    ['30.11.', 93.8, 28, 'Ende 4-Wochen-Plan'],
    ['12.12.', 88.9, 40, 'nach Verlängerung']
  ];
  var W = 440, H = 230, L = 34, R = 428, T = 12, B = 194, YMIN = 86, YMAX = 102;
  function x(d) { return L + d / 40 * (R - L); }
  function y(v) { return T + (YMAX - v) / (YMAX - YMIN) * (B - T); }
  function kg(v) { return v.toFixed(1).replace('.', ','); }

  if (!document.getElementById('hqf-story-style')) {
    var css = document.createElement('style');
    css.id = 'hqf-story-style';
    css.textContent = [
      '#hqf-story{max-width:1100px;margin:0 auto 40px;}',
      '#hqf-story .hs-card{background:#fff;border:1px solid var(--line);border-radius:28px;padding:40px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:40px;align-items:center;}',
      '#hqf-story .hs-head{display:flex;align-items:center;gap:16px;margin-bottom:18px;}',
      '#hqf-story .hs-head img{width:72px;height:72px;border-radius:50%;object-fit:cover;display:block;flex-shrink:0;}',
      '#hqf-story .hs-kicker{font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-soft);margin-bottom:4px;}',
      '#hqf-story h3{font:700 clamp(24px,2.6vw,32px)/1.1 var(--head);letter-spacing:-.03em;color:var(--ink);}',
      '#hqf-story .hs-text{color:var(--ink-soft);font-size:15.5px;line-height:1.7;}',
      '#hqf-story .hs-quote{margin:20px 0;padding-left:16px;border-left:3px solid var(--accent);font:600 20px/1.35 var(--head);letter-spacing:-.02em;color:var(--ink);}',
      '#hqf-story .hs-quote small{display:block;margin-top:6px;font:400 13px Inter,sans-serif;letter-spacing:0;color:var(--ink-soft);}',
      '#hqf-story .hs-facts{list-style:none;display:grid;gap:8px;margin:0;padding:0;}',
      '#hqf-story .hs-facts li{display:flex;gap:10px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#3a4454;}',
      '#hqf-story .hs-facts i{font-size:18px;color:var(--ink);margin-top:1px;}',
      '#hqf-story .hs-chart{position:relative;min-width:0;}',
      '#hqf-story .hs-chart-t{font-size:13px;font-weight:600;color:var(--ink);margin-bottom:8px;}',
      '#hqf-story svg{width:100%;height:auto;display:block;overflow:visible;}',
      '#hqf-story .g{stroke:var(--line);stroke-width:1;}',
      '#hqf-story .ax{fill:var(--ink-soft);font:400 12px Inter,sans-serif;}',
      '#hqf-story .ln{fill:none;stroke:var(--ink);stroke-width:2;stroke-linejoin:round;stroke-linecap:round;}',
      '#hqf-story .pt{fill:var(--ink);stroke:#fff;stroke-width:2;}',
      '#hqf-story .pt.on{fill:var(--accent);}',
      '#hqf-story .hit{fill:transparent;}',
      '#hqf-story .ext{fill:var(--bg);}',
      '#hqf-story .ext-l{stroke:var(--accent);stroke-width:1.5;stroke-dasharray:4 4;}',
      '#hqf-story .ext-t{fill:var(--ink-soft);font:500 12px Inter,sans-serif;}',
      '#hqf-story .val{fill:var(--ink);font:600 13px Inter,sans-serif;}',
      '#hqf-story .hs-tip{position:absolute;pointer-events:none;background:var(--ink);color:#fff;font-size:13px;line-height:1.4;padding:8px 12px;border-radius:10px;transform:translate(-50%,calc(-100% - 12px));white-space:nowrap;opacity:0;transition:opacity .12s;}',
      '#hqf-story .hs-tip.show{opacity:1;}',
      '#hqf-story .hs-log{display:inline-flex;align-items:center;gap:10px;margin-top:14px;font-size:13.5px;color:var(--ink);text-decoration:none;}',
      '#hqf-story .hs-log img{width:44px;height:44px;border-radius:10px;object-fit:cover;display:block;}',
      '#hqf-story .hs-log span{border-bottom:1px solid rgba(26,35,50,.25);}',
      '#hqf-story .hs-note{grid-column:1/-1;display:flex;gap:10px;align-items:flex-start;background:var(--bg);border-radius:14px;padding:14px 16px;font-size:13.5px;line-height:1.55;color:var(--ink-soft);}',
      '#hqf-story .hs-note i{font-size:17px;color:var(--ink);margin-top:1px;}',
      '#hqf-story .hs-note b{color:var(--ink);font-weight:600;}',
      '@media (max-width:860px){#hqf-story .hs-card{grid-template-columns:1fr;gap:28px;padding:28px 22px;}}'
    ].join('\n');
    document.head.appendChild(css);
  }

  var pts = data.map(function (d) { return x(d[2]) + ',' + y(d[1]); }).join(' ');
  var xEnd = x(28);
  var grid = [90, 95, 100].map(function (v) {
    return '<line class="g" x1="' + L + '" x2="' + R + '" y1="' + y(v) + '" y2="' + y(v) + '"/>' +
           '<text class="ax" x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
  }).join('');
  var xl = [[0, '02.11.'], [14, '16.11.'], [28, '30.11.'], [40, '12.12.']].map(function (t) {
    return '<text class="ax" x="' + x(t[0]) + '" y="' + (B + 22) + '" text-anchor="middle">' + t[1] + '</text>';
  }).join('');

  mount.innerHTML =
    '<div class="hs-card">' +
      '<div>' +
        '<div class="hs-head">' +
          '<img src="img/erfahrung-ralf.jpg" alt="Porträt von Ralf" width="800" height="800" loading="lazy">' +
          '<div><div class="hs-kicker">Erfahrungsbericht</div><h3>Ralf und sein Logbuch</h3></div>' +
        '</div>' +
        '<p class="hs-text">Ralf hat im November mit seinem 4-Wochen-Plan angefangen, jeden Tag sein Logbuch ausgefüllt und es mir am Ende geschickt. Mit seiner Erlaubnis zeige ich hier, wie seine Wochen gelaufen sind.</p>' +
        '<p class="hs-quote">„Werde den Plan weiter ‚leben‘.“<small>Ralf, handschriftlich in seinem Logbuch</small></p>' +
        '<ul class="hs-facts">' +
          '<li><i class="ti ti-salad"></i><span>Teller-Regel an allen 28 Tagen abgehakt</span></li>' +
          '<li><i class="ti ti-candy-off"></i><span>Ab Woche 2 abends kaum noch Lust auf Süßes</span></li>' +
          '<li><i class="ti ti-calendar-plus"></i><span>Danach freiwillig zwei Wochen drangehängt</span></li>' +
        '</ul>' +
        '<a class="hs-log" href="img/erfahrung-ralf-logbuch.jpg" target="_blank" rel="noopener"><img src="img/erfahrung-ralf-logbuch.jpg" alt="" loading="lazy"><span>Ralfs Original-Logbuch ansehen</span></a>' +
      '</div>' +
      '<div class="hs-chart">' +
        '<div class="hs-chart-t">Sein Gewicht, jeden Montag früh gewogen</div>' +
        '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Ralfs Gewicht: ' +
          data.map(function (d) { return d[0] + ' ' + kg(d[1]) + ' kg'; }).join(', ') + '">' +
          '<rect class="ext" x="' + xEnd + '" y="' + T + '" width="' + (R - xEnd) + '" height="' + (B - T) + '" rx="6"/>' +
          '<line class="ext-l" x1="' + xEnd + '" x2="' + xEnd + '" y1="' + T + '" y2="' + B + '"/>' +
          '<text class="ext-t" x="' + (xEnd + 8) + '" y="' + (T + 16) + '">selbst verlängert</text>' +
          grid + '<line class="g" x1="' + L + '" x2="' + R + '" y1="' + B + '" y2="' + B + '"/>' + xl +
          '<polyline class="ln" points="' + pts + '"/>' +
          '<text class="val" x="' + (x(0) + 12) + '" y="' + (y(100.4) - 8) + '">' + kg(100.4) + ' kg</text>' +
          '<text class="val" x="' + (x(40) - 12) + '" y="' + (y(88.9) + 22) + '" text-anchor="end">' + kg(88.9) + ' kg</text>' +
          '<g class="hs-pts"></g>' +
        '</svg>' +
        '<div class="hs-tip"></div>' +
      '</div>' +
      '<div class="hs-note"><i class="ti ti-info-circle"></i><span><b>Individuelles Ergebnis.</b> Ergebnisse variieren je nach Ausgangslage, Training und Umsetzung. Ralfs Verlauf ist kein typisches oder garantiertes Ergebnis.</span></div>' +
    '</div>';

  var ns = 'http://www.w3.org/2000/svg';
  var g = mount.querySelector('.hs-pts');
  var svg = mount.querySelector('svg');
  var box = mount.querySelector('.hs-chart');
  var tip = mount.querySelector('.hs-tip');
  data.forEach(function (d) {
    var cx = x(d[2]), cy = y(d[1]);
    var dot = document.createElementNS(ns, 'circle');
    dot.setAttribute('class', 'pt'); dot.setAttribute('cx', cx); dot.setAttribute('cy', cy); dot.setAttribute('r', 5);
    var hit = document.createElementNS(ns, 'circle');
    hit.setAttribute('class', 'hit'); hit.setAttribute('cx', cx); hit.setAttribute('cy', cy); hit.setAttribute('r', 22);
    g.appendChild(dot); g.appendChild(hit);
    function show() {
      var s = svg.getBoundingClientRect(), b = box.getBoundingClientRect(), k = s.width / W;
      tip.innerHTML = '<b>' + kg(d[1]) + ' kg</b> · ' + d[0] + (d[3] ? '<br>' + d[3] : '');
      tip.style.left = (s.left - b.left + cx * k) + 'px';
      tip.style.top = (s.top - b.top + cy * k) + 'px';
      tip.classList.add('show'); dot.classList.add('on');
    }
    function hide() { tip.classList.remove('show'); dot.classList.remove('on'); }
    hit.addEventListener('mouseenter', show);
    hit.addEventListener('mouseleave', hide);
    hit.addEventListener('touchstart', show, { passive: true });
  });
})();
