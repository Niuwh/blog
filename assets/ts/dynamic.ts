import { setupViewer } from './dynamic-viewer';

function setupGallery(prose: HTMLElement) {
    // 只收集正文里的普通图片，保留作者给图片加的链接和带说明的 figure。
    const images = [...prose.querySelectorAll<HTMLImageElement>('p > img[src], :scope > img[src]')]
        .filter(img => !img.closest('a, figure') && /^https?:/.test(img.src));
    if (!images.length) return;

    // 列表按整条动态排版。详情页只合并连续的纯图片段落，避免图片与说明错位。
    const card = prose.closest('.dynamic-card');
    if (card) {
        const gallery = makeGallery(images);
        card.querySelector('.dynamic-card--meta')!.before(gallery);
    } else {
        const groups: HTMLImageElement[][] = [];
        let previous: HTMLElement | null = null;
        for (const img of images) {
            const p = img.closest('p');
            const standalone = p && !p.textContent?.trim() && !p.querySelector(':scope > :not(img, br)');
            if (standalone && previous && (p === previous || p.previousElementSibling === previous)) {
                groups[groups.length - 1].push(img);
            } else groups.push([img]);
            previous = standalone ? p : null;
        }
        for (const group of groups) {
            const anchor = document.createElement('span');
            group[0].before(anchor);
            anchor.replaceWith(makeGallery(group));
        }
    }
    if (!prose.children.length && !prose.textContent?.trim()) prose.hidden = true;
}

function makeGallery(images: HTMLImageElement[]) {
    const gallery = document.createElement('span');
    gallery.className = 'dynamic-gallery';
    const columns = images.length === 1 ? 1 : [2, 4].includes(images.length) ? 2 : 3;
    gallery.dataset.columns = String(columns);
    if (images.length === 2) gallery.classList.add('dynamic-gallery--pair');

    const grouped = typeof HTMLDialogElement !== 'undefined' && 'showModal' in HTMLDialogElement.prototype;
    images.forEach((img, i) => {
        const paragraph = img.closest('p');
        const link = document.createElement('a');
        link.href = img.src;
        link.setAttribute('aria-label', '查看图片 ' + (i + 1) + ' / ' + images.length + (img.alt ? '，' + img.alt : ''));
        if (img.srcset) img.sizes = ['','(max-width: 900px) 90vw, 800px',
            '(max-width: 900px) 44vw, 390px', '(max-width: 900px) 29vw, 255px'][columns];
        link.append(img);
        if (grouped && images.length > 9) {
            if (i === 8) link.dataset.more = '+' + (images.length - 9);
            if (i > 8) link.hidden = true;
        }
        gallery.append(link);
        if (paragraph && !paragraph.textContent?.trim() && !paragraph.querySelector(':scope > :not(br)')) {
            paragraph.remove();
        }
    });
    return gallery;
}

function setupFold(button: HTMLButtonElement) {
    const prose = document.getElementById(button.getAttribute('aria-controls')!)!;
    const summary = button.parentElement!.querySelector<HTMLElement>('.dynamic-summary')!;
    function expand(open: boolean) {
        prose.hidden = !open;
        summary.hidden = open;
        button.setAttribute('aria-expanded', String(open));
    }
    expand(false);
    button.hidden = false;
    button.addEventListener('click', () => {
        expand(prose.hidden);
        if (button.getBoundingClientRect().bottom < 0) {
            button.parentElement!.scrollIntoView({ block: 'start' });
        }
    });
}

