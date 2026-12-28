export function trackPad(pad, sensitivity, shift) {
  let drag = null;
  function track(e) {
    const box = pad.getBoundingClientRect();
    const x = e.clientX - box.left,
      y = e.clientY - box.top;
    pad.style.setProperty("--dx", x + "px");
    pad.style.setProperty("--dy", y + "px");
    if (drag) {
      const dx = x - drag.x,
        dy = y - drag.y;
      const speed = Math.hypot(dx, dy) / Math.max(4, e.timeStamp - drag.t);
      const gain = sensitivity() * (0.65 + Math.min(1, speed * 1.35));
      shift((dx * gain) / box.width, (dy * gain) / (box.width * 0.65));
    }
    drag = { x, y, t: e.timeStamp, id: e.pointerId };
  }
  pad.onpointerdown = (e) => {
    if (drag) return;
    pad.setPointerCapture(e.pointerId);
    pad.classList.add("drag");
    track(e);
  };
  pad.onpointermove = (e) => {
    if (drag?.id === e.pointerId) track(e);
  };
  pad.onlostpointercapture = pad.onpointercancel = (e) => {
    if (e.pointerId === drag?.id) {
      pad.classList.remove("drag");
      drag = null;
    }
  };
}
