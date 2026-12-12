"use strict";

const $ = id => document.getElementById(id);
const DEFAULT_BATCH_SIZE = 5;
const STORAGE_KEY = "revision-cours-v1:" + new URL(".", location.href).pathname;
const TYPES = { question: "Question", definition: "Définition" };
let state;
let editingIndex = null;

function clearMessages() {
  $("error").hidden = true;
  $("notice").textContent = "";
}

function showError(message) {
  $("error").textContent = message;
  $("error").hidden = false;
  $("error").scrollIntoView({ block: "nearest" });
}

function save(nextState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    state = nextState;
    return true;
  } catch {
    showError("Le navigateur n’a pas pu enregistrer les changements sur cet appareil.");
    return false;
  }
}

function normalizeCard(card) {
  const { cours, question, reponse, type = "question", page = "", revisions = 0 } = card ?? {};
  if (![cours, question, reponse].every(value => typeof value === "string" && value.trim())) {
    throw new Error("Chaque carte doit contenir un cours, une question ou un concept, et une réponse.");
  }
  if (!Object.hasOwn(TYPES, type)) {
    throw new Error('Le type doit être "question" ou "definition".');
  }
  if (typeof page !== "string" && !(Number.isInteger(page) && page > 0)) {
    throw new Error("La page doit être un nombre positif ou une référence textuelle.");
  }
  if (!Number.isSafeInteger(revisions) || revisions < 0) {
    throw new Error("Le nombre de révisions doit être un entier positif ou nul.");
  }
  return {
    cours: cours.trim().normalize("NFC"),
    type,
    question: question.trim().normalize("NFC"),
    reponse: reponse.trim().normalize("NFC"),
    page: typeof page === "string" ? page.trim() : page,
    revisions
  };
}

function newCardId() {
  return crypto.getRandomValues(new Uint32Array(4)).join("-");
}

function cardKey(card) {
  return JSON.stringify([card.cours, card.type, card.question, card.reponse, String(card.page)]);
}

function parseCards(data, keepIds = false) {
  if (!Array.isArray(data?.cartes)) throw new Error('Le fichier doit contenir un tableau "cartes".');
  return data.cartes.map((card, index) => {
    try {
      return { ...normalizeCard(card), id: (keepIds && card.id) || newCardId() };
    } catch (error) {
      throw new Error(`Carte ${index + 1} — ${error.message}`);
    }
  });
}

function restoreState(stored) {
  const cards = parseCards({ cartes: stored.cards }, true);
  if (!stored.session) return { cards, session: null };
  const session = { batchSize: DEFAULT_BATCH_SIZE, ...stored.session };
  if (session.cards.every(card => card.id)) return { cards, session };

  // Les anciennes séances contenaient une copie des cartes sans identifiant.
  const idsByCard = new Map();
  for (const card of cards) {
    const key = cardKey(card);
    if (!idsByCard.has(key)) idsByCard.set(key, []);
    idsByCard.get(key).push(card.id);
  }
  const sessionCards = session.cards.map(card => ({
    ...card,
    id: idsByCard.get(cardKey(card))?.shift() || newCardId()
  }));
  return { cards, session: { ...session, cards: sessionCards } };
}

function matchesCourse(card) {
  return !$("course").value || card.cours === $("course").value;
}

function cardContext(card) {
  return [card.cours, TYPES[card.type], card.page && `Manuel p. ${card.page}`].filter(Boolean).join(" · ");
}

function renderCourses() {
  const current = $("course").value;
  const courses = [...new Set(state.cards.map(card => card.cours))].sort((a, b) => a.localeCompare(b, "fr"));
  $("course").replaceChildren(new Option("Tous les cours", ""), ...courses.map(course => new Option(course, course)));
  $("course-names").replaceChildren(...courses.map(course => new Option(course)));
  $("course").value = courses.includes(current) ? current : "";
  $("course").disabled = courses.length === 0;
  renderList();
}

function renderList() {
  const rows = document.createDocumentFragment();
  let count = 0;
  state.cards.forEach((card, index) => {
    if (!matchesCourse(card)) return;
    count++;
    const row = $("card-row").content.cloneNode(true);
    row.querySelector(".card-name").textContent = card.question;
    const revisions = card.revisions ? `Validée ${card.revisions} fois` : "Jamais validée";
    row.querySelector(".card-meta").textContent = `${cardContext(card)} · ${revisions}`;
    row.querySelector(".edit-card").addEventListener("click", () => editCard(index));
    row.querySelector(".delete-card").addEventListener("click", () => deleteCard(index));
    rows.append(row);
  });
  $("card-list").replaceChildren(rows);
  $("list-count").textContent = `(${count})`;
  const batchSize = selectedBatchSize(count);
  $("availability").textContent = count
    ? `${count} carte(s) · ${Math.ceil(count / batchSize)} paquet(s)`
    : "Aucune carte. Ajoute une carte ou importe un fichier JSON.";
  $("start").disabled = count === 0;
}

function shuffled(cards) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function selectedBatchSize(count) {
  const value = $("batch-size").value;
  return value === "all" ? count : Number(value) || DEFAULT_BATCH_SIZE;
}

