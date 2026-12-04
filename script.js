(() => {
  "use strict";

  /* EDIT THIS CONFIG: all personal profile, contact and social data lives here. */
  const CARD_CONFIG = {
    profile: {
      name: "John Doe",
      role: "Étudiant",
      description: "Ajoutez une phrase qui présente vos projets et ce qui vous anime.",
      photo: "assets/profile-demo.png",
      photoAlt: "Portrait de démonstration issu du visuel de profil Brandak"
    },
    contact: {
      email: "bonjour@example.com",
      phone: "+000 00 000 000"
    },
    socials: [
      { network: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/" },
      { network: "github", label: "GitHub", url: "https://github.com/" },
      { network: "instagram", label: "Instagram", url: "https://www.instagram.com/" },
      { network: "x", label: "X", url: "https://x.com/" }
    ],
    assets: { qrCode: "assets/brandak-qr.png" },
    theme: { brand: "#192b56", brandDeep: "#293a63", accent: "#f6cf32" },
    // Leave blank to encode the current page URL after deployment.
    cardUrl: ""
  };
  const DEFAULT_CONFIG = JSON.parse(JSON.stringify(CARD_CONFIG));
  const STORAGE_KEY = "brandak-card-settings-v1";

  const $ = (id) => document.getElementById(id);
  const stage = $("cardStage");
  const cardInner = $("cardInner");
  const front = $("cardFront");
  const back = $("cardBack");
  const frontFlipButton = $("flipToBack");
  const backFlipButton = $("flipToFront");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let isFlipped = false;
  let animationFrame = 0;
  let moonSweepTimer = 0;

  function setText(id, value) {
    const node = $(id);
    if (node) node.textContent = value;
  }

  function setOptionalImage(image, src, fallback) {
    if (!image || !src) return;
    if (image.getAttribute("src") === src) return;
    image.onerror = () => {
      image.hidden = true;
      if (fallback) fallback.hidden = false;
    };
    image.onload = () => {
      image.hidden = false;
      if (fallback) fallback.hidden = true;
    };
    image.src = src;
  }

  function hydrateConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || typeof saved !== "object") return;
      if (saved.profile) Object.assign(CARD_CONFIG.profile, saved.profile);
      if (saved.contact) Object.assign(CARD_CONFIG.contact, saved.contact);
      if (Array.isArray(saved.socials)) CARD_CONFIG.socials = saved.socials;
      if (saved.theme) Object.assign(CARD_CONFIG.theme, saved.theme);
      if (typeof saved.cardUrl === "string") CARD_CONFIG.cardUrl = safeExternalUrl(saved.cardUrl);
    } catch {
      // Storage can be unavailable in private or restricted browsing modes.
    }
  }

  function validColor(value, fallback) {
    return /^#[\da-f]{6}$/i.test(value || "") ? value : fallback;
  }

  function applyTheme() {
    const root = document.documentElement;
    const theme = CARD_CONFIG.theme;
    root.style.setProperty("--brand", validColor(theme.brand, DEFAULT_CONFIG.theme.brand));
    root.style.setProperty("--brand-deep", validColor(theme.brandDeep, DEFAULT_CONFIG.theme.brandDeep));
    root.style.setProperty("--brand-2", validColor(theme.accent, DEFAULT_CONFIG.theme.accent));
  }

  function persistConfig() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        profile: CARD_CONFIG.profile,
        contact: CARD_CONFIG.contact,
        socials: CARD_CONFIG.socials,
        theme: CARD_CONFIG.theme,
        cardUrl: CARD_CONFIG.cardUrl
      }));
      setText("saveState", "Enregistré sur cet appareil");
    } catch {
      setText("saveState", "Stockage indisponible — les changements restent actifs");
    }
  }

  function fillSettings() {
    $("editName").value = CARD_CONFIG.profile.name;
    $("editRole").value = CARD_CONFIG.profile.role;
    $("editDescription").value = CARD_CONFIG.profile.description;
    $("editEmail").value = CARD_CONFIG.contact.email;
    $("editPhone").value = CARD_CONFIG.contact.phone;
    $("editCardUrl").value = CARD_CONFIG.cardUrl;
    $("editBrand").value = validColor(CARD_CONFIG.theme.brand, DEFAULT_CONFIG.theme.brand);
    $("editBrandDeep").value = validColor(CARD_CONFIG.theme.brandDeep, DEFAULT_CONFIG.theme.brandDeep);
    $("editAccent").value = validColor(CARD_CONFIG.theme.accent, DEFAULT_CONFIG.theme.accent);

    document.querySelectorAll("[data-social-network]").forEach((input) => {
      const entry = CARD_CONFIG.socials.find((social) => social.network === input.dataset.socialNetwork);
      input.value = entry?.url || "";
    });
  }

  function readSettings() {
    CARD_CONFIG.profile.name = $("editName").value.trim();
    CARD_CONFIG.profile.role = $("editRole").value.trim();
    CARD_CONFIG.profile.description = $("editDescription").value.trim();
    CARD_CONFIG.contact.email = $("editEmail").value.trim();
    CARD_CONFIG.contact.phone = $("editPhone").value.trim();
    CARD_CONFIG.cardUrl = safeExternalUrl($("editCardUrl").value.trim());
    CARD_CONFIG.theme.brand = $("editBrand").value;
    CARD_CONFIG.theme.brandDeep = $("editBrandDeep").value;
    CARD_CONFIG.theme.accent = $("editAccent").value;

    document.querySelectorAll("[data-social-network]").forEach((input) => {
      const network = input.dataset.socialNetwork;
      const existing = CARD_CONFIG.socials.find((social) => social.network === network);
      if (existing) existing.url = input.value.trim();
      else CARD_CONFIG.socials.push({ network, label: input.labels?.[0]?.textContent.trim() || network, url: input.value.trim() });
    });

    applyTheme();
    renderProfile();
    persistConfig();
  }

  function setupSettings() {
    const form = $("settingsForm");
    const panel = $("settingsPanel");
    const toggle = $("toggleSettings");
    const studio = $("studio");

    fillSettings();
    form.addEventListener("submit", (event) => event.preventDefault());
    form.addEventListener("input", (event) => {
      if (event.target.id !== "editPhoto") readSettings();
    });
    $("editCardUrl").addEventListener("change", renderQr);

    $("editPhoto").addEventListener("change", (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/") || file.size > 1_500_000) {
        setText("saveState", "Choisissez une image de moins de 1,5 Mo");
        event.target.value = "";
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        CARD_CONFIG.profile.photo = String(reader.result);
        CARD_CONFIG.profile.photoAlt = `Portrait de ${CARD_CONFIG.profile.name || "votre profil"}`;
        renderProfile();
        persistConfig();
      };
      reader.readAsDataURL(file);
    });

    $("resetSettings").addEventListener("click", () => {
      Object.assign(CARD_CONFIG.profile, JSON.parse(JSON.stringify(DEFAULT_CONFIG.profile)));
      Object.assign(CARD_CONFIG.contact, JSON.parse(JSON.stringify(DEFAULT_CONFIG.contact)));
      CARD_CONFIG.socials = JSON.parse(JSON.stringify(DEFAULT_CONFIG.socials));
      Object.assign(CARD_CONFIG.theme, JSON.parse(JSON.stringify(DEFAULT_CONFIG.theme)));
      CARD_CONFIG.cardUrl = DEFAULT_CONFIG.cardUrl;
      $("editPhoto").value = "";
      try { localStorage.removeItem(STORAGE_KEY); } catch { /* Ignore unavailable storage. */ }
      applyTheme();
      fillSettings();
      renderProfile();
      renderQr();
      setText("saveState", "Exemples restaurés");
    });

    toggle.addEventListener("click", () => {
      const isOpen = panel.hidden;
      panel.hidden = !isOpen;
      studio.classList.toggle("settings-collapsed", !isOpen);
      document.body.classList.toggle("settings-open", isOpen);
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Masquer les réglages" : "Ouvrir les réglages");
    });
  }

  function initials(name) {
    return String(name || "").trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "ID";
  }

  const socialIcons = {
    linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10v6M8 7.5v.1M11.5 16v-6h3v1.3a2.3 2.3 0 0 1 4 1.5V16M11.5 12.1c.4-1.3 1.3-2.1 2.7-2.1"/></svg>',
    github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 19.5c-4.2 1.3-4.2-2.1-5.9-2.5M14.5 21v-3.2a2.8 2.8 0 0 0-.8-2.2c2.7-.3 5.5-1.3 5.5-6a4.7 4.7 0 0 0-1.3-3.3 4.4 4.4 0 0 0-.1-3.3s-1.1-.3-3.4 1.3a11.7 11.7 0 0 0-6.2 0C6 2.7 4.9 3 4.9 3a4.4 4.4 0 0 0-.1 3.3 4.7 4.7 0 0 0-1.3 3.3c0 4.7 2.8 5.7 5.5 6a2.8 2.8 0 0 0-.8 2.2V21"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="3.7"/><path d="M17.6 6.7h.1"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 4.5 19.5 19.5M19.5 4.5 4.5 19.5"/><path d="M6.3 4.5h4.2l7.2 15h-4.2z"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13.8a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.7 1.7"/><path d="M14 10.2a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 19l1.7-1.7"/></svg>'
  };

  function renderProfile() {
    const { profile, contact } = CARD_CONFIG;
    setText("profileName", profile.name);
    setText("profileRole", profile.role);
    setText("profileDescription", profile.description);
    setText("emailValue", contact.email);
    setText("phoneValue", contact.phone);
    setText("portraitFallback", initials(profile.name));

    const photo = $("portraitImage");
    photo.alt = profile.photoAlt || `Portrait de ${profile.name}`;
    setOptionalImage(photo, profile.photo, $("portraitFallback"));

    const emailLink = $("emailLink");
    emailLink.hidden = !contact.email.trim();
    emailLink.href = `mailto:${contact.email.trim()}`;
    emailLink.setAttribute("aria-label", `Écrire à ${contact.email}, dans un nouvel onglet`);

    const phoneLink = $("phoneLink");
    const phoneNumber = contact.phone.replace(/[^+\d]/g, "");
    phoneLink.hidden = !phoneNumber;
    phoneLink.href = `tel:${phoneNumber}`;
    phoneLink.setAttribute("aria-label", `Appeler le ${contact.phone}, dans un nouvel onglet`);

    renderSocials();
  }

  function renderSocials() {
    const list = $("socialLinks");
    list.replaceChildren();

    CARD_CONFIG.socials.forEach((social) => {
      const safeUrl = safeExternalUrl(social.url);
      if (!safeUrl) return;
      const anchor = document.createElement("a");
      anchor.className = "social-link";
      anchor.href = safeUrl;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      anchor.setAttribute("aria-label", `${social.label}, s’ouvre dans un nouvel onglet`);
      anchor.title = social.label;
      anchor.innerHTML = socialIcons[social.network] || socialIcons.link;
      list.append(anchor);
    });
  }

  function safeExternalUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function currentCardUrl() {
    if (CARD_CONFIG.cardUrl.trim()) return CARD_CONFIG.cardUrl.trim();
    const url = new URL(window.location.href);
    url.hash = "";
    return url.href;
  }

  function renderQr() {
    const url = currentCardUrl();
    const qrLink = $("qrLink");
    const qrImage = $("qrImage");
    const qrFallback = $("qrFallback");
    qrLink.href = url;
    qrImage.referrerPolicy = "no-referrer";

    let triedRemoteQr = false;
    qrImage.onerror = () => {
      if (!triedRemoteQr && /^https?:$/.test(window.location.protocol)) {
        triedRemoteQr = true;
        const qrApi = new URL("https://api.qrserver.com/v1/create-qr-code/");
        qrApi.searchParams.set("size", "240x240");
        qrApi.searchParams.set("margin", "1");
        qrApi.searchParams.set("data", url);
        qrImage.src = qrApi.href;
        return;
      }
      qrImage.hidden = true;
      qrFallback.hidden = false;
      qrLink.setAttribute("aria-label", "Ouvrir cette carte dans un nouvel onglet — QR à ajouter avant le déploiement");
    };
    qrImage.onload = () => {
      qrImage.hidden = false;
      qrFallback.hidden = true;
    };
    if (CARD_CONFIG.cardUrl.trim()) {
      triedRemoteQr = true;
      const qrApi = new URL("https://api.qrserver.com/v1/create-qr-code/");
      qrApi.searchParams.set("size", "240x240");
      qrApi.searchParams.set("margin", "1");
      qrApi.searchParams.set("data", url);
      qrImage.src = qrApi.href;
    } else {
      qrImage.src = CARD_CONFIG.assets.qrCode;
    }
  }

  function setFlipped(nextState, moveFocus = false) {
    const changedFace = nextState !== isFlipped;
    isFlipped = nextState;
    if (changedFace) playMoonSweep();
    cardInner.style.setProperty("--flip-angle", isFlipped ? "180deg" : "0deg");
    front.setAttribute("aria-hidden", String(isFlipped));
    back.setAttribute("aria-hidden", String(!isFlipped));
    front.inert = isFlipped;
    back.inert = !isFlipped;
    frontFlipButton.disabled = isFlipped;
    backFlipButton.disabled = !isFlipped;
    $("cardState").textContent = isFlipped ? "VERSO · 02" : "RECTO · 01";

    if (moveFocus) {
      const nextButton = isFlipped ? backFlipButton : frontFlipButton;
      window.requestAnimationFrame(() => nextButton.focus({ preventScroll: true }));
    }
  }

  function playMoonSweep() {
    window.clearTimeout(moonSweepTimer);
    cardInner.classList.remove("is-flipping");
    if (prefersReducedMotion.matches) return;
    void cardInner.offsetWidth;
    cardInner.classList.add("is-flipping");
    moonSweepTimer = window.setTimeout(() => cardInner.classList.remove("is-flipping"), 700);
  }

  function resetTilt() {
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    stage.classList.remove("is-tilting");
    cardInner.style.setProperty("--tilt-x", "0deg");
    cardInner.style.setProperty("--tilt-y", "0deg");
    cardInner.style.setProperty("--glare-x", "50%");
    cardInner.style.setProperty("--glare-y", "50%");
    cardInner.style.setProperty("--moon-rotation", "0deg");
    cardInner.style.setProperty("--moon-glow", "0px");
  }

  function updateTilt(event) {
    if (event.pointerType !== "mouse" || prefersReducedMotion.matches) return;
    const rect = cardInner.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const clampedX = Math.max(0, Math.min(1, x));
    const clampedY = Math.max(0, Math.min(1, y));
    const rotateY = (clampedX - .5) * 14;
    const rotateX = (.5 - clampedY) * 12;

    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = window.requestAnimationFrame(() => {
      cardInner.style.setProperty("--tilt-x", `${rotateX.toFixed(2)}deg`);
      cardInner.style.setProperty("--tilt-y", `${rotateY.toFixed(2)}deg`);
      cardInner.style.setProperty("--glare-x", `${(clampedX * 100).toFixed(1)}%`);
      cardInner.style.setProperty("--glare-y", `${(clampedY * 100).toFixed(1)}%`);
      cardInner.style.setProperty("--moon-rotation", `${(rotateY * 1.4).toFixed(2)}deg`);
      cardInner.style.setProperty("--moon-glow", `${Math.min(12, Math.abs(rotateX) + Math.abs(rotateY)).toFixed(1)}px`);
      stage.classList.add("is-tilting");
      animationFrame = 0;
    });
  }

  frontFlipButton.addEventListener("click", () => setFlipped(true, true));
  backFlipButton.addEventListener("click", () => setFlipped(false, true));
  stage.addEventListener("pointermove", updateTilt);
  stage.addEventListener("pointerleave", resetTilt);
  stage.addEventListener("pointercancel", resetTilt);
  prefersReducedMotion.addEventListener?.("change", (event) => {
    if (event.matches) resetTilt();
  });

  hydrateConfig();
  applyTheme();
  setupSettings();
  renderProfile();
  renderQr();
  setFlipped(false);
})();
