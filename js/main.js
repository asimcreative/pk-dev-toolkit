import { initAmount } from './ui/amount.js';
import { initBulk } from './ui/bulk.js';
import { initTabs } from './ui/tabs.js';
import { initTheme } from './ui/theme.js';
import { initCnic, initIban, initMobile } from './ui/validators.js';
import { initWhatsApp } from './ui/whatsapp.js';

initTheme(/** @type {HTMLButtonElement | null} */ (document.getElementById('theme-toggle')));

const tablist = document.querySelector('[role="tablist"]');
if (tablist) initTabs(/** @type {HTMLElement} */ (tablist));

initCnic();
initMobile();
initIban();
initAmount();
initWhatsApp();
initBulk();
