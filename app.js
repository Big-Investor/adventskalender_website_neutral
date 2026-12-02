(function () {
  "use strict";

  var R = window.RAETSEL || { tage: [] };
  var KEY = "raetsel-" + R.jahr;
  var vorschau = /[?&]preview=1(&|$)/.test(location.search) || location.hash === "#preview";
  var st = laden();
  var offenerTag = 0;
  var hinweisTimer;

  var raster = document.getElementById("raster");
  var karte = document.getElementById("karte");
  var inhalt = document.getElementById("karteInhalt");
  var regler = document.getElementById("testTag");

  // ---------- Hilfen ----------

  function el(tag, attribute, kinder) {
    var e = document.createElement(tag);
    Object.keys(attribute || {}).forEach(function (k) {
      if (k === "text") e.textContent = attribute[k];
      else e.setAttribute(k, attribute[k]);
    });
    [].concat(kinder).forEach(function (k) {
      if (k !== null && k !== undefined && k !== false) e.append(k);
    });
    return e;
  }

  function symbol(pfad) {
    var ns = "http://www.w3.org/2000/svg";
    var s = document.createElementNS(ns, "svg");
    var p = document.createElementNS(ns, "path");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    p.setAttribute("d", pfad);
    s.append(p);
    return s;
  }
  var SCHLOSS = "M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3";
  var HAKEN = "M5 12.5l4.5 4.5L19 7.5";

  // ---------- Spielstand ----------

  function laden() {
    var leer = { geloest: {}, aufgedeckt: {}, versuche: {}, testTag: null };
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && typeof s === "object") {
        ["geloest", "aufgedeckt", "versuche"].forEach(function (k) {
          if (!s[k] || typeof s[k] !== "object") s[k] = {};
        });
        if (typeof s.testTag !== "number") s.testTag = null;
        return s;
      }
    } catch (e) { /* kein Speicher: Seite läuft trotzdem */ }
    return leer;
  }

  function speichern() {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ohne Speicher */ }
  }

  // ---------- Datum ----------

  function testModus() { return vorschau && st.testTag !== null; }

  function freigeschaltetBis() {
    if (testModus()) return st.testTag;
    var n = new Date(), j = n.getFullYear();
    if (j < R.jahr || (j === R.jahr && n.getMonth() < 11)) return 0;
    return j === R.jahr ? Math.min(n.getDate(), 24) : 24;
  }

  function heute() {
    if (testModus()) return st.testTag;
    var n = new Date();
    return n.getFullYear() === R.jahr && n.getMonth() === 11 && n.getDate() <= 24 ? n.getDate() : 0;
  }

  // ---------- Antwortprüfung ----------

  function varianten(s) {
    var a = s.toLowerCase().replace(/ß/g, "ss");
    var umlaute = a.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");
    return [umlaute, a].map(function (x) {
      return x.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
    });
  }

  function hoechstensEinFehler(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    var x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1);
  }

  function istRichtig(eingabe, antworten) {
    var e = varianten(eingabe);
    return antworten.some(function (antwort) {
      return varianten(antwort).some(function (a) {
        return e.some(function (x) {
          return x === a || (a.length >= 6 && /\D/.test(a) && hoechstensEinFehler(x, a));
        });
      });
    });
  }

  // ---------- Raster und Kopf ----------

  function reihenfolge() {
    var tage = R.tage.slice().sort(function (a, b) { return a.tag - b.tag; });
    if (!R.durchmischen) return tage;
    var rest = tage.filter(function (t) { return t.tag !== 24; });
    var seed = R.jahr | 0;
    function zufall() { // mulberry32
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    for (var i = rest.length - 1; i > 0; i--) {
      var j = Math.floor(zufall() * (i + 1)), x = rest[i];
      rest[i] = rest[j];
      rest[j] = x;
    }
    return rest.concat(tage.filter(function (t) { return t.tag === 24; }));
  }

  function zustand(tag) {
    if (tag > freigeschaltetBis()) return "gesperrt";
    if (st.geloest[tag]) return "geloest";
    return st.aufgedeckt[tag] ? "aufgedeckt" : "offen";
  }

  var BESCHREIBUNG = { gesperrt: "gesperrt", geloest: "gelöst", aufgedeckt: "aufgedeckt", offen: "offen" };

  function tuer(t) {
    var z = zustand(t.tag), istHeute = t.tag === heute();
    var kinder = [
      z === "geloest" ? symbol(HAKEN) : el("span", { class: "nr", text: t.tag }),
      z === "gesperrt" ? symbol(SCHLOSS) : null,
      istHeute ? el("span", { class: "etikett", text: "heute" }) : null
    ];
    var b = el("button", {
      type: "button",
      class: "tuer " + z + (istHeute ? " heute" : ""),
      "data-tag": t.tag,
      "aria-label": "Türchen " + t.tag + ", " + BESCHREIBUNG[z] + (istHeute ? ", heute" : "")
    }, kinder);
    b.addEventListener("click", function () { klick(t); });
    return b;
  }

  function zeichne() {
    var bis = freigeschaltetBis();
    var geloest = R.tage.filter(function (t) { return st.geloest[t.tag]; }).length;
    raster.replaceChildren.apply(raster, reihenfolge().map(tuer));
    document.getElementById("status").textContent =
      bis === 0 ? "Das erste Türchen öffnet sich am 1. Dezember." :
      bis < 24 ? "Offen sind die Türchen 1 bis " + bis + "." : "Alle Türchen sind offen.";
    document.getElementById("zaehler").textContent =
      geloest >= 24 ? "Alle 24 Rätsel gelöst" : geloest + " von 24 gelöst";
    if (vorschau) {
      regler.value = bis;
      document.getElementById("testAnzeige").textContent = bis === 0 ? "vor dem 1. Dezember" : bis + ". Dezember";
    }
  }

  function klick(t) {
    if (t.tag > freigeschaltetBis()) {
      var h = document.getElementById("hinweis");
      h.textContent = "Dieses Türchen öffnet sich am " + t.tag + ". Dezember";
      clearTimeout(hinweisTimer);
      hinweisTimer = setTimeout(function () { h.textContent = ""; }, 4000);
      return;
    }
    oeffneKarte(t);
  }

  // ---------- Karte ----------

  function schliesse() {
    if (karte.close) karte.close(); else karte.removeAttribute("open");
    nachSchliessen();
  }

  function nachSchliessen() {
    var b = offenerTag && raster.querySelector('[data-tag="' + offenerTag + '"]');
    offenerTag = 0;
    if (b) b.focus();
  }

  function oeffneKarte(t) {
    var tippOffen = false;
    var eingabe = el("input", { type: "text", id: "antwort", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
    var formular = el("form", { class: "formular" }, [
      el("label", { for: "antwort", text: "Deine Antwort" }),
      el("div", { class: "zeile" }, [eingabe, el("button", { type: "submit", class: "knopf", text: "Prüfen" })])
    ]);
    var rueck = el("div", { class: "rueck", role: "status" });
    var tippKnopf = el("button", { type: "button", class: "knopf zweit", text: "Tipp" });
    var loesKnopf = el("button", { type: "button", class: "knopf zweit", text: "Lösung verraten" });
    var hilfen = el("div", { class: "hilfen" }, [tippKnopf, loesKnopf]);
    var tippText = el("p", { class: "tipp", text: t.tipp || "" });
    var zu = el("button", { type: "button", class: "zu", "aria-label": "Schließen", text: "×" });

    function meldung(kopf, extra) {
      rueck.replaceChildren(el("p", { class: "kopf", text: kopf }));
      if (t.loesung && extra) rueck.append(el("p", { text: t.loesung }));
    }

    function zeige() {
      var fertig = st.geloest[t.tag] || st.aufgedeckt[t.tag], v = st.versuche[t.tag] || 0;
      formular.hidden = hilfen.hidden = !!fertig;
      tippKnopf.hidden = !t.tipp || v < 1 || tippOffen;
      tippText.hidden = !tippOffen;
      loesKnopf.hidden = v < 3;
      if (st.geloest[t.tag]) meldung("Richtig", true);
      else if (st.aufgedeckt[t.tag]) meldung("Die Lösung: " + t.antworten[0], true);
    }

    formular.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var text = eingabe.value.trim();
      if (!text) { meldung("Gib zuerst eine Antwort ein"); return; }
      if (istRichtig(text, t.antworten)) {
        st.geloest[t.tag] = true;
        speichern();
        zeige();
        zeichne();
        zu.focus();
      } else {
        st.versuche[t.tag] = (st.versuche[t.tag] || 0) + 1;
        speichern();
        meldung("Nicht ganz, versuch es noch einmal");
        zeige();
        eingabe.select();
      }
    });
    tippKnopf.addEventListener("click", function () { tippOffen = true; zeige(); });
    loesKnopf.addEventListener("click", function () {
      st.aufgedeckt[t.tag] = true;
      speichern();
      zeige();
      zeichne();
      zu.focus();
    });
    zu.addEventListener("click", schliesse);

    inhalt.replaceChildren(zu, el("h2", { text: "Türchen " + t.tag }), el("p", { class: "frage", text: t.frage }),
      formular, rueck, tippText, hilfen);
    zeige();
    offenerTag = t.tag;
    if (karte.showModal) karte.showModal(); else karte.setAttribute("open", "");
    (formular.hidden ? zu : eingabe).focus();
  }

  karte.addEventListener("click", function (ev) { if (ev.target === karte) schliesse(); });
  karte.addEventListener("close", nachSchliessen);

  // ---------- Vorschau-Leiste ----------

  if (vorschau) {
    document.getElementById("vorschau").hidden = false;
    regler.addEventListener("input", function () {
      st.testTag = +regler.value;
      speichern();
      zeichne();
    });
    document.getElementById("zuruecksetzen").addEventListener("click", function () {
      st = { geloest: {}, aufgedeckt: {}, versuche: {}, testTag: null };
      try { localStorage.removeItem(KEY); } catch (e) { /* ohne Speicher */ }
      if (karte.open) schliesse();
      zeichne();
    });
  }

  // ---------- Start ----------

  (function pruefeDaten() {
    var anzahl = {};
    R.tage.forEach(function (t) {
      anzahl[t.tag] = (anzahl[t.tag] || 0) + 1;
      if (!t.frage || !t.antworten || !t.antworten.length) console.warn("Türchen " + t.tag + ": frage oder antworten fehlen");
    });
    for (var i = 1; i <= 24; i++) {
      if (anzahl[i] !== 1) console.warn("Türchen " + i + " kommt " + (anzahl[i] || 0) + "-mal vor");
    }
  })();

  if (R.titel) {
    document.title = R.titel;
    document.getElementById("titel").textContent = R.titel;
  }
  document.getElementById("name").textContent = R.name || "Dein Rätselkalender";
  if (R.von) document.getElementById("von").textContent = "Von " + R.von;
  zeichne();
})();
