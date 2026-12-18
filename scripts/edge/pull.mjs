// Only take over a downward, single-finger drag that began at the top.
// Leave swipes, pinch zoom, inputs and nested scroll areas to the browser.
export function installPull(refresh) {
  const indicator = document.getElementById("refresh");
  if (!indicator) return;
  let origin,
    distance = 0,
    busy = false;
  const offset = (pixels) => {
    document.body.style.setProperty("--pull", pixels + "px");
    indicator.style.setProperty("--angle", pixels * 5 + "deg");
  };
  function cancel() {
    origin = undefined;
    distance = 0;
    document.body.classList.remove("pulling");
    if (!busy) offset(0);
  }
  async function run() {
    if (busy) return;
    busy = true;
    cancel();
    indicator.setAttribute("aria-busy", "true");
    offset(58);
    try {
      await refresh();
    } finally {
      busy = false;
      indicator.setAttribute("aria-busy", "false");
      offset(0);
    }
  }
  document.addEventListener(
    "touchstart",
    (e) => {
      cancel();
      const t = e.touches[0];
      if (
        e.defaultPrevented ||
        busy ||
        e.touches.length !== 1 ||
        scrollY > 0 ||
        (visualViewport?.scale || 1) > 1 ||
        t.clientX < 24 ||
        e.target.closest(
          "input,textarea,select,[contenteditable],.paper,dialog,.cm-full,.cm-stage,.cm-navigation,.cm-hits",
        )
      )
        return;
      for (let p = e.target; p && p !== document.body; p = p.parentElement)
        if (
          p.scrollHeight > p.clientHeight &&
          /auto|scroll/.test(getComputedStyle(p).overflowY)
        )
          return;
      origin = { x: t.clientX, y: t.clientY };
    },
    { passive: true },
  );
  document.addEventListener(
    "touchmove",
    (e) => {
      if (!origin) return;
      const t = e.touches[0];
      const dy = t.clientY - origin.y,
        dx = Math.abs(t.clientX - origin.x);
      if (
        e.touches.length !== 1 ||
        dy <= 0 ||
        scrollY > 0 ||
        dx > dy ||
        !e.cancelable
      )
        return cancel();
      e.preventDefault();
      document.body.classList.add("pulling");
      distance = Math.min(84, dy * 0.55);
      offset(distance);
    },
    { passive: false },
  );
  document.addEventListener(
    "touchend",
    () => {
      if (origin && distance >= 52) void run();
      else cancel();
    },
    { passive: true },
  );
  document.addEventListener("touchcancel", cancel, { passive: true });
}
