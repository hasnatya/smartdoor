import {
  $,
  api,
  formatDate,
  formatUid,
  init,
  notice,
  paginate,
  row
} from '../components/layout.js';

let cards = [];
let page = 1;
let selected;
let saving = false;

function render(nextPage = 1) {
  const query = $('#query').value.trim().toLowerCase();
  const status = $('#status').value;
  const uidQuery = query.replace(/[:\s-]/g, '');
  const filtered = cards.filter(card => {
    const matches = !query || card.name?.toLowerCase().includes(query) || (uidQuery && card.uid.toLowerCase().includes(uidQuery));
    return matches && (!status || String(card.active) === status);
  });
  page = Math.max(1, Math.min(nextPage, Math.ceil(filtered.length / 6)));
  const active = cards.filter(card => card.active).length;
  [cards.length, active, cards.length - active].forEach((n, i) => {
    $('#count-' + i).textContent = n;
  });
  const items = document.createDocumentFragment();
  for (const card of filtered.slice((page - 1) * 6, page * 6)) {
    const uid = formatUid(card.uid);
    const date = formatDate(card.created_at);
    const name = card.name || 'Tanpa nama';
    const item = row({
      name,
      uid,
      date,
      detail: uid + ' · ' + date,
      status: card.active ? 'Aktif' : 'Diblokir'
    }, card.active);
    const toggle = card.active ? 'Blokir' : 'Aktifkan';
    $('[data-field="icon"]', item).src = '/assets/cards-img' + (card.active ? 'Ban' : 'RotateCcw') + '.svg';
    const edit = $('[data-action="edit"]', item);
    edit.setAttribute('aria-label', 'Edit kartu ' + name);
    edit.onclick = () => {
      selected = card;
      $('#card-uid').textContent = uid;
      $('#editor [name=name]').value = card.name || '';
      $('#editor [name=owner]').value = card.user_id ?? '';
      openDialog($('#editor'));
    };
    const button = $('[data-action="toggle"]', item);
    button.title = toggle + ' kartu ' + name;
    button.setAttribute('aria-label', button.title);
    button.onclick = () => {
      selected = card;
      $('#question').textContent = toggle + ' kartu milik ' + name + ' (' + uid + ')?';
      openDialog($('#confirm'));
    };
    items.append(item);
  }
  $('#rows').replaceChildren(items);
  $('#empty').hidden = filtered.length > 0;
  $('#empty').textContent = cards.length ? 'Tidak ada kartu yang cocok.' : 'Belum ada kartu. Daftarkan kartu melalui menu Tambah Pengguna.';
  paginate(page, filtered.length, 6, 'kartu', render);
}

function openDialog(dialog) {
  $('.error', dialog).textContent = '';
  dialog.showModal();
}

async function refresh() {
  cards = (await api('/api/data')).cards;
  render(page);
}

async function save(event) {
  event.preventDefault();
  if (saving) return;
  const form = event.currentTarget;
  const dialog = form.closest('dialog');
  const edit = form.id === 'edit-form';
  const name = edit ? form.elements.name.value.trim() : '';
  if (edit && !name) {
    $('.error', dialog).textContent = 'Isi nama pemilik.';
    return;
  }
  const changes = edit ? {
    name,
    user_id: Number(form.elements.owner.value) || null
  } : {
    active: !selected.active
  };
  saving = true;
  const buttons = form.querySelectorAll('button');
  buttons.forEach(button => button.disabled = true);
  try {
    await api('/api/cards/' + encodeURIComponent(selected.uid), changes, 'PATCH');
    dialog.close();
    notice();
    await refresh();
  } catch (error) {
    if (dialog.open) $('.error', dialog).textContent = error.message;
    else notice('Perubahan tersimpan. Muat ulang daftar kartu. ' + error.message);
  } finally {
    saving = false;
    buttons.forEach(button => button.disabled = false);
  }
}

async function start() {
  await init();
  const users = await api('/api/users');
  const owners = $('#editor [name=owner]');
  for (const user of users) {
    owners.add(new Option(user.name + ' (' + user.username + ')', user.id));
  }
  $('#query').oninput = () => render();
  $('#status').onchange = () => render();
  for (const dialog of document.querySelectorAll('dialog')) {
    $('form', dialog).onsubmit = save;
    $('.cancel', dialog).onclick = () => dialog.close();
    dialog.oncancel = event => {
      if (saving) event.preventDefault();
    };
  }
  await refresh();
}
start().catch(error => notice(error.message));