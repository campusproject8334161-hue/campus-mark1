export const toast = (msg) => window.dispatchEvent(new CustomEvent('toast', { detail: msg }));
