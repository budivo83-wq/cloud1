const MOBILE_PREVIEW_FULLSCREEN_VERSION = "mobile-preview-fullscreen-v1";

function isMobileDisplay(windowRef) {
  try {
    return Boolean(windowRef?.matchMedia?.("(max-width: 900px)")?.matches)
      || Number(windowRef?.navigator?.maxTouchPoints || 0) > 0;
  } catch {
    return false;
  }
}

export function bindMobilePreviewFullscreen({
  documentRef = document,
  windowRef = window,
  previewBox
} = {}) {
  if (!previewBox || previewBox.dataset.mobileFullscreenBound === "1") return () => {};
  previewBox.dataset.mobileFullscreenBound = "1";

  const body = documentRef.body;
  let active = false;
  let nativeFullscreen = false;
  let lastTouchAt = 0;
  let lastTouchX = 0;
  let lastTouchY = 0;

  const closeButton = documentRef.createElement("button");
  closeButton.type = "button";
  closeButton.className = "mobile-preview-fullscreen-close";
  closeButton.textContent = "ZAVŘÍT PREVIEW";
  closeButton.setAttribute("aria-label", "Zavřít celoobrazovkové preview");
  closeButton.hidden = true;
  previewBox.append(closeButton);

  function notifyLayout() {
    try { windowRef.dispatchEvent(new windowRef.Event("resize")); } catch {}
    try { windowRef.dispatchEvent(new windowRef.CustomEvent("led-preview-layout-changed")); } catch {}
  }

  function setFallbackActive(value) {
    body?.classList.toggle("mobile-preview-fullscreen-fallback", value);
  }

  async function lockLandscape() {
    try { await windowRef.screen?.orientation?.lock?.("landscape"); } catch {}
  }

  function unlockLandscape() {
    try { windowRef.screen?.orientation?.unlock?.(); } catch {}
  }

  async function open() {
    if (active || !isMobileDisplay(windowRef)) return false;
    active = true;
    previewBox.classList.add("mobile-preview-fullscreen-active");
    closeButton.hidden = false;
    previewBox.setAttribute("aria-label", "Celoobrazovkové LED preview");
    try {
      if (typeof previewBox.requestFullscreen === "function") {
        await previewBox.requestFullscreen({ navigationUI: "hide" });
        nativeFullscreen = true;
      }
    } catch {
      nativeFullscreen = false;
    }
    if (!nativeFullscreen) setFallbackActive(true);
    await lockLandscape();
    notifyLayout();
    try {
      windowRef.__ledMobilePreviewFullscreen = {
        version: MOBILE_PREVIEW_FULLSCREEN_VERSION,
        active: true,
        native: nativeFullscreen,
        at: Date.now()
      };
    } catch {}
    return true;
  }

  async function close() {
    if (!active && !documentRef.fullscreenElement) return false;
    try {
      if (documentRef.fullscreenElement === previewBox) await documentRef.exitFullscreen();
    } catch {}
    nativeFullscreen = false;
    active = false;
    closeButton.hidden = true;
    previewBox.classList.remove("mobile-preview-fullscreen-active");
    setFallbackActive(false);
    unlockLandscape();
    previewBox.setAttribute("aria-label", "LED preview");
    notifyLayout();
    try {
      windowRef.__ledMobilePreviewFullscreen = {
        version: MOBILE_PREVIEW_FULLSCREEN_VERSION,
        active: false,
        native: false,
        at: Date.now()
      };
    } catch {}
    return true;
  }

  async function toggle() {
    return active ? close() : open();
  }

  previewBox.addEventListener("dblclick", (event) => {
    if (event.target === closeButton || !isMobileDisplay(windowRef)) return;
    // Touch browsers can emit a synthetic dblclick after the pointerup pair;
    // the pointer handler has already toggled the view in that case.
    if (Date.now() - lastTouchAt < 500) return;
    void toggle();
  });

  // Mobile Safari/Chrome may not emit dblclick consistently for a canvas.
  // Treat two close taps as the same gesture, while allowing normal single taps
  // to continue to the preview without changing the mode.
  previewBox.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "touch" || event.target === closeButton || !isMobileDisplay(windowRef)) return;
    const now = Date.now();
    const dx = Number(event.clientX || 0) - lastTouchX;
    const dy = Number(event.clientY || 0) - lastTouchY;
    const closeEnough = Math.hypot(dx, dy) <= 32;
    if (now - lastTouchAt <= 360 && closeEnough) {
      lastTouchAt = now;
      void toggle();
      return;
    }
    lastTouchAt = now;
    lastTouchX = Number(event.clientX || 0);
    lastTouchY = Number(event.clientY || 0);
  });

  closeButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    void close();
  });

  documentRef.addEventListener("fullscreenchange", () => {
    if (documentRef.fullscreenElement !== previewBox && active && nativeFullscreen) void close();
  });
  documentRef.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && active && !nativeFullscreen) void close();
  });
  windowRef.addEventListener("orientationchange", notifyLayout, { passive: true });

  try {
    windowRef.__ledOpenMobilePreviewFullscreen = open;
    windowRef.__ledCloseMobilePreviewFullscreen = close;
  } catch {}

  return close;
}
