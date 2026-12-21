'use strict';

const STORAGE_KEY = 'la-patisserie-de-biscotte-progression-v1';
const stages = [
  { id: 1, title: 'Les trésors du garde-manger', short: 'Le garde-manger', kicker: 'ATELIER 1 · LA RÉCOLTE', subtitle: 'Trouve les cinq ingrédients de la recette.', icon: '🧺', mapImage: 'assets/sac-farine.png', sceneImage: 'assets/scene-garde-manger.webp', dialogue: 'Petit chef, nous avons besoin de cinq ingrédients pour préparer notre tarte. Retrouve-les dans le garde-manger !', hint: 'Cherche la farine, le sucre, le beurre, les œufs et les fraises.' },
  { id: 2, title: 'Les bons ingrédients', short: 'Les ingrédients', kicker: 'ATELIER 2 · LES ASSOCIATIONS', subtitle: 'Relie chaque mot à la bonne image.', icon: '🧈', mapImage: 'assets/panier-fruits.png', sceneImage: 'assets/scene-marche.webp', dialogue: 'Bravo pour la récolte ! Maintenant, associe chaque ingrédient à son image. Ouvre bien les yeux !', hint: 'La farine vient du blé, le sucre est dans un pot, le beurre est jaune et les fraises sont rouges.' },
  { id: 3, title: 'Le rangement de la cuisine', short: 'La cuisine', kicker: 'ATELIER 3 · LE TRI', subtitle: 'Range chaque aliment au bon endroit.', icon: '🧊', mapImage: 'assets/saladier.png', sceneImage: 'assets/scene-cuisine.webp', dialogue: 'Une cuisine bien rangée, c’est plus facile pour cuisiner. Mets les produits frais au réfrigérateur et les ingrédients secs dans le placard.', hint: 'Le lait, les œufs, le beurre et les fraises vont au réfrigérateur. La farine, le sucre, le chocolat et la levure vont dans le placard.' },
  { id: 4, title: 'La recette de Biscotte', short: 'La recette', kicker: 'ATELIER 4 · L’ÉCOUTE', subtitle: 'Écoute attentivement et réponds aux questions.', icon: '🎧', mapImage: 'assets/tarte-fraises.png', sceneImage: 'assets/scene-recette.webp', dialogue: 'J’ai une recette à te raconter. Écoute bien les ingrédients et les étapes, puis réponds aux petites questions !', hint: 'Écoute encore une fois. Retiens les fruits, le nombre d’œufs et ce qu’il faut faire après avoir mélangé.' },
  { id: 5, title: 'La recette en désordre', short: 'Les étapes', kicker: 'ATELIER 5 · L’ORDRE', subtitle: 'Remets les étapes de la recette dans le bon ordre.', icon: '🥣', mapImage: 'assets/viennoiseries.png', sceneImage: 'assets/scene-four.webp', dialogue: 'Les étapes de la recette se sont mélangées ! Replace-les dans le bon ordre pour réussir notre tarte.', hint: 'Commence par laver les fraises. Ensuite, prépare la pâte, verse-la dans le moule, ajoute les fraises et fais cuire.' },
  { id: 6, title: 'Où sont les ustensiles ?', short: 'Dans la cuisine', kicker: 'ATELIER 6 · LES POSITIONS', subtitle: 'Observe la scène et choisis le bon mot.', icon: '📍', mapImage: 'assets/saladier.png', sceneImage: 'assets/scene-cuisine.webp', dialogue: 'Dans la cuisine, chaque chose a sa place. Observe bien le saladier et les objets autour de lui.', hint: 'Regarde la position de chaque objet par rapport au saladier : au-dessus, à droite, sous, à gauche ou derrière.' },
  { id: 7, title: 'Le gâteau des indices', short: 'Le grand gâteau', kicker: 'ATELIER 7 · LE DÉFI FINAL', subtitle: 'Lis les indices et choisis le bon gâteau.', icon: '🎂', mapImage: 'assets/gateau-fete.png', sceneImage: 'assets/scene-fete.webp', dialogue: 'C’est presque l’heure de la fête ! Lis les trois indices et trouve le gâteau qui correspond exactement à la description.', hint: 'Le bon gâteau doit réunir les trois indices : les fraises, trois bougies et un ruban jaune.' }
];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { completed: [], score: 0, mistakes: 0, hints: 0, journal: [] };
    const parsed = JSON.parse(raw);
    return {
      completed: Array.isArray(parsed.completed) ? parsed.completed.filter(n => Number.isInteger(n) && n >= 1 && n <= 7) : [],
      score: Number.isFinite(parsed.score) ? parsed.score : 0,
      mistakes: Number.isFinite(parsed.mistakes) ? parsed.mistakes : 0,
      hints: Number.isFinite(parsed.hints) ? parsed.hints : 0,
      journal: Array.isArray(parsed.journal) ? parsed.journal : []
    };
  } catch (_) {
    return { completed: [], score: 0, mistakes: 0, hints: 0, journal: [] };
  }
}
let progress = loadProgress();
let currentStage = 0;
let taskState = {};
let stagePoints = 0;
let soundEnabled = true;
let toastTimer = null;

