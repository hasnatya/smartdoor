export const $ = (selector, root = document) => root.querySelector(selector);

export function notice(message = '') {
  $('#notice').textContent = message;
  $('#notice').hidden = !message;
}

export async function api(path, data, method = 'POST') {
  const options = {
    cache: 'no-store'
  };
  if (data !== undefined) {
    options.method = method;
    options.headers = {
      'Content-Type': 'application/json'
    };
    options.body = JSON.stringify(data);
  }
  const response = await fetch(path, options);
  if (response.status === 401) {
    location.replace('/');
    throw new Error('Silakan masuk melalui halaman utama.');
  }
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || 'Permintaan gagal.');
  }
  return result;
}

export function formatUid(uid) {
  return uid?.match(/.{1,2}/g)?.join(':') || '—';
}

export function formatDate(value) {
  if (!value) return 'Belum tercatat';
  const date = new Date(value.slice(0, 10) + 'T12:00:00+07:00');
  if (Number.isNaN(date.getTime())) return 'Belum tercatat';
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta'
  });
}

export function row(fields, positive) {
  const item = $('#row').content.cloneNode(true);
  for (const [key, value] of Object.entries(fields)) {
    $(`[data-field="${key}"]`, item).textContent = value;
  }
  $('.badge', item).classList.toggle('negative', !positive);
  return item;
}

export function paginate(page, total, size, unit, change) {
  const pages = Math.max(1, Math.ceil(total / size));
  const first = total ? (page - 1) * size + 1 : 0;
  const last = Math.min(total, page * size);
  $('#range').textContent = `${total ? first + '–' + last : 0} dari ${total} ${unit}`;
  $('#prev').disabled = page <= 1;
  $('#next').disabled = page >= pages;
  $('#prev').onclick = () => change(page - 1);
  $('#next').onclick = () => change(page + 1);
  $('#numbers').replaceChildren();
  const start = Math.max(1, Math.min(page - 1, pages - 2));
  for (let n = start; n <= Math.min(start + 2, pages); n++) {
    const fragment = $('#page-button').content.cloneNode(true);
    const button = $('button', fragment);
    button.textContent = n;
    button.setAttribute('aria-label', 'Halaman ' + n);
    if (n === page) button.setAttribute('aria-current', 'page');
    button.onclick = () => change(n);
    $('#numbers').append(fragment);
  }
}

export async function init() {
  const user = await api('/api/me');
  if (user.role !== 'admin') {
    location.replace('/#dashboard');
    throw new Error('Halaman ini khusus admin.');
  }
  const response = await fetch('/components/layout.html');
  if (!response.ok) throw new Error('Menu gagal dimuat. Muat ulang halaman.');
  const layout = new DOMParser().parseFromString(await response.text(), 'text/html');
  for (const slot of document.querySelectorAll('[data-layout]')) {
    slot.replaceWith(layout.getElementById(slot.dataset.layout).content.cloneNode(true));
  }
  for (const link of document.querySelectorAll('nav a')) {
    if (link.pathname === location.pathname) link.setAttribute('aria-current', 'page');
  }
  for (const button of document.querySelectorAll('.logout')) {
    button.onclick = async () => {
      try {
        await api('/api/logout', {});
        location.replace('/');
      } catch (error) {
        notice(error.message);
      }
    };
  }
  const now = new Date();
  const zone = {
    timeZone: 'Asia/Jakarta'
  };
  const hour = Number(now.toLocaleTimeString('en-GB', {
    ...zone,
    hour: '2-digit'
  }));
  const greeting = hour < 11 ? 'pagi' : hour < 15 ? 'siang' : hour < 18 ? 'sore' : 'malam';
  $('#greeting').textContent = `Selamat ${greeting}, ${user.name}`;
  $('#today').textContent = now.toLocaleDateString('id-ID', {
    ...zone,
    dateStyle: 'long'
  });
  $('#initials').textContent = user.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  $('#account-name').textContent = user.name;
}