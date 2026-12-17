const desktop = window.matchMedia('(min-width: 1024px)');

function targetOf(link: HTMLAnchorElement) {
    const fragment = link.getAttribute('href')!.slice(1);
    try {
        return document.getElementById(decodeURIComponent(fragment));
    } catch {
        return document.getElementById(fragment);
    }
}

// 只滚动目录本身，避免 scrollIntoView 连带改变正文的阅读位置。
function reveal(link: HTMLAnchorElement) {
    const nav = link.closest<HTMLElement>('.toc-nav')!;
    const box = nav.getBoundingClientRect();
    const row = link.getBoundingClientRect();
    if (row.top < box.top + 8 || row.bottom > box.bottom - 8) {
        nav.scrollTop += row.top - box.top - (box.height - row.height) / 2;
    }
}

function setupDrawer(tools: HTMLElement, mobileNav: HTMLElement) {
    const button = tools.querySelector<HTMLButtonElement>('.reading-open');
    const drawer = tools.querySelector<HTMLDialogElement>('#reading-drawer');
    if (!button || !drawer?.showModal) return;

    // 复用 Stack 原有的内联目录。禁用脚本或不支持 dialog 时仍能使用 details。
    mobileNav.closest<HTMLElement>('.article-toc')!.hidden = true;
    drawer.append(mobileNav);
    button.hidden = false;
    button.addEventListener('click', () => {
        drawer.showModal();
        button.setAttribute('aria-expanded', 'true');
        const current = mobileNav.querySelector<HTMLAnchorElement>('[aria-current]');
        if (current) reveal(current);
        else mobileNav.scrollTop = 0;
    });
    drawer.addEventListener('close', () => button.setAttribute('aria-expanded', 'false'));
    drawer.querySelector('button')!.addEventListener('click', () => drawer.close());
    drawer.addEventListener('click', event => {
        if (event.target !== drawer) return;
        const bounds = drawer.getBoundingClientRect();
        if (event.clientY < bounds.top || event.clientX < bounds.left || event.clientX > bounds.right) {
            drawer.close();
        }
    });
    desktop.addEventListener('change', () => {
        if (desktop.matches && drawer.open) drawer.close();
    });
}

export function setupReading() {
    const content = document.querySelector<HTMLElement>('.main-article > .article-content');
    const side = document.getElementById('TableOfContents');
    const mobile = document.querySelector<HTMLElement>('.article-toc .toc-nav');
    const tools = document.querySelector<HTMLElement>('.reading-tools');
    if (!content || (!tools && !side)) return;

    const bar = tools?.querySelector('progress');
    const top = tools?.querySelector<HTMLButtonElement>('.reading-top');
    if (tools) {
        if (mobile) setupDrawer(tools, mobile);
        tools.hidden = false;
        top?.addEventListener('click', () => {
            if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
            document.querySelector<HTMLElement>('.journal-brand')?.focus({ preventScroll: true });
            window.scrollTo({ top: 0 });
        });
    }

    const links = new Map<HTMLElement, HTMLAnchorElement[]>();
    for (const nav of [side, mobile]) {
        if (!nav) continue;
        nav.setAttribute('aria-label', '文章目录');
        for (const link of nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
            const heading = targetOf(link);
            if (!heading || !content.contains(heading)) continue;
            if (!links.has(heading)) links.set(heading, []);
            links.get(heading)!.push(link);
            link.addEventListener('click', event => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                link.closest('dialog')?.close();
                // 保留原生锚点和前进后退行为，同时转移键盘焦点。
                heading.tabIndex = -1;
                heading.focus({ preventScroll: true });
            });
        }
    }

    let positions: { heading: HTMLElement, y: number }[] = [];
    let active: HTMLElement | undefined;
    let frame = 0;
    let dirty = true;
    function follow() {
        if (!desktop.matches || !side || side.matches(':hover, :focus-within')) return;
        const current = side.querySelector<HTMLAnchorElement>('[aria-current]');
        if (current) reveal(current);
        else side.scrollTop = 0;
    }
    function update() {
        frame = 0;
        const rect = content!.getBoundingClientRect();
        const height = document.documentElement.clientHeight;
        const scroll = Math.max(window.scrollY, 0);
        if (dirty) {
            positions = Array.from(links.keys(), heading => ({
                heading, y: heading.getBoundingClientRect().top - rect.top,
            }));
        }
        // 正文末尾进入视口即读完，不把标签、相邻文章、评论算入进度。
        if (bar) {
            const end = scroll + rect.bottom - height;
            bar.value = end <= 0 ? 100 : Math.min(100, scroll / end * 100);
        }
        if (top) top.hidden = scroll < Math.min(480, height * 0.7);
        const atBottom = scroll + height >= document.documentElement.scrollHeight - 1;
        const marker = Math.min(100, height * 0.18) - rect.top;
        let next: HTMLElement | undefined;
        for (const { heading, y } of positions) {
            if (!atBottom && y > marker) break;
            next = heading;
        }
        if (active !== next || dirty) {
            if (active) links.get(active)?.forEach(link => link.removeAttribute('aria-current'));
            active = next;
            if (active) links.get(active)?.forEach(link => link.setAttribute('aria-current', 'location'));
            follow();
        }
        dirty = false;
    }
    function schedule() {
        if (!frame) frame = requestAnimationFrame(update);
    }
    function measure() {
        dirty = true;
        schedule();
    }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('pageshow', measure);
    side?.addEventListener('pointerleave', follow);
    side?.addEventListener('focusout', () => requestAnimationFrame(follow));
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(content);
    update();
}
