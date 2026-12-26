// Shopify owns all prices and discounts. Never send a price or a synthetic SKU.
if (!customElements.get('htc-sets')) {
  customElements.define('htc-sets', class extends HTMLElement {
    connectedCallback() {
      if (this.ready) return;
      this.ready = true;
      const de = this.dataset.de === 'true';
      const money = new Intl.NumberFormat(de ? 'de-DE' : 'en-IE', {style: 'currency', currency: 'EUR'});
      const eur = cents => money.format(cents / 100);
      const pool = handle => Array.from(this.querySelector('[data-pool="' + handle + '"]').content.children)
        .map(el => ({
          ...el.dataset, fronts: Array.from(el.querySelectorAll('[data-front]'), node => node.dataset),
          variants: Array.from(el.querySelectorAll('i[data-id]'), node => node.dataset)
        })).filter(p => p.variants.length);
      const tees = pool('crop-tops');
      const covers = pool('pump-covers');
      const current = this.dataset.cat === 'tee' ? tees : covers;
      if (!current.some(p => p.id === this.dataset.product) || !tees.length) return;
      const kinds = this.querySelector('[data-kinds]');
      if (!covers.length) {
        kinds.querySelector('[value="pump"]').closest('label').remove();
        kinds.querySelector('[value="tee"]').checked = true;
      }
      const radios = Array.from(kinds.querySelectorAll('input'));
      kinds.hidden = radios.length < 2;
      const isMixed = () => radios.some(r => r.value === 'pump' && r.checked);
      const tiles = this.querySelectorAll('[data-tile]');
      const fields = Array.from(this.querySelectorAll('fieldset'));
      const form = this.querySelector('form');
      const panel = this.querySelector('details');
      panel.addEventListener('toggle', () => {
        if (panel.open && form.getBoundingClientRect().bottom > window.innerHeight) {
          form.scrollIntoView({block: 'nearest'});
        }
      });
      const submit = form.querySelector('button');
      const alert = form.querySelector('[role="alert"]');
      const main = this.closest('[data-nf-product]')?.querySelector('select[data-nf-variant]');
      const rows = fields.map((field, i) => ({
        tile: tiles[i],
        field, design: field.querySelector('select[data-design]'),
        color: field.querySelector('select[data-color]'), size: field.querySelector('select[data-size]')
      }));
      function options(select, choices, preferred) {
        select.replaceChildren(...choices.map(([value, name]) => new Option(name, value)));
        if (choices.some(([value]) => value === preferred)) select.value = preferred;
      }
      const unique = values => Array.from(new Set(values), v => [v, v]);
      const designName = piece => piece.name.split(' – ')[0].replace(/^The Hip Thrust Club /, '');
      function update(row, preferredId) {
        const piece = row.products.find(p => p.id === row.design.value);
        row.field.querySelector('[data-name-label]').textContent = designName(piece);
        const preferred = piece.variants.find(v => v.id === preferredId);
        options(row.color, unique(piece.variants.map(v => v.color)), preferred?.color || row.color.value);
        const variants = piece.variants.filter(v => v.color === row.color.value);
        options(row.size, unique(variants.map(v => v.size)), preferred?.size || row.size.value);
        row.variant = variants.find(v => v.size === row.size.value);
        const tile = row.tile;
        const image = tile.querySelector('img');
        const key = ' in ' + row.variant.color.toLowerCase() + ',';
        const model = piece.fronts.find(img => img.front.includes(key));
        const source = model?.src || row.variant.image;
        image.toggleAttribute('data-pack', !model);
        if (source && image.getAttribute('src') !== source) image.setAttribute('src', source);
        image.hidden = !source;
        tile.querySelector('[data-title]').textContent = piece.name;
        tile.querySelector('[data-choice]').textContent = row.variant.color + ' · ' + row.variant.size;
        tile.querySelector('[data-unit]').textContent = eur(Number(row.variant.price));
      }
      const quote = () => {
        const [a, b] = rows.map(row => Number(row.variant.price));
        const pair = isMixed();
        const target = pair ? 6200 : 6000;
        const eligible = this.dataset.live === 'true' && a === 3190 && b === (pair ? 3690 : 3190);
        const sum = a + b;
        const amount = eur(eligible ? target : sum);
        this.querySelector('[data-pair]').textContent = pair ? 'Baby Tee + Pump Cover' : '2 × Baby Tee';
        this.querySelector('[data-total]').textContent = amount;
        this.querySelector('[data-saving]').textContent = eligible ? (de ? 'Spare ' : 'Save ') + eur(sum - target) : '';
        this.querySelector('[data-quote]').textContent = eligible
          ? (de ? 'Setpreis ' + amount + ' · Du sparst ' : 'Set price ' + amount + ' · Save ') + eur(sum - target)
            + (de ? '. Automatisch im Warenkorb. Nicht kombinierbar.' : '. Applied in cart. Cannot be combined.')
          : (de ? 'Einzelpreise zusammen ' : 'Individual prices total ') + amount
            + (de ? '. Kein Set-Rabatt ausgewiesen.' : '. No set discount shown.');
      };
      const setup = (switching = false) => {
        rows.forEach((row, i) => {
          if (switching && i === 0) return;
          const cover = i === 1 && isMixed();
          row.products = cover ? covers : tees;
          const primary = i === (this.dataset.cat === 'tee' ? 0 : 1);
          row.field.querySelector('legend').textContent = (i + 1) + '. ' + (cover ? 'Pump Cover' : 'Baby Tee');
          const alternative = row.products.find(p => p.id !== rows[0].design.value);
          options(row.design, row.products.map(p => [p.id, designName(p)]),
            primary ? this.dataset.product : alternative?.id);
          update(row, primary ? main?.value || this.dataset.variant : '');
        });
        quote();
      };
      setup();
      kinds.addEventListener('change', () => setup(true));
      rows.forEach(row => row.field.addEventListener('change', () => { update(row); quote(); }));
      main?.addEventListener('change', () => {
        const first = rows[this.dataset.cat === 'tee' ? 0 : 1];
        first.design.value = this.dataset.product;
        update(first, main.value);
        quote();
      });
      const reset = () => {
        submit.disabled = false;
        fields.forEach(field => { field.disabled = false; });
        radios.forEach(r => { r.disabled = false; });
      };
      form.addEventListener('submit', async event => {
        event.preventDefault();
        if (submit.disabled) return;
        submit.disabled = true;
        radios.forEach(r => { r.disabled = true; });
        fields.forEach(field => { field.disabled = true; });
        alert.hidden = true;
        const items = rows.map(({variant}, index) => ({
          id: variant.id, quantity: 1, properties: {_htc_part: String(index + 1)}
        }));
        try {
          const response = await fetch(this.dataset.add, {
            method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json'},
            body: JSON.stringify({items})
          });
          const data = await response.json();
          if (!response.ok || data.status >= 400 || data.items?.length !== 2 ||
              !items.every(item => data.items.some(line => String(line.variant_id ?? line.id) === item.id))) {
            throw new Error('Unconfirmed cart');
          }
          window.location.assign(this.dataset.cart);
        } catch {
          alert.hidden = false;
          reset();
        }
      });
      window.addEventListener('pageshow', reset);
      reset();
      this.hidden = false;
    }
  });
}
