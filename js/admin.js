/* admin.js — dashboard, akun, siswa, guru, kelas, absensi, izin, laporan, pengaturan */
const A = Pages.admin, accOf = id => db.accounts.find(a => a.id === id);
const statAkun = r => { const a = accOf(r.accountId); return a ? pill(a.status) : pill('Belum ada') };
const RC = { superadmin: 'bad', admin: 'info', guru: 'pur', siswa: 'ok' };
const JK = () => [['L', 'Laki-laki'], ['P', 'Perempuan']];

function resetPw(a) {
  formModal({
    title: `Ubah password · ${a.username}`, values: {}, fields: [['password', 'Password baru', 'pw'], ['confirm', 'Konfirmasi password', 'password']],
    onSubmit: v => {
      if (v.password.length < db.settings.pwMin) return `Password minimal ${db.settings.pwMin} karakter.`; if (v.password !== v.confirm) return 'Konfirmasi password tidak cocok.';
      a.password = v.password; DB.log(`${ME.nama} mengubah password ${a.username}`); return () => showCred(a.username, v.password)
    }
  })
}
function togglePw(a, d) { const on = a.status === 'Aktif'; ask(`${on ? 'Nonaktifkan' : 'Aktifkan'} akun <b>${a.username}</b>?`, () => { a.status = on ? 'Nonaktif' : 'Aktif'; DB.log(`${ME.nama} ${on ? 'menonaktifkan' : 'mengaktifkan'} akun ${a.username}`); d(); toast(`Akun ${a.status.toLowerCase()}`) }, on ? 'Ya, nonaktifkan' : 'Ya, aktifkan') }
function dropAcc(id) { db.accounts = db.accounts.filter(a => a.id !== id);[...db.siswa, ...db.guru].forEach(p => { if (p.accountId === id) p.accountId = '' }) }

/* ---------- dashboard ---------- */
A.dashboard = () => {
  const day = absView().filter(a => a.tanggal === today()), c = cnt(day), aktif = db.siswa.filter(s => s.status === 'Aktif').length, tdk = c.Izin + c.Sakit + c.Alpa;
  $('#main').innerHTML = `<div class="ph"><div><h1>Selamat datang, ${ME.nama}</h1><p>Berikut ringkasan aktivitas kehadiran sekolah hari ini.</p></div></div>
  <div class="stats">${sc('graduation-cap', 'Total siswa', db.siswa.length, '', 'info') + sc('user-round', 'Total guru', db.guru.length, '', 'pur') + sc('user-check', 'Hadir hari ini', c.Hadir + c.Terlambat, `${aktif ? Math.round((c.Hadir + c.Terlambat) / aktif * 100) : 0}% siswa aktif`, 'ok') + sc('user-x', 'Tidak hadir hari ini', tdk, `Izin ${c.Izin} · Sakit ${c.Sakit} · Alpa ${c.Alpa}`, 'bad')}</div>
  <div class="grid"><div class="card pad"><h3>Kehadiran 7 hari terakhir</h3><div class="chart"><canvas id="c1"></canvas></div></div><div class="card pad"><h3>Distribusi hari ini</h3><div class="chart"><canvas id="c2"></canvas></div></div></div>
  <div class="grid"><div class="card"><div class="pad" style="padding-bottom:6px"><h3>Absensi terbaru</h3></div><div class="tw"><table><thead><tr><th>Nama siswa</th><th>NISN</th><th>Kelas</th><th>Jam masuk</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${day.filter(a => a.masuk !== '-').sort((a, b) => b.masuk.localeCompare(a.masuk)).slice(0, 6).map(a => `<tr><td>${cn(a)}</td><td>${a.nisn}</td><td>${a.kelas}</td><td>${a.masuk}</td><td>${pill(a.status)}</td><td><button class="ib sm" data-id="${a.id}"><i data-lucide="eye"></i></button></td></tr>`).join('') || '<tr><td colspan="6" class="empty">Belum ada absensi hari ini.</td></tr>'}</tbody></table></div></div>
  <div style="display:grid;gap:16px;align-content:start"><div class="card pad"><h3>Aksi cepat</h3><div class="qa">${[['Tambah Akun', 'key-round', 'accounts', 1], ['Tambah Siswa', 'user-plus', 'students', 1], ['Tambah Guru', 'user-round-plus', 'teachers', 1], ['Kelola Absensi', 'calendar-check', 'attendance'], ['Lihat Laporan', 'bar-chart-3', 'reports']].map(q => `<a class="btn" href="${q[2]}.html" ${q[3] ? `data-open="${q[2]}"` : ''}><i data-lucide="${q[1]}"></i>${q[0]}</a>`).join('')}</div></div>
  <div class="card pad"><h3>Aktivitas terbaru</h3><ul class="acts">${db.log.slice(0, 5).map(l => `<li><span class="ico info"><i data-lucide="activity"></i></span><div><p>${l.msg}</p><small>${rel(l.t)}</small></div></li>`).join('')}</ul></div></div></div>`;
  $$('[data-open]').forEach(a => a.onclick = () => sessionStorage.setItem('smk_open', a.dataset.open));
  $$('tbody [data-id]').forEach(b => b.onclick = () => { const r = absView().find(x => x.id === b.dataset.id); detailModal('Detail absensi', [['Nama', r.nama], ['NISN', r.nisn], ['Kelas', r.kelas], ['Jam masuk', r.masuk], ['Status', r.status], ['Metode', r.metode]]) });
  lineChart('#c1', d => db.absensi.filter(a => a.tanggal === d)); donut('#c2', c);
};

