import { clamp01 } from "../core/math.js";

export function initDirectRangeControlRuntime(documentRef = document) {
  const getBounds = (slider) => ({
    min: Number.isFinite(Number(slider.min)) ? Number(slider.min) : 0,
    max: Number.isFinite(Number(slider.max)) ? Number(slider.max) : 100
  });

  const bindSlider = (slider) => {
    if (!slider || slider.dataset.directRangeControlBound === "1") return;
    slider.dataset.directRangeControlBound = "1";
    slider.addEventListener("pointerdown", (event) => {
      // Touch and pen pointers report button 0 or -1 depending on browser.
      // Only reject non-primary mouse buttons.
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const { min, max } = getBounds(slider);
      if (!(max > min)) return;
      const rect = slider.getBoundingClientRect();
      if (rect.width <= 0) return;
      event.preventDefault();
      event.stopPropagation();
      slider.focus?.({ preventScroll: true });
      const pointerId = event.pointerId;
      slider.setPointerCapture?.(pointerId);
      const isKnob = slider.closest(".knob-param");
      const startValue = Number(slider.value);
      const startY = event.clientY;
      const updateFromPointer = (clientX) => {
        const step = Number(slider.step);
        const ratio = clamp01((clientX - rect.left) / rect.width);
        let next = min + ratio * (max - min);
        if (Number.isFinite(step) && step > 0) next = Math.round((next - min) / step) * step + min;
        slider.value = String(Math.max(min, Math.min(max, next)));
        slider.dispatchEvent(new Event("input", { bubbles: true }));
      };
      const updateKnobFromVerticalDrag = (clientY) => {
        const step = Number(slider.step);
        let next = startValue + (startY - clientY) * ((max - min) / 220);
        if (Number.isFinite(step) && step > 0) next = Math.round((next - min) / step) * step + min;
        slider.value = String(Math.max(min, Math.min(max, next)));
        slider.dispatchEvent(new Event("input", { bubbles: true }));
      };
      const update = (clientX, clientY) => isKnob
        ? updateKnobFromVerticalDrag(clientY)
        : updateFromPointer(clientX);
      update(event.clientX, event.clientY);
      const onMove = (moveEvent) => {
        if (moveEvent.pointerId !== pointerId) return;
        moveEvent.preventDefault();
        moveEvent.stopPropagation();
        update(moveEvent.clientX, moveEvent.clientY);
      };
      const onEnd = (endEvent) => {
        if (endEvent?.pointerId != null && endEvent.pointerId !== pointerId) return;
        slider.removeEventListener("pointermove", onMove);
        slider.removeEventListener("pointerup", onEnd);
        slider.removeEventListener("pointercancel", onEnd);
        slider.removeEventListener("lostpointercapture", onEnd);
        try { if (slider.hasPointerCapture?.(pointerId)) slider.releasePointerCapture(pointerId); } catch {}
      };
      slider.addEventListener("pointermove", onMove, { passive: false });
      slider.addEventListener("pointerup", onEnd);
      slider.addEventListener("pointercancel", onEnd);
      slider.addEventListener("lostpointercapture", onEnd);
    }, { passive: false });
  };

  const ranges = Array.from(documentRef.querySelectorAll('input[type="range"]'));
  if (documentRef.documentElement?.dataset?.rangeDragGuardBound !== "1") {
    documentRef.documentElement.dataset.rangeDragGuardBound = "1";
    documentRef.addEventListener("dragstart", (event) => {
      // Native range interaction always wins over any draggable ancestor.
      if (event.target?.closest?.('input[type="range"]')) event.preventDefault();
    }, true);
  }
  ranges.forEach(bindSlider);

  // Audio-router and analysis controls are created after startup. Register
  // those ranges too, without re-binding existing controls.
  if (documentRef.body && typeof MutationObserver !== "undefined" && !documentRef.documentElement?.dataset?.rangeDragObserverBound) {
    documentRef.documentElement.dataset.rangeDragObserverBound = "1";
    const observer = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        if (node.matches?.('input[type="range"]')) bindSlider(node);
        node.querySelectorAll?.('input[type="range"]').forEach(bindSlider);
      }));
    });
    observer.observe(documentRef.body, { childList: true, subtree: true });
  }
}