function setupFilters(timeline: HTMLElement) {
    const form = timeline.querySelector<HTMLFormElement>('.dynamic-filters')!;
    const year = form.querySelector<HTMLSelectElement>('[name=year]')!;
    const month = form.querySelector<HTMLSelectElement>('[name=month]')!;
    const topic = form.querySelector<HTMLSelectElement>('[name=topic]')!;
    const count = document.querySelector<HTMLElement>('.dynamic-count')!;
    const empty = timeline.querySelector<HTMLElement>('.dynamic-no-results')!;
    const more = timeline.querySelector<HTMLButtonElement>('.dynamic-more')!;
    const reset = form.querySelector<HTMLButtonElement>('[type=reset]')!;
    const step = Number(timeline.dataset.limit) || 10;
    const groups = timeline.querySelectorAll<HTMLElement>('.dynamic-month, .dynamic-group');
    const cards = [...timeline.querySelectorAll<HTMLElement>('.dynamic-item')].map(item => ({
        item, year: item.dataset.year!, month: item.dataset.month!,
        topics: [...item.querySelectorAll<HTMLElement>('.dynamic-meta__topic')].map(a => a.dataset.topic!)
    }));
    let limit = step;
    const years = [...new Set(cards.map(c => c.year))].sort().reverse();
    const months = [...new Set(cards.map(c => c.month))].sort();
    const topics = new Set(cards.flatMap(c => c.topics));
    years.forEach(y => year.add(new Option(y + ' 年', y)));
    months.forEach(m => month.add(new Option(Number(m) + ' 月', m)));
    topics.forEach(t => topic.add(new Option('#' + t, t)));
    topic.hidden = !topics.size;

    function render() {
        let matches = 0;
        for (const card of cards) {
            const match = (!year.value || year.value === card.year)
                && (!month.value || month.value === card.month)
                && (!topic.value || card.topics.includes(topic.value));
            if (match) matches++;
            card.item.hidden = !match || matches > limit;
        }
        groups.forEach(group => group.hidden = !group.querySelector('.dynamic-item:not([hidden])'));
        reset.disabled = !(year.value || month.value || topic.value);
        count.textContent = matches > limit ? '已显示 ' + limit + ' / ' + matches + ' 条' : matches + ' 条动态';
        empty.hidden = matches > 0;
        more.hidden = matches <= limit;
    }

    const fields = [year, month, topic];
    function restore() {
        const params = new URLSearchParams(location.search);
        for (const field of fields) {
            const value = params.get(field.name) || '';
            field.value = field === month && value ? value.padStart(2, '0') : value;
            if (field.selectedIndex < 0) field.selectedIndex = 0;
        }
        limit = history.state?.dynamicLimit || step;
        render();
    }
    function apply() {
        const url = new URL(location.href);
        for (const { name, value } of fields) {
            if (value) url.searchParams.set(name, value);
            else url.searchParams.delete(name);
        }
        if (url.href !== location.href) history.pushState(null, '', url);
        limit = step;
        render();
    }

    form.addEventListener('change', apply);
    form.addEventListener('reset', event => {
        event.preventDefault();
        fields.forEach(field => field.selectedIndex = 0);
        apply();
        year.focus();
    });
    timeline.querySelectorAll<HTMLAnchorElement>('.dynamic-meta__topic').forEach(link => {
        link.addEventListener('click', event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
            event.preventDefault();
            topic.value = link.dataset.topic!;
            apply();
            topic.focus({ preventScroll: true });
            form.scrollIntoView({ block: 'start' });
        });
    });
    more.addEventListener('click', event => {
        const previous = limit;
        limit += step;
        history.replaceState({ ...history.state, dynamicLimit: limit }, '');
        render();
        if (!event.detail) {
            timeline.querySelectorAll<HTMLAnchorElement>('.dynamic-item:not([hidden]) .dynamic-card--title a')[previous]?.focus();
        }
    });
    window.addEventListener('popstate', restore);
    restore();
    form.hidden = false;
}

document.querySelectorAll<HTMLElement>('.dynamic-prose').forEach(setupGallery);
document.querySelectorAll<HTMLButtonElement>('.dynamic-fold').forEach(setupFold);
const timeline = document.querySelector<HTMLElement>('.dynamic-timeline');
if (timeline) setupFilters(timeline);
setupViewer();