/* ---------- manajemen akun ---------- */
A.accounts = () => listPage({
  key: 'accounts', title: 'Manajemen Akun', sub: 'Buat dan kelola akun login admin, guru, dan siswa.', add: 'Tambah Akun', csvName: 'akun', rows: () => db.accounts, sk: ['id', 'nama', 'username', 'role'],
  exp: r => ({ ID: r.id, Nama: r.nama, Username: r.username, Role: ROLE[r.role], Dibuat: r.dibuat, Status: r.status }),
  filters: [['role', 'Semua role', () => [['admin', 'Admin'], ['guru', 'Guru'], ['siswa', 'Siswa']], r => r.role === 'superadmin' ? 'admin' : r.role], ['status', 'Semua status', () => ['Aktif', 'Nonaktif'], r => r.status]],
  stats: () => { const n = f => db.accounts.filter(f).length; return sc('users', 'Total akun', db.accounts.length, '', 'info') + sc('shield', 'Akun admin', n(a => a.role === 'admin' || a.role === 'superadmin'), '', 'bad') + sc('user-round', 'Akun guru', n(a => a.role === 'guru'), '', 'pur') + sc('graduation-cap', 'Akun siswa', n(a => a.role === 'siswa'), '', 'ok') + sc('user-check', 'Aktif', n(a => a.status === 'Aktif'), '', 'ok') + sc('user-x', 'Nonaktif', n(a => a.status !== 'Aktif'), '', 'bad') },
  cols: [['ID', r => `<small>${r.id.slice(0, 8)}</small>`], ['Nama lengkap', cn], ['Username / NISN', r => r.username], ['Role', r => `<span class="pill ${RC[r.role]}">${ROLE[r.role]}</span>`], ['Dibuat', r => r.dibuat], ['Status', r => pill(r.status)]],
  acts: r => r.id === ME.id ? ['edit', 'key'] : ['edit', 'key', 'pow', 'del'],
  onAdd: d => formModal({
    title: 'Tambah akun', values: { role: 'guru', status: db.settings.statusBaru }, fields: [['role', 'Pilih role', 's', () => [['admin', 'Admin'], ['guru', 'Guru'], ['siswa', 'Siswa']]], ['nama', 'Nama lengkap'], ['username', 'Username / NISN'], ['password', 'Password awal', 'pw'], ['confirm', 'Konfirmasi password', 'password'], ['status', 'Status akun', 's', () => ['Aktif', 'Nonaktif']]],
    onSubmit: v => { const a = Acc.create(v); if (typeof a === 'string') return a; d(); return () => showCred(a.username, a.password) }
  }),
  on: {
    edit: (r, d) => {
      const a = accOf(r.id); formModal({
        title: 'Edit akun', values: a, fields: [['nama', 'Nama lengkap'], ['username', 'Username / NISN'], ['role', 'Role', 's', () => a.role === 'superadmin' ? [['superadmin', 'Super Admin']] : [['admin', 'Admin'], ['guru', 'Guru'], ['siswa', 'Siswa']]], ['status', 'Status', 's', () => ['Aktif', 'Nonaktif']]],
        onSubmit: v => { const un = v.username.trim(); if (db.accounts.some(x => x !== a && x.username.toLowerCase() === un.toLowerCase())) return 'Username sudah digunakan.'; Object.assign(a, v, { username: un }); DB.log(`${ME.nama} mengubah akun ${un}`); d(); toast('Akun diperbarui') }
      })
    },
    key: r => resetPw(accOf(r.id)), pow: (r, d) => togglePw(accOf(r.id), d),
    del: (r, d) => ask(`Hapus akun <b>${r.username}</b>? Data siswa/guru terkait tidak ikut terhapus.`, () => { dropAcc(r.id); DB.log(`${ME.nama} menghapus akun ${r.username}`); d(); toast('Akun dihapus') }, 'Ya, hapus')
  }
});

