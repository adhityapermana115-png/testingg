/* app.js — komponen UI bersama (shell, tabel generik, form, modal, grafik) */
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const ST = ['Hadir', 'Terlambat', 'Izin', 'Sakit', 'Alpa'], PS = 8, CH = [], S = {}, Pages = { admin: {}, teacher: {}, student: {} };
let ME = null;
const MAP = { Hadir: 'ok', Aktif: 'ok', Disetujui: 'ok', Terlambat: 'warn', Menunggu: 'warn', 'Belum ada': 'warn', Izin: 'info', Sakit: 'pur', Alpa: 'bad', Nonaktif: 'bad', Ditolak: 'bad' };
const COL = { Hadir: '#16A34A', Izin: '#2563EB', Sakit: '#8B5CF6', Alpa: '#DC2626' };
const pill = s => `<span class="pill ${MAP[s] || 'info'}">${s}</span>`;
const hue = n => (n.charCodeAt(0) * 37 + n.length * 11) % 360;
const av = n => `<span class="av sm" style="background:hsl(${hue(n)} 60% 92%);color:hsl(${hue(n)} 55% 32%)">${n.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('')}</span>`;
const cn = r => `<div class="who">${av(r.nama)}<b>${r.nama}</b></div>`;
const sc = (ic, l, v, b, c) => `<div class="card sc"><div class="ico ${c}"><i data-lucide="${ic}"></i></div><div><small>${l}</small><h2>${v}</h2>${b ? `<span class="pill ${c}">${b}</span>` : ''}</div></div>`;
const cnt = rows => { const c = { Hadir: 0, Terlambat: 0, Izin: 0, Sakit: 0, Alpa: 0, total: rows.length }; rows.forEach(r => c[r.status]++); return c };
const rel = t => { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? 'Baru saja' : m < 60 ? m + ' menit lalu' : m < 1440 ? Math.floor(m / 60) + ' jam lalu' : Math.floor(m / 1440) + ' hari lalu' };
const sapa = () => { const h = new Date().getHours(); return h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 18 ? 'sore' : 'malam' };

/* ---------- toast, modal, csv ---------- */
function toast(m, t = 'ok') { const e = document.createElement('div'); e.className = 'toast ' + t; e.textContent = m; $('#toasts').append(e); setTimeout(() => e.remove(), 3200) }
function modal(h) { $('#modal').innerHTML = `<div class="ov"><div class="box">${h}</div></div>`; lucide.createIcons() }
const closeModal = () => $('#modal').innerHTML = '';
$('#modal').addEventListener('click', e => { if (e.target.classList.contains('ov') || e.target.closest('[data-x]')) closeModal() });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal() });
function ask(msg, cb, label = 'Ya, lanjutkan') { modal(`<h3>Konfirmasi</h3><p>${msg}</p><div class="mf"><button class="btn" data-x>Batal</button><button class="btn pri" id="yes">${label}</button></div>`); $('#yes').onclick = () => { closeModal(); cb() } }
const detailModal = (t, p, extra = '') => modal(`<h3>${t}</h3><dl>${p.map(([k, v]) => `<dt>${k}</dt><dd>${v || '-'}</dd>`).join('')}</dl>${extra}<div class="mf"><button class="btn" data-x>Tutup</button></div>`);
const fileModal = n => modal(`<h3>Lampiran</h3><div class="file"><i data-lucide="file-text"></i><b>${n}</b><small>Pratinjau file belum tersedia di prototype</small></div><div class="mf"><button class="btn" data-x>Tutup</button></div>`);
function showCred(u, p) {
  modal(`<h3>Akun siap digunakan</h3><p>Serahkan kredensial ini kepada pengguna secara aman. Password awal tidak akan ditampilkan lagi.</p><dl><dt>Username</dt><dd>${u}</dd><dt>Password</dt><dd><code>${p}</code></dd></dl><div class="mf"><button class="btn" id="cc"><i data-lucide="copy"></i>Salin</button><button class="btn pri" data-x>Selesai</button></div>`);
  $('#cc').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(`Username: ${u}\nPassword: ${p}`); toast('Kredensial disalin') }
}
function csv(name, rows) {
  if (!rows.length) return toast('Tidak ada data untuk diekspor', 'warn');
  const h = Object.keys(rows[0]).filter(k => k !== 'id'), t = [h.join(','), ...rows.map(r => h.map(k => `"${String(r[k]).replace(/"/g, '""')}"`).join(','))].join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv' })); a.download = name; a.click(); toast(`${name} berhasil diunduh`)
}

