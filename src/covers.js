  // ═══ 游戏封面：真的游戏画面，放在 covers/<key>.webp（480×600），用到才下载。名单由 build.py 照 covers/ 里的文件填 ═══
  // COVER.url(key) → 相对路径；没有图回 ''（那就用游戏的 icon + 颜色）。图用 <img loading="lazy">，载不到（没网）要藏掉图、露出 icon。
  const COVER = (() => { const m = __COVERS__; return { url: k => (m[k] ? 'covers/' + k + '.webp?' + m[k] : '') }; })();
  window.COVER = COVER;