/* ---------- form siswa & guru (dengan pembuatan akun) ---------- */
function personForm(kind, r, draw) {
  const isS = kind === 'siswa', has = r && r.accountId;
  if (isS && !db.kelas.length) return toast('Belum ada kelas. Tambahkan data kelas terlebih dahulu.', 'warn');
  const F = isS ? [['nama', 'Nama lengkap'], ['nisn', 'NISN'], ['kelas', 'Kelas', 's', () => db.kelas.map(k => k.nama)], ['jk', 'Jenis kelamin', 's', JK], ['email', 'Email (opsional)', 'email', null, 1], ['telp', 'Nomor telepon (opsional)', 'tel', null, 1], ['status', 'Status siswa', 's', () => ['Aktif', 'Nonaktif']]]
    : [['nama', 'Nama lengkap'], ['nip', 'ID Guru / NIP'], ['jk', 'Jenis kelamin', 's', JK], ['email', 'Email', 'email'], ['telp', 'Nomor telepon', 'tel'], ['mapel', 'Mata pelajaran'], ['jabatan', 'Jabatan', 's', () => ['Guru Mapel', 'Wali Kelas', 'Kepala Jurusan', 'Wakil Kepala Sekolah', 'Guru BK']], ['kelas', 'Kelas yang diajar (boleh lebih dari satu)', 'm', () => db.kelas.map(k => k.nama), 1], ['status', 'Status guru', 's', () => ['Aktif', 'Nonaktif']]];
  const AF = has ? [] : [['buatAkun', `Buat akun login untuk ${isS ? 'siswa' : 'guru'} ini`, 'c'], ...(isS ? [['metode', 'Metode username', 's', () => ['NISN otomatis', 'Username khusus'], 1, 'a']] : []), ['username', 'Username', , null, 1, 'a'], ['password', 'Password awal', 'pw', null, 1, 'a'], ['password2', 'Konfirmasi password', 'password', null, 1, 'a']];
  formModal({
    title: `${r ? 'Edit' : 'Tambah'} ${isS ? 'siswa' : 'guru'}`, values: r || { status: 'Aktif', jk: 'L', kelas: isS ? (db.kelas[0] || {}).nama || '' : [] }, fields: [...F, ...AF],
    onSubmit: d => {
      const { buatAkun, metode, username, password, password2, ...data } = d, o = r || { id: uid() };
      if (isS && db.siswa.some(x => x.nisn === data.nisn && x !== r)) return 'NISN sudah terdaftar.';
      if (!isS && db.guru.some(x => x.nip === data.nip && x !== r)) return 'NIP sudah terdaftar.';
      let acc = null;
      if (buatAkun) { acc = Acc.create({ nama: data.nama, username: isS && metode === 'NISN otomatis' ? data.nisn : username, password, confirm: password2, role: kind === 'siswa' ? 'siswa' : 'guru', status: db.settings.statusBaru, refId: o.id }); if (typeof acc === 'string') return acc }
      Object.assign(o, data); if (isS) o.jurusan = data.kelas.split(' ')[1]; if (acc) o.accountId = acc.id; else if (!r) o.accountId = '';
      if (!r) db[kind].unshift(o); DB.log(`${ME.nama} ${r ? 'mengubah' : 'menambahkan'} data ${kind} ${o.nama}`); draw(); toast(`Data ${kind} berhasil disimpan`);
      if (acc) return () => showCred(acc.username, password)
    }
  });
}
const personActs = r => ['detail', 'edit', ...(r.accountId ? ['key', 'pow'] : []), 'del'];
const personOn = (kind, pairs) => ({
  detail: r => detailModal(`Detail ${kind}`, pairs(r)), edit: (r, d) => personForm(kind, r, d), key: r => resetPw(accOf(r.accountId)), pow: (r, d) => togglePw(accOf(r.accountId), d),
  del: (r, d) => ask(`Hapus ${kind} <b>${r.nama}</b>${r.accountId ? ' beserta akun loginnya' : ''}?`, () => { if (r.accountId) dropAcc(r.accountId); db[kind] = db[kind].filter(x => x.id !== r.id); DB.log(`${ME.nama} menghapus ${kind} ${r.nama}`); d(); toast(`Data ${kind} dihapus`) }, 'Ya, hapus')
});

