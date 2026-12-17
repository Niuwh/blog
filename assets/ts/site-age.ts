const day = 24 * 60 * 60 * 1000;
const beijingOffset = 8 * 60 * 60 * 1000;
let timer: number | undefined;

export function setupSiteAge() {
    const dates = document.querySelectorAll<HTMLTimeElement>('.site-age time[datetime]');
    if (!dates.length || timer !== undefined) return;

    function update() {
        // YYYY-MM-DD 按 UTC 零点解析。把当前时间移到北京时间，再比较两个日历日。
        const now = Date.now() + beijingOffset;
        for (const date of dates) {
            const output = date.closest('.site-age')?.querySelector<HTMLElement>('.site-age__elapsed');
            if (!output) continue;
            const days = Math.floor((now - Date.parse(date.dateTime)) / day);
            output.hidden = !Number.isFinite(days) || days < 0;
            output.textContent = output.hidden ? '' : `· 已走过 ${days} 天`;
        }

        window.clearTimeout(timer);
        timer = window.setTimeout(update, day - now % day);
    }

    update();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
    window.addEventListener('pageshow', event => { if (event.persisted) update(); });
}
