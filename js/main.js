import { initTabs } from './ui/tabs.js';
import { initTheme } from './ui/theme.js';

initTheme(/** @type {HTMLButtonElement | null} */ (document.getElementById('theme-toggle')));

const tablist = document.querySelector('[role="tablist"]');
if (tablist) initTabs(/** @type {HTMLElement} */ (tablist));