/* ---------- siswa ---------- */
function importCsv(d) {
  modal(`<h3>Import siswa dari CSV</h3><p>Format kolom: <b>nama,nisn,kelas,jk</b> (jk: L/P). Baris pertama boleh berupa header.</p><input type="file" id="cf" accept=".csv,text/csv"><div class="mf"><button class="btn" data-x>Tutup</button></div>`);
  $('#cf').onchange = e => {
    const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => {
      let add = 0, skip = 0;
      rd.result.split(/\r?\n/).forEach(l => {
        const [nama, nisn, kelas, jk] = l.split(',').map(x => x.trim().replace(/^"|"$/g, ''));
        if (!nama || !nisn || nisn.toLowerCase() === 'nisn') return;
        if (db.siswa.some(s => s.nisn === nisn) || !db.kelas.some(k => k.nama === kelas)) { skip++; return }
        db.siswa.push({ id: uid(), nama, nisn, kelas, jurusan: kelas.split(' ')[1], jk: jk === 'P' ? 'P' : 'L', email: '', telp: '', status: 'Aktif', accountId: '' }); add++
      });
      DB.log(`${ME.nama} mengimpor ${add} siswa dari CSV`); closeModal(); d(); toast(`${add} siswa diimpor, ${skip} dilewati`, add ? 'ok' : 'warn')
    }; rd.readAsText(f)
  };
}
A.students = () => listPage({
  key: 'students', gs: 1, title: 'Data Siswa', sub: 'Kelola data siswa dan akun loginnya.', add: 'Tambah Siswa', csvName: 'siswa', rows: () => db.siswa,
  exp: r => ({ Nama: r.nama, NISN: r.nisn, Kelas: r.kelas, Jurusan: r.jurusan, JK: r.jk, Status: r.status, Akun: r.accountId ? 'Ada' : 'Belum' }),
  btns: '<button class="btn" id="imp"><i data-lucide="upload"></i>Import CSV</button>', bind: d => $('#imp').onclick = () => importCsv(d),
  filters: [['kelas', 'Semua kelas', () => db.kelas.map(k => k.nama), r => r.kelas], ['jurusan', 'Semua jurusan', () => ['DKV', 'TJKT'], r => r.jurusan], ['status', 'Semua status', () => ['Aktif', 'Nonaktif'], r => r.status]],
  stats: () => sc('graduation-cap', 'Total siswa', db.siswa.length, '', 'info') + sc('user-check', 'Siswa aktif', db.siswa.filter(s => s.status === 'Aktif').length, '', 'ok') + sc('user-x', 'Siswa nonaktif', db.siswa.filter(s => s.status !== 'Aktif').length, '', 'bad') + sc('key-round', 'Memiliki akun', db.siswa.filter(s => s.accountId).length, '', 'pur'),
  cols: [['Foto', r => av(r.nama)], ['Nama siswa', r => `<b>${r.nama}</b>`], ['NISN', r => r.nisn], ['Kelas', r => r.kelas], ['Jurusan', r => r.jurusan], ['JK', r => r.jk], ['Status', r => pill(r.status)], ['Status akun', statAkun]],
  acts: personActs, onAdd: d => personForm('siswa', null, d),
  on: personOn('siswa', r => [['Nama', r.nama], ['NISN', r.nisn], ['Kelas', r.kelas], ['Jurusan', r.jurusan], ['Jenis kelamin', r.jk === 'L' ? 'Laki-laki' : 'Perempuan'], ['Email', r.email], ['Telepon', r.telp], ['Status', r.status], ['Username', (accOf(r.accountId) || {}).username || 'Belum ada akun']])
});

