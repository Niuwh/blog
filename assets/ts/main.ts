// Stack 4 的入口。使用主题的菜单、搜索渲染和分页，文章锚点交给浏览器处理。
import menu from './menu';
import createElement from './createElement';
import { setupColorScheme } from './colorScheme';
import { setupPaginationJump } from './pagination';
import { setupCodeCopy } from './code-copy';
import { setupReading } from './reading';
import { setupSiteAge } from './site-age';

function init() {
    menu();
    setupPaginationJump();
    if (document.querySelector('.article-content')) {
        setupCodeCopy();
        setupReading();
    }
    setupColorScheme();
    setupSiteAge();
}

// 主题通过 defer 加载入口，搜索页的 JSX 依赖全局 createElement。
Object.assign(window, { Stack: { init }, createElement });
init();
