(() => {
  const L = document.documentElement.lang, { cats, feats, items, pkgs, cars } = DATA, T = DATA.ui[L];
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const name = id => (feats[id] || items[id])[L];
  const BR = { D: 'Dodge', C: 'Chrysler', L: 'Lancia' }, MD = { D: 'Dodge Grand Caravan', C: 'Chrysler Town & Country', L: 'Lancia Voyager' };
  const ALL = ['D', 'C', 'L'], PAR = { D: 'dodge', C: 'chrysler', L: 'lancia' };
  const years = Array.from({ length: 12 }, (_, i) => 2008 + i);
  // pozycje brane pod uwagę w skrócie różnic
  const KEY = 'e28 sunroof headhid headwash pedprot headbeam mirfold mirmem doorman doorpow liftgate winfront1 wiprain remstart loadlevel suspPerf ac1 ac2 acauto stwlea stwwood stwheat pedals consuper conprem inv115 shades homelink leather leatherperf leathersuede leatherette cloth drv8 pass8 memory heatf heat2 bench2 benchchild stowngo swivel booster fixedbuck pow3 radiohdd radionav siriustv dvd1 dvd2 bluray sp9 bt camera parksense bsm rcp kng alarm tpmsdisp'.split(' ');
  // braki tych cech nie są zaletą, więc nie pokazujemy ich w "standard w każdej wersji"
  const BASIC = new Set(['doorman', 'winfront1', 'ac1', 'ac2', 'bench2', 'cloth']);

  const plural = (n, f) => L === 'en' ? f[n === 1 ? 0 : 1]
    : f[n === 1 ? 0 : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 1 : 2];
  const sym = { S: '<i class="s S"></i>', O: '<i class="s O">O</i>', P: '<i class="s P">P</i>', X: '<i class="s P">O/P</i>', '-': '<i class="s N">–</i>', '.': '<i class="s N">?</i>' };
  const word = { S: T.S, O: T.O, P: T.P, X: T.X, '-': T.none, '.': T.unk };

  const st = { y: 2013, sel: {}, diff: false, q: '' };
  const car = b => cars[b + st.y];
  const code = (b, id, t) => car(b)?.f[id]?.[t] || '-';
  const brands = () => ALL.filter(car);
  const zl = v => typeof v === 'number' ? v.toLocaleString(L === 'pl' ? 'pl-PL' : 'en-GB', { useGrouping: 'always' }) + (L === 'pl' ? ' zł' : ' PLN') : v === 'S' ? T.S : '–';
  const cols = () => brands().flatMap(b => [...st.sel[b]].sort((x, y) => x - y).map(t => [b, t]));

  function defaults() {
    const small = matchMedia('(max-width: 760px)').matches;
    for (const b of ALL) {
      const n = car(b)?.trims.length || 0;
      st.sel[b] = new Set(small && n ? [n - 1] : Array.from({ length: n }, (_, i) => i));
    }
  }
  function fromURL() {
    const p = new URLSearchParams(location.search), y = +p.get('year');
    if (years.includes(y)) st.y = y;
    defaults();
    for (const b of ALL) {
      const v = p.get(PAR[b]);
      if (v !== null && car(b)) st.sel[b] = new Set(v.split('.').filter(x => x !== '').map(Number).filter(t => car(b).trims[t]));
    }
    st.diff = p.get('diff') === '1';
    st.q = p.get('q') || '';
    $('diff').checked = st.diff; $('q').value = st.q;
  }
  function toURL() {
    const p = new URLSearchParams({ year: st.y });
    for (const b of brands()) if (st.sel[b].size !== car(b).trims.length) p.set(PAR[b], [...st.sel[b]].sort((a, c) => a - c).join('.'));
    if (st.diff) p.set('diff', 1);
    if (st.q) p.set('q', st.q);
    const s = '?' + p;
    try { history.replaceState(null, '', s); } catch { /* file:// */ }
    for (const a of [$('lpl'), $('len')]) a.href = a.getAttribute('href').split('?')[0] + s;
  }

  function hero() {
    $('covers').dataset.y = st.y;
    document.querySelectorAll('.yy').forEach(e => e.textContent = st.y);
    document.querySelectorAll('.yr').forEach(e => e.textContent = st.y);
    for (const b of ['D', 'C']) $('line' + b).textContent = car(b) ? car(b).trims.join(', ') : T.ended;
    $('sideC').classList.toggle('ended', !car('C'));
    const l = car('L');
    if ($('sideL')) { $('sideL').hidden = !l; $('lineL').textContent = l ? l.trims.join(', ') : ''; }
    $('covers').classList.toggle('three', !!l);
    $('years').innerHTML = years.map(y => `<label class="${cars['C' + y] ? '' : 'solo'}"><input type="radio" name="y" value="${y}"${y === st.y ? ' checked' : ''}><span>${y}${cars['L' + y] ? '<small>+ Lancia</small>' : ''}</span></label>`).join('');
  }

  function summary() {
    const c = car('D'), d = car('C');
    $('sump').hidden = !d;
    const note = brands().some(b => car(b).note) ? brands().filter(b => car(b).note).map(b => `<p class="note"><b>${BR[b]} ${st.y}.</b> ${esc(car(b).note[L])}</p>`).join('') : '';
    $('note').innerHTML = note;
    if (!d) { $('summary').innerHTML = `<p>${T.solo}</p>`; return; }
    const row = (b, id) => car(b).f[id] || '-'.repeat(car(b).trims.length);
    const any = (b, id) => /[SOPX]/.test(row(b, id)), all = (b, id) => /^S+$/.test(row(b, id));
    const g = { onlyC: [], onlyD: [], stdC: [], stdD: [], onlyL: [], stdL: [], notL: [] };
    // Lancia to europejska odmiana Chryslera, więc porównujemy ją z nim
    for (const id of KEY) for (const [b, o] of [['D', 'C'], ['C', 'D'], ...(car('L') ? [['L', 'C']] : [])]) {
      if (b === 'L' && any(o, id) && !any(b, id) && !BASIC.has(id)) g.notL.push(id);
      if (any(b, id) && !any(o, id)) g['only' + b].push(id);
      else if (all(b, id) && any(o, id) && !all(o, id) && !BASIC.has(id)) g['std' + b].push(id);
    }
    const where = (b, id) => {
      const r = [...row(b, id)], n = car(b).trims, t = r.map((x, i) => /[SOPX]/.test(x) ? n[i] : 0).filter(Boolean);
      return t.length === n.length ? '' : ` <small>${esc(t.join(', '))}</small>`;
    };
    const box = (k, b, w) => g[k].length ? `<h4><span>${T[k]}</span></h4><ul>${g[k].map(id => `<li>${esc(name(id))}${w ? where(b, id) : ''}</li>`).join('')}</ul>` : '';
    $('summary').innerHTML = `<div class="sum n${brands().length}">` + brands().map(b => `<div class="col ${b}"><h3>${esc(MD[b])}</h3>${box('only' + b, b, 1)}${box('std' + b, b)}${b === 'L' ? box('notL', 'C') : ''}${g['only' + b].length + g['std' + b].length ? '' : `<p>${T.nosum}</p>`}</div>`).join('') + '</div>';
  }

  function trims() {
    $('trims').innerHTML = brands().map(b => `<div class="tr ${b}"><span class="bn">${BR[b]}</span>` +
      `<button type="button" data-all="${b}" aria-pressed="${st.sel[b].size === car(b).trims.length}">${T.all}</button>` +
      car(b).trims.map((t, i) => `<button type="button" data-b="${b}" data-t="${i}" aria-pressed="${st.sel[b].has(i)}">${esc(t)}</button>`).join('') + '</div>').join('');
  }

  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
  function table() {
    const C = cols(), q = norm(st.q.trim()), thead = $('thead'), out = $('table');
    let n = 0, body = '', jump = '';
    if (!C.length) { thead.hidden = true; out.innerHTML = `<p class="empty">${T.notrim}</p>`; $('count').textContent = ''; $('jump').innerHTML = ''; return; }
    for (const c of cats) {
      let rows = '';
      for (const id of c.f) {
        const v = C.map(([b, t]) => code(b, id, t));
        if (v.every(x => x === '-')) continue;
        if (st.diff && v.every(x => x === v[0])) continue;
        if (q && !norm(feats[id].pl + ' ' + feats[id].en + ' ' + c[L]).includes(q)) continue;
        n++;
        rows += `<tr><th scope="row">${esc(name(id))}</th>` + v.map((x, i) => {
          const [b, t] = C[i], k = `${b}${i && C[i - 1][0] !== b ? ' first' : ''}`;
          return /[PX]/.test(x)
            ? `<td class="${k}"><button type="button" class="cell" data-b="${b}" data-t="${t}" data-f="${id}" aria-label="${word[x]}">${sym[x]}</button></td>`
            : `<td class="${k}" title="${word[x]}">${sym[x]}<span class="vh">${word[x]}</span></td>`;
        }).join('') + '</tr>';
      }
      if (rows) { body += `<tbody id="c-${c.id}"><tr class="cat"><th colspan="${C.length + 1}" scope="rowgroup"><span>${esc(c[L])}</span></th></tr>${rows}</tbody>`; jump += `<option value="${c.id}">${esc(c[L])}</option>`; }
    }
    $('count').textContent = n ? `${n} ${plural(n, T.rows)}` : '';
    $('jump').innerHTML = jump;
    if (!n) { thead.hidden = true; out.innerHTML = `<p class="empty">${T.nofeat}</p>`; return; }
    const cg = `<colgroup><col class="f">${C.map(() => '<col>').join('')}</colgroup>`;
    const bh = brands().filter(b => st.sel[b].size).map(b => `<th class="${b}" colspan="${st.sel[b].size}" scope="colgroup"><span>${BR[b]}</span></th>`).join('');
    const th = C.map(([b, t], i) => `<th class="${b}${i && C[i - 1][0] !== b ? ' first' : ''}" scope="col">${esc(car(b).trims[t]).replace(/\//g, '/<wbr>')}</th>`).join('');
    const style = `style="--n:${C.length}"`;
    thead.hidden = false;
    $('theadin').innerHTML = `<table ${style}>${cg}<tr class="bh"><td></td>${bh}</tr><tr><td>${T.feature}</td>${th}</tr></table>`;
    out.innerHTML = `<table ${style}>${cg}<thead class="vh"><tr><td></td>${bh}</tr><tr><th scope="col">${T.feature}</th>${th}</tr></thead>${body}</table>`;
    sync();
  }
  const sync = () => {
    const x = $('scroll').scrollLeft;
    $('theadin').style.transform = `translateX(${-x}px)`; $('thead').style.setProperty('--x', x + 'px');
    const f = document.querySelector('#theadin .bh td')?.offsetWidth || 0;
    document.querySelectorAll('#theadin .bh th').forEach(h => { const s = h.firstChild; s.style.transform = `translateX(${Math.max(0, Math.min(x + f - h.offsetLeft, h.offsetWidth - s.offsetWidth - 14))}px)`; });
  };

  function prices(c) {
    if (!c.price) return '';
    const rows = a => a.map(o => `<tr><th scope="row">${esc(o[L])}</th>${o.v.map(v => `<td>${zl(v)}</td>`).join('')}</tr>`).join('');
    const tab = (h, a) => `<table><caption>${h}</caption><thead><tr><td></td>${c.trims.map(t => `<th scope="col">${esc(t)}</th>`).join('')}</tr></thead><tbody>${rows(a)}</tbody></table>`;
    return `<div class="prices">${tab(T.price, c.price)}${tab(T.optprice, c.opts)}<p class="pl">${T.pricenote}</p></div>`;
  }

  function packages() {
    $('pkgs').className = 'pkgs n' + brands().length;
    $('pkgs').innerHTML = brands().map(b => {
      const c = car(b), tn = c.trims, list = c.p.filter(p => [...st.sel[b]].some(t => p.c[t] !== '-'));
      return `<div class="pc ${b}"><h3>${esc(MD[b])}</h3>` + (list.length ? list.map(p => {
        const tr = [...p.c].map((x, t) => x === '-' ? '' : `<li class="${x}">${esc(tn[t])}<span> ${x === 'S' ? T.pkgstd : T.pkgopt + (p.zl ? ', ' + zl(p.zl) : '')}</span></li>`).join('');
        const avail = [...p.c].map((x, i) => x === '-' ? -1 : i).filter(i => i >= 0);
        const it = p.i.map(([id, o]) => `<li>${esc(name(id))}${o && avail.some(t => !o.includes(t)) ? ` <small>(${T.only} ${esc(o.map(t => tn[t]).join(', '))})</small>` : ''}</li>`).join('');
        return `<article id="p-${b}-${p.n.replace(/\W+/g, '')}"><h4>${esc(p.n)}</h4>${L === 'pl' ? `<p class="pl">${esc(pkgs[p.n])}</p>` : ''}<ul class="pt">${tr}</ul>${it ? `<ul class="pi">${it}</ul>` : `<p class="pl">${T.noitems}</p>`}</article>`;
      }).join('') : `<p>${T.nopkg}</p>`) + prices(c) + '</div>';
    }).join('');
  }

  const pop = $('pop'); let opener;
  function openPop(btn) {
    const { b, t, f } = btn.dataset, x = code(b, f, +t), c = car(b);
    const ps = c.p.filter(p => p.c[t] !== '-' && p.i.some(([id, o]) => id === f && (!o || o.includes(+t))));
    pop.innerHTML = `<p><b>${esc(name(f))}</b><br>${BR[b]} ${esc(c.trims[t])} ${st.y}</p>` +
      (ps.length ? `<p>${T.inpkg}</p><ul>${ps.map(p => `<li><a href="#p-${b}-${p.n.replace(/\W+/g, '')}">${esc(p.n)}</a></li>`).join('')}</ul>` : `<p>${T.Pnote}</p>`) +
      (x === 'X' ? `<p>${T.Xnote}</p>` : '') + `<button type="button" class="x">${T.close}</button>`;
    pop.setAttribute('aria-label', name(f));
    pop.hidden = false; opener = btn;
    const r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, vw = document.documentElement.clientWidth;
    pop.style.left = Math.max(12, Math.min(vw - w - 12, r.left + r.width / 2 - w / 2)) + 'px';
    pop.style.top = (r.bottom + h + 12 > innerHeight && r.top > h + 12 ? r.top - h - 8 : r.bottom + 8) + 'px';
    pop.querySelector('a,button').focus({ preventScroll: true });
  }
  const closePop = back => { if (!pop.hidden) { pop.hidden = true; if (back) opener?.focus({ preventScroll: true }); } };

  function render(all) { closePop(); if (all) { hero(); summary(); } trims(); table(); packages(); toURL(); }

  $('legend').innerHTML = ['S', 'P', 'O', '-'].map(k => `<li>${sym[k]} ${k === 'P' ? T.Phint : word[k]}</li>`).join('');
  $('years').addEventListener('change', e => { const y = +e.target.value; st.y = y; defaults(); render(1); document.querySelector(`#years input[value="${y}"]`).focus({ preventScroll: true }); });
  $('trims').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const { all, t } = b.dataset, k = all || b.dataset.b, s = st.sel[k];
    if (all) { const n = car(k).trims.length, full = s.size === n; s.clear(); if (!full) for (let i = 0; i < n; i++) s.add(i); }
    else s.has(+t) ? s.delete(+t) : s.add(+t);
    render();
    $('trims').querySelector(all ? `[data-all="${k}"]` : `[data-b="${k}"][data-t="${t}"]`).focus({ preventScroll: true });
  });
  $('diff').addEventListener('change', e => { st.diff = e.target.checked; closePop(); table(); toURL(); });
  $('q').addEventListener('input', e => { st.q = e.target.value; closePop(); table(); toURL(); });
  $('jump').addEventListener('change', e => $('c-' + e.target.value)?.scrollIntoView());
  $('scroll').addEventListener('scroll', () => { sync(); closePop(); }, { passive: true });
  addEventListener('scroll', () => closePop(), { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape') closePop(1); });
  document.addEventListener('click', e => {
    const c = e.target.closest('.cell');
    if (c) return openPop(c);
    if (e.target.closest('.x')) return closePop(1);
    if (!e.target.closest('#pop') || e.target.closest('#pop a')) closePop();
  });
  fromURL(); render(1);
})();