/* ---------- guru ---------- */
A.teachers = () => listPage({
  key: 'teachers', title: 'Data Guru', sub: 'Kelola data guru dan akun loginnya.', add: 'Tambah Guru', csvName: 'guru', rows: () => db.guru,
  exp: r => ({ Nama: r.nama, NIP: r.nip, Mapel: r.mapel, Jabatan: r.jabatan, Kelas: (r.kelas || []).join(' | '), Status: r.status }),
  filters: [['jabatan', 'Semua jabatan', () => ['Guru Mapel', 'Wali Kelas', 'Kepala Jurusan', 'Wakil Kepala Sekolah', 'Guru BK'], r => r.jabatan], ['status', 'Semua status', () => ['Aktif', 'Nonaktif'], r => r.status]],
  stats: () => sc('briefcase', 'Total guru', db.guru.length, '', 'info') + sc('user-check', 'Guru aktif', db.guru.filter(g => g.status === 'Aktif').length, '', 'ok') + sc('user-x', 'Guru nonaktif', db.guru.filter(g => g.status !== 'Aktif').length, '', 'bad') + sc('key-round', 'Memiliki akun', db.guru.filter(g => g.accountId).length, '', 'pur'),
  cols: [['Foto', r => av(r.nama)], ['Nama guru', r => `<b>${r.nama}</b>`], ['ID Guru / NIP', r => r.nip], ['Mata pelajaran', r => r.mapel], ['Jabatan', r => r.jabatan], ['Username', r => (accOf(r.accountId) || {}).username || '-'], ['Status akun', statAkun]],
  acts: personActs, onAdd: d => personForm('guru', null, d),
  on: personOn('guru', r => [['Nama', r.nama], ['NIP', r.nip], ['Jenis kelamin', r.jk === 'L' ? 'Laki-laki' : 'Perempuan'], ['Email', r.email], ['Telepon', r.telp], ['Mapel', r.mapel], ['Jabatan', r.jabatan], ['Kelas diajar', (r.kelas || []).join(', ')], ['Status', r.status], ['Username', (accOf(r.accountId) || {}).username || 'Belum ada akun']])
});

/* ---------- kelas ---------- */
A.classes = () => {
  const wali = id => (db.guru.find(g => g.id === id) || {}).nama || '-', jml = k => db.siswa.filter(s => s.kelas === k.nama).length;
  const form = (r, d) => formModal({
    title: `${r ? 'Edit' : 'Tambah'} kelas`, values: r || { tingkat: '10', jurusan: 'DKV', wali: '' }, fields: [['tingkat', 'Tingkat', 's', () => ['10', '11', '12']], ['jurusan', 'Jurusan', 's', () => ['DKV', 'TJKT', 'RPL']], ['wali', 'Wali kelas', 's', () => [['', 'Belum ditentukan'], ...db.guru.map(g => [g.id, g.nama])]]],
    onSubmit: v => {
      const nama = `${v.tingkat} ${v.jurusan}`; if (db.kelas.some(k => k.nama === nama && (!r || k.id !== r.id))) return `Kelas ${nama} sudah ada.`;
      if (r) { const o = db.kelas.find(k => k.id === r.id); db.siswa.forEach(s => { if (s.kelas === o.nama) { s.kelas = nama; s.jurusan = v.jurusan } }); Object.assign(o, v, { nama }) } else db.kelas.push({ id: uid(), nama, ...v });
      DB.log(`${ME.nama} ${r ? 'mengubah' : 'menambahkan'} kelas ${nama}`); d(); toast('Data kelas disimpan')
    }
  });
  listPage({
    key: 'classes', title: 'Data Kelas', sub: 'Atur kelas, jurusan, dan wali kelas.', add: 'Tambah Kelas', csvName: 'kelas', rows: () => db.kelas, exp: r => ({ Kelas: r.nama, Jurusan: r.jurusan, Wali: wali(r.wali), Siswa: jml(r) }),
    filters: [['jurusan', 'Semua jurusan', () => ['DKV', 'TJKT', 'RPL'], r => r.jurusan], ['tingkat', 'Semua tingkat', () => ['10', '11', '12'], r => r.tingkat]],
    stats: rows => sc('school', 'Total kelas', rows.length, '', 'info') + sc('users', 'Total siswa', rows.reduce((a, k) => a + jml(k), 0), '', 'ok') + sc('layers', 'Jurusan', new Set(rows.map(r => r.jurusan)).size, '', 'pur'),
    cols: [['Kelas', r => `<b>${r.nama}</b>`], ['Tingkat', r => r.tingkat], ['Jurusan', r => r.jurusan], ['Wali kelas', r => wali(r.wali)], ['Jumlah siswa', jml]],
    acts: () => ['detail', 'edit', 'del'], onAdd: d => form(null, d),
    on: {
      detail: r => { const m = db.siswa.filter(s => s.kelas === r.nama); detailModal(`Kelas ${r.nama}`, [['Wali kelas', wali(r.wali)], ['Jurusan', r.jurusan], ['Jumlah siswa', m.length]], `<p style="margin-top:14px"><b>Anggota kelas</b></p><ul class="mem">${m.map(s => `<li>${s.nama} · ${s.nisn}</li>`).join('') || '<li>Belum ada anggota</li>'}</ul>`) }, edit: form,
      del: (r, d) => jml(r) ? toast(`Kelas ${r.nama} masih memiliki ${jml(r)} siswa. Pindahkan dulu siswanya.`, 'warn') : ask(`Hapus kelas <b>${r.nama}</b>?`, () => { db.kelas = db.kelas.filter(k => k.id !== r.id); DB.log(`${ME.nama} menghapus kelas ${r.nama}`); d(); toast('Kelas dihapus') }, 'Ya, hapus')
    }
  });
};

