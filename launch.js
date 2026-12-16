/* Launch homepage: optional preview, local UI preferences, no microphone or signup calls. */
(() => {
  'use strict';
  const t = text => window.SiteI18n?.t(text) ?? text;
  const store = 'https://apps.apple.com/app/apple-store/id6808069158?pt=128424654&ct=website&mt=8';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const snow = document.querySelector('.hero-snow');
  const toggle = document.querySelector('.snow-toggle');
  let snowOn = !reduced.matches;
  try { if (sessionStorage.getItem('dialsanta.snow') === 'off') snowOn = false; } catch { /* Optional visual preference. */ }
  if (snow && toggle) {
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < 30; i++) {
      const flake = document.createElement('span');
      flake.className = 'flake';
      flake.style.cssText = `--x:${i * 61.8034 % 100}%;--size:${1.4 + (i * 17 % 19) / 10}px;--opacity:${.16 + (i * 7 % 25) / 100};--duration:${17 + i * 7 % 15}s;--delay:-${i * 11 % 30}s;--drift:${i * 23 % 76 - 38}px`;
      fragment.append(flake);
    }
    snow.append(fragment);
    const updateSnow = () => {
      const enabled = snowOn && !reduced.matches;
      snow.classList.toggle('is-off', !enabled);
      snow.classList.toggle('is-paused', document.hidden);
      toggle.setAttribute('aria-pressed', String(enabled));
      toggle.querySelector('.snow-state').textContent = t(enabled ? 'Snow on' : 'Snow off');
      toggle.disabled = reduced.matches;
    };
    toggle.addEventListener('click', () => {
      snowOn = !snowOn;
      try { sessionStorage.setItem('dialsanta.snow', snowOn ? 'on' : 'off'); } catch { /* Nonessential. */ }
      updateSnow();
    });
    reduced.addEventListener('change', updateSnow);
    document.addEventListener('visibilitychange', updateSnow);
    updateSnow();
  }
  // Silent, clearly labeled examples: load only when visible and motion is allowed.
  const demo = document.getElementById('heroDemoVideo');
  const demoToggle = document.querySelector('.demo-toggle');
  const demoNext = document.querySelector('.demo-next');
  const demoError = document.querySelector('.hero-demo-error');
  let demoInView = false, demoUserPaused = false, demoRequested = false;
  let demoIndex = 1, demoFailed = false, demoStarting = false;
  let demoGeneration = 0, demoSyncQueued = false;
  const connection = navigator.connection;
  const anyDialogOpen = () => Boolean(document.querySelector('dialog[open]'));
  const demoEligible = () => demo && demoInView && !document.hidden && !anyDialogOpen() && !demoUserPaused && !demoFailed && (demoRequested || (!reduced.matches && !connection?.saveData));
  const demoStatus = () => {
    if (!demo || !demoToggle) return;
    const playing = !demo.paused && !demo.ended;
    demoToggle.classList.toggle('is-playing', playing);
    demoToggle.querySelector('span').textContent = t(playing ? 'Pause demo' : 'Play demo');
    demoToggle.setAttribute('aria-label', t(playing ? 'Pause demo' : 'Play demo'));
    demo.setAttribute('aria-label', t('Demo {number} of {total}').replace('{number}', demoIndex).replace('{total}', demo.dataset.demoCount));
  };
  const demoSource = () => {
    const src = `/assets/launch/hero-call-${demoIndex}.mp4`;
    if (demo.getAttribute('src') !== src) {
      demoGeneration++;
      demo.poster = `/assets/launch/hero-call-${demoIndex}.jpg`;
      demo.src = src;
      demo.load();
    }
  };
  const syncDemo = async () => {
    if (!demo) return;
    if (!demoEligible()) { demo.pause(); demoStatus(); return; }
    if (demoStarting) { demoSyncQueued = true; return; }
    if (!demo.paused && !demo.ended) return;
    demoStarting = true;
    demo.defaultMuted = true;
    demo.muted = true;
    demoSource();
    const generation = demoGeneration;
    try {
      await demo.play();
      if (!demoEligible()) demo.pause();
    } catch (error) {
      // Browsers may decline autoplay; the visible Play button remains usable.
      if (generation === demoGeneration && error.name !== 'AbortError') demoUserPaused = true;
    } finally {
      demoStarting = false; demoStatus();
      if (demoSyncQueued || generation !== demoGeneration) {
        demoSyncQueued = false;
        syncDemo();
      }
    }
  };
  if (demo && demoToggle && demoNext) {
    demoToggle.hidden = false; demoNext.hidden = false;
    demoToggle.addEventListener('click', () => {
      if (!demo.paused && !demo.ended) {
        demoUserPaused = true; demo.pause();
      } else {
        demoUserPaused = false; demoRequested = true;
        if (demoFailed) { demoFailed = false; demo.removeAttribute('src'); demoError.hidden = true; }
        syncDemo();
      }
      demoStatus();
    });
    demoNext.addEventListener('click', () => {
      demo.pause(); demoIndex = demoIndex % Number(demo.dataset.demoCount) + 1;
      demoFailed = false; demoError.hidden = true;
      demoUserPaused = false; demoRequested = true;
      demoSource(); syncDemo(); demoStatus();
    });
    demo.addEventListener('ended', () => {
      // Next example loads only if the hero is still visible and playing is permitted.
      if (demoEligible()) {
        demoIndex = demoIndex % Number(demo.dataset.demoCount) + 1;
        syncDemo();
      }
    });
    ['play', 'pause', 'ended', 'loadedmetadata'].forEach(name => demo.addEventListener(name, demoStatus));
    demo.addEventListener('error', () => {
      demoFailed = true; demoError.hidden = false; demoStatus();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        demoInView = entries[0].isIntersecting && entries[0].intersectionRatio >= .15;
        syncDemo();
      }, { threshold: [0, .15] }).observe(demo);
    } else { demoInView = true; syncDemo(); }
    new MutationObserver(syncDemo).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
    reduced.addEventListener('change', () => { demoRequested = false; syncDemo(); });
    connection?.addEventListener?.('change', () => { demoRequested = false; syncDemo(); });
    document.addEventListener('visibilitychange', syncDemo);
    addEventListener('pagehide', () => demo.pause());
    addEventListener('pageshow', syncDemo);
    demoStatus();
  }
  const characters = {
    santa: ['Santa', 'He knows their name, hears their wishes, and answers their wonderfully important questions.', 'Santa is included. Live calls use purchased minutes.'],
    mrsclaus: ['Mrs. Claus', 'A warm hello from the North Pole kitchen. A little kindness, a little laughter, and plenty to talk about.', 'Available with a US$0.99 in-app unlock. Calls also use purchased minutes.'],
    comet: ['Comet', 'An energetic friend from Santa’s reindeer crew, ready for a little North Pole silliness.', 'Available with a US$0.99 in-app unlock. Calls also use purchased minutes.', 'Comet currently speaks English.'],
    pip: ['Pip', 'A little elf with a very big Christmas spirit.', 'Available with a US$0.99 in-app unlock. Calls also use purchased minutes.', 'Pip currently speaks English.'],
    crumble: ['Crumble', 'The sweetest friend in the North Pole.', 'This friend is coming soon. You can already call Santa, Mrs. Claus and Comet in the app.'],
    flurry: ['Flurry', 'A little snow. A little silliness. A lot of Christmas magic.', 'This friend is coming soon. You can already call Santa, Mrs. Claus and Comet in the app.']
  };
  const characterDialog = document.getElementById('character-dialog');
  let characterOpener;
  document.querySelectorAll('[data-character]').forEach(button => button.addEventListener('click', () => {
    const id = button.dataset.character;
    if (!characters[id]) return;
    if (!characterDialog?.showModal) { location.assign(store); return; }
    characterOpener = button;
    const [name, description, availability, language] = characters[id];
    const content = document.getElementById('character-content');
    content.replaceChildren();
    const img = document.createElement('img');
    img.src = `/assets/north-pole/${id}-standing.webp`;
    img.alt = t(name);img.width = 384;img.height = 576;content.append(img);
    const heading = document.createElement('h2');heading.id = 'character-title';heading.textContent = t(name);content.append(heading);
    const text = document.createElement('p');text.textContent = t(description);content.append(text);
    const note = document.createElement('p');note.className = 'character-availability';note.textContent = t(availability) + (language ? ' ' + t(language) : '');content.append(note);
    const link = document.createElement('a');link.className = 'download-button';link.href = store;link.dataset.download = `character-${id}`;link.textContent = t('Download for iPhone');content.append(link);
    const illustration = document.createElement('p');illustration.className = 'illustration-note';illustration.textContent = t('Character illustration');content.append(illustration);
    characterDialog.showModal();characterDialog.querySelector('[data-close]').focus();
  }));
  characterDialog?.addEventListener('close', () => characterOpener?.focus({ preventScroll: true }));
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => dialog.close()));
    dialog.addEventListener('click', event => {
      const rect = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
    });
  });
  const sticky = document.querySelector('.mobile-download');
  const hero = document.querySelector('.hero-shell');
  const ending = document.querySelector('.final-cta');
  if (sticky && hero && ending && 'IntersectionObserver' in window) {
    let heroVisible = true, finalVisible = false;
    const update = () => { sticky.hidden = heroVisible || finalVisible; };
    new IntersectionObserver(entries => { heroVisible = entries[0].isIntersecting;update(); }, { threshold: 0 }).observe(hero);
    new IntersectionObserver(entries => { finalVisible = entries[0].isIntersecting;update(); }, { threshold: 0 }).observe(ending);
  }
})();

