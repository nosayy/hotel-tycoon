function hqText(key, vars){
  return typeof t === 'function' ? t(key, vars || {}) : key;
}

function hqNode(tag, className, text){
  const node = document.createElement(tag);
  if(className) node.className = className;
  if(text !== undefined) node.textContent = text;
  return node;
}

function hqButton(label, action, disabled){
  const button = hqNode('button', 'hq-action', label);
  button.type = 'button';
  button.disabled = !!disabled;
  button.onclick = action;
  return button;
}

function hqSelect(options, selected, onChange){
  const select = document.createElement('select');
  select.className = 'hq-select';
  options.forEach(option => {
    const item = hqNode('option', '', option.label);
    item.value = String(option.value);
    item.selected = String(option.value) === String(selected);
    select.appendChild(item);
  });
  select.onchange = () => onChange(select.value);
  return select;
}

function hqWorlds(){
  const worlds = typeof WORLD_META !== 'undefined' ? WORLD_META : [];
  return worlds.map(world => ({
    id: world.id,
    name: `${world.icon || '🌍'} ${hqText(world.name)}`,
    unlocked: !!(G && G.S && G.S.unlockedWorlds && G.S.unlockedWorlds[world.id])
  }));
}

function hqSummary(worldId){
  const fallback = {
    unlocked: !!(G && G.S && G.S.unlockedWorlds && G.S.unlockedWorlds[worldId]),
    manager: false,
    incomePerHour: 0,
    stars: 0,
    crisis: false,
    resourceAmount: 0
  };
  if(typeof getHQBranchSummary !== 'function') return fallback;
  return Object.assign(fallback, getHQBranchSummary(worldId) || {});
}

function hqAddSection(parent, title, description){
  const section = hqNode('section', 'hq-section');
  const heading = hqNode('h3', 'hq-section-title', hqText(title));
  section.appendChild(heading);
  if(description) section.appendChild(hqNode('p', 'hq-description', hqText(description)));
  parent.appendChild(section);
  return section;
}

function hqAddStat(parent, label, value){
  const row = hqNode('div', 'hq-stat');
  row.appendChild(hqNode('span', '', hqText(label)));
  row.appendChild(hqNode('strong', '', String(value)));
  parent.appendChild(row);
}

function hqFormatNumber(value){
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number).toLocaleString() : '0';
}

function hqRenderBranches(content, worlds){
  const section = hqAddSection(content, 'Hotelové pobočky', 'Prehľad všetkých hotelových svetov a ich stavu.');
  const unlocked = worlds.filter(world => world.unlocked);
  section.appendChild(hqNode('p', 'hq-description', hqText('Odomknuté svety: {count}', { count: unlocked.length })));
  const activeWorld = net && Array.isArray(G.S.hq.coopBranches)
    ? Number(G.S.hq.coopBranches[myId]) || 0
    : G.S.worldId;
  worlds.forEach(world => {
    const summary = hqSummary(world.id);
    const card = hqNode('div', 'hq-branch-card');
    const title = hqNode('div', 'hq-branch-title');
    title.appendChild(hqNode('strong', '', world.name));
    title.appendChild(hqNode('span', world.unlocked ? 'hq-unlocked' : 'hq-locked',
      hqText(world.unlocked ? '🔓 Odomknuté' : '🔒 Zamknuté')));
    if(Number(activeWorld) === Number(world.id)) title.appendChild(hqNode('span', 'hq-current', hqText('Aktívny svet')));
    card.appendChild(title);

    const stats = hqNode('div', 'hq-stats');
    const resource = typeof WORLD_DEFS !== 'undefined' && WORLD_DEFS[world.id]
      ? WORLD_DEFS[world.id].resource : null;
    hqAddStat(stats, 'Príjem / hodinu', '$' + hqFormatNumber(summary.incomePerHour));
    hqAddStat(stats, 'Hodnotenie', '⭐ ' + (Number.isFinite(Number(summary.stars)) ? Number(summary.stars).toFixed(1) : '0.0'));
    hqAddStat(stats, resource ? `${resource.icon || ''} ${hqText(resource.name)}` : 'Zásoby', hqFormatNumber(summary.resourceAmount));
    hqAddStat(stats, 'Manažér', summary.manager ? hqText('Pridelený') : hqText('Nepridelený'));
    hqAddStat(stats, 'Kríza', summary.crisis ? hqText('Aktívna') : hqText('Žiadna'));
    card.appendChild(stats);

    const actions = hqNode('div', 'hq-actions');
    if(world.unlocked && !summary.manager && typeof hqHireManager === 'function'){
      actions.appendChild(hqButton(hqText('👔 Prijať manažéra'), () => {
        hqHireManager(world.id);
        renderHQPanel();
      }));
    }
    if(world.unlocked && Number(activeWorld) !== Number(world.id) && typeof hqSwitchBranch === 'function'){
      actions.appendChild(hqButton(hqText('Prepnúť na pobočku'), () => {
        hqSwitchBranch(world.id);
        renderHQPanel();
      }));
    }
    if(actions.childNodes.length) card.appendChild(actions);
    section.appendChild(card);
  });
}

function hqRenderSynergies(content, worlds){
  if(worlds.filter(world => world.unlocked).length < 2) return;
  const section = hqAddSection(content, 'Synergie medzi svetmi', 'Prepojte pobočky pomocou dostupných centrálnych výhod.');
  const examples = [
    { source: 0, target: 1, type: 'contacts-manager', label: 'Mestské kontakty → zľava na manažéra' },
    { source: 1, target: 0, type: 'sun-occupancy', label: 'Plážové slnko → obsadenosť v meste' },
    { source: 2, target: 4, type: 'energy-cost', label: 'Horská energia → náklady na ostrove' }
  ];
  const links = G.S.hq && Array.isArray(G.S.hq.links) ? G.S.hq.links : [];
  examples.forEach(example => {
    const source = worlds.find(world => world.id === example.source);
    const target = worlds.find(world => world.id === example.target);
    const available = !!(source && target && source.unlocked && target.unlocked);
    const linked = links.some(link => Number(link.source) === example.source &&
      Number(link.target) === example.target && link.type === example.type);
    const row = hqNode('div', 'hq-example-row');
    row.appendChild(hqNode('span', '', hqText(example.label)));
    if(typeof hqSetSynergy === 'function'){
      row.appendChild(hqButton(hqText(linked ? 'Odpojiť' : 'Prepojiť'), () => {
        hqSetSynergy(example.source, example.target, example.type);
        renderHQPanel();
      }, !available));
    }
    section.appendChild(row);
  });
}

function hqRenderExpo(content, worlds){
  if(worlds.filter(world => world.unlocked).length < 3) return;
  const section = hqAddSection(content, 'Hotelová výstava', 'Vyberte pobočku a odbor na nomináciu.');
  const expo = G.S.hq && G.S.hq.expo ? G.S.hq.expo : {};
  const availableWorlds = worlds.filter(world => world.unlocked);
  const nomineeId = expo.nominee && typeof expo.nominee === 'object' ? expo.nominee.worldId : expo.nominee;
  const worldSelect = hqSelect(availableWorlds.map(world => ({ value: world.id, label: world.name })),
    availableWorlds.some(world => world.id === nomineeId) ? nomineeId : availableWorlds[0].id,
    value => { section.dataset.nominee = value; });
  const disciplineOptions = [
    { value: 'luxury', label: hqText('Luxus') },
    { value: 'ecology', label: hqText('Ekológia') },
    { value: 'technology', label: hqText('Technológie') },
    { value: 'fun', label: hqText('Zábava') }
  ];
  const selectedDiscipline = expo.nominee && typeof expo.nominee === 'object'
    ? expo.nominee.discipline : expo.discipline;
  const disciplineSelect = hqSelect(disciplineOptions,
    disciplineOptions.some(item => item.value === selectedDiscipline) ? selectedDiscipline : disciplineOptions[0].value,
    value => { section.dataset.discipline = value; });
  section.appendChild(hqNode('div', 'hq-field-label', hqText('Pobočka')));
  section.appendChild(worldSelect);
  section.appendChild(hqNode('div', 'hq-field-label', hqText('Odbor')));
  section.appendChild(disciplineSelect);
  hqAddStat(section, 'Stav výstavy', expo.active ? hqText('Prebieha') : hqText('Časovač: {timer}', { timer: hqFormatNumber(expo.timer) }));
  if(expo.lastWinner !== null && expo.lastWinner !== undefined){
    const winner = worlds.find(world => world.id === Number(expo.lastWinner));
    hqAddStat(section, 'Posledný víťaz', winner ? winner.name : String(expo.lastWinner));
  }
  if(typeof hqNominate === 'function'){
    section.appendChild(hqButton(hqText('Nominovať pobočku'), () => {
      hqNominate(Number(worldSelect.value), disciplineSelect.value);
      renderHQPanel();
    }, !expo.active));
  }
}

function hqRenderNews(content, worlds){
  const news = G.S.hq && G.S.hq.news ? G.S.hq.news : {};
  const section = hqAddSection(content, 'Hotelové noviny', 'Aktuálny trend skupiny podľa stavu centrály.');
  const trendWorld = worlds.find(world => world.id === Number(news.trend));
  hqAddStat(section, 'Trendový svet', trendWorld ? trendWorld.name : hqText('Neznámy'));
  hqAddStat(section, 'Časovač', hqFormatNumber(news.timer));
}

function hqRenderRivals(content, worlds){
  const rivals = G.S.hq && Array.isArray(G.S.hq.rivals) ? G.S.hq.rivals : [];
  if(!rivals.length || !worlds.length || !worlds.every(world => world.unlocked)) return;
  const section = hqAddSection(content, 'Hotelová sieť', 'Podiely a dostupné možnosti akvizície.');
  rivals.forEach(rival => {
    const row = hqNode('div', 'hq-rival-row');
    const detail = hqNode('div', 'hq-rival-detail');
    detail.appendChild(hqNode('strong', '', hqText(String(rival.name || ''))));
    detail.appendChild(hqNode('span', '', hqText('Podiel: {share}%', { share: hqFormatNumber(rival.share) })));
    row.appendChild(detail);
    if(rival.owned){
      row.appendChild(hqNode('span', 'hq-owned', hqText('Získaný')));
    }else if(typeof hqAcquireRival === 'function' && worlds.length && worlds.every(world => world.unlocked)){
      row.appendChild(hqButton(hqText('Získať'), () => {
        hqAcquireRival(rival.id);
        renderHQPanel();
      }));
    }
    section.appendChild(row);
  });
}

function hqRenderCoop(content, worlds){
  const connected = typeof role !== 'undefined' && role !== 'solo' &&
    typeof conn !== 'undefined' && !!conn && !!conn.open;
  if(!connected) return;
  const unlocked = worlds.filter(world => world.unlocked);
  const section = hqAddSection(content, 'Co-op pobočky', 'Priraďte svet hráčom a presuňte zásobu do inej pobočky.');
  const coopBranches = G.S.hq && Array.isArray(G.S.hq.coopBranches) ? G.S.hq.coopBranches : [0, 0];
  if(typeof hqAssignBranch === 'function'){
    [0, 1].forEach(playerId => {
      const row = hqNode('div', 'hq-coop-row');
      row.appendChild(hqNode('span', '', hqText('Hráč {player}', { player: playerId + 1 })));
      const branchSelect = hqSelect(unlocked.map(world => ({ value: world.id, label: world.name })),
        unlocked.some(world => world.id === coopBranches[playerId]) ? coopBranches[playerId] : (unlocked[0] && unlocked[0].id),
        value => {
          hqAssignBranch(playerId, Number(value));
          renderHQPanel();
        });
      // Guests may manage only their own assigned branch; do not present the host's selector as actionable.
      if(role === 'guest' && playerId !== myId) branchSelect.disabled = true;
      row.appendChild(branchSelect);
      section.appendChild(row);
    });
  }

  const assignedWorlds = G.S.hq && Array.isArray(G.S.hq.coopBranches) ? G.S.hq.coopBranches : [];
  const currentWorldId = net && Array.isArray(assignedWorlds)
    ? Number(assignedWorlds[myId]) || 0
    : (Number(G.S.worldId) || 0);
  const currentSummary = hqSummary(currentWorldId);
  const targets = unlocked.filter(world => Number(world.id) !== currentWorldId);
  if(targets.length && typeof hqTransferResource === 'function'){
    const row = hqNode('div', 'hq-transfer-row');
    row.appendChild(hqNode('span', '', hqText('Zásoba v tejto pobočke: {amount}', {
      amount: hqFormatNumber(currentSummary.resourceAmount)
    })));
    const amount = document.createElement('input');
    amount.type = 'number';
    amount.className = 'hq-input';
    amount.min = '1';
    amount.max = String(Math.min(1000, Math.max(1, Number(currentSummary.resourceAmount) || 1)));
    amount.value = '1';
    amount.inputMode = 'numeric';
    const target = hqSelect(targets.map(world => ({ value: world.id, label: world.name })), targets[0].id, () => {});
    row.appendChild(target);
    row.appendChild(amount);
    row.appendChild(hqButton(hqText('Presunúť zásobu'), () => {
      const transferAmount = Number(amount.value);
      if(Number.isFinite(transferAmount) && transferAmount > 0 && transferAmount <= 1000){
        hqTransferResource(Number(target.value), transferAmount);
        renderHQPanel();
      }
    }));
    section.appendChild(row);
  }
}

