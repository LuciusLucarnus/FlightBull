(() => {
  "use strict";

  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const prefersReducedMotion = () => reduceQuery.matches;

  // Galerie-Leiste: seitenweise scrollen, Buttons je nach Position aktiv
  const track = document.getElementById("gallery-track");
  const controls = document.querySelector("[data-gallery-controls]");
  if (track && controls) {
    const prev = controls.querySelector("[data-gallery-prev]");
    const next = controls.querySelector("[data-gallery-next]");
    controls.hidden = false;

    const itemStep = () => {
      const first = track.querySelector(".gallery-item");
      if (!first) return track.clientWidth * 0.8;
      const second = first.nextElementSibling;
      if (second) return second.getBoundingClientRect().left - first.getBoundingClientRect().left;
      const styles = window.getComputedStyle(track);
      const gap = parseFloat(styles.columnGap) || parseFloat(styles.gap) || 0;
      return first.getBoundingClientRect().width + gap;
    };

    const updateButtons = () => {
      const max = track.scrollWidth - track.clientWidth;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max - 2;
    };

    const scrollByItem = (direction) => {
      track.scrollBy({
        left: direction * itemStep(),
        behavior: prefersReducedMotion() ? "auto" : "smooth"
      });
    };

    prev.addEventListener("click", () => scrollByItem(-1));
    next.addEventListener("click", () => scrollByItem(1));
    track.addEventListener("scroll", () => window.requestAnimationFrame(updateButtons), { passive: true });
    window.addEventListener("resize", updateButtons);
    updateButtons();
  }

  // Galerie-Lightbox
  const dialog = document.getElementById("lightbox");
  const shots = Array.from(document.querySelectorAll(".shot"));
  if (!dialog || shots.length === 0) return;

  const image = document.getElementById("lightbox-img");
  const title = document.getElementById("lightbox-title");
  const count = document.getElementById("lightbox-count");
  const closeButton = dialog.querySelector("[data-lightbox-close]");
  const prevLightbox = dialog.querySelector("[data-lightbox-prev]");
  const nextLightbox = dialog.querySelector("[data-lightbox-next]");

  const slides = shots.map((shot) => {
    const thumb = shot.querySelector("img");
    const label = shot.querySelector(".shot-title");
    return {
      src: shot.getAttribute("href"),
      alt: thumb ? thumb.alt : "",
      title: label ? label.textContent.trim() : ""
    };
  });

  let index = 0;

  function pad(number) {
    return String(number).padStart(2, "0");
  }

  function render() {
    const slide = slides[index];
    image.src = slide.src;
    image.alt = slide.alt;
    title.textContent = slide.title;
    count.textContent = pad(index + 1) + " / " + pad(slides.length);
  }

  function step(delta) {
    index = (index + delta + slides.length) % slides.length;
    render();
  }

  function openLightbox(nextIndex) {
    index = (nextIndex + slides.length) % slides.length;
    render();
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    document.documentElement.classList.add("lightbox-open");
  }

  function closeLightbox() {
    if (dialog.open && typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
    document.documentElement.classList.remove("lightbox-open");
  }

  shots.forEach((shot, position) => {
    shot.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      openLightbox(position);
    });
  });

  closeButton.addEventListener("click", closeLightbox);
  prevLightbox.addEventListener("click", () => step(-1));
  nextLightbox.addEventListener("click", () => step(1));

  dialog.addEventListener("close", () => {
    document.documentElement.classList.remove("lightbox-open");
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeLightbox();
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    }
  });
})();
