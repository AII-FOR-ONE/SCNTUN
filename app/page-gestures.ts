// A horizontal page swipe must not activate the card the finger started on.
// Safari decides whether to start its history gesture at touchstart, before
// a direction can be measured. Only intercept the outer edge on iOS.
export function installPageGestures() {
  const appleTouch =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  let linkStart: { x: number; y: number } | undefined;
  function start(event: TouchEvent) {
    linkStart = undefined;
    if (
      event.touches.length !== 1 ||
      event.defaultPrevented ||
      (window.visualViewport?.scale ?? 1) > 1 ||
      !(event.target instanceof Element)
    )
      return;
    const touch = event.touches[0];
    if (
      appleTouch &&
      event.cancelable &&
      (touch.clientX <= 18 ||
        touch.clientX >= document.documentElement.clientWidth - 18) &&
      !event.target.closest(
        "input, textarea, select, [contenteditable], .cm-stage, .paper",
      )
    ) {
      event.preventDefault();
      return;
    }
    if (event.target.closest("a[href]")) {
      linkStart = { x: touch.clientX, y: touch.clientY };
    }
  }

  function end(event: TouchEvent) {
    const origin = linkStart;
    linkStart = undefined;
    if (!origin || !event.cancelable || event.touches.length) return;
    const touch = event.changedTouches[0];
    if (
      touch &&
      Math.hypot(touch.clientX - origin.x, touch.clientY - origin.y) > 12
    )
      event.preventDefault();
  }

  const options = { capture: true, passive: false };
  document.addEventListener("touchstart", start, {
    ...options,
    passive: !appleTouch,
  });
  document.addEventListener("touchend", end, options);
  return () => {
    document.removeEventListener("touchstart", start, true);
    document.removeEventListener("touchend", end, true);
  };
}
