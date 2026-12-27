/** Plays a short scene with Stop, Continue and Start again. It starts by itself once, when it comes into view, if motion is welcome. */
export function play(root: HTMLElement, seconds: number, draw: (at: number, running: boolean) => void) {
    const stop = root.querySelector<HTMLButtonElement>('.stop')!;
    const again = root.querySelector<HTMLButtonElement>('.again')!;
    let [at, last, loop, running] = [1, 0, 0, false];
    const show = () => {
        stop.textContent = running || at >= 1 ? 'Stop' : 'Continue';
        stop.disabled = !running && at >= 1;
        draw(at, running);
    };
    const frame = (time: number) => {
        // After a pause of the browser, such as another tab, it goes on from here.
        at = Math.min(1, at + Math.min(100, Math.max(0, time - last)) / 1000 / seconds);
        last = time;
        if (at >= 1) running = false;
        show();
        if (running) loop = requestAnimationFrame(frame);
    };
    const run = () => {
        running = true;
        last = performance.now();
        cancelAnimationFrame(loop);
        loop = requestAnimationFrame(frame);
        show();
    };
    const restart = () => { at = 0; run(); };
    stop.onclick = () => {
        if (!running) return run();
        running = false;
        cancelAnimationFrame(loop);
        show();
    };
    again.onclick = restart;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const seen = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            seen.disconnect();
            if (at >= 1) restart();
        }, {threshold: .6});
        seen.observe(root.querySelector('.stage')!);
    }
    show();
    return {show, restart};
}