/* ---------- form ---------- */
/* field: [key,label,type,options(fn),optional,group]  type: text|s|m|c|pw|date|time|email|tel|number|password|file */
const inp = (f, v) => {
  const [k, l, t, o, opt] = f, val = v[k] ?? '';
  if (t === 'c') return `<label class="chk"><input type="checkbox" name="${k}" ${val ? 'checked' : ''}> ${l}</label>`;
  if (t === 's' || t === 'm') return `<label class="fld"><span>${l}</span><select name="${k}" ${t === 'm' ? 'multiple size="4"' : ''}>${o().map(x => { x = Array.isArray(x) ? x : [x, x]; const on = t === 'm' ? (val || []).includes(x[0]) : String(val) === String(x[0]); return `<option value="${x[0]}" ${on ? 'selected' : ''}>${x[1]}</option>` }).join('')}</select></label>`;
  if (t === 'pw') return `<label class="fld"><span>${l}</span><div class="pwr"><input name="${k}" autocomplete="off"><button type="button" class="btn" data-gen>Acak</button></div></label>`;
  return `<label class="fld"><span>${l}</span><input name="${k}" type="${t || 'text'}" value="${t === 'file' ? '' : val && val !== '-' ? val : ''}" ${opt ? '' : 'required'} ${t === 'password' ? 'autocomplete="new-password"' : ''}></label>`
};
function formModal(o) {
  const v = o.values || {}, grp = o.fields.filter(f => f[5] === 'a');
  modal(`<h3>${o.title}</h3><form id="fm">${o.fields.filter(f => f[5] !== 'a').map(f => inp(f, v)).join('')}${grp.length ? `<div id="ag" ${v.buatAkun ? '' : 'hidden'}>${grp.map(f => inp(f, v)).join('')}</div>` : ''}<div class="mf"><button type="button" class="btn" data-x>Batal</button><button class="btn pri">Simpan</button></div></form>`);
  const bk = $('[name=buatAkun]'); if (bk) bk.onchange = () => $('#ag').hidden = !bk.checked;
  $$('[data-gen]').forEach(b => b.onclick = () => { const p = randPw(); b.previousElementSibling.value = p; $$('[name=password2],[name=confirm]').forEach(x => x.value = p) });
  $('#fm').onsubmit = e => {
    e.preventDefault(); const fd = new FormData(e.target), d = {};
    o.fields.forEach(f => d[f[0]] = f[2] === 'm' ? fd.getAll(f[0]) : f[2] === 'c' ? fd.has(f[0]) : f[2] === 'file' ? '' : (fd.get(f[0]) ?? ''));
    const r = o.onSubmit(d); if (typeof r === 'string') return toast(r, 'bad'); closeModal(); if (typeof r === 'function') r()
  }
}