function saveProgress() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); }
  catch (_) { showToast('La sauvegarde n’est pas disponible sur cet appareil.'); }
}
function updateHeader() {
  $('#scoreValue').textContent = String(progress.score + (currentStage && !progress.completed.includes(currentStage) ? stagePoints : 0));
  $('#progressValue').textContent = `${progress.completed.length} / 7`;
}
function showToast(message, kind = 'normal') {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.toggle('warning', kind === 'warning');
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}
function showScreen(name) {
  $$('.screen').forEach(screen => screen.classList.toggle('active', screen.id === `${name}Screen`));
  if (name === 'map') renderMap();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function speak(text) {
  if (!soundEnabled) return;
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    showToast('La voix française n’est pas disponible dans ce navigateur.', 'warning');
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'fr-FR';
  utterance.rate = 0.88;
  utterance.pitch = 1.06;
  const voices = window.speechSynthesis.getVoices();
  const frenchVoice = voices.find(voice => voice.lang.toLowerCase() === 'fr-fr') || voices.find(voice => voice.lang.toLowerCase().startsWith('fr'));
  if (!frenchVoice) {
    showToast('Aucune voix française n’est installée. Active une voix française dans les réglages de ton appareil.', 'warning');
    return;
  }
  utterance.voice = frenchVoice;
  window.speechSynthesis.speak(utterance);
}
function updateSoundButton() {
  $('#soundButton').textContent = soundEnabled ? '🔊' : '🔇';
  $('#soundButton').setAttribute('aria-label', soundEnabled ? 'Couper la voix' : 'Activer la voix');
  $('#soundButton').title = soundEnabled ? 'Voix française activée' : 'Voix française coupée';
}
function setFeedback(message, error = false) {
  const el = $('#taskFeedback');
  el.textContent = message;
  el.classList.toggle('error', error);
}
function addMistake(message = 'Essaie encore, petit chef !') {
  progress.mistakes += 1;
  saveProgress();
  setFeedback(message, true);
}
function addStagePoints(value) {
  stagePoints += value;
  updateHeader();
}
function setAction(label, enabled, handler) {
  const button = $('#taskActionButton');
  button.hidden = !label;
  button.textContent = label || '';
  button.disabled = !enabled;
  button.onclick = handler || null;
}

function renderMap() {
  const host = $('#mapNodes');
  // Coordinates are anchored to the illustrated locations in map-world.webp.
  const positions = [
    [18.5, 17.5], [18.5, 41.5], [79.5, 17.5], [83.0, 49.5],
    [16.0, 73.5], [54.5, 82.0], [81.5, 83.0]
  ];
  host.innerHTML = stages.map((stage, index) => {
    const done = progress.completed.includes(stage.id);
    const unlocked = stage.id === 1 || progress.completed.includes(stage.id - 1) || done;
    const [x, y] = positions[index];
    const state = done ? 'Atelier terminé' : unlocked ? 'À découvrir' : 'Verrouillé';
    return `<button class="map-node stage-${stage.id} ${done ? 'done' : ''} ${unlocked ? 'unlocked' : 'locked'}" style="left:${x}%;top:${y}%" data-stage="${stage.id}" ${unlocked ? '' : 'disabled'} aria-label="Atelier ${stage.id} : ${stage.title}. ${state}">
      <span class="node-medallion"><img class="node-art" src="${stage.mapImage}" alt=""><span class="node-number">${done ? '✓' : stage.id}</span>${unlocked ? '' : '<span class="node-lock" aria-hidden="true">●</span>'}</span>
      <span class="node-title">${stage.short}</span>
      <span class="node-state">${done ? 'Réussi' : unlocked ? 'Jouer' : 'À venir'}</span>
    </button>`;
  }).join('');
  $$('.map-node:not(:disabled)', host).forEach(button => button.addEventListener('click', () => openStage(Number(button.dataset.stage))));
  updateHeader();
}
function openStage(id) {
  const unlocked = id === 1 || progress.completed.includes(id - 1) || progress.completed.includes(id);
  if (!unlocked) return;
  currentStage = id;
  stagePoints = 0;
  taskState = {};
  const stage = stages[id - 1];
  $('#stageCounter').textContent = `ATELIER ${id} / 7`;
  $('#stageProgressFill').style.width = `${(id / 7) * 100}%`;
  $('#stageStars').textContent = progress.completed.includes(id) ? '★ ★ ★' : '☆ ☆ ☆';
  $('#taskKicker').textContent = stage.kicker;
  $('#taskTitle').textContent = stage.title;
  $('#taskSubtitle').textContent = stage.subtitle;
  $('#taskStamp').innerHTML = `<img src="${stage.mapImage}" alt="">`;
  $('#biscotteLine').textContent = stage.dialogue;
  $('#listenButton').onclick = () => speak(stage.dialogue);
  $('#hintButton').onclick = () => {
    progress.hints += 1;
    saveProgress();
    showToast(`Indice : ${stage.hint}`);
  };
  setFeedback('');
  renderTask(id);
  showScreen('game');
  updateHeader();
}

function taskIntro(icon, text) {
  const stage = stages[currentStage - 1];
  return `<div class="task-scene-banner"><img src="${stage.sceneImage}" alt="Illustration de l’atelier ${currentStage}"><span class="scene-ribbon">ATELIER ${String(currentStage).padStart(2, '0')}</span></div><div class="task-instruction"><span class="instruction-icon"><img src="${stage.mapImage}" alt=""></span><span>${text}</span></div>`;
}
function completeStage(message = 'Atelier réussi !') {
  const alreadyCompleted = progress.completed.includes(currentStage);
  if (!alreadyCompleted) {
    progress.score += stagePoints;
    progress.completed.push(currentStage);
    progress.completed.sort((a,b) => a-b);
    progress.journal.push({ stage: currentStage, points: stagePoints, date: new Date().toISOString() });
    saveProgress();
  }
  const final = currentStage === 7;
  $('#taskContent').insertAdjacentHTML('beforeend', `<div class="task-success"><span class="success-icon">${final ? '🎉' : '⭐'}</span><div><strong>${message}</strong><p>${final ? 'Tous les ateliers sont terminés. La fête peut commencer !' : 'Tu as gagné des étoiles. Biscotte compte sur toi pour la suite !'}</p></div></div>`);
  setFeedback(final ? 'Quelle belle aventure !' : 'Bravo ! Tu peux continuer.');
  $('#hintButton').hidden = true;
  setAction(final ? 'Voir mon diplôme →' : 'Atelier suivant →', true, () => {
    if (final) showFinal();
    else openStage(currentStage + 1);
  });
  updateHeader();
}

function renderTask(id) {
  $('#hintButton').hidden = false;
  setAction('', false, null);
  if (id === 1) renderFindIngredients();
  if (id === 2) renderMatching();
  if (id === 3) renderSorting();
  if (id === 4) renderListeningQuiz();
  if (id === 5) renderRecipeOrder();
  if (id === 6) renderSpatialQuiz();
  if (id === 7) renderFinalPuzzle();
}

/* ATELIER 1 — retrouver les ingrédients */
function renderFindIngredients() {
  const targets = ['farine', 'sucre', 'beurre', 'œufs', 'fraises'];
  const items = [
    ['farine', 'assets/sac-farine.png'], ['sucre', 'assets/pot-sucre.png'], ['beurre', 'assets/beurre.svg'], ['œufs', 'assets/oeufs.svg'], ['fraises', 'assets/panier-fruits.png'],
    ['citron', 'assets/citron.svg'], ['chocolat', 'assets/chocolat.svg'], ['sel', 'assets/sel.svg']
  ];
  taskState.found = new Set();
  $('#taskContent').innerHTML = taskIntro('🔎', 'Clique sur les cinq ingrédients nécessaires à la tarte aux fraises.') +
    `<div class="ingredient-targets">${targets.map(item => `<span class="target-chip" data-target="${item}">? ${item}</span>`).join('')}</div>
     <div class="pantry-grid">${items.map(([name, image]) => `<button class="pantry-item" data-item="${name}"><img class="food-image" src="${image}" alt="${name}"><strong>${name}</strong></button>`).join('')}</div>`;
  $$('.pantry-item', $('#taskContent')).forEach(button => button.addEventListener('click', () => {
    const name = button.dataset.item;
    if (taskState.found.has(name)) return;
    if (targets.includes(name)) {
      taskState.found.add(name);
      button.classList.add('found'); button.disabled = true;
      button.insertAdjacentHTML('beforeend', '<span class="check-mark">✓</span>');
      const chip = $(`[data-target="${name}"]`, $('#taskContent'));
      chip.classList.add('found'); chip.textContent = `✓ ${name}`;
      addStagePoints(10);
      setFeedback(`${taskState.found.size} ingrédient${taskState.found.size > 1 ? 's' : ''} sur 5 trouvé${taskState.found.size > 1 ? 's' : ''} !`);
      if (taskState.found.size === 5) completeStage('Tous les ingrédients sont dans le panier !');
    } else {
      button.classList.remove('wrong-flash'); void button.offsetWidth; button.classList.add('wrong-flash');
      addMistake('Ce n’est pas un ingrédient de notre recette.');
    }
  }));
}

/* ATELIER 2 — associer les mots et les images */
function renderMatching() {
  const pairs = [
    { id: 'farine', label: 'La farine', image: 'assets/sac-farine.png' },
    { id: 'sucre', label: 'Le sucre', image: 'assets/pot-sucre.png' },
    { id: 'beurre', label: 'Le beurre', image: 'assets/beurre.svg' },
    { id: 'fraises', label: 'Les fraises', image: 'assets/panier-fruits.png' }
  ];
  const imageOrder = ['fraises', 'beurre', 'farine', 'sucre'];
  taskState.matched = new Set(); taskState.word = null; taskState.image = null;
  $('#taskContent').innerHTML = taskIntro('🧩', 'Choisis un mot à gauche, puis l’image qui lui correspond à droite.') +
    `<div class="match-layout"><div class="match-column"><h3>Les mots</h3><div class="match-list">${pairs.map(pair => `<button class="match-tile" data-side="word" data-pair="${pair.id}">${pair.label}</button>`).join('')}</div></div>
     <div class="match-column"><h3>Les images</h3><div class="match-list">${imageOrder.map(id => { const pair = pairs.find(item => item.id === id); return `<button class="match-tile image-tile" data-side="image" data-pair="${pair.id}"><img class="tile-art" src="${pair.image}" alt="${pair.label}"><span>${pair.label}</span></button>`; }).join('')}</div></div></div>`;
  $$('.match-tile', $('#taskContent')).forEach(button => button.addEventListener('click', () => {
    const side = button.dataset.side, pair = button.dataset.pair;
    if (taskState.matched.has(pair)) return;
    taskState[side] = pair;
    $$('.match-tile', $('#taskContent')).forEach(tile => tile.classList.toggle('selected', tile.dataset.side === side && tile.dataset.pair === pair));
    if (taskState.word && taskState.image) {
      if (taskState.word === taskState.image) {
        const matched = taskState.word; taskState.matched.add(matched);
        $$('.match-tile', $('#taskContent')).filter(tile => tile.dataset.pair === matched).forEach(tile => { tile.classList.remove('selected'); tile.classList.add('matched'); tile.disabled = true; });
        addStagePoints(10); setFeedback(`${taskState.matched.size} paire${taskState.matched.size > 1 ? 's' : ''} trouvée${taskState.matched.size > 1 ? 's' : ''} !`);
        taskState.word = null; taskState.image = null;
        if (taskState.matched.size === pairs.length) completeStage('Toutes les associations sont correctes !');
      } else {
        addMistake('Ces deux éléments ne vont pas ensemble.');
        taskState.word = null; taskState.image = null;
        setTimeout(() => $$('.match-tile', $('#taskContent')).forEach(tile => tile.classList.remove('selected')), 350);
      }
    }
  }));
}

/* ATELIER 3 — classer les aliments */
function renderSorting() {
  const items = [
    { id: 'beurre', label: 'Le beurre', image: 'assets/beurre.svg', group: 'frigo' },
    { id: 'farine', label: 'La farine', image: 'assets/sac-farine.png', group: 'placard' },
    { id: 'fraises', label: 'Les fraises', image: 'assets/panier-fruits.png', group: 'frigo' },
    { id: 'sucre', label: 'Le sucre', image: 'assets/pot-sucre.png', group: 'placard' },
    { id: 'lait', label: 'Le lait', image: 'assets/lait.svg', group: 'frigo' },
    { id: 'chocolat', label: 'Le chocolat', image: 'assets/chocolat.svg', group: 'placard' },
    { id: 'œufs', label: 'Les œufs', image: 'assets/oeufs.svg', group: 'frigo' },
    { id: 'levure', label: 'La levure', image: 'assets/levure.svg', group: 'placard' }
  ];
  taskState.sorted = new Set(); taskState.selected = null;
  $('#taskContent').innerHTML = taskIntro('🧺', 'Sélectionne un aliment, puis choisis son lieu de rangement.') +
    `<div class="sort-layout"><div class="sort-bank">${items.map(item => `<button class="sort-item" data-item="${item.id}"><img class="sort-art" src="${item.image}" alt=""><span>${item.label}</span></button>`).join('')}</div>
     <div class="sort-buckets"><button class="sort-bucket" data-bucket="frigo"><img class="bucket-art" src="assets/frigo.svg" alt=""><strong>Au réfrigérateur</strong><small>Les produits frais</small><span class="sorted-list" id="frigoList"></span></button>
     <button class="sort-bucket" data-bucket="placard"><img class="bucket-art" src="assets/placard.svg" alt=""><strong>Dans le placard</strong><small>Les ingrédients secs</small><span class="sorted-list" id="placardList"></span></button></div></div>`;
  $$('.sort-item', $('#taskContent')).forEach(button => button.addEventListener('click', () => {
    if (taskState.sorted.has(button.dataset.item)) return;
    taskState.selected = button.dataset.item;
    $$('.sort-item', $('#taskContent')).forEach(item => item.classList.toggle('selected', item.dataset.item === taskState.selected));
    $$('.sort-bucket', $('#taskContent')).forEach(bucket => bucket.classList.add('active'));
    setFeedback(`Où ranges-tu ${items.find(item => item.id === taskState.selected).label.toLowerCase()} ?`);
  }));
  $$('.sort-bucket', $('#taskContent')).forEach(bucket => bucket.addEventListener('click', () => {
    if (!taskState.selected) { setFeedback('Choisis d’abord un aliment.', true); return; }
    const item = items.find(entry => entry.id === taskState.selected);
    if (item.group === bucket.dataset.bucket) {
      taskState.sorted.add(item.id);
      const tile = $(`[data-item="${item.id}"]`, $('#taskContent'));
      tile.classList.remove('selected'); tile.classList.add('sorted'); tile.disabled = true;
      const list = $(`#${bucket.dataset.bucket}List`, $('#taskContent'));
      const shortLabel = item.label.replace(/^(Le |La |Les )/, '');
      list.textContent = list.textContent ? `${list.textContent} · ${shortLabel}` : shortLabel;
      addStagePoints(10); setFeedback('Bien rangé !');
      taskState.selected = null;
      $$('.sort-bucket', $('#taskContent')).forEach(el => el.classList.remove('active'));
      if (taskState.sorted.size === items.length) completeStage('La cuisine est parfaitement rangée !');
    } else {
      addMistake('Pas tout à fait ! Réfléchis au lieu de conservation.');
      taskState.selected = null;
      $$('.sort-item', $('#taskContent')).forEach(itemEl => itemEl.classList.remove('selected'));
      $$('.sort-bucket', $('#taskContent')).forEach(el => el.classList.remove('active'));
    }
  }));
}

/* ATELIER 4 — écouter et comprendre */
const recipeAudioText = 'Pour préparer la tarte de Biscotte, prends une tasse de farine, deux œufs, un peu de sucre et des fraises. Mélange la farine, les œufs et le sucre dans le saladier. Verse la pâte dans un moule, puis ajoute les fraises. Fais cuire la tarte au four.';
const listeningQuestions = [
  { question: 'Quels fruits Biscotte utilise-t-il ?', options: ['Des fraises', 'Des pommes', 'Des citrons'], images: ['assets/panier-fruits.png','assets/pomme.svg','assets/citron.svg'], answer: 0, success: 'Oui ! Biscotte prépare une tarte aux fraises.' },
  { question: 'Combien faut-il prendre d’œufs ?', options: ['Un œuf', 'Deux œufs', 'Trois œufs'], images: ['assets/oeuf-un.svg','assets/oeufs-deux.svg','assets/oeufs-trois.svg'], answer: 1, success: 'Exactement, il faut deux œufs.' },
  { question: 'Que faut-il faire après avoir mélangé la pâte ?', options: ['La mettre dans le moule', 'La mettre au réfrigérateur', 'La manger tout de suite'], images: ['assets/moule.svg','assets/frigo.svg','assets/tarte-fraises.png'], answer: 0, success: 'Bravo ! Il faut verser la pâte dans un moule.' }
];
function renderListeningQuiz() {
  taskState.question = 0;
  $('#taskContent').innerHTML = taskIntro('🎧', 'Écoute la recette en entier, puis réponds aux trois questions.') +
    `<div class="recipe-audio"><div class="recipe-audio-icon"><img src="assets/tarte-fraises.png" alt=""></div><div><strong>La tarte aux fraises de Biscotte</strong><small>Écoute autant de fois que tu le souhaites.</small></div><button class="audio-play" id="recipePlay" aria-label="Écouter la recette">▶</button></div><div id="listeningQuestion"></div>`;
  $('#recipePlay').addEventListener('click', () => speak(recipeAudioText));
  renderListeningQuestion();
}
function renderListeningQuestion() {
  const q = listeningQuestions[taskState.question];
  const host = $('#listeningQuestion');
  if (!q) return completeStage('Tu as bien écouté la recette !');
  host.innerHTML = `<div class="quiz-progress">QUESTION ${taskState.question + 1} SUR 3</div><h3 class="quiz-question">${q.question}</h3><div class="quiz-options">${q.options.map((option, index) => `<button class="quiz-option" data-answer="${index}"><img src="${q.images[index]}" alt=""><span>${option}</span></button>`).join('')}</div>`;
  $$('.quiz-option', host).forEach(button => button.addEventListener('click', () => {
    if (button.disabled) return;
    const answer = Number(button.dataset.answer);
    if (answer === q.answer) {
      button.classList.add('correct'); $$('.quiz-option', host).forEach(item => item.disabled = true);
      addStagePoints(10); setFeedback(q.success);
      taskState.question += 1;
      setTimeout(() => renderListeningQuestion(), 850);
    } else {
      button.classList.add('incorrect'); button.disabled = true;
      addMistake('Écoute encore une fois la recette et réessaie.');
    }
  }));
}

/* ATELIER 5 — remettre les étapes dans l'ordre */
function renderRecipeOrder() {
  const steps = [
    { id: 0, text: 'Laver les fraises', image: 'assets/panier-fruits.png' },
    { id: 1, text: 'Mélanger la farine, les œufs et le sucre', image: 'assets/saladier.png' },
    { id: 2, text: 'Verser la pâte dans le moule', image: 'assets/moule.svg' },
    { id: 3, text: 'Ajouter les fraises', image: 'assets/tarte-fraises.png' },
    { id: 4, text: 'Faire cuire la tarte', image: 'assets/four.svg' }
  ];
  const shuffled = [3, 0, 4, 1, 2].map(index => steps[index]);
  taskState.order = []; taskState.steps = steps;
  $('#taskContent').innerHTML = taskIntro('🔢', 'Clique sur les cartes dans l’ordre de la recette. Tu peux effacer et recommencer si besoin.') +
    `<div class="order-layout"><div class="order-bank"><h3>Les étapes mélangées</h3><div class="order-cards">${shuffled.map(step => `<button class="order-card" data-step="${step.id}"><img class="step-art" src="${step.image}" alt=""><span>${step.text}</span></button>`).join('')}</div></div>
     <div class="order-result"><h3>Ma recette dans l’ordre</h3><div class="ordered-list" id="orderedList"><span class="sorted-list">Choisis la première étape…</span></div><div class="order-controls"><button class="mini-button" id="clearOrder">↶ Effacer</button><span class="sorted-list" id="orderCount">0 / 5 étapes</span></div></div></div>`;
  $$('.order-card', $('#taskContent')).forEach(button => button.addEventListener('click', () => {
    const id = Number(button.dataset.step);
    if (taskState.order.includes(id)) return;
    taskState.order.push(id); button.classList.add('chosen'); button.disabled = true;
    renderOrderedList();
    $('#taskActionButton').disabled = taskState.order.length !== 5;
    setFeedback(`${taskState.order.length} étape${taskState.order.length > 1 ? 's' : ''} sur 5 placée${taskState.order.length > 1 ? 's' : ''}.`);
  }));
  $('#clearOrder').addEventListener('click', () => {
    taskState.order = [];
    $$('.order-card', $('#taskContent')).forEach(button => { button.disabled = false; button.classList.remove('chosen'); });
    renderOrderedList(); $('#taskActionButton').disabled = true; setFeedback('Recommence tranquillement.');
  });
  setAction('Vérifier l’ordre →', false, verifyRecipeOrder);
}
function renderOrderedList() {
  const list = $('#orderedList');
  list.innerHTML = taskState.order.length ? taskState.order.map((id, index) => { const step = taskState.steps[id]; return `<div class="ordered-step"><b>${index + 1}</b><img class="ordered-art" src="${step.image}" alt=""><span>${step.text}</span></div>`; }).join('') : '<span class="sorted-list">Choisis la première étape…</span>';
  $('#orderCount').textContent = `${taskState.order.length} / 5 étapes`;
}
function verifyRecipeOrder() {
  if (taskState.order.length !== 5) return;
  const correct = [0, 1, 2, 3, 4];
  if (taskState.order.every((id, index) => id === correct[index])) {
    addStagePoints(50); completeStage('La recette est dans le bon ordre !');
  } else {
    addMistake('Presque ! Relis les étapes et essaie un nouvel ordre.');
    $('#taskActionButton').disabled = true;
  }
}

/* ATELIER 6 — les prépositions de lieu */
const spatialQuestions = [
  { object: 'Le pot de sucre', question: 'Où est le pot de sucre par rapport au saladier ?', options: ['Au-dessus du saladier', 'Sous le saladier', 'À gauche du saladier'], answer: 0 },
  { object: 'Le rouleau', question: 'Où est le rouleau par rapport au saladier ?', options: ['Derrière le saladier', 'À droite du saladier', 'Au-dessus du saladier'], answer: 1 },
  { object: 'La pomme', question: 'Où est la pomme par rapport au saladier ?', options: ['Sous le saladier', 'À gauche du saladier', 'Sur le saladier'], answer: 0 },
  { object: 'Le sac de farine', question: 'Où est le sac de farine par rapport au saladier ?', options: ['À droite du saladier', 'À gauche du saladier', 'Derrière le saladier'], answer: 1 },
  { object: 'La cuillère', question: 'Où est la cuillère par rapport au saladier ?', options: ['Devant le saladier', 'Sous le saladier', 'Derrière le saladier'], answer: 2 }
];
function renderSpatialQuiz() {
  taskState.question = 0;
  $('#taskContent').innerHTML = taskIntro('📍', 'Observe bien la position des objets dans la cuisine.') +
    `<div class="spatial-scene" aria-label="Une scène de cuisine avec un saladier et des ustensiles"><div class="scene-item scene-sack"><img src="assets/sac-farine.png" alt=""><small>Farine</small></div><div class="scene-item scene-spoon"><img src="assets/cuillere.svg" alt=""><small>Cuillère</small></div><div class="scene-item scene-sugar"><img src="assets/pot-sucre.png" alt=""><small>Sucre</small></div><div class="scene-item scene-bowl"><img src="assets/saladier.png" alt=""><small>Saladier</small></div><div class="scene-item scene-rolling"><img src="assets/rouleau.svg" alt=""><small>Rouleau</small></div><div class="scene-item scene-apple"><img src="assets/pomme.svg" alt=""><small>Pomme</small></div></div><div id="spatialQuestion"></div>`;
  renderSpatialQuestion();
}
function renderSpatialQuestion() {
  const q = spatialQuestions[taskState.question];
  const host = $('#spatialQuestion');
  if (!q) return completeStage('Tu connais maintenant les mots pour situer les objets !');
  host.innerHTML = `<div class="quiz-progress">QUESTION ${taskState.question + 1} SUR 5</div><h3 class="spatial-question">${q.question}</h3><div class="spatial-options">${q.options.map((option, index) => `<button class="spatial-option" data-answer="${index}">${option}</button>`).join('')}</div>`;
  $$('.spatial-option', host).forEach(button => button.addEventListener('click', () => {
    const answer = Number(button.dataset.answer);
    if (answer === q.answer) {
      button.classList.add('correct'); $$('.spatial-option', host).forEach(item => item.disabled = true);
      addStagePoints(10); setFeedback('Très bien observé !'); taskState.question += 1;
      setTimeout(renderSpatialQuestion, 550);
    } else {
      addMistake('Regarde encore la scène. Où se trouve cet objet ?');
      button.disabled = true;
    }
  }));
}

/* ATELIER 7 — le défi logique final */
function renderFinalPuzzle() {
  const cakes = [
    { id: 'a', image: 'assets/cake-lemon.svg', fruit: 'Citron', candles: '2 bougies', ribbon: 'Bleu', detail: 'Citron · 2 bougies · ruban bleu' },
    { id: 'b', image: 'assets/cake-fraise-jaune.svg', fruit: 'Fraises', candles: '3 bougies', ribbon: 'Jaune', detail: 'Fraises · 3 bougies · ruban jaune' },
    { id: 'c', image: 'assets/cake-apple-red.svg', fruit: 'Pommes', candles: '3 bougies', ribbon: 'Rouge', detail: 'Pommes · 3 bougies · ruban rouge' },
    { id: 'd', image: 'assets/cake-fraise-vert.svg', fruit: 'Fraises', candles: '2 bougies', ribbon: 'Vert', detail: 'Fraises · 2 bougies · ruban vert' }
  ];
  taskState.cake = null;
  $('#taskContent').innerHTML = taskIntro('🕵️', 'Un seul gâteau respecte les trois indices. Trouve-le !') +
    `<div class="clue-box"><span class="clue">1. Il contient des fraises.</span><span class="clue">2. Il porte trois bougies.</span><span class="clue">3. Son ruban est jaune.</span></div>
     <div class="cake-choice-grid">${cakes.map((cake, index) => `<button class="cake-choice" data-cake="${cake.id}"><span class="choice-letter">GÂTEAU ${String.fromCharCode(65 + index)}</span><img class="cake-art" src="${cake.image}" alt="Gâteau aux ${cake.fruit.toLowerCase()} avec ${cake.candles}"><strong>${cake.fruit}</strong><span>${cake.candles}</span><small>Ruban ${cake.ribbon.toLowerCase()}</small></button>`).join('')}</div>`;
  $$('.cake-choice', $('#taskContent')).forEach(button => button.addEventListener('click', () => {
    taskState.cake = button.dataset.cake;
    $$('.cake-choice', $('#taskContent')).forEach(card => card.classList.toggle('selected', card.dataset.cake === taskState.cake));
    $('#taskActionButton').disabled = false;
    setFeedback('As-tu bien vérifié les trois indices ?');
  }));
  setAction('Valider mon gâteau →', false, verifyFinalCake);
}
function verifyFinalCake() {
  if (!taskState.cake) return;
  if (taskState.cake === 'b') {
    addStagePoints(30);
    completeStage('Tu as trouvé le gâteau parfait !');
    speak('Bravo, petit chef ! Tu as réussi les sept ateliers. La fête peut commencer !');
  } else {
    addMistake('Ce gâteau ne respecte pas les trois indices. Essaie encore !');
  }
}

function showFinal() {
  $('#finalScore').textContent = String(progress.score);
  showScreen('final');
  updateHeader();
  speak('Félicitations ! Tu as terminé tous les ateliers de la pâtisserie de Biscotte. Tu es un petit chef !');
}
function renderJournal() {
  const completed = progress.completed.length;
  $('#journalStats').innerHTML = `<div class="journal-stat"><strong>⭐ ${progress.score}</strong><small>ÉTOILES GAGNÉES</small></div><div class="journal-stat"><strong>${completed} / 7</strong><small>ATELIERS RÉUSSIS</small></div><div class="journal-stat"><strong>${progress.mistakes}</strong><small>ESSAIS À REVOIR</small></div>`;
  $('#journalList').innerHTML = stages.map(stage => {
    const isDone = progress.completed.includes(stage.id);
    const isOpen = stage.id === 1 || progress.completed.includes(stage.id - 1);
    const record = [...progress.journal].reverse().find(item => item.stage === stage.id);
    return `<div class="journal-row ${isOpen ? '' : 'locked'}"><span class="journal-icon"><img src="${stage.mapImage}" alt=""></span><div><strong>${stage.id}. ${stage.title}</strong><small>${isDone ? 'Atelier terminé' : isOpen ? 'Atelier à découvrir' : 'Atelier verrouillé'}</small></div><span class="journal-result">${isDone ? `+${record ? record.points : '★'} pts` : isOpen ? 'À faire' : '🔒'}</span></div>`;
  }).join('');
}
function openJournal() { renderJournal(); $('#journalModal').hidden = false; }
function closeJournal() { $('#journalModal').hidden = true; }
function resetAdventure() {
  if (!window.confirm('Veux-tu recommencer toute l’aventure ? Tes étoiles et tes ateliers réussis seront effacés.')) return;
  progress = { completed: [], score: 0, mistakes: 0, hints: 0, journal: [] };
  saveProgress(); currentStage = 0; stagePoints = 0; closeJournal(); showScreen('home'); updateHeader();
  showToast('Une nouvelle aventure commence !');
}

$('#startButton').addEventListener('click', () => showScreen('map'));
$('#mapHomeButton').addEventListener('click', () => showScreen('home'));
$('#backToMap').addEventListener('click', () => showScreen('map'));
$('#brandHome').addEventListener('click', () => showScreen('home'));
$('#journalButton').addEventListener('click', openJournal);
$('#closeJournal').addEventListener('click', closeJournal);
$('#journalBack').addEventListener('click', closeJournal);
$('#journalModal').addEventListener('click', event => { if (event.target === $('#journalModal')) closeJournal(); });
$('#soundButton').addEventListener('click', () => { soundEnabled = !soundEnabled; if (!soundEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel(); updateSoundButton(); showToast(soundEnabled ? 'La voix française est activée.' : 'La voix française est coupée.'); });
$('#printButton').addEventListener('click', () => window.print());
$('#replayButton').addEventListener('click', resetAdventure);

updateSoundButton();
updateHeader();