function queueFor(sessionCards, offset, batchSize) {
  const size = Math.min(batchSize, sessionCards.length - offset);
  return Array.from({ length: size }, (_, i) => offset + i);
}

function startStudy() {
  clearMessages();
  const cards = state.cards.filter(matchesCourse);
  if (!cards.length) return;
  if (state.session && !confirm("Remplacer la séance en cours par une nouvelle ?")) return;
  const order = $("order").value;
  if (order !== "list") shuffled(cards);
  if (order === "least-reviewed") cards.sort((a, b) => a.revisions - b.revisions);
  const batchSize = selectedBatchSize(cards.length);
  const session = { cards, batchSize, offset: 0, queue: queueFor(cards, 0, batchSize), revealed: false };
  if (save({ ...state, session })) showStudy();
}

function showStudy() {
  renderStudy();
  $("study-title").focus({ preventScroll: true });
  $("study").scrollIntoView({ block: "start" });
}

function renderStudy(focusId) {
  const session = state.session;
  $("resume").hidden = !session;
  $("study").hidden = false;
  const card = session && session.cards[session.queue[0]];
  const completed = !session;
  $("flashcard").hidden = !card;
  $("study-message").hidden = Boolean(card);
  $("next-batch").hidden = completed || Boolean(card);
  $("reveal").hidden = !card || session.revealed;
  $("answer").hidden = !card || !session.revealed;
  $("correct").hidden = $("answer").hidden;
  $("retry").hidden = $("answer").hidden;
  if (completed) {
    $("study-title").textContent = "Séance terminée";
    $("progress").textContent = "";
    $("study-message").textContent = "Toutes les cartes de la séance ont été validées.";
  } else {
    const { offset, batchSize } = session;
    $("study-title").textContent = `Paquet ${Math.floor(offset / batchSize) + 1} sur ${Math.ceil(session.cards.length / batchSize)}`;
    const size = Math.min(batchSize, session.cards.length - offset);
    $("progress").textContent = `${size - session.queue.length} / ${size} validées`;
    if (card) {
      $("card-context").textContent = cardContext(card);
      $("card-question").textContent = card.question;
      $("card-answer").textContent = card.reponse;
    } else {
      $("study-message").textContent = "Paquet terminé.";
    }
  }
  if (focusId) $(focusId).focus();
}

function updateSession(session, focusId) {
  clearMessages();
  if (save({ ...state, session })) renderStudy(focusId);
}

function revealAnswer() {
  updateSession({ ...state.session, revealed: true }, "card-answer");
}

function assess(correct) {
  const session = state.session;
  if (!session?.revealed) return;
  const [current, ...queue] = session.queue;
  if (!correct) queue.push(current);
  const finished = queue.length === 0 && session.offset + session.batchSize >= session.cards.length;
  const nextSession = finished ? null : { ...session, queue, revealed: false };
  const focusId = finished ? "study-title" : queue.length ? "card-question" : "next-batch";
  if (!correct) {
    updateSession(nextSession, focusId);
    return;
  }
  const id = session.cards[current].id;
  const cards = state.cards.map(card => card.id === id
    ? { ...card, revisions: Math.min(card.revisions + 1, Number.MAX_SAFE_INTEGER) }
    : card);
  clearMessages();
  if (save({ cards, session: nextSession })) {
    renderList();
    renderStudy(focusId);
  }
}

function nextBatch() {
  const session = state.session;
  const offset = session.offset + session.batchSize;
  updateSession({ ...session, offset, queue: queueFor(session.cards, offset, session.batchSize), revealed: false }, "study-title");
}

function resetEditor() {
  editingIndex = null;
  $("card-form").reset();
  $("editor-title").textContent = "Ajouter une carte";
  $("cancel-edit").hidden = true;
}

function editCard(index) {
  clearMessages();
  editingIndex = index;
  const card = state.cards[index];
  $("edit-course").value = card.cours;
  $("edit-type").value = card.type;
  $("edit-question").value = card.question;
  $("edit-answer").value = card.reponse;
  $("edit-page").value = card.page;
  $("editor-title").textContent = "Modifier la carte";
  $("cancel-edit").hidden = false;
  $("editor").open = true;
  $("edit-question").focus();
}

function saveCard(event) {
  event.preventDefault();
  clearMessages();
  try {
    const page = $("edit-page").value.trim();
    const card = normalizeCard({
      cours: $("edit-course").value,
      type: $("edit-type").value,
      question: $("edit-question").value,
      reponse: $("edit-answer").value,
      page: /^[1-9]\d*$/.test(page) && Number.isSafeInteger(Number(page)) ? Number(page) : page
    });
    const cards = [...state.cards];
    if (editingIndex === null) cards.push({ ...card, id: newCardId() });
    else {
      const { id, revisions } = cards[editingIndex];
      cards[editingIndex] = { ...card, id, revisions };
    }
    if (!save({ ...state, cards })) return;
    resetEditor();
    renderCourses();
    $("course").value = card.cours;
    renderList();
    $("notice").textContent = "Carte enregistrée.";
  } catch (error) {
    showError(error.message);
  }
}