/* ---------- tabel generik ---------- */
const ACT = { detail: ['Detail', 'eye'], edit: ['Edit', 'pencil'], del: ['Hapus', 'trash-2', 'danger'], file: ['Lampiran', 'paperclip'], ok: ['Setujui', 'check', 'good'], no: ['Tolak', 'x', 'danger'], key: ['Ubah password', 'key-round'], pow: ['Aktif/nonaktifkan akun', 'power'] };
function listPage(c) {
  const s = S[c.key] || (S[c.key] = { q: '', f: {}, p: 1, date: today() });
  if (c.gs) { const q = sessionStorage.getItem('smk_q'); if (q !== null) { s.q = q; s.p = 1; sessionStorage.removeItem('smk_q') } }
  $('#main').innerHTML = `<div class="ph"><div><h1>${c.title}</h1><p>${c.sub}</p></div><div class="row">${c.btns || ''}${c.csvName ? '<button class="btn" id="exp"><i data-lucide="download"></i>Export CSV</button>' : ''}${c.add ? `<button class="btn pri" id="add"><i data-lucide="plus"></i>${c.add}</button>` : ''}</div></div>${c.top || ''}<div class="stats" id="st"></div>
  <div class="card"><div class="tb"><label class="search"><i data-lucide="search"></i><input id="q" placeholder="Cari data..." value="${s.q}"></label>${c.date ? `<input type="date" id="dt" value="${s.date}">` : ''}${c.filters.map(f => `<select data-f="${f[0]}"><option value="">${f[1]}</option>${f[2]().map(o => { o = Array.isArray(o) ? o : [o, o]; return `<option value="${o[0]}" ${s.f[f[0]] === o[0] ? 'selected' : ''}>${o[1]}</option>` }).join('')}</select>`).join('')}</div><div class="tw" id="tbl"></div><div class="pg" id="pg"></div></div>`;
  let rows = [];
  const draw = () => {
    const q = s.q.toLowerCase();
    rows = (c.rows ? c.rows(s) : db[c.key]).filter(r => (!q || (c.sk ? c.sk.map(k => r[k]) : Object.values(r)).join(' ').toLowerCase().includes(q)) && (!c.date || r.tanggal === s.date) && c.filters.every(f => !s.f[f[0]] || !f[3] || String(f[3](r)) === s.f[f[0]]));
    const pages = Math.max(1, Math.ceil(rows.length / PS)); if (s.p > pages) s.p = pages; const off = (s.p - 1) * PS;
    $('#st').innerHTML = c.stats ? c.stats(rows) : '';
    $('#tbl').innerHTML = `<table><thead><tr>${c.cols.map(x => `<th>${x[0]}</th>`).join('')}${c.acts ? '<th>Aksi</th>' : ''}</tr></thead><tbody>${rows.slice(off, off + PS).map((r, i) => `<tr>${c.cols.map(x => `<td>${x[1](r, off + i + 1)}</td>`).join('')}${c.acts ? `<td class="act">${c.acts(r).map(a => `<button class="ib sm ${ACT[a][2] || ''}" title="${ACT[a][0]}" data-a="${a}" data-id="${r.id}"><i data-lucide="${ACT[a][1]}"></i></button>`).join('')}</td>` : ''}</tr>`).join('') || `<tr><td colspan="${c.cols.length + 1}" class="empty">Tidak ada data yang cocok dengan filter.</td></tr>`}</tbody></table>`;
    $('#pg').innerHTML = `<span>Menampilkan ${rows.length ? off + 1 : 0}–${Math.min(off + PS, rows.length)} dari ${rows.length} data</span><div><button data-p="${s.p - 1}" ${s.p < 2 ? 'disabled' : ''}>‹</button>${Array.from({ length: pages }, (_, i) => `<button data-p="${i + 1}" class="${i + 1 === s.p ? 'on' : ''}">${i + 1}</button>`).join('')}<button data-p="${s.p + 1}" ${s.p >= pages ? 'disabled' : ''}>›</button></div>`;
    lucide.createIcons(); c.after && c.after(rows);
  };
  $('#q').oninput = e => { s.q = e.target.value; s.p = 1; draw() };
  if (c.date) $('#dt').onchange = e => { s.date = e.target.value || today(); s.p = 1; draw() };
  $$('[data-f]').forEach(el => el.onchange = () => { s.f[el.dataset.f] = el.value; s.p = 1; draw() });
  $('#tbl').onclick = e => { const b = e.target.closest('[data-a]'); if (b) c.on[b.dataset.a](rows.find(x => x.id === b.dataset.id), draw) };
  $('#pg').onclick = e => { const b = e.target.closest('[data-p]'); if (b && !b.disabled) { s.p = +b.dataset.p; draw() } };
  if (c.add) $('#add').onclick = () => c.onAdd(draw);
  if (c.csvName) $('#exp').onclick = () => csv(`${c.csvName}-${today()}.csv`, c.exp ? rows.map(c.exp) : rows);
  c.bind && c.bind(draw); draw();
  if (c.add && sessionStorage.getItem('smk_open') === c.key) { sessionStorage.removeItem('smk_open'); c.onAdd(draw) }
}

