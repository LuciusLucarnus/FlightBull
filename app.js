(() => {
  "use strict";

  /* Old one-page anchors move to their pages */
  const movedAnchors = {
    "#so-gehts": "funktionen.html",
    "#kamera": "kamera.html",
    "#galerie": "screenshots.html",
    "#pro": "pro.html",
    "#download": "download.html"
  };
  const movedTo = movedAnchors[window.location.hash];
  if (movedTo) {
    window.location.replace(movedTo);
    return;
  }

  const shots = [
    {
      src: "app/store/screenshots/01-spiel.png",
      title: "Spiel",
      alt: "Spielansicht von FlightBull 4.18: Anna ist am Zug und hat 401, Luke Littler 361. Beide Spielerkarten zeigen Figuren, darunter das Zahlenfeld mit Doppel und Dreifach."
    },
    {
      src: "app/store/screenshots/02-bots.png",
      title: "Bots",
      alt: "Bot-Liste von FlightBull 4.18: Profi-Bots mit Figuren. Luke Littler trägt das Kennzeichen Gratis-Test, Luke Humphries, Gian van Veen, Gerwyn Price und Stephen Bunting ein Pro-Schild."
    },
    {
      src: "app/store/screenshots/04-wurfbild.png",
      title: "Wurfbild",
      alt: "Wurfbild von FlightBull 4.18: Dartscheibe mit Heatmap, 390 Treffern, 93 daneben sowie 306 Single, 32 Doppel und 52 Triple."
    },
    {
      src: "app/store/screenshots/03-pro.png",
      title: "Pro",
      alt: "Pro-Seite in FlightBull 4.18: FlightBull Pro mit Figur von Luke Littler, Zurück und Zum Spiel, darunter der Tarif Pro als Abo mit Pro aus."
    },
    {
      src: "app/store/screenshots/05-coach.png",
      title: "Coach",
      alt: "Coach von FlightBull 4.18: 3 von 15 Lektionen erledigt, 4 frei und 10 mit Pro, nächste freie Lektion am 04.01.2027, darunter Stand und Wurf als verbrauchte Lektion."
    },
    {
      src: "app/store/screenshots/06-eigene-bots.png",
      title: "Eigene Bots",
      alt: "Eigene Bots in FlightBull 4.18: Trainings-Buddy mit Average 62,5 und Figur, Knopf Eigener Bot bauen."
    },
    {
      src: "app/store/screenshots/07-wrapped-chart.png",
      title: "Wrapped",
      alt: "Jahresrückblick von FlightBull 4.18: Folie Dein Jahr in Monaten mit Monats-Average 61 im November und 53 im Dezember."
    },
    {
      src: "app/store/screenshots/12-dgl.png",
      title: "Du gegen Littler",
      alt: "Du gegen Littler in FlightBull 4.18: Vergleich von 3-Dart-Average 54,2 zu 101,0, Checkout-Quote 13,2 zu 43,9 Prozent, 180er pro Leg und beste Aufnahme."
    },
    {
      src: "app/store/screenshots/13-export.png",
      title: "Export",
      alt: "Export in FlightBull 4.18: Statistik als Datei mit PDF exportieren und CSV exportieren."
    },
    {
      src: "app/store/screenshots/09-start.png",
      title: "Start",
      alt: "Startbildschirm von FlightBull 4.18 mit Kacheln für X01, Cricket, Training und Gruppenspiele."
    }
  ];

  const modes = [
    {
      line: "301 oder 501. Double-Out und Double-In.",
      chips: ["301", "501", "Double-Out", "Double-In"],
      shot: 0,
      cap: "Spiel"
    },
    {
      line: "Standard oder Cut Throat.",
      chips: ["Standard", "Cut Throat"],
      shot: 9,
      cap: "Start"
    },
    {
      line: "Fünf Spiele und ein Plan aus deinen Stats.",
      chips: ["121", "Around the Clock", "Bob's 27", "Catch 40", "Shanghai"],
      shot: 4,
      cap: "Coach"
    },
    {
      line: "Für 2 bis 8 Spieler, auch mit Bots.",
      chips: ["Elimination", "Killer", "Shanghai", "X01 Teams"],
      shot: 9,
      cap: "Start"
    },
    {
      line: "Server noch nicht online. Offline geht alles.",
      chips: ["Online-Räume", "Live-Lobby", "Online-Liga", "Zuschauer-Anzeige"],
      shot: 9,
      cap: "Start"
    },
    {
      line: "Jeder Bot mit eigener Figur. Luke Littler ist gratis.",
      chips: ["Leicht", "Mittel", "Stark", "Profi-Bots", "Eigene Bots"],
      shot: 1,
      cap: "Bots"
    }
  ];

  const fpData = [
    {
      line: "Für jedes Spiel. Für immer.",
      chips: ["Scoring", "Ein Leg", "Average", "Normale Bots", "Basis-Statistik", "5 Coach-Lektionen"],
      note: "Luke Littler ist als Profi-Bot gratis testbar.",
      cta: "APK holen",
      href: "app/FlightBull.apk",
      download: true,
      shot: 4,
      cap: "Coach",
      week: true
    },
    {
      line: "Mehr Tiefe. Ein Tarif.",
      chips: ["12 Profi-Bots", "Wurfbild", "Tiefere Statistik", "Coach ohne Limit", "Eigene Bots", "Jahres-Rückblick", "Export"],
      note: "Ein Abo, ein Tarif. In der App lokal als Test schaltbar, keine Zahlung.",
      cta: "Pro ansehen",
      href: "pro.html",
      shot: 3,
      cap: "Pro",
      week: false
    }
  ];

  const features = [
    {
      line: "12 Profis. Echte Stats.",
      chips: ["Luke Littler", "Luke Humphries", "Gerwyn Price", "Michael van Gerwen", "Gratis-Test"],
      note: "Luke Littler bleibt für alle spielbar. Die übrigen Profis öffnen sich mit Pro.",
      shot: 1,
      cap: "Profi-Bots"
    },
    {
      line: "Wo deine Darts landen.",
      chips: ["Heatmap", "Single", "Doppel", "Triple", "pro Zahl"],
      note: "Die Pro-Statistik zeigt die Aufteilung in Single, Doppel und Triple je Segment.",
      shot: 2,
      cap: "Wurfbild"
    },
    {
      line: "Mehr Tiefe in deinen Zahlen.",
      chips: ["Checkout-Quote", "Average-Verlauf", "Trends", "Formkurve", "Du gegen Littler"],
      note: "Basis-Statistik bleibt frei. Mit Pro kommen Vergleich, Verlauf und Trends dazu.",
      shot: 7,
      cap: "Du gegen Littler"
    },
    {
      line: "5 frei. Jede Woche +1.",
      chips: ["15 Lektionen", "5 frei", "+1 pro Woche", "Mit Pro ohne Limit"],
      note: "Ist der Vorrat voll, passiert nichts. Eine verbrauchte Lektion kommt nach einer Woche zurück.",
      shot: 4,
      cap: "Coach"
    },
    {
      line: "Dein Bot. Dein Average.",
      chips: ["Average 30 bis 120", "Eigener Name", "Bis zu 20 Bots"],
      note: "Der Trainings-Bot spielt auf dem Niveau, das du wählst.",
      shot: 5,
      cap: "Eigene Bots"
    },
    {
      line: "Dein Jahr auf einen Blick.",
      chips: ["12 Folien", "Monats-Chart", "Pro-Vergleich", "Als Bild teilen"],
      note: "Der Basis-Rückblick bleibt frei. Mit Pro kommen Chart und Littler-Vergleich dazu.",
      shot: 6,
      cap: "Jahres-Rückblick"
    },
    {
      line: "Deine Zahlen als Datei.",
      chips: ["PDF", "CSV", "Head-to-Head gegen Freunde"],
      note: "PDF und CSV landen auf dem Gerät. Der Head-to-Head-Verlauf zeigt Siege, Average und beste Legs gegen Freunde.",
      shot: 8,
      cap: "Export"
    }
  ];

  const steps = [
    "Handy-Kamera oder Webcam.",
    "Vier Punkte antippen, dann das leere Board.",
    "Sichere Treffer werden automatisch eingetragen. Handeingabe bleibt."
  ];

  const wireTabs = (tabs, panel, onSelect) => {
    const select = (index, moveFocus) => {
      const tab = tabs[index];
      if (!tab) return;
      tabs.forEach((item, i) => {
        const active = i === index;
        item.setAttribute("aria-selected", String(active));
        item.tabIndex = active ? 0 : -1;
      });
      if (panel) panel.setAttribute("aria-labelledby", tab.id);
      onSelect(index, tab);
      if (moveFocus) tab.focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => select(index, false));
      tab.addEventListener("keydown", (event) => {
        let next = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        select(next, true);
      });
    });

    select(0, false);
  };

  const setShot = (img, link, cap, shot, caption) => {
    img.src = shot.src;
    img.alt = shot.alt;
    link.href = shot.src;
    link.dataset.shot = String(shots.indexOf(shot));
    link.setAttribute("aria-label", "Screenshot groß öffnen: " + shot.title);
    if (cap) cap.textContent = caption || shot.title;
  };

  /* Mobile menu */
  const menu = document.getElementById("menu");
  const menuButton = document.querySelector(".menu-button");
  if (menu && menuButton) {
    const closeMenu = () => {
      if (menu.open && typeof menu.close === "function") {
        menu.close();
      } else {
        menu.removeAttribute("open");
        document.documentElement.classList.remove("dialog-open");
      }
    };
    menuButton.addEventListener("click", () => {
      if (typeof menu.showModal === "function") {
        if (!menu.open) menu.showModal();
      } else {
        menu.setAttribute("open", "");
      }
      document.documentElement.classList.add("dialog-open");
    });
    menu.querySelector("[data-menu-close]").addEventListener("click", closeMenu);
    menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    menu.addEventListener("click", (event) => {
      if (event.target === menu) closeMenu();
    });
    menu.addEventListener("close", () => {
      document.documentElement.classList.remove("dialog-open");
      menuButton.focus({ preventScroll: true });
    });
  }

  /* Free vs Pro (Startseite) */
  const fpTabs = Array.from(document.querySelectorAll(".fp-tab"));
  const fpPanel = document.getElementById("fp-panel");
  if (fpTabs.length === fpData.length && fpPanel) {
    const line = document.getElementById("fp-line");
    const chips = document.getElementById("fp-chips");
    const note = document.getElementById("fp-note");
    const cta = document.getElementById("fp-cta");
    const week = document.getElementById("fp-week");
    const image = document.getElementById("fp-img");
    const link = document.getElementById("fp-link");
    const cap = document.getElementById("fp-cap");

    wireTabs(fpTabs, fpPanel, (index) => {
      const data = fpData[index];
      line.textContent = data.line;
      chips.replaceChildren(...data.chips.map((text) => {
        const item = document.createElement("li");
        item.textContent = text;
        return item;
      }));
      note.textContent = data.note;
      cta.textContent = data.cta;
      cta.href = data.href;
      if (data.download) cta.setAttribute("download", "");
      else cta.removeAttribute("download");
      week.hidden = !data.week;
      setShot(image, link, cap, shots[data.shot], data.cap);
    });
  }

  /* Mode explorer */
  const modeTabs = Array.from(document.querySelectorAll(".mode-tab"));
  const modePanel = document.getElementById("mode-panel");
  if (modeTabs.length === modes.length && modePanel) {
    const line = document.getElementById("mode-line");
    const chips = document.getElementById("mode-chips");
    const image = document.getElementById("mode-img");
    const link = document.getElementById("mode-link");
    const cap = document.getElementById("mode-cap");

    wireTabs(modeTabs, modePanel, (index) => {
      const mode = modes[index];
      line.textContent = mode.line;
      chips.replaceChildren(...mode.chips.map((text) => {
        const item = document.createElement("li");
        item.textContent = text;
        return item;
      }));
      setShot(image, link, cap, shots[mode.shot], mode.cap);
    });
  }

  /* Pro-Features (pro.html) */
  const featureTabs = Array.from(document.querySelectorAll(".feature-tab"));
  const featurePanel = document.getElementById("feature-panel");
  if (featureTabs.length === features.length && featurePanel) {
    const line = document.getElementById("feature-line");
    const chips = document.getElementById("feature-chips");
    const note = document.getElementById("feature-note");
    const image = document.getElementById("feature-img");
    const link = document.getElementById("feature-link");
    const cap = document.getElementById("feature-cap");

    wireTabs(featureTabs, featurePanel, (index) => {
      const data = features[index];
      line.textContent = data.line;
      chips.replaceChildren(...data.chips.map((text) => {
        const item = document.createElement("li");
        item.textContent = text;
        return item;
      }));
      note.textContent = data.note;
      setShot(image, link, cap, shots[data.shot], data.cap);
    });
  }

  /* Camera steps */
  const stepTabs = Array.from(document.querySelectorAll(".step-tile"));
  const stepPanel = document.getElementById("step-panel");
  if (stepTabs.length === steps.length && stepPanel) {
    wireTabs(stepTabs, stepPanel, (index) => {
      stepPanel.textContent = steps[index];
    });
  }

  /* Gallery */
  const galleryTabs = Array.from(document.querySelectorAll(".gallery-tab"));
  const stagePanel = document.getElementById("stage-panel");
  if (galleryTabs.length === shots.length && stagePanel) {
    const stageImage = document.getElementById("stage-img");
    const stageLink = document.getElementById("stage-link");
    const stageCaption = document.getElementById("stage-caption");
    const stageCount = document.getElementById("stage-count");

    wireTabs(galleryTabs, stagePanel, (index) => {
      const shot = shots[index];
      stageImage.src = shot.src;
      stageImage.alt = shot.alt;
      stageLink.href = shot.src;
      stageLink.dataset.shot = String(index);
      stageLink.setAttribute("aria-label", shot.title + " groß öffnen");
      stageCaption.textContent = shot.title;
      stageCount.textContent = (index + 1) + " / " + shots.length;
    });
  }

  /* Lightbox */
  const lightbox = document.getElementById("lightbox");
  if (lightbox) {
    const image = document.getElementById("lightbox-img");
    const title = document.getElementById("lightbox-title");
    const count = document.getElementById("lightbox-count");
    const closeButton = lightbox.querySelector("[data-lightbox-close]");
    const prevButton = lightbox.querySelector("[data-lightbox-prev]");
    const nextButton = lightbox.querySelector("[data-lightbox-next]");
    let current = 0;
    let lastTrigger = null;

    const render = () => {
      const shot = shots[current];
      image.src = shot.src;
      image.alt = shot.alt;
      title.textContent = shot.title;
      count.textContent = (current + 1) + " / " + shots.length;
    };

    const step = (delta) => {
      current = (current + delta + shots.length) % shots.length;
      render();
    };

    const cleanup = () => {
      document.documentElement.classList.remove("lightbox-open", "dialog-open");
      if (lastTrigger && document.contains(lastTrigger)) {
        lastTrigger.focus({ preventScroll: true });
      }
    };

    const openLightbox = (index, trigger) => {
      current = index;
      lastTrigger = trigger || null;
      render();
      if (typeof lightbox.showModal === "function") {
        if (!lightbox.open) lightbox.showModal();
      } else {
        lightbox.setAttribute("open", "");
      }
      document.documentElement.classList.add("lightbox-open", "dialog-open");
    };

    const closeLightbox = () => {
      if (lightbox.open && typeof lightbox.close === "function") {
        lightbox.close();
      } else {
        lightbox.removeAttribute("open");
        cleanup();
      }
    };

    document.querySelectorAll("a.shot-link[data-shot]").forEach((link) => {
      link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        const index = Number(link.dataset.shot);
        if (Number.isNaN(index) || !shots[index]) return;
        event.preventDefault();
        openLightbox(index, link);
      });
    });

    closeButton.addEventListener("click", closeLightbox);
    prevButton.addEventListener("click", () => step(-1));
    nextButton.addEventListener("click", () => step(1));
    lightbox.addEventListener("close", cleanup);
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) closeLightbox();
    });
    lightbox.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        step(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        step(1);
      }
    });
  }
})();
