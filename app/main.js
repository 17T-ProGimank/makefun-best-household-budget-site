import { render } from './views.js';
document.addEventListener('DOMContentLoaded', render);
window.addEventListener('hashchange', render);
