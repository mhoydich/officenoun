// Keep at most one scheduled frame, and none while the scene cannot move.
export function createFrameLoop({request, cancel, active, render}) {
  let pending = null, last = null;
  function sync() {
    if (!active()) {
      if (pending !== null) cancel(pending);
      pending = null;
      last = null;
    } else if (pending === null) pending = request(frame);
  }
  function frame(time) {
    pending = null;
    if (!active()) { last = null; return; }
    const delta = last === null ? 0 : Math.min(.05, Math.max(0, (time - last) / 1000));
    last = time;
    render(delta);
    sync();
  }
  return {sync};
}