// The pricing cards show the U.S. storefront. Apple's one-day promotion uses Pacific dates.
(() => {
  const dayFormat = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles', month: '2-digit', day: '2-digit', year: 'numeric'
  });
  const displayDate = new Intl.DateTimeFormat(document.documentElement.lang || 'en', {
    month: 'short', day: 'numeric', timeZone: 'UTC'
  });
  const saleDay = displayDate.format(new Date('2026-11-27T12:00:00Z'));
  const regularDay = displayDate.format(new Date('2026-11-28T12:00:00Z'));
  const banner = document.getElementById('black-friday-sale');
  const startsAt = Date.parse('2026-11-27T08:00:00Z');
  const endsAt = Date.parse('2026-11-28T08:00:00Z');
  let boundaryTimer;
  function showBanner(day, now) {
    if (!banner) return;
    clearTimeout(boundaryTimer);
    const onSale = day === '2026-11-27';
    if (onSale && banner.hidden) {
      const locale = document.documentElement.lang || 'en';
      const minutes = new Intl.NumberFormat(locale, { style: 'unit', unit: 'minute', unitDisplay: 'short' });
      const price = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' });
      const country = new Intl.DisplayNames([locale], { type: 'region' }).of('US');
      document.getElementById('bf-sale-scope').textContent = 'App Store · ' + country + ' · ' + saleDay;
      const packs = [];
      for (const card of document.querySelectorAll('.price-card')) {
        const link = card.querySelector('[data-download^="pack-"]');
        const amount = card.querySelector('.us-price-dates')?.dataset.sale;
        if (!link || !amount) return;
        const item = document.createElement('li');
        const quantity = document.createElement('bdi');
        quantity.textContent = minutes.format(Number(link.dataset.download.slice(5)));
        const cost = document.createElement('b');
        cost.textContent = price.format(Number(amount));
        item.append(quantity, ' ', cost);
        packs.push(item);
      }
      if (!packs.length) return;
      document.getElementById('bf-sale-packs').replaceChildren(...packs);
    }
    banner.hidden = !onSale;
    const next = now < startsAt ? startsAt : endsAt;
    if (next > now && next - now <= 2147483647) {
      boundaryTimer = setTimeout(showPrices, next - now);
    }
  }
  function showPrices() {
    const now = new Date();
    const parts = Object.fromEntries(dayFormat.formatToParts(now).map(p => [p.type, p.value]));
    const day = [parts.year, parts.month, parts.day].join('-');
    showBanner(day, now.getTime());
    for (const card of document.querySelectorAll('.price-card')) {
      const price = card.querySelector('.pack-price');
      const note = card.querySelector('.us-price-dates');
      if (!price || !note) continue;
      const beforeSale = day < '2026-11-27';
      const afterSale = day >= '2026-11-28';
      const regular = note.dataset.regular;
      const sale = note.dataset.sale;
      price.lastChild.nodeValue = afterSale ? regular : beforeSale ? note.dataset.before : sale;
      note.hidden = afterSale;
      if (!afterSale) {
        note.textContent = (beforeSale ? saleDay + ' · US$' + sale + '   /   ' : '')
          + regularDay + ' · US$' + regular;
      }
    }
  }
  showPrices();
  window.addEventListener('pageshow', showPrices);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) showPrices(); });
})();
