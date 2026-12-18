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
      src: "app/store/screenshots/01-start.png",
      title: "Start",
      alt: "Startbildschirm von FlightBull 4.13 mit Kacheln für X01, Cricket, Training und Gruppenspiele und dem Eintrag Online spielen."
    },
    {
      src: "app/store/screenshots/02-spiel.png",
      title: "Spiel",
      alt: "Spielansicht von FlightBull 4.13: Anna ist am Zug und hat 148, Bot Mittel hat 256. Darunter das Zahlenfeld mit Doppel und Dreifach."
    },
    {
      src: "app/store/screenshots/03-statistik-heatmap.png",
      title: "Wurfbild",
      alt: "Wurfbild von FlightBull 4.13: Dartscheibe mit Heatmap, Treffern, Doppeln und Triples sowie den schwächsten und stärksten Zahlen."
    },
    {
      src: "app/store/screenshots/04-coach-trainingsplan.png",
      title: "Trainingsplan",
      alt: "Trainingsplan von FlightBull 4.13: Dein Plan aus deinen Stats, schwache Doppel D3, D7 und D8, Training starten."
    },
    {
      src: "app/store/screenshots/05-rekorde.png",
      title: "Rekorde",
      alt: "Rekorde von FlightBull 4.13: Persönliche Bestleistungen mit Spielerauswahl Anna, bestem Leg mit 9 Darts und Verlauf der letzten fünf Werte."
    },
    {
      src: "app/store/screenshots/06-botkarten.png",
      title: "Botkarten",
      alt: "Botkarten von FlightBull 4.13: Kartensammlung mit Filtern, 4 von 27 Karten freigeschaltet und der Karte von Luke Littler, Profi Nummer 1."
    },
    {
      src: "app/store/screenshots/07-wrapped.png",
      title: "Wrapped",
      alt: "Wrapped-Jahresrückblick 2026 von FlightBull 4.13, Folie 8 von 8 mit dem Jahresmotto Konstanz schlägt Glück und dem besten Leg."
    }
  ];

  const modes = [
    {
      line: "301 oder 501. Double-Out und Double-In.",
      chips: ["301", "501", "Double-Out", "Double-In"],
      shot: 1,
      cap: "Spiel"
    },
    {
      line: "Standard oder Cut Throat.",
      chips: ["Standard", "Cut Throat"],
      shot: 0,
      cap: "Start"
    },
    {
      line: "Fünf Spiele und ein Plan aus deinen Stats.",
      chips: ["121", "Around the Clock", "Bob's 27", "Catch 40", "Shanghai"],
      shot: 3,
      cap: "Trainingsplan"
    },
    {
      line: "Für 2 bis 8 Spieler, auch mit Bots.",
      chips: ["Elimination", "Killer", "Shanghai", "X01 Teams"],
      shot: 0,
      cap: "Start"
    },
    {
      line: "Server noch nicht online. Offline geht alles.",
      chips: ["Online-Räume", "Live-Lobby", "Online-Liga", "Zuschauer-Anzeige"],
      shot: 0,
      cap: "Start"
    },
    {
      line: "Jeder Bot hat eine Spielerkarte. Schlag ihn in einem Leg.",
      chips: ["Leicht", "Mittel", "Stark", "Hausmarken", "Profi-Bots"],
      shot: 5,
      cap: "Botkarten"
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
      const shot = shots[mode.shot];
      line.textContent = mode.line;
      chips.replaceChildren(...mode.chips.map((text) => {
        const item = document.createElement("li");
        item.textContent = text;
        return item;
      }));
      image.src = shot.src;
      image.alt = shot.alt;
      link.href = shot.src;
      link.dataset.shot = String(mode.shot);
      link.setAttribute("aria-label", "Screenshot groß öffnen: " + shot.title);
      cap.textContent = mode.cap;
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