function deleteCard(index) {
  clearMessages();
  if (!confirm("Supprimer cette carte ?")) return;
  const cards = state.cards.filter((card, i) => i !== index);
  if (!save({ ...state, cards })) return;
  if (editingIndex === index) resetEditor();
  else if (editingIndex !== null && editingIndex > index) editingIndex--;
  renderCourses();
  $("notice").textContent = "Carte supprimée.";
}

async function importCards(file, replace) {
  if (!file) return;
  clearMessages();
  try {
    const imported = parseCards(JSON.parse(await file.text()));
    if (replace && !confirm(`Remplacer la collection par ${imported.length} carte(s) et fermer la séance en cours ?`)) return;
    const cards = replace ? imported : [...state.cards];
    if (!replace) {
      const known = new Set(cards.map(cardKey));
      for (const card of imported) {
        const identity = cardKey(card);
        if (known.has(identity)) continue;
        known.add(identity);
        cards.push(card);
      }
    }
    const added = replace ? imported.length : cards.length - state.cards.length;
    if (!save({ cards, session: replace ? null : state.session })) return;
    if (replace) {
      resetEditor();
      $("study").hidden = true;
      $("resume").hidden = true;
    }
    $("course").value = "";
    renderCourses();
    $("notice").textContent = added || replace ? `${added} carte(s) importée(s).` : "Aucune nouvelle carte à ajouter.";
  } catch (error) {
    showError(`Import impossible. ${error.message}`);
  }
}

async function exportCards() {
  const defaultName = "revision-cartes.json";
  const cartes = state.cards.map(({ id, ...card }) => card);
  const blob = new Blob([JSON.stringify({ version: 1, cartes }, null, 2)], { type: "application/json" });
  if (typeof window.showSaveFilePicker === "function") {
    let file;
    try {
      file = await window.showSaveFilePicker({
        id: "revision-cours-export",
        suggestedName: defaultName,
        types: [{ description: "Cartes de révision JSON", accept: { "application/json": [".json"] } }]
      });
    } catch (error) {
      if (error.name === "AbortError") return;
      if (!["SecurityError", "NotSupportedError"].includes(error.name)) {
        alert("Impossible d’ouvrir la fenêtre d’enregistrement.");
        return;
      }
    }
    if (file) {
      try {
        const writable = await file.createWritable();
        await writable.write(blob);
        await writable.close();
      } catch (error) {
        alert("Impossible d’enregistrer le fichier JSON. Réessaie dans un autre dossier.");
      }
      return;
    }
  }

  const name = prompt("Nom du fichier JSON à télécharger", defaultName);
  if (name === null) return;
  const filename = name.trim().replace(/[\\/:*?"<>|]/g, "_").replace(/[. ]+$/, "") || defaultName;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = /\.json$/i.test(filename) ? filename : `${filename}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function connectControls() {
  $("course").addEventListener("change", renderList);
  $("batch-size").addEventListener("change", renderList);
  $("start").addEventListener("click", startStudy);
  $("resume").addEventListener("click", showStudy);
  $("reveal").addEventListener("click", revealAnswer);
  $("correct").addEventListener("click", () => assess(true));
  $("retry").addEventListener("click", () => assess(false));
  $("next-batch").addEventListener("click", nextBatch);
  $("card-form").addEventListener("submit", saveCard);
  $("cancel-edit").addEventListener("click", () => {
    resetEditor();
    $("editor-title").focus();
  });
  $("export").addEventListener("click", exportCards);
  $("import").addEventListener("click", () => $("import-file").click());
  $("import-file").addEventListener("change", event => {
    const [file] = event.target.files;
    event.target.value = "";
    importCards(file, $("import-mode").value === "replace");
  });
}

function setupPwa() {
  const updateConnection = () => {
    $("connection").textContent = navigator.onLine ? "" : "Mode hors ligne";
  };
  window.addEventListener("online", updateConnection);
  window.addEventListener("offline", updateConnection);
  updateConnection();

  let deferredPrompt;
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    $("install").hidden = false;
  });
  $("install").addEventListener("click", async () => {
    if (!deferredPrompt) return;
    const prompt = deferredPrompt;
    deferredPrompt = null;
    $("install").hidden = true;
    await prompt.prompt();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    $("install").hidden = true;
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js").catch(error => {
      console.warn("Mise en cache hors ligne indisponible.", error);
    });
  }
}

async function init() {
  setupPwa();
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored) state = restoreState(stored);
  } catch {
    showError("Les cartes enregistrées sont illisibles. Tu peux restaurer une sauvegarde JSON.");
  }
  if (!state) {
    try {
      const response = await fetch("./cartes.json");
      if (!response.ok) throw new Error();
      state = { cards: parseCards(await response.json()), session: null };
    } catch {
      state = { cards: [], session: null };
      showError("Les exemples n’ont pas pu être chargés. Ouvre l’app depuis un serveur local ou une adresse HTTPS.");
    }
  }
  connectControls();
  renderCourses();
  $("resume").hidden = !state.session;
  for (const id of ["import", "export", "save-card"]) $(id).disabled = false;
}

init();