/* ---------- absensi & izin (komponen bersama) ---------- */
A.attendance = () => attPage(() => db.siswa, 'Pantau, koreksi, dan tambahkan data kehadiran siswa.');
A.permissions = () => izinPage(() => db.siswa);

/* ---------- laporan ---------- */
A.reports = () => {
  const N = { Harian: 1, Mingguan: 7, Bulanan: 30, Semester: 180 };
  listPage({
    key: 'reports', title: 'Laporan Absensi', sub: 'Rekap kehadiran per siswa berdasarkan periode, kelas, dan jurusan.', csvName: 'laporan-absensi',
    btns: '<button class="btn" id="pr"><i data-lucide="printer"></i>Print Report</button><button class="btn" id="pd"><i data-lucide="file-down"></i>Download PDF</button>',
    top: '<div class="card pad" style="margin-bottom:16px"><h3>Persentase kehadiran per kelas</h3><div class="chart"><canvas id="rc"></canvas></div></div>',
    rows: s => { const ds = Array.from({ length: N[s.f.per] || 7 }, (_, i) => ago(i)); return db.siswa.map(x => { const c = cnt(db.absensi.filter(a => a.siswaId === x.id && ds.includes(a.tanggal))); return { id: x.id, nama: x.nama, nisn: x.nisn, kelas: x.kelas, jurusan: x.jurusan, Hadir: c.Hadir, Terlambat: c.Terlambat, Izin: c.Izin, Sakit: c.Sakit, Alpa: c.Alpa, total: c.total, pct: c.total ? +((c.Hadir + c.Terlambat) / c.total * 100).toFixed(1) : 0 } }) },
    filters: [['per', 'Periode: Mingguan', () => ['Harian', 'Mingguan', 'Bulanan', 'Semester'], null], ['tahun', 'Tahun ajaran', () => ['2025/2026', '2026/2027'], null], ['kelas', 'Semua kelas', () => db.kelas.map(k => k.nama), r => r.kelas], ['jurusan', 'Semua jurusan', () => ['DKV', 'TJKT'], r => r.jurusan]],
    stats: rows => { const T = cnt([]); rows.forEach(r => ST.forEach(k => T[k] += r[k])); const tot = ST.reduce((a, k) => a + T[k], 0); return sc('percent', 'Persentase kehadiran', (tot ? ((T.Hadir + T.Terlambat) / tot * 100).toFixed(1) : 0) + '%', '', 'ok') + sc('check-circle-2', 'Total kehadiran', T.Hadir + T.Terlambat, '', 'info') + sc('file-text', 'Total izin', T.Izin, '', 'info') + sc('thermometer', 'Total sakit', T.Sakit, '', 'pur') + sc('user-x', 'Total alpa', T.Alpa, '', 'bad') },
    cols: [['Nama siswa', cn], ['NISN', r => r.nisn], ['Kelas', r => r.kelas], ['Hadir', r => r.Hadir], ['Terlambat', r => r.Terlambat], ['Izin', r => r.Izin], ['Sakit', r => r.Sakit], ['Alpa', r => r.Alpa], ['Kehadiran', r => `<span class="bar"><i style="width:${r.pct}%"></i></span>${r.pct}%`]],
    exp: r => ({ Nama: r.nama, NISN: r.nisn, Kelas: r.kelas, Hadir: r.Hadir, Terlambat: r.Terlambat, Izin: r.Izin, Sakit: r.Sakit, Alpa: r.Alpa, 'Kehadiran (%)': r.pct }),
    after: rows => {
      CH.splice(0).forEach(c => c.destroy()); const ks = [...new Set(rows.map(r => r.kelas))];
      CH.push(new Chart($('#rc'), { type: 'bar', data: { labels: ks, datasets: [{ data: ks.map(k => { const x = rows.filter(r => r.kelas === k), t = x.reduce((a, r) => a + r.total, 0); return t ? +(x.reduce((a, r) => a + r.Hadir + r.Terlambat, 0) / t * 100).toFixed(1) : 0 }), backgroundColor: '#2563EB', borderRadius: 8, maxBarThickness: 44 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100, grid: { color: '#E8EDF4' }, border: { display: false } }, x: { grid: { display: false } } } } }))
    },
    bind: () => { $('#pr').onclick = () => print(); $('#pd').onclick = () => toast('Download PDF belum tersedia di prototype. Gunakan Print Report lalu Save as PDF.', 'warn') }
  });
};

