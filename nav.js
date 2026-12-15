// nav.js — Navigation beim Runterscrollen ausblenden, beim Hochscrollen wieder zeigen.
(function () {
  var nav = document.querySelector('nav');
  if (!nav) return;

  var lastY = window.scrollY;
  var ticking = false;

  function update() {
    var y = window.scrollY;
    var diff = y - lastY;
    if (y < 120) nav.classList.remove('nav-hidden');           // oben immer sichtbar
    else if (diff > 6) nav.classList.add('nav-hidden');         // runter
    else if (diff < -6) nav.classList.remove('nav-hidden');     // hoch
    if (Math.abs(diff) > 6 || y < 120) lastY = y;
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });

  // Per Tastatur fokussiert → wieder einblenden
  nav.addEventListener('focusin', function () { nav.classList.remove('nav-hidden'); });
})();

// Lightning-Info: ein gemeinsames Fenster für alle ⓘ-Buttons (popovertarget="ln-info").
(function () {
  if (document.getElementById('ln-info')) return;
  var pop = document.createElement('div');
  pop.id = 'ln-info';
  pop.className = 'ln-pop';
  pop.setAttribute('popover', '');
  pop.innerHTML = "<button type=\"button\" class=\"ln-x\" popovertarget=\"ln-info\" popovertargetaction=\"hide\" aria-label=\"Schließen\">×</button>\n<h4>Was ist Bitcoin?</h4>\n<p>Bitcoin ist digitales Geld, das es seit 2009 gibt. Es wird nicht von einer Bank oder einem Staat herausgegeben, sondern von einem offenen Netzwerk aus Tausenden Computern weltweit betrieben. Jede Zahlung wird in einem öffentlichen Kassenbuch festgehalten, der Blockchain. Es wird nie mehr als 21 Millionen Bitcoin geben. Die kleinste Einheit heißt Satoshi („Sats“): 1 Bitcoin = 100 Millionen Sats.</p>\n<h4>Wieso Lightning?</h4>\n<p>Das Bitcoin-Netzwerk selbst ist auf Sicherheit ausgelegt, nicht auf Tempo: Etwa alle 10 Minuten kommt ein neuer Block mit begrenztem Platz hinzu. Ist viel los, steigen die Gebühren, und bis eine Zahlung sicher bestätigt ist, kann es eine Stunde dauern. Für größere Beträge ist das gut, für den Alltag eher unpraktisch.</p>\n<p>Lightning ist ein Netzwerk, das auf Bitcoin aufbaut. Zahlungen laufen über Zahlungskanäle zwischen den Teilnehmern und werden sofort verrechnet – nur das Öffnen und Schließen eines Kanals landet in der Blockchain. Du zahlst also mit echten Bitcoin, nur deutlich schneller und günstiger.</p>\n<h4>Vorteile</h4>\n<ul>\n<li><b>Schnell:</b> Die Zahlung ist in wenigen Sekunden da – ich sehe sie sofort und kann direkt mit deinem Plan starten.</li>\n<li><b>Günstig:</b> Die Gebühren liegen meist bei wenigen Cent oder darunter.</li>\n<li><b>Einfach:</b> Keine IBAN, kein Verwendungszweck, kein Abtippen – QR-Code scannen, bestätigen, fertig.</li>\n<li><b>Datensparsam:</b> Du gibst keine Bankdaten weiter, die Zahlung läuft ohne Bank dazwischen.</li>\n<li><b>Immer verfügbar:</b> Auch abends, am Wochenende und an Feiertagen, ohne Wartezeit wie bei einer Überweisung.</li>\n</ul>\n<h4>Gut zu wissen</h4>\n<ul>\n<li><b>Der Preis bleibt in Euro.</b> Der Bitcoin-Betrag wird beim Erstellen der Rechnung zum aktuellen Kurs berechnet. Kursschwankungen spielen für dich also keine Rolle.</li>\n<li><b>Rechnungen sind zeitlich begrenzt gültig.</b> Ist sie abgelaufen, schicke ich dir einfach eine neue.</li>\n<li><b>Zahlungen sind endgültig</b> und lassen sich – anders als eine Kartenzahlung – nicht zurückbuchen. Dein Widerrufsrecht bleibt natürlich bestehen: Eine Rückzahlung bekommst du in Höhe des gezahlten Euro-Betrags per Lightning (siehe AGB).</li>\n</ul>\n<h4>So zahlst du</h4>\n<ol>\n<li>Installiere eine Wallet-App mit Lightning, z. B. <b>Phoenix</b> (du verwahrst deine Bitcoin selbst), <b>Blink</b> oder <b>Wallet of Satoshi</b> (besonders einfach). Bitcoin bekommst du z. B. über eine Krypto-Börse oder einen Bitcoin-Broker.</li>\n<li>Schick deine Anfrage ab. In meinem Angebot per E-Mail antwortest du einfach mit „Lightning“.</li>\n<li>Ich schicke dir eine Rechnung als Link und QR-Code über den Euro-Betrag.</li>\n<li>Scanne den QR-Code mit deiner Wallet und bestätige – fertig. Danach geht es wie gewohnt mit deinem Plan weiter.</li>\n</ol>\n<p class=\"ln-note\">Lieber klassisch? Die Überweisung bleibt natürlich weiterhin möglich.</p>";
  document.body.appendChild(pop);
})();