/* ---------- halaman bersama admin & guru ---------- */
function attPage(scope, sub) {
  const form = (r, draw) => !scope().length ? toast('Belum ada data siswa. Tambahkan siswa terlebih dahulu.', 'warn') : formModal({
    title: r ? 'Koreksi absensi' : 'Tambah absensi manual', values: r || { tanggal: today(), status: 'Hadir', metode: 'Manual' },
    fields: [['siswaId', 'Siswa', 's', () => scope().filter(s => s.status === 'Aktif' || (r && r.siswaId === s.id)).map(s => [s.id, `${s.nama} · ${s.kelas}`])], ['tanggal', 'Tanggal', 'date'], ['masuk', 'Jam masuk', 'time', null, 1], ['pulang', 'Jam pulang', 'time', null, 1], ['status', 'Status', 's', () => ST], ['metode', 'Metode', 's', () => ['QR Code', 'Manual']]],
    onSubmit: d => {
      if (!r && db.absensi.some(x => x.siswaId === d.siswaId && x.tanggal === d.tanggal)) return 'Siswa ini sudah punya absensi pada tanggal tersebut. Gunakan Edit untuk koreksi.';
      const o = r ? db.absensi.find(x => x.id === r.id) : { id: uid() }; Object.assign(o, d, { masuk: d.masuk || '-', pulang: d.pulang || '-' }); if (!r) db.absensi.unshift(o);
      DB.log(`${ME.nama} ${r ? 'mengoreksi' : 'menambahkan'} absensi ${sOf(d.siswaId).nama} (${d.status})`); draw(); toast(r ? 'Absensi dikoreksi' : 'Absensi ditambahkan')
    }
  });
  listPage({
    key: 'attendance', title: 'Manajemen Absensi', sub, date: 1, csvName: 'absensi',
    rows: () => { const ids = scope().map(s => s.id); return absView().filter(a => ids.includes(a.siswaId)) },
    filters: [['kelas', 'Semua kelas', () => [...new Set(scope().map(s => s.kelas))], r => r.kelas], ['jurusan', 'Semua jurusan', () => ['DKV', 'TJKT'], r => r.jurusan], ['status', 'Semua status', () => ST, r => r.status], ['metode', 'Semua metode', () => ['QR Code', 'Manual'], r => r.metode]],
    stats: rows => { const c = cnt(rows); return sc('check-circle-2', 'Total hadir', c.Hadir, '', 'ok') + sc('clock', 'Terlambat', c.Terlambat, '', 'warn') + sc('file-text', 'Izin', c.Izin, '', 'info') + sc('thermometer', 'Sakit', c.Sakit, '', 'pur') + sc('user-x', 'Alpa', c.Alpa, '', 'bad') },
    cols: [['Nama siswa', cn], ['NISN', r => r.nisn], ['Kelas', r => r.kelas], ['Hari, tanggal', r => tglID(r.tanggal)], ['Jam masuk', r => r.masuk], ['Jam pulang', r => r.pulang], ['Status', r => pill(r.status)], ['Metode', r => r.metode]],
    acts: () => ['detail', 'edit', 'del'], add: 'Tambah Manual', onAdd: d => form(null, d),
    on: {
      detail: r => detailModal('Detail absensi', [['Nama', r.nama], ['NISN', r.nisn], ['Kelas', r.kelas], ['Hari, tanggal', tglID(r.tanggal)], ['Jam masuk', r.masuk], ['Jam pulang', r.pulang], ['Status', r.status], ['Metode', r.metode]]), edit: (r, d) => form(r, d),
      del: (r, d) => ask(`Hapus absensi <b>${r.nama}</b> tanggal ${r.tanggal}?`, () => { db.absensi = db.absensi.filter(x => x.id !== r.id); DB.log(`${ME.nama} menghapus absensi ${r.nama}`); d(); toast('Absensi dihapus') }, 'Ya, hapus')
    }
  });
}
function izinPage(scope) {
  const decide = (r, d, ok) => ask(`${ok ? 'Setujui' : 'Tolak'} pengajuan ${r.jenis.toLowerCase()} dari <b>${r.nama}</b>?`, () => { const z = db.izin.find(x => x.id === r.id); z.status = ok ? 'Disetujui' : 'Ditolak'; z.diproses = ME.nama; if (ok) applyIzin(z); DB.log(`${ME.nama} ${ok ? 'menyetujui' : 'menolak'} pengajuan ${r.jenis.toLowerCase()} ${r.nama}`); d(); toast(`Pengajuan ${ok ? 'disetujui' : 'ditolak'}`, ok ? 'ok' : 'bad') }, ok ? 'Ya, setujui' : 'Ya, tolak');
  listPage({
    key: 'permissions', title: 'Pengajuan Izin', sub: 'Tinjau pengajuan izin dan sakit, lengkap dengan riwayatnya.', csvName: 'pengajuan-izin',
    rows: () => { const ids = scope().map(s => s.id); return db.izin.filter(z => ids.includes(z.siswaId)).map(z => ({ ...z, ...sv(z.siswaId) })) },
    filters: [['status', 'Semua status', () => ['Menunggu', 'Disetujui', 'Ditolak'], r => r.status], ['jenis', 'Semua jenis', () => ['Izin', 'Sakit'], r => r.jenis]],
    stats: rows => [['Menunggu', 'hourglass', 'warn'], ['Disetujui', 'check-circle-2', 'ok'], ['Ditolak', 'x-circle', 'bad']].map(([k, i, c]) => sc(i, k, rows.filter(r => r.status === k).length, '', c)).join(''),
    cols: [['Nama siswa', cn], ['NISN', r => r.nisn], ['Kelas', r => r.kelas], ['Tanggal', r => r.tanggal], ['Jenis', r => pill(r.jenis)], ['Alasan', r => `<span title="${r.alasan}">${r.alasan.slice(0, 26)}${r.alasan.length > 26 ? '…' : ''}</span>`], ['Lampiran', r => `<small>${r.lampiran}</small>`], ['Status', r => pill(r.status)]],
    acts: r => r.status === 'Menunggu' ? ['detail', 'file', 'ok', 'no'] : ['detail', 'file'],
    on: { detail: r => detailModal('Detail pengajuan', [['Nama', r.nama], ['NISN', r.nisn], ['Kelas', r.kelas], ['Tanggal', r.tanggal], ['Jenis', r.jenis], ['Alasan', r.alasan], ['Lampiran', r.lampiran], ['Status', r.status], ['Diproses oleh', r.diproses]]), file: r => fileModal(r.lampiran), ok: (r, d) => decide(r, d, 1), no: (r, d) => decide(r, d, 0) }
  });
}
function profilePage(kind) {
  const rec = db[kind].find(x => x.accountId === ME.id) || {}, isS = kind === 'siswa';
  $('#main').innerHTML = `<div class="ph"><div><h1>Profil Saya</h1><p>Perbarui informasi kontak Anda. Password hanya dapat diubah oleh admin sekolah.</p></div></div><div class="two"><div class="card pad"><h3><i data-lucide="id-card"></i>Data sekolah</h3><dl>${[['Nama', rec.nama], [isS ? 'NISN' : 'NIP', isS ? rec.nisn : rec.nip], isS ? ['Kelas', rec.kelas] : ['Mapel', rec.mapel], ['Username', ME.username], ['Role', ROLE[ME.role]]].map(([k, v]) => `<dt>${k}</dt><dd>${v || '-'}</dd>`).join('')}</dl><p style="margin-top:12px"><small>Data ini hanya dapat diubah oleh admin.</small></p></div>
  <form id="pf" class="card pad"><h3><i data-lucide="user-cog"></i>Informasi yang dapat diubah</h3>${[['email', 'Email', 'email', null, 1], ['telp', 'Nomor telepon', 'tel', null, 1]].map(f => inp(f, rec)).join('')}<div class="mf"><button class="btn pri">Simpan</button></div></form></div>`;
  $('#pf').onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));

    rec.email = d.email; rec.telp = d.telp; DB.log(`${ME.nama} memperbarui profil`); toast('Profil berhasil disimpan')
  };
}