/* ---------- pengaturan ---------- */
A.settings = () => {
  const v = { ...db.settings, adminNama: ME.nama, adminUser: ME.username, adminEmail: ME.email || '', adminPw: '' };
  const SEC = [['Profil sekolah', 'building-2', [['sekolah', 'Nama sekolah'], ['logo', 'Logo sekolah (opsional)', 'file', null, 1], ['alamat', 'Alamat', 'text', null, 1], ['email', 'Email sekolah', 'email', null, 1], ['telp', 'Nomor telepon', 'tel', null, 1]]],
  ['Pengaturan absensi', 'clock', [['masuk', 'Jam masuk', 'time'], ['pulang', 'Jam pulang', 'time'], ['batas', 'Batas keterlambatan (menit)', 'number'], ['hari', 'Hari aktif sekolah', 's', () => ['Senin – Jumat', 'Senin – Sabtu']], ['tahun', 'Tahun ajaran', 's', () => ['2025/2026', '2026/2027', '2027/2028']], ['semester', 'Semester', 's', () => ['Ganjil', 'Genap']]]],
  ['Pengaturan login', 'shield-check', [['loginSiswa', 'Metode login siswa', 's', () => ['NISN', 'Username khusus']], ['loginGuru', 'Metode login guru', 's', () => ['Username', 'NIP']], ['pwMin', 'Minimal panjang password', 'number'], ['statusBaru', 'Status akun baru', 's', () => ['Aktif', 'Nonaktif']]]],
  ['Profil admin', 'user-cog', [['adminNama', 'Nama admin'], ['adminUser', 'Username'], ['adminEmail', 'Email', 'email'], ['adminPw', 'Password baru (kosongkan jika tidak diubah)', 'password', null, 1]]]];
  $('#main').innerHTML = `<div class="ph"><div><h1>Pengaturan</h1><p>Atur profil sekolah, absensi, kebijakan login, dan profil admin.</p></div></div><form id="sf" class="two">${SEC.map(([t, i, f]) => `<div class="card pad"><h3><i data-lucide="${i}"></i>${t}</h3>${f.map(x => inp(x, v)).join('')}</div>`).join('')}<div class="sbar"><button class="btn pri"><i data-lucide="save"></i>Simpan perubahan</button></div></form>`;
  $('#sf').onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), un = d.adminUser.trim();
    if (db.accounts.some(a => a.id !== ME.id && a.username.toLowerCase() === un.toLowerCase())) return toast('Username sudah digunakan', 'bad');
    if (d.adminPw && d.adminPw.length < +d.pwMin) return toast(`Password minimal ${d.pwMin} karakter`, 'bad');
    ['sekolah', 'alamat', 'email', 'telp', 'masuk', 'pulang', 'batas', 'hari', 'tahun', 'semester', 'loginSiswa', 'loginGuru', 'statusBaru'].forEach(k => db.settings[k] = d[k]); db.settings.pwMin = +d.pwMin;
    Object.assign(ME, { nama: d.adminNama, username: un, email: d.adminEmail }); if (d.adminPw) ME.password = d.adminPw;
    DB.log(`${ME.nama} memperbarui pengaturan sekolah`); toast('Pengaturan berhasil disimpan'); setTimeout(() => location.reload(), 700)
  };
};
boot();
