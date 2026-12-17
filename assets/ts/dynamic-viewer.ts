type Point = { x: number; y: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const clamp = (n: number, limit: number) => Math.max(-limit, Math.min(limit, n));

export function setupViewer() {
    const dialog = document.querySelector<HTMLDialogElement>('.dynamic-viewer');
    if (!dialog?.showModal || dialog.dataset.ready) return;
    dialog.dataset.ready = 'true';
    const stage = dialog.querySelector<HTMLElement>('.viewer-stage')!;
    const image = stage.querySelector('img')!;
    const error = stage.querySelector<HTMLElement>('.viewer-error')!;
    const original = dialog.querySelector<HTMLAnchorElement>('.viewer-original')!;
    const counter = dialog.querySelector<HTMLElement>('.viewer-counter')!;
    const caption = dialog.querySelector<HTMLElement>('.viewer-caption')!;
    const prev = dialog.querySelector<HTMLButtonElement>('.viewer-prev')!;
    const next = dialog.querySelector<HTMLButtonElement>('.viewer-next')!;
    const zoom = dialog.querySelector<HTMLButtonElement>('.viewer-zoom')!;

    let links: HTMLAnchorElement[] = [];
    let opener: HTMLAnchorElement;
    let index = 0, scale = 1, x = 0, y = 0;
    const fingers = new Map<number, Point>();
    let start: Point | undefined;
    let lastTap: (Point & { time: number }) | undefined;

    // 坐标以舞台中心为原点。放大时保留双指中心下的像素，平移不能拖出空白。
    function transform(factor = 1, from: Point = { x: 0, y: 0 }, to = from) {
        const size = Math.min(5, Math.max(1, factor));
        x = clamp(to.x + (x - from.x) * size / scale,
            Math.max(0, (image.offsetWidth * size - stage.clientWidth) / 2));
        y = clamp(to.y + (y - from.y) * size / scale,
            Math.max(0, (image.offsetHeight * size - stage.clientHeight) / 2));
        if ((size > 1) !== (scale > 1)) {
            dialog!.classList.toggle('is-zoomed', size > 1);
            zoom.title = size > 1 ? '还原图片' : '放大图片';
            zoom.setAttribute('aria-label', zoom.title);
        }
        scale = size;
        image.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    }

    function show(at: number) {
        index = (at + links.length) % links.length;
        const link = links[index];
        const alt = link.querySelector('img')?.alt || '';
        fingers.clear();
        start = lastTap = undefined;
        transform();
        prev.hidden = next.hidden = links.length < 2;
        counter.textContent = `${index + 1} / ${links.length}`;
        caption.textContent = alt || link.closest('article')?.querySelector('h1, .dynamic-card--title')?.textContent?.trim() || '';
        original.href = link.href;
        error.hidden = true;
        image.hidden = false;
        image.alt = alt;
        image.src = link.href;
    }

    document.addEventListener('click', event => {
        if (event.defaultPrevented || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const link = (event.target as Element).closest<HTMLAnchorElement>('.dynamic-gallery a[href]');
        if (!link) return;
        opener = link;
        links = Array.from(link.closest('article')!.querySelectorAll<HTMLAnchorElement>('.dynamic-gallery a[href]'));
        dialog.showModal();
        event.preventDefault();
        document.documentElement.classList.add('viewer-open');
        show(links.indexOf(link));
    });
    image.addEventListener('error', () => {
        if (!dialog.open) return;
        image.hidden = true;
        error.hidden = false;
    });
    dialog.querySelector('.viewer-close')!.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        document.documentElement.classList.remove('viewer-open');
        image.removeAttribute('src');
        opener?.focus({ preventScroll: true });
    });
    prev.addEventListener('click', () => show(index - 1));
    next.addEventListener('click', () => show(index + 1));
    zoom.addEventListener('click', () => transform(scale > 1 ? 1 : 2));
    dialog.addEventListener('keydown', event => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        switch (event.key) {
            case 'ArrowLeft': if (links.length > 1) show(index - 1); break;
            case 'ArrowRight': if (links.length > 1) show(index + 1); break;
            case '+': case '=': transform(scale * 1.5); break;
            case '-': transform(scale / 1.5); break;
            case '0': transform(); break;
            default: return; // Esc 由原生 dialog 处理
        }
        event.preventDefault();
    });
    window.addEventListener('resize', () => { if (dialog.open) transform(scale); });

    function point(event: MouseEvent) {
        const rect = stage.getBoundingClientRect();
        return { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 };
    }
    stage.addEventListener('pointerdown', event => {
        if (event.button || fingers.size >= 2) return;
        if (event.isTrusted) stage.setPointerCapture(event.pointerId);
        const p = point(event);
        fingers.set(event.pointerId, p);
        start = fingers.size === 1 ? p : undefined;
        if (!start) lastTap = undefined;
    });
    stage.addEventListener('pointermove', event => {
        const old = fingers.get(event.pointerId);
        if (!old) return;
        const p = point(event);
        fingers.set(event.pointerId, p);
        if (fingers.size === 2) {
            const other = Array.from(fingers.values()).find(v => v !== p)!;
            transform(scale * distance(p, other) / Math.max(1, distance(old, other)),
                midpoint(old, other), midpoint(p, other));
        } else if (scale > 1) transform(scale, old, p);
    });
    stage.addEventListener('pointerup', event => {
        if (!fingers.delete(event.pointerId) || !start) return;
        const p = point(event);
        const dx = p.x - start.x, dy = p.y - start.y;
        start = undefined;
        if (scale === 1 && links.length > 1 && Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.4)) {
            show(index + (dx < 0 ? 1 : -1));
        } else if (Math.hypot(dx, dy) < 10) {
            if (lastTap && event.timeStamp - lastTap.time < 350 && distance(lastTap, p) < 32) {
                transform(scale > 1 ? 1 : 2, p);
                lastTap = undefined;
            } else lastTap = { ...p, time: event.timeStamp };
        }
    });
    function cancelGesture(event: PointerEvent) {
        if (fingers.delete(event.pointerId)) start = lastTap = undefined;
    }
    stage.addEventListener('pointercancel', cancelGesture);
    stage.addEventListener('lostpointercapture', cancelGesture);
}
