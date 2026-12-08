(() => {
  'use strict';

  const entries = window.GRIMOIRE_SURPRISES || [];
  const START = '2027-01-01';
  const END = '2027-12-31';
  const TIME_ZONE = 'Europe/Paris';
  // Pour tester avant l’envoi, remplacer temporairement null par une date, ex. '2027-06-21'.
  // Remettre impérativement null avant de publier le cadeau.
  const AUTHOR_PREVIEW_DATE = null;
  const STORAGE_PREFIX = 'grimoire-async-2027';
  const monthNames = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
  const shortMonths = ['jan.','fév.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];

  const $ = (selector, root = document) => root.querySelector(selector);
  const calendar = $('#calendar-grid');
  const modal = $('#surprise-modal');
  const content = $('#modal-content');
  const opened = readSet('opened');
  const completed = readSet('completed');
  let currentEntry = null;
  let soundEnabled = localStorage.getItem(`${STORAGE_PREFIX}:sound`) === 'on';
  let toastTimer;

  if (entries.length !== 365) {
    calendar.innerHTML = '<div class="empty-state">Le grimoire a perdu des pages en route. Vérifie le fichier surprises.js.</div>';
    return;
  }

  function readSet(key) {
    try { return new Set(JSON.parse(localStorage.getItem(`${STORAGE_PREFIX}:${key}`) || '[]')); }
    catch { return new Set(); }
  }
  function saveSet(key, set) {
    localStorage.setItem(`${STORAGE_PREFIX}:${key}`, JSON.stringify([...set]));
  }
  function parisToday() {
    if (AUTHOR_PREVIEW_DATE) return AUTHOR_PREVIEW_DATE;
    const parts = new Intl.DateTimeFormat('en-CA', {timeZone: TIME_ZONE, year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(new Date());
    const pick = type => parts.find(p => p.type === type).value;
    return `${pick('year')}-${pick('month')}-${pick('day')}`;
  }
  function available(entry, today = parisToday()) { return today >= START && entry.date <= today; }
  function parseDate(ymd) { return new Date(`${ymd}T12:00:00Z`); }
  function prettyDate(ymd, long = true) {
    return new Intl.DateTimeFormat('fr-FR', {day:'numeric', month:long ? 'long' : 'short', year:long ? 'numeric' : undefined, timeZone:'UTC'}).format(parseDate(ymd));
  }
  function escapeHTML(value='') {
    return String(value).replace(/[&<>'"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#039;','"':'&quot;'}[char]));
  }
  function dayDifference(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }

  function updateHero() {
    const today = parisToday();
    const status = $('#date-status');
    const message = $('#hero-message');
    const button = $('#enter-button span');
    if (today < START) {
      const days = dayDifference(today, START);
      status.textContent = `Le premier parchemin s’ouvre dans ${days} jour${days > 1 ? 's' : ''} · 1er janvier 2027`;
      message.textContent = 'Salutations, Async. Le Grimoire est à toi, mais ses sceaux tiendront jusqu’au 1er janvier. Toute avance temporelle non autorisée sera punie par une transformation en camembert.';
      button.textContent = 'Contempler les sceaux';
    } else if (today <= END) {
      const index = Math.min(dayDifference(START, today) + 1, 365);
      status.textContent = `Jour ${index} sur 365 · une nouvelle page est disponible`;
      message.textContent = index === 1
        ? 'SALUTATIONS, MORTELLE ! La première page est ouverte. J’espère que tu as apporté des biscuits.'
        : `Async, la page ${index} vient de frémir. Je n’y suis pour rien. Probablement.`;
      button.textContent = 'Voir la page du jour';
    } else {
      status.textContent = 'Les 365 pages sont désormais accessibles';
      message.textContent = 'Le voyage est terminé, mais le Grimoire reste ouvert. C’est une bibliothèque, pas un yaourt : il ne périme pas.';
      button.textContent = 'Revisiter le grimoire';
    }
  }

  function populateCategories() {
    const categories = [...new Set(entries.map(e => e.category))].sort((a,b) => a.localeCompare(b,'fr'));
    const select = $('#category-filter');
    categories.forEach(category => {
      const option = document.createElement('option');
      option.value = category;
      option.textContent = category;
      select.appendChild(option);
    });
  }

  function renderCalendar() {
    const today = parisToday();
    const monthValue = $('#month-filter').value;
    const category = $('#category-filter').value;
    const groups = new Map();
    entries.forEach(entry => {
      const month = Number(entry.date.slice(5,7)) - 1;
      if (monthValue !== 'all' && Number(monthValue) !== month) return;
      if (category !== 'all' && category !== entry.category) return;
      if (!groups.has(month)) groups.set(month, []);
      groups.get(month).push(entry);
    });

    calendar.innerHTML = '';
    if (!groups.size) {
      calendar.innerHTML = '<div class="empty-state">Aucun parchemin ne correspond à ce filtre. Même Gorgonzor n’a rien trouvé sous le fromage.</div>';
      return;
    }

    groups.forEach((monthEntries, month) => {
      const block = document.createElement('section');
      block.className = 'month-block';
      block.id = `month-${month}`;
      const accessibleCount = monthEntries.filter(e => available(e, today)).length;
      block.innerHTML = `<div class="month-heading"><h3>${monthNames[month]}</h3><span>${accessibleCount} / ${monthEntries.length} accessibles</span></div>`;
      const grid = document.createElement('div');
      grid.className = 'days-grid';
      grid.setAttribute('aria-label', `Cases de ${monthNames[month]}`);

      monthEntries.forEach(entry => {
        const unlocked = available(entry, today);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'day-card';
        if (opened.has(entry.date)) card.classList.add('opened');
        if (entry.date === today) card.classList.add('current');
        if (entry.special) card.classList.add('special');
        card.disabled = !unlocked;
        card.dataset.date = entry.date;
        const dateDay = Number(entry.date.slice(8,10));
        const state = unlocked ? `${entry.category}, accessible` : 'verrouillée';
        card.setAttribute('aria-label', `${prettyDate(entry.date)}, jour ${entry.day}, ${state}`);
        card.innerHTML = `${entry.special ? '<span class="special-ribbon">✦ spéciale</span>' : ''}<span class="day-month">${shortMonths[month]}</span><span class="day-number">${dateDay}</span><span class="day-icon" aria-hidden="true">${unlocked ? escapeHTML(entry.icon) : '◆'}</span>${unlocked ? '' : '<i class="lock-arc" aria-hidden="true"></i>'}`;
        if (unlocked) card.addEventListener('click', () => openEntry(entry));
        grid.appendChild(card);
      });
      block.appendChild(grid);
      calendar.appendChild(block);
    });
  }

  function openEntry(entry) {
    currentEntry = entry;
    const firstRead = !opened.has(entry.date);
    opened.add(entry.date);
    saveSet('opened', opened);

    $('#modal-icon').textContent = entry.icon;
    $('#modal-category').textContent = entry.category;
    $('#modal-date').textContent = prettyDate(entry.date);
    $('#modal-day').textContent = `Jour ${entry.day} sur 365${entry.badge ? ` · ${entry.badge}` : ''}`;
    $('#modal-title').textContent = entry.title;
    content.innerHTML = buildContent(entry);

    const gorgonzor = $('#modal-gorgonzor');
    if (entry.gorgonzor) {
      $('#gorgonzor-line').textContent = entry.gorgonzor;
      gorgonzor.hidden = false;
    } else gorgonzor.hidden = true;

    attachInteractions(entry);
    updateModalNavigation(entry);
    if (!modal.open) modal.showModal();
    modal.querySelector('.modal-scroll').scrollTop = 0;
    updateProgress();
    updateCardState(entry.date);
    playSound(firstRead ? 'open' : 'tap');
    if (firstRead && entry.special) burstConfetti(entry.category === 'Finale' ? 110 : 45);
  }

  function buildContent(entry) {
    let html = `<p>${escapeHTML(entry.body)}</p>`;
    if (entry.kind === 'recipe') {
      html += `<div class="recipe-box"><h3>Ingrédients</h3><ul>${entry.ingredients.map(x => `<li>${escapeHTML(x)}</li>`).join('')}</ul><h3>Rituel de préparation</h3><p>${escapeHTML(entry.steps)}</p></div>`;
    }
    if (entry.kind === 'riddle') {
      html += `<div class="interaction-panel"><button class="reveal-button" type="button">Révéler la réponse</button><div class="result-box" hidden>${escapeHTML(entry.answer)}</div></div>`;
    }
    if (entry.kind === 'quiz') {
      html += `<div class="interaction-panel"><div class="interaction-buttons">${entry.options.map(option => `<button class="choice-button" type="button" data-choice="${escapeHTML(option)}">${escapeHTML(option)}</button>`).join('')}</div><div class="result-box" hidden></div></div>`;
    }
    if (entry.kind === 'oracle') {
      html += `<div class="interaction-panel"><div class="interaction-buttons">${entry.options.map((option,i) => `<button class="choice-button oracle-choice" type="button" data-index="${i}">${escapeHTML(option)}</button>`).join('')}</div><div class="result-box" hidden></div></div>`;
    }
    if (entry.kind === 'challenge') {
      const done = completed.has(entry.date);
      html += `<div class="interaction-panel"><button class="quest-button ${done ? 'done' : ''}" type="button">${done ? '✓ Quête accomplie' : 'Marquer la quête accomplie'}</button><span class="reward">Récompense : ${escapeHTML(entry.reward)}</span></div>`;
    }
    if (entry.kind === 'finale') {
      html += `<div class="finale-crown" aria-hidden="true">👑</div><p class="final-message">${escapeHTML(entry.finalMessage)}</p><button class="quest-button final-button" type="button">Déployer la surprise finale</button><p class="final-signature">— Ton Secret Santa, qui espère t’avoir offert 365 petits sourires.</p>`;
    }
    return html;
  }

  function attachInteractions(entry) {
    const reveal = $('.reveal-button', content);
    if (reveal) reveal.addEventListener('click', () => {
      const result = $('.result-box', content);
      result.hidden = false; reveal.disabled = true; reveal.textContent = 'Réponse révélée'; playSound('reveal');
    });

    if (entry.kind === 'quiz') {
      content.querySelectorAll('.choice-button').forEach(button => button.addEventListener('click', () => {
        const isCorrect = button.dataset.choice === entry.answer;
        content.querySelectorAll('.choice-button').forEach(b => { b.disabled = true; b.classList.toggle('correct', b.dataset.choice === entry.answer); });
        if (!isCorrect) button.classList.add('wrong');
        const result = $('.result-box', content); result.hidden = false;
        result.textContent = `${isCorrect ? 'Succès critique !' : `La bonne réponse était : ${entry.answer}.`} ${entry.explanation}`;
        playSound(isCorrect ? 'success' : 'tap');
      }));
    }

    if (entry.kind === 'oracle') {
      content.querySelectorAll('.oracle-choice').forEach(button => button.addEventListener('click', () => {
        const choices = [...content.querySelectorAll('.oracle-choice')];
        choices.forEach(b => b.disabled = true); button.classList.add('correct');
        let outcomeIndex = Number(button.dataset.index);
        if (entry.outcomes.length !== entry.options.length) outcomeIndex = Math.floor(Math.random() * entry.outcomes.length);
        const result = $('.result-box', content); result.hidden = false; result.textContent = entry.outcomes[outcomeIndex];
        playSound('reveal');
      }));
    }

    const quest = $('.quest-button:not(.final-button)', content);
    if (quest) quest.addEventListener('click', () => {
      const nowDone = !completed.has(entry.date);
      nowDone ? completed.add(entry.date) : completed.delete(entry.date);
      saveSet('completed', completed);
      quest.classList.toggle('done', nowDone);
      quest.textContent = nowDone ? '✓ Quête accomplie' : 'Marquer la quête accomplie';
      showToast(nowDone ? 'Quête accomplie : Gorgonzor prend tout le mérite.' : 'Quête remise dans le journal.');
      if (nowDone) { playSound('success'); burstConfetti(24); }
    });

    const finalButton = $('.final-button', content);
    if (finalButton) finalButton.addEventListener('click', () => {
      finalButton.textContent = 'Titre légendaire débloqué : Gardienne Suprême des Bizarreries';
      finalButton.disabled = true; burstConfetti(180); playSound('success');
    });
  }

  function updateModalNavigation(entry) {
    const prev = entries[entry.day - 2];
    const next = entries[entry.day];
    const today = parisToday();
    const prevButton = $('#prev-day');
    const nextButton = $('#next-day');
    prevButton.disabled = !prev || !available(prev, today);
    nextButton.disabled = !next || !available(next, today);
    prevButton.onclick = prevButton.disabled ? null : () => openEntry(prev);
    nextButton.onclick = nextButton.disabled ? null : () => openEntry(next);
  }

  function updateCardState(date) {
    const card = document.querySelector(`.day-card[data-date="${date}"]`);
    if (card) card.classList.add('opened');
  }

  function updateProgress() {
    const count = entries.filter(entry => opened.has(entry.date)).length;
    const pct = count / 365 * 100;
    $('#progress-ring').style.setProperty('--progress', pct.toFixed(2));
    $('#progress-value').textContent = count;
    const availableCount = entries.filter(entry => available(entry)).length;
    $('#progress-caption').textContent = availableCount === 0 ? 'L’aventure n’a pas encore commencé.' : `${Math.max(availableCount-count,0)} page${availableCount-count === 1 ? '' : 's'} accessible${availableCount-count === 1 ? '' : 's'} encore à lire.`;
  }

  function goToToday() {
    const today = parisToday();
    if (today < START) { showToast('Patience, mortelle : le premier sceau cède le 1er janvier 2027.'); return; }
    const target = today > END ? END : today;
    const month = Number(target.slice(5,7)) - 1;
    $('#month-filter').value = String(month);
    $('#category-filter').value = 'all';
    renderCalendar();
    requestAnimationFrame(() => {
      const card = document.querySelector(`.day-card[data-date="${target}"]`);
      card?.scrollIntoView({behavior:'smooth', block:'center'});
      if (card) setTimeout(() => card.focus({preventScroll:true}), 450);
    });
  }

  function showToast(message) {
    const toast = $('#toast'); toast.textContent = message; toast.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  function burstConfetti(amount = 50) {
    const layer = $('#confetti-layer');
    const colors = ['#d9ad55','#f6df9a','#7b3ca0','#b88ae8','#fff3c4','#69255e'];
    for (let i=0;i<amount;i++) {
      const bit = document.createElement('i'); bit.className='confetti';
      bit.style.left = `${Math.random()*100}%`; bit.style.setProperty('--color', colors[i%colors.length]);
      bit.style.setProperty('--duration', `${2.6+Math.random()*3}s`); bit.style.setProperty('--drift', `${-90+Math.random()*180}px`); bit.style.setProperty('--angle', `${Math.random()*360}deg`);
      bit.style.animationDelay = `${Math.random()*.8}s`; layer.appendChild(bit);
      setTimeout(() => bit.remove(), 6500);
    }
  }

  function playSound(type='tap') {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const notes = type === 'success' ? [523.25,659.25,783.99] : type === 'open' ? [392,523.25] : type === 'reveal' ? [659.25,880] : [440];
      notes.forEach((frequency,index) => {
        const osc = ctx.createOscillator(); const gain = ctx.createGain();
        osc.type='sine'; osc.frequency.value=frequency; gain.gain.setValueAtTime(.0001,ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(.07,ctx.currentTime+.02+index*.08);
        gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.25+index*.1);
        osc.connect(gain).connect(ctx.destination); osc.start(ctx.currentTime+index*.08); osc.stop(ctx.currentTime+.32+index*.1);
      });
    } catch { /* Le son est décoratif : aucune erreur ne doit bloquer le grimoire. */ }
  }

  $('#modal-close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
  $('#month-filter').addEventListener('change', renderCalendar);
  $('#category-filter').addEventListener('change', renderCalendar);
  $('#today-button').addEventListener('click', goToToday);
  $('#enter-button').addEventListener('click', event => {
    if (parisToday() >= START) { event.preventDefault(); goToToday(); }
  });
  const soundToggle = $('#sound-toggle');
  soundToggle.setAttribute('aria-pressed', String(soundEnabled));
  soundToggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled; localStorage.setItem(`${STORAGE_PREFIX}:sound`, soundEnabled ? 'on' : 'off');
    soundToggle.setAttribute('aria-pressed', String(soundEnabled));
    showToast(soundEnabled ? 'Tintements magiques activés.' : 'Silence de bibliothèque activé.');
    if (soundEnabled) playSound('success');
  });

  updateHero();
  populateCategories();
  renderCalendar();
  updateProgress();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
})();