let lastHQPanelSignature = '';

function getHQPanelSignature(){
  if(!G || !G.S) return '';
  const hq = G.S.hq || {};
  const worlds = Array.isArray(G.S.worlds) ? G.S.worlds : [];
  return JSON.stringify({
    unlocked: G.S.unlockedWorlds || [],
    coopBranches: hq.coopBranches || [],
    links: hq.links || [],
    expo: hq.expo ? { active: !!hq.expo.active, nominee: hq.expo.nominee || null, lastWinner: hq.expo.lastWinner ?? null } : null,
    rivals: (hq.rivals || []).map(rival => [rival.id, !!rival.owned, Number(rival.share) || 0]),
    playerShare: Number(hq.playerShare) || 0,
    worlds: worlds.map(world => [!!world.manager, Math.floor(Number(world.resource) || 0)])
  });
}

function refreshHQPanelIfChanged(){
  if(!G || !document.body.classList.contains('hq-open')) return;
  const signature = getHQPanelSignature();
  if(signature !== lastHQPanelSignature) renderHQPanel();
}

function renderHQPanel(){
  if(!G) return;
  if(!G.S) G.S = {};
  if(!G.S.hq || typeof G.S.hq !== 'object') G.S.hq = typeof makeDefaultHQState === 'function' ? makeDefaultHQState() : { unlockedWorlds: { 0: true } };
  if(!G || !G.S) return;
  const content = document.getElementById('hqContent');
  if(!content || !G || !G.S) return;
  content.innerHTML = '';
  if(!G.S.hq){
    content.appendChild(hqNode('p', 'hq-description', hqText('Údaje centrály zatiaľ nie sú dostupné.')));
    return;
  }
  const worlds = hqWorlds();
  hqRenderBranches(content, worlds);
  hqRenderSynergies(content, worlds);
  hqRenderExpo(content, worlds);
  hqRenderNews(content, worlds);
  hqRenderRivals(content, worlds);
  hqRenderCoop(content, worlds);
  lastHQPanelSignature = getHQPanelSignature();
}

function openHQPanel(){
  if(inMenu()) { document.getElementById('menu').style.display = 'none'; }
  const hqEl = document.getElementById('hqPanel') || document.querySelector('.hq-panel') || document.getElementById('hq');
  if(hqEl) hqEl.style.display = 'flex';
  if(!G) return; if(inMenu()) { document.getElementById('menu').style.display = 'none'; }
  if(typeof ensureTutorial === 'function' && role !== 'guest'){
    ensureTutorial().hqOpened = true;
    updateTutorial();
    save();
  }
  if(typeof jEnd === 'function') jEnd();
  if(typeof manualUpOpen !== 'undefined') manualUpOpen = false;
  closeMobileHudMenu();
  renderHQPanel();
  document.body.classList.add('hq-open');
}

function closeHQPanel(){
  document.body.classList.remove('hq-open');
  /* openHQPanel() nastavuje inline display:flex – bez resetu by panel po zatvorení ostal viditeľný */
  const hqEl = document.getElementById('hqPanel');
  if(hqEl) hqEl.style.display = '';
}

document.getElementById('hqClose').onclick = closeHQPanel;
document.getElementById('hqPanel').addEventListener('click', event => {
  if(event.target.id === 'hqPanel') closeHQPanel();
});
document.addEventListener('keydown', event => {
  if(event.key === 'Escape' && document.body.classList.contains('hq-open')) closeHQPanel();
});
