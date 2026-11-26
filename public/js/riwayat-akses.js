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

const form = $('#filter');
let filters = {
  from: '',
  to: '',
  result: ''
};
let generation = 0;

async function load(page = 1) {
  const current = ++generation;
  const {
    from,
    to,
    result
  } = filters;
  const request = (outcome, n) => {
    const query = new URLSearchParams({
      from,
      to,
      result: outcome,
      page: n
    });
    return api('/api/history?' + query);
  };
  try {
    const outcomes = ['', '1', '0'];
    const data = await Promise.all(outcomes.map(outcome => request(outcome, outcome === result ? page : 1)));
    if (current !== generation) return;
    notice();
    const list = data[outcomes.indexOf(result)];
    const items = document.createDocumentFragment();
    for (const log of list.items) {
      const uid = formatUid(log.uid);
      const simulation = log.source === 'simulation';
      const event = simulation ? 'Simulasi akses' : log.source === 'esp32' ? 'Autentikasi perangkat' : 'Autentikasi kartu';
      const reason = {
        blocked: 'Kartu diblokir',
        unknown: 'UID belum terdaftar',
        accepted: ''
      } [log.reason] ?? log.reason;
      items.append(row({
        name: log.name || 'Tidak dikenal',
        time: log.at?.slice(11, 19) || '—',
        date: formatDate(log.at),
        uid,
        detail: uid + ' · ' + event,
        reason: log.allowed ? '' : reason || '',
        status: log.allowed ? 'Diterima' : 'Ditolak',
        event
      }, log.allowed));
    }
    $('#rows').replaceChildren(items);
    $('#empty').hidden = list.total > 0;
    $('#empty').textContent = 'Belum ada catatan untuk filter ini.';
    document.querySelectorAll('[data-result]').forEach((button, i) => {
      $('#count-' + i).textContent = data[i].total;
      $('span', button).textContent = '(' + data[i].total + ')';
      button.setAttribute('aria-pressed', String(button.dataset.result === result));
    });
    $('#updated').textContent = 'Diperbarui ' + new Date().toLocaleTimeString('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour12: false
    });
    paginate(list.page, list.total, 8, 'catatan', load);
  } catch (error) {
    if (current === generation) notice(error.message);
  }
}

async function start() {
  await init();
  const today = new Date().toLocaleDateString('sv-SE', {
    timeZone: 'Asia/Jakarta'
  });
  form.elements.from.value = today;
  form.elements.to.value = today;
  filters = {
    from: today,
    to: today,
    result: ''
  };
  form.onsubmit = event => {
    event.preventDefault();
    const {
      from,
      to,
      result
    } = form.elements;
    if (from.value && to.value && from.value > to.value) {
      notice('Tanggal akhir harus sama dengan atau sesudah tanggal awal.');
      return;
    }
    filters = {
      from: from.value,
      to: to.value,
      result: result.value
    };
    load();
  };
  for (const button of document.querySelectorAll('[data-result]')) {
    button.onclick = () => {
      form.elements.result.value = button.dataset.result;
      filters = {
        ...filters,
        result: button.dataset.result
      };
      load();
    };
  }
  await load();
}
start().catch(error => notice(error.message));