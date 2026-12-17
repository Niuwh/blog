export function setupColorScheme() {
    const root = document.documentElement;
    const toggle = document.getElementById('dark-mode-toggle');
    const system = matchMedia('(prefers-color-scheme: dark)');

    function apply(scheme: string) {
        root.dataset.scheme = scheme;
        toggle?.setAttribute('aria-pressed', String(scheme === 'dark'));
        window.dispatchEvent(new CustomEvent('onColorSchemeChange', { detail: scheme }));
    }

    apply(root.dataset.scheme || 'light');
    system.addEventListener('change', () => {
        if (root.dataset.preference === 'auto') apply(system.matches ? 'dark' : 'light');
    });
    toggle?.addEventListener('click', () => {
        const scheme = root.dataset.scheme === 'dark' ? 'light' : 'dark';
        root.dataset.preference = scheme;
        apply(scheme);
        try {
            localStorage.setItem('StackColorScheme', scheme);
        } catch {
            // 当前页仍可切换主题。
        }
    });
}
