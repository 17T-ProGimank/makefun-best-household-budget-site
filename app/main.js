// main.js — bootstrap ONLY for The Family Ledger.
// The router in views.js owns every page; this file just starts it on
// first load and re-runs it whenever the hash route changes.

import { render } from './views.js';

document.addEventListener('DOMContentLoaded', render);
window.addEventListener('hashchange', render);
