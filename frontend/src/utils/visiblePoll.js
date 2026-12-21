// Eager first read, then refresh only when visible and due. Never stack requests.
export function visiblePoll(read, period, delay = 0) {
  let stopped = false;
  let timer;
  let busy = false;
  let due = Date.now() + delay;
  function schedule() {
    clearTimeout(timer);
    if (stopped || busy || document.hidden) return;
    timer = setTimeout(run, Math.max(0, due - Date.now()));
  }
  async function run() {
    if (stopped || busy || document.hidden) return;
    busy = true;
    due = Date.now() + period;
    try { await read(); }
    finally { busy = false; schedule(); }
  }
  document.addEventListener('visibilitychange', schedule);
  schedule();
  return () => {
    stopped = true;
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', schedule);
  };
}
