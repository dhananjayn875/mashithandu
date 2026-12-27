/**
 * Centralized Media-Path Configuration for Mashithandu (മഷിത്തണ്ട്)
 * Migrating assets to S3 / R2 / Cloudflare / CDN only requires changing `baseUrl`.
 */
window.MEDIA_CONFIG = {
  baseUrl: './assets/media', // Single switch for S3 / R2 / Cloudflare / CDN migration
  variants: {
    thumb: 'thumb',
    full: 'full',
    og: 'og'
  },
  slots: {
    heroSlateReveal: '1991/batch-1991.webp',
    thenBefore: '1991/batch-1991.webp',
    thenAfter: '2017/group-july-2017.webp',
    teachersLamp: '2023/mg-0423.webp',
    teachersGroup: '2023/mg-0463.webp',
    teachersHeritage: '2023/mg-0552.webp',
    fallback: '2024/1b1a9036.webp'
  },
  resolve(relPath, variant = 'full') {
    if (!relPath) return '';
    if (/^(data:|blob:|https?:\/\/)/i.test(relPath)) return relPath;
    const base = this.baseUrl.replace(/\/+$/, '');
    const v = this.variants[variant] || variant;
    const clean = String(relPath).replace(/^\/+/, '');
    return `${base}/${v}/${clean}`;
  },
  resolveSlot(slotName, variant = 'full') {
    const rel = this.slots[slotName] || this.slots.fallback;
    return this.resolve(rel, variant);
  },
  hydrateStaticMedia(root = document) {
    root.querySelectorAll('[data-media-slot]').forEach(el => {
      const slot = el.getAttribute('data-media-slot');
      const variant = el.getAttribute('data-media-variant') || 'full';
      const url = this.resolveSlot(slot, variant);
      if (el.tagName === 'IMG') {
        el.src = url;
      } else {
        el.style.backgroundImage = `url("${url}")`;
      }
    });
  }
};