/* ---------- grafik ---------- */
const LG = { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } };
const lineChart = (id, rowsOf) => {
  const ds = [6, 5, 4, 3, 2, 1, 0].map(ago), cs = ds.map(d => cnt(rowsOf(d)));
  CH.push(new Chart($(id), { type: 'line', data: { labels: ds.map(d => new Date(d + 'T00:00').toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' })), datasets: Object.keys(COL).map(n => ({ label: n, data: cs.map(c => n === 'Hadir' ? c.Hadir + c.Terlambat : c[n]), borderColor: COL[n], backgroundColor: COL[n] + '1A', fill: n === 'Hadir', tension: .4, pointRadius: 3, borderWidth: 2.5 })) }, options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: LG }, scales: { y: { beginAtZero: true, grid: { color: '#E8EDF4' }, border: { display: false } }, x: { grid: { display: false } } } } }))
};
const donut = (id, c) => CH.push(new Chart($(id), { type: 'doughnut', data: { labels: Object.keys(COL), datasets: [{ data: [c.Hadir + c.Terlambat, c.Izin, c.Sakit, c.Alpa], backgroundColor: Object.values(COL), borderWidth: 3, borderColor: '#fff' }] }, options: { responsive: true, maintainAspectRatio: false, cutout: '68%', plugins: { legend: LG } } }));

/* ---------- shell & boot ---------- */
const NAVS = {
  admin: [['dashboard', 'Dashboard', 'layout-dashboard'], ['accounts', 'Manajemen Akun', 'key-round'], ['students', 'Data Siswa', 'graduation-cap'], ['teachers', 'Data Guru', 'user-round'], ['classes', 'Data Kelas', 'school'], ['attendance', 'Manajemen Absensi', 'calendar-check'], ['permissions', 'Pengajuan Izin', 'mail-check'], ['reports', 'Laporan Absensi', 'bar-chart-3'], ['settings', 'Pengaturan', 'settings']],
  teacher: [['dashboard', 'Dashboard', 'layout-dashboard'], ['attendance', 'Absensi Kelas', 'calendar-check'], ['students', 'Data Siswa', 'graduation-cap'], ['permissions', 'Pengajuan Izin', 'mail-check'], ['profile', 'Profil Saya', 'user-cog']],
  student: [['dashboard', 'Dashboard', 'layout-dashboard'], ['attendance', 'Absensi Saya', 'calendar-check'], ['permission', 'Pengajuan Izin', 'mail-check'], ['profile', 'Profil Saya', 'user-cog']]
};
const PANEL = { admin: 'ADMIN PANEL', teacher: 'PANEL GURU', student: 'PORTAL SISWA' };
function shell(dir, page, me) {
  const nav = NAVS[dir], pg = nav.find(n => n[0] === page) || nav[0], ini = me.nama.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const prof = dir === 'admin' ? 'settings.html' : 'profile.html', pend = db.izin.filter(i => i.status === 'Menunggu').length;
  const notes = dir === 'student' ? db.izin.filter(i => i.siswaId === (db.siswa.find(x => x.accountId === me.id) || {}).id).slice(0, 3).map(i => [`Pengajuan ${i.jenis.toLowerCase()} ${i.tanggal}: ${i.status}`, 'permission.html']) : [...(pend ? [[`${pend} pengajuan izin menunggu persetujuan`, 'permissions.html']] : []), ...db.log.slice(0, 2).map(l => [l.msg, '#'])];
  $('#root').innerHTML = `<aside id="side"><div class="brand"><img src="../assets/logo.png" alt=""><div><b>SMAKOM</b><small>ATTENDANCE</small></div></div><span class="lbl">${PANEL[dir]}</span>
  <nav id="menu">${nav.map(n => `<a href="${n[0]}.html" class="${n[0] === page ? 'on' : ''}"><i data-lucide="${n[2]}"></i><span>${n[1]}</span></a>`).join('')}</nav>
  <div class="me"><span class="av sm">${ini}</span><div><b>${me.nama}</b><small>${ROLE[me.role]}</small></div><button class="ib sm" id="lo" title="Logout"><i data-lucide="log-out"></i></button></div></aside><div id="shade"></div>
  <div id="wrap"><header class="top"><button class="ib" id="burger" aria-label="Menu"><i data-lucide="menu"></i></button>
  <div id="crumb">SMAKOM <i data-lucide="chevron-right"></i> ${PANEL[dir].split(' ').map(w => w[0] + w.slice(1).toLowerCase()).join(' ')} <i data-lucide="chevron-right"></i> <b>${pg[1]}</b></div>
  ${dir === 'student' ? '' : '<label class="search gs"><i data-lucide="search"></i><input id="gs" placeholder="Cari siswa, lalu Enter"></label>'}
  <span id="today">${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
  <div class="dd"><button class="ib" data-dd="nt" aria-label="Notifikasi"><i data-lucide="bell"></i>${notes.length ? '<span class="dot"></span>' : ''}</button><div class="menu" id="nt"><b>Notifikasi</b>${notes.map(n => `<a href="${n[1]}">${n[0]}</a>`).join('') || '<a>Tidak ada notifikasi</a>'}</div></div>
  <div class="dd"><button class="av" data-dd="us" aria-label="Profil">${ini}</button><div class="menu" id="us"><a href="${prof}"><i data-lucide="user-cog"></i>Profil &amp; pengaturan</a><a id="out"><i data-lucide="log-out"></i>Logout</a></div></div></header><main id="main"></main></div>`;
  $('#burger').onclick = () => document.body.classList.toggle(innerWidth <= 900 ? 'open' : 'mini');
  $('#shade').onclick = () => document.body.classList.remove('open');
  const tick = () => { const w = wibNow(), el = $('#today'); if (el) el.textContent = tglID(w.date, w.time) + ' WIB' }; tick(); setInterval(tick, 1000);
  $('#lo').onclick = $('#out').onclick = () => Auth.logout('../');
  const g = $('#gs'); if (g) g.onkeydown = e => { if (e.key === 'Enter') { sessionStorage.setItem('smk_q', g.value); location.href = 'students.html' } };
  document.addEventListener('click', e => { const b = e.target.closest('[data-dd]'), m = b && $('#' + b.dataset.dd), was = m && m.classList.contains('show'); $$('.menu.show').forEach(x => x.classList.remove('show')); if (m && !was) { m.classList.add('show'); const d = $('.dot', b); if (d) d.remove() } });
  if (innerWidth < 1100 && innerWidth > 900) document.body.classList.add('mini');
}
function boot() { const b = document.body, dir = b.dataset.role, me = Auth.guard(dir); if (!me) return; ME = me; shell(dir, b.dataset.page, me); Pages[dir][b.dataset.page](); lucide.createIcons(); if (typeof mountQrAttendance === 'function') mountQrAttendance(); if (typeof mountStudentQr === 'function' && b.dataset.page === 'dashboard') mountStudentQr(); if (typeof startAttendanceFeed === 'function') startAttendanceFeed(dir, b.dataset.page); }
