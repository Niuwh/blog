import * as params from '@params';

const foldAfter = 24;
const previewLines = 16;
const languages: Record<string, string> = {
    js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript', typescript: 'TypeScript',
    sh: 'Shell', shell: 'Shell', bash: 'Bash', py: 'Python', python: 'Python', java: 'Java',
    cpp: 'C++', csharp: 'C#', text: '纯文本', plaintext: '纯文本', markdown: 'Markdown',
};

function label(className: string, text: string) {
    const el = document.createElement('span');
    el.className = className;
    el.textContent = text;
    return el;
}

async function copyText(text: string) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        // 本地 HTTP 预览或浏览器未开放 Clipboard API 时，尝试兼容路径。
        const input = document.createElement('textarea');
        const previous = document.activeElement as HTMLElement | null;
        input.value = text;
        input.readOnly = true;
        input.style.cssText = 'position:fixed;inset:0 auto auto 0;opacity:0';
        document.body.append(input);
        try {
            input.select();
            return document.execCommand('copy');
        } catch {
            return false;
        } finally {
            input.remove();
            previous?.focus({ preventScroll: true });
        }
    }
}

function setupBlock(block: HTMLElement, code: HTMLElement, index: number) {
    const language = (code.dataset.lang || 'text').toLowerCase();
    const filename = block.getAttribute('filename') || block.dataset.filename;
    // Hugo 的分列行号不在代码节点内。单独开启行内行号时也将其剔除。
    let text = code.textContent || '';
    if (code.querySelector('.ln, .lnt')) {
        const source = code.cloneNode(true) as HTMLElement;
        source.querySelectorAll('.ln, .lnt').forEach(line => line.remove());
        text = source.textContent || '';
    }
    const lines = text.replace(/\n$/, '').split('\n').length;
    const header = document.createElement('div');
    header.className = 'code-header';
    header.append(label('code-language', languages[language] || language.toUpperCase()));
    if (filename) header.append(label('code-filename', filename));
    if (lines > foldAfter) header.append(label('code-length', lines + ' 行'));

    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'code-copy';
    copy.textContent = params.codeblock.copy;
    copy.setAttribute('aria-live', 'polite');
    header.append(copy);

    const body = document.createElement('div');
    body.className = 'code-body';
    body.id = 'code-body-' + index;
    body.append(...Array.from(block.childNodes));
    block.classList.add('code-panel');
    block.append(header, body);

    if (lines > foldAfter) {
        const toggle = document.createElement('button');
        toggle.className = 'code-fold';
        toggle.type = 'button';
        toggle.setAttribute('aria-controls', body.id);
        // 同时隐藏代码和行号的多余行，横向滚动条留在预览区内。
        for (const column of body.querySelectorAll('pre > code')) {
            const rows = column.querySelectorAll(':scope > .line, :scope > .lnt');
            if (rows.length > previewLines) {
                rows[previewLines].classList.add('code-overflow');
            } else if (column === code && !column.childElementCount) {
                const parts = text.split('\n');
                column.replaceChildren(parts.slice(0, previewLines).join('\n'),
                    label('code-overflow', '\n' + parts.slice(previewLines).join('\n')));
            }
        }
        const expand = (open: boolean) => {
            body.classList.toggle('is-folded', !open);
            toggle.setAttribute('aria-expanded', String(open));
            toggle.textContent = open ? '收起代码' : '展开全部 ' + lines + ' 行';
        };
        expand(false);
        toggle.addEventListener('click', () => {
            const open = body.classList.contains('is-folded');
            expand(open);
            if (!open && block.getBoundingClientRect().top < 0) block.scrollIntoView({ block: 'start' });
        });
        block.append(toggle);
    }

    let reset: number;
    copy.addEventListener('click', async () => {
        const ok = await copyText(text);
        window.clearTimeout(reset);
        copy.textContent = ok ? params.codeblock.copied : '请手动复制';
        if (!ok) {
            block.querySelector<HTMLButtonElement>('.code-fold[aria-expanded="false"]')?.click();
            window.getSelection()?.selectAllChildren(code);
        }
        reset = window.setTimeout(() => copy.textContent = params.codeblock.copy, 2000);
    });
}

export function setupCodeCopy() {
    const blocks = document.querySelectorAll<HTMLElement>('.article-content pre > code');
    blocks.forEach((code, index) => {
        const pre = code.parentElement!;
        if (pre.matches('.mermaid') || pre.closest('.code-panel')) return;
        let block = pre.closest<HTMLElement>('.highlight');
        if (block) {
            // Chroma 的第一列也包含 pre > code，只增强真正的源码列。
            if (block.querySelector('code[data-lang]') !== code) return;
        } else {
            block = document.createElement('div');
            block.className = 'highlight';
            pre.replaceWith(block);
            block.append(pre);
        }
        setupBlock(block, code, index);
    });
}
