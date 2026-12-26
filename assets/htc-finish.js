(() => {
  if (!customElements.get('htc-trio')) customElements.define('htc-trio', class extends HTMLElement {
    connectedCallback() {
      if (this.ready) return;
      const form=this.closest('form'), root=this.closest('[data-nf-product]');
      if (!form || !root) return;
      const select=form.querySelector('select[data-nf-variant]'), button=form.querySelector('[data-nf-add]'), submit=button?.querySelector('[data-nf-add-label]');
      if (!select || !submit) return;
      const all=JSON.parse(this.querySelector('[data-list]').textContent).filter(p=>p.variants.length);
      const current=all.find(p=>p.id===this.dataset.current);
      if(!current) return;
      const de=this.dataset.locale==='de', currency=this.dataset.currency;
      const fmt = new Intl.NumberFormat(de?'de-DE':'en-GB',{style:'currency',currency});
      const money=n=>fmt.format(n/100);
      const pane=this.querySelector('[data-extra-pieces]'), total=this.querySelector('.trio-total'), problem=this.querySelector('[data-problem]');
      const rows=Array.from(this.querySelectorAll('.trio-line'),el=>{
        const item=el.querySelector('[data-piece]'),color=el.querySelector('[data-shade]'),size=el.querySelector('[data-dimension]');
        const variants=()=>all.find(p=>p.id===item.value)?.variants || [];
        for (const p of all) item.add(new Option(p.name,p.id));
        const rebuild=()=>{
          size.replaceChildren(new Option(de?'Größe wählen':'Select size',''));
          const sorted=['XXS','XS','S','M','L','XL','2XL','3XL','4XL','5XL'];
          variants().filter(a=>a[1]===color.value).sort((a,b)=>sorted.indexOf(a[2])-sorted.indexOf(b[2])).forEach(a=>size.add(new Option(a[2],a[0])));
          size.disabled=!item.value;
        };
        item.addEventListener('change',()=>{
          color.replaceChildren();
          new Set(variants().map(a=>a[1])).forEach(c=>color.add(new Option(c,c)));
          color.disabled=!item.value;
          rebuild();
        });
        color.addEventListener('change',rebuild);
        return {item,color,size,get:()=>variants().find(v=>v[0]===size.value)};
      });
      const trio=()=>this.querySelector('[value="three"]').checked;
      const selected=()=>[current.variants.find(v=>v[0]===select.value),...rows.map(r=>r.get())];
      const sticky=root.querySelector('[data-nf-sticky] button');
      const stickyLabel=sticky?.textContent;
      const stickyPrice=root.querySelector('[data-nf-price-sticky]');
      let busy=false;
      const update=()=>{
        const multi=trio(),list=selected(),good=list.every(Boolean);
        pane.hidden=!multi;
        for(const row of rows) {row.size.required=multi; row.item.required=multi;}
        if(list[0])this.querySelector('[data-single]').textContent=money(list[0][3]);
        total.hidden=!good;
        let price='';
        if(good){
          const regular=list.reduce((s,v)=>s+v[3],0);
          price=money(regular-Math.round(regular*.2));
          total.querySelector('s').textContent=money(regular);
          total.querySelector('strong').textContent=price;
        }
        submit.textContent=multi?this.dataset.submit:button.dataset.addLabel;
        if(sticky)sticky.textContent=multi?(de?'Trio hinzufügen':'Add trio'):stickyLabel;
        if(stickyPrice)stickyPrice.textContent=multi?(price||'−20 %'):root.querySelector('[data-nf-price]').textContent;
        button.disabled=busy||!list[0];
        if(sticky)sticky.disabled=button.disabled;
      };
      form.addEventListener('change',()=>queueMicrotask(update));
      form.addEventListener('submit',async e=>{
        if(!trio())return;
        e.preventDefault(); e.stopImmediatePropagation();
        const list=selected();
        if(busy||!list.every(Boolean)){form.reportValidity();return;}
        busy=true;update();problem.hidden=true;this.setAttribute('aria-busy','true');
        const items=[];
        for(const [id] of list){const line=items.find(l=>l.id===id);if(line)line.quantity++;else items.push({id,quantity:1});}
        try{
          const r=await fetch(this.dataset.add,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({items})});
          const data=await r.json();
          if(!r.ok||!Array.isArray(data.items)||!items.every(line=>data.items.some(it=>String(it.variant_id||it.id)===line.id)))throw Error();
          window.location.assign(this.dataset.cart);
        }catch{busy=false;update();this.removeAttribute('aria-busy');problem.hidden=false;}
      },true);
      window.addEventListener('pageshow',()=>{busy=false;this.removeAttribute('aria-busy');update();});
      this.ready=true;
      update();this.hidden=false;
    }
  });
  function init(scope){
    scope.querySelectorAll('[data-nf-product]').forEach(root=>{
      if(root.dataset.clubReady)return;
      root.dataset.clubReady='1';
      const pick=root.querySelector('[data-nf-picker]'), sizePicker=root.querySelector('[data-club-size]'), select=root.querySelector('select[data-nf-variant]');
      const buttons=[...root.querySelectorAll('[data-measure]')];
      const measure=value=>{
        buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.measure===value)));
        root.querySelectorAll('[data-cm-row]').forEach(row=>row.hidden=row.dataset.cmRow!==value);
      };
      buttons.forEach(b=>b.addEventListener('click',()=>measure(b.dataset.measure)));
      if(pick && sizePicker && sizePicker.options.length && select && sizePicker.options.length===pick.querySelectorAll('[data-nf-option-group="2"] [data-nf-option]').length){
        const radios=[...pick.querySelectorAll('[data-nf-option-group="2"] [data-nf-option]')];
        const sync=()=>{
          const opt=select.selectedOptions[0];if(!opt)return;
          const size=opt.dataset.option2, color=opt.dataset.option1;
          Array.from(sizePicker.options).forEach(o=>o.disabled=!Array.from(select.options).some(v=>!v.disabled && v.dataset.option1===color && v.dataset.option2===o.value));
          sizePicker.value=size;
          const label=pick.querySelector('[data-size-label]');if(label)label.textContent=size||'';
          if(buttons.some(b=>b.dataset.measure===size))measure(size);
          const col=pick.querySelector('[data-nf-color-label]');if(col)col.textContent=color||'';
        };
        sizePicker.addEventListener('change',()=>{const r=radios.find(x=>x.value===sizePicker.value);if(r&&!r.disabled)r.click();sync();});
        select.addEventListener('change',sync);
        pick.addEventListener('change',()=>queueMicrotask(sync));
        sync();sizePicker.hidden=false;pick.querySelector('.nf-sizes').hidden=true;
      }
      const panels=[...root.querySelectorAll('[data-moment]')];
      const set=n=>{panels.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));};
      panels.forEach((b,i)=>{
        b.addEventListener('click',()=>set(i));
        b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const n=(i+(e.key==='ArrowRight'?1:-1)+panels.length)%panels.length;set(n);panels[n].focus();});
      });
      root.querySelectorAll('[data-step]').forEach(btn=>btn.addEventListener('click',()=>{
        const n=panels.findIndex(b=>b.getAttribute('aria-pressed')==='true');
        set((n+Number(btn.dataset.step)+panels.length)%panels.length);
      }));
      let x,y;
      const track=root.querySelector('.htc-moments');
      track?.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY;},{passive:true});
      track?.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)root.querySelector('[data-step="'+(dx<0?'1':'-1')+'"]')?.click();},{passive:true});
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>init(document),{once:true});else init(document);
  document.addEventListener('shopify:section:load',e=>init(e.target));
})();
