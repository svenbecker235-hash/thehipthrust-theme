(() => {
  function clubGallery(root) {
    root.querySelectorAll('.club-more').forEach(button => {
      if (button.dataset.ready) return;
      button.dataset.ready = '1';
      const gallery = button.parentElement.querySelector('.nf-gallery');
      const refresh = () => {
        const photos = Array.from(gallery.querySelectorAll('[data-nf-photo]'));
        const visible = photos.filter(el => !el.hidden).sort((a,b) => +a.dataset.nfRank - +b.dataset.nfRank);
        const seen = new Set();
        visible.forEach(photo => {
          const key = photo.dataset.nfRank;
          const repeat = seen.has(key);
          photo.toggleAttribute('data-secondary',repeat);
          seen.add(key);
        });
        visible.sort((a,b) => Number(a.hasAttribute('data-secondary'))-Number(b.hasAttribute('data-secondary')));
        const limit = visible.length >= 6 && gallery.closest('[data-cut="tee"],[data-cut="pump"]') ? 6 : 4;
        const open = button.getAttribute('aria-expanded') === 'true';
        photos.forEach(photo => photo.toggleAttribute('data-extra', !open && visible.indexOf(photo) >= limit));
        button.hidden = visible.length <= limit;
        button.textContent = open ? button.dataset.less : button.dataset.more + ' (' + visible.length + ')';
      };
      button.addEventListener('click', () => {
        const closing = button.getAttribute('aria-expanded') === 'true';
        button.setAttribute('aria-expanded', String(!closing));
        refresh();
        if (closing) button.scrollIntoView({block:'center'});
      });
      new MutationObserver(() => {
        button.setAttribute('aria-expanded','false');
        refresh();
      }).observe(gallery,{attributes:true,subtree:true,attributeFilter:['hidden']});
      refresh();
    });
  }
  clubGallery(document);
  document.addEventListener('shopify:section:load',event => clubGallery(event.target));
})();
