/* teacher.js — guru hanya mengakses kelas yang menjadi tanggung jawabnya (wali kelas atau kelas yang diajar).
 * TODO(backend): pembatasan lingkup ini wajib diterapkan di server (policy/authorization), bukan hanya di frontend. */
const T = Pages.teacher;
const GURU = () => db.guru.find(g => g.accountId === ME.id) || { id: '', kelas: [], mapel: '-' };
const myK = () => { const g = GURU(); return db.kelas.filter(k => k.wali === g.id || (g.kelas || []).includes(k.nama)).map(k => k.nama) };
const myS = () => db.siswa.filter(s => myK().includes(s.kelas));

T.dashboard = () => {
  const ids = myS().map(s => s.id), day = absView().filter(a => ids.includes(a.siswaId) && a.tanggal === today()), c = cnt(day), g = GURU();
  const jadwal = myK().map(k => { const kk = db.kelas.find(x => x.nama === k) || {}; return [k, db.siswa.filter(s => s.kelas === k).length, (db.guru.find(x => x.id === kk.wali) || {}).nama || '-'] });
  $('#main').innerHTML = `<div class="ph"><div><h1>Selamat ${sapa()}, ${ME.nama}</h1><p>Ringkasan kehadiran kelas yang Anda ampu hari ini.</p></div><a class="btn pri" href="attendance.html"><i data-lucide="calendar-check"></i>Absensi Kelas</a></div>
  <div class="stats">${sc('school', 'Kelas diampu', myK().length, myK().join(', ') || '-', 'info') + sc('users', 'Jumlah siswa', ids.length, '', 'pur') + sc('user-check', 'Hadir hari ini', c.Hadir, '', 'ok') + sc('clock', 'Terlambat', c.Terlambat, '', 'warn') + sc('user-x', 'Tidak hadir', c.Izin + c.Sakit + c.Alpa, `Izin ${c.Izin} · Sakit ${c.Sakit} · Alpa ${c.Alpa}`, 'bad')}</div>
  <div class="grid"><div class="card pad"><h3>Kehadiran 7 hari terakhir</h3><div class="chart"><canvas id="c1"></canvas></div></div><div class="card pad"><h3>Distribusi hari ini</h3><div class="chart"><canvas id="c2"></canvas></div></div></div>
  <div class="grid" style="grid-template-columns:1fr 1fr"><div class="card"><div class="pad" style="padding-bottom:6px"><h3>Kelas yang diampu</h3></div><div class="tw"><table><thead><tr><th>Kelas</th><th>Jumlah siswa</th><th>Wali kelas</th></tr></thead><tbody>${jadwal.map(j => `<tr>${j.map(x => `<td>${x}</td>`).join('')}</tr>`).join('') || '<tr><td colspan="3" class="empty">Belum ada kelas yang diampu.</td></tr>'}</tbody></table></div></div>
  <div class="card pad"><h3>Aktivitas terbaru</h3><ul class="acts">${db.log.slice(0, 5).map(l => `<li><span class="ico info"><i data-lucide="activity"></i></span><div><p>${l.msg}</p><small>${rel(l.t)}</small></div></li>`).join('')}</ul></div></div>`;
  lineChart('#c1', d => db.absensi.filter(a => ids.includes(a.siswaId) && a.tanggal === d)); donut('#c2', c);
};
T.attendance = () => attPage(myS, `Absensi siswa kelas ${myK().join(', ') || '-'}. Anda dapat mengisi manual dan mengoreksi data.`);
T.students = () => listPage({
  key: 'students', gs: 1, title: 'Data Siswa', sub: 'Daftar siswa pada kelas yang menjadi tanggung jawab Anda.', csvName: 'siswa-kelas', rows: () => myS().map(s => ({ ...s })),
  exp: r => ({ Nama: r.nama, NISN: r.nisn, Kelas: r.kelas, JK: r.jk, Status: r.status }),
  filters: [['kelas', 'Semua kelas', myK, r => r.kelas], ['status', 'Semua status', () => ['Aktif', 'Nonaktif'], r => r.status]],
  stats: rows => sc('users', 'Total siswa', rows.length, '', 'info') + sc('user-check', 'Siswa aktif', rows.filter(r => r.status === 'Aktif').length, '', 'ok'),
  cols: [['Foto', r => av(r.nama)], ['Nama siswa', r => `<b>${r.nama}</b>`], ['NISN', r => r.nisn], ['Kelas', r => r.kelas], ['JK', r => r.jk], ['Status', r => pill(r.status)], ['Hari ini', r => { const a = db.absensi.find(x => x.siswaId === r.id && x.tanggal === today()); return a ? pill(a.status) : '<small>Belum ada</small>' }]],
  acts: () => ['detail'], on: { detail: r => detailModal('Detail siswa', [['Nama', r.nama], ['NISN', r.nisn], ['Kelas', r.kelas], ['Jenis kelamin', r.jk === 'L' ? 'Laki-laki' : 'Perempuan'], ['Status', r.status]]) }
});
T.permissions = () => izinPage(myS);
T.profile = () => profilePage('guru');
boot();
