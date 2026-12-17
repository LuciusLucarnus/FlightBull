(() => {
  "use strict";

  const shots = [
    {
      src: "app/store/screenshots/01-start.png",
      title: "Start",
      note: "X01, Cricket, Training und Gruppenspiele direkt auf dem Startbildschirm.",
      alt: "Startbildschirm von FlightBull 4.6 mit Kacheln für X01, Cricket, Training und Gruppenspiele und dem Eintrag Online spielen."
    },
    {
      src: "app/store/screenshots/02-spiel.png",
      title: "Spiel",
      note: "Anna 241, Ben 296. Eingabe für drei Darts, Korrektur direkt im Spiel.",
      alt: "Spielansicht von FlightBull 4.6: Anna ist am Zug und hat 241, Ben hat 296. Darunter die Eingabe für Dart 1, Dart 2 und Dart 3."
    },
    {
      src: "app/store/screenshots/03-statistik-heatmap.png",
      title: "Wurfbild",
      note: "Heatmap, Trefferzahlen und stärkste Zahlen auf einen Blick.",
      alt: "Wurfbild von FlightBull 4.6: Heatmap der Dartscheibe mit Trefferzahlen, Doppeln und Triples sowie den stärksten und schwächsten Zahlen."
    },
    {
      src: "app/store/screenshots/04-coach-trainingsplan.png",
      title: "Trainingsplan",
      note: "Schwache Doppel aus deinen Stats, mit passender Übung.",
      alt: "Trainingsplan von FlightBull 4.6: Dein Plan aus deinen Stats, schwache Doppel D3, D7 und D8, Training starten."
    },
    {
      src: "app/store/screenshots/05-rekorde.png",
      title: "Rekorde",
      note: "Persönliche Bestleistungen mit Datum und Verlauf.",
      alt: "Rekorde von FlightBull 4.6: Persönliche Bestleistungen mit Spielerauswahl, bestem Leg und Verlauf der letzten fünf Werte."
    },
    {
      src: "app/store/screenshots/06-botkarten.png",
      title: "Botkarten",
      note: "Karten sammeln: Jeder Bot hat eine Spielerkarte, die du in einem Leg gewinnst.",
      alt: "Botkarten von FlightBull 4.6: Kartensammlung mit Filtern und der Karte von Luke Littler, Profi Nummer 1."
    },
    {
      src: "app/store/screenshots/07-wrapped.png",
      title: "Wrapped",
      note: "Jahresrückblick in Folien, mit Jahresmotto und bestem Leg.",
      alt: "Wrapped-Jahresrückblick 2026 von FlightBull 4.6, Folie 8 von 8 mit dem Jahresmotto Konstanz schlägt Glück und dem besten Leg."
    }
  ];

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

  /* Gallery stage */
  const stageImage = document.getElementById("stage-img");
  const stageLink = document.getElementById("stage-link");
  const stageCaption = document.getElementById("stage-caption");
  const tabs = Array.from(document.querySelectorAll(".stage-tab"));
  if (stageImage && stageLink && stageCaption && tabs.length) {
    const showStage = (index) => {
      const shot = shots[index];
      if (!shot) return;
      stageImage.src = shot.src;
      stageImage.alt = shot.alt;
      stageLink.href = shot.src;
      stageLink.setAttribute("aria-label", "Screenshot groß öffnen: " + shot.title);
      stageCaption.textContent = shot.title + ": " + shot.note;
      tabs.forEach((tab) => {
        tab.setAttribute("aria-current", String(Number(tab.dataset.shot) === index));
      });
    };
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => showStage(Number(tab.dataset.shot)));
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

    const cleanup = () => {
      document.documentElement.classList.remove("lightbox-open", "dialog-open");
      if (lastTrigger && document.contains(lastTrigger)) {
        lastTrigger.focus({ preventScroll: true });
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
