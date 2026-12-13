/* student.js — dashboard, riwayat absensi, pengajuan izin, dan profil siswa.
 * Siswa TIDAK bisa mencatat absensi sendiri; absensi masuk/pulang dicatat oleh scan barcode/QR (akan dihubungkan ke backend). */
const U = Pages.student;
const SIS = () => db.siswa.find(s => s.accountId === ME.id) || { id: '', nama: ME.nama, nisn: '-', kelas: '-' };
const myAbs = () => absView().filter(a => a.siswaId === SIS().id).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
const redo = () => { CH.splice(0).forEach(c => c.destroy()); U[document.body.dataset.page](); lucide.createIcons() };
const todayRec = () => db.absensi.find(a => a.siswaId === SIS().id && a.tanggal === today());

const clockCard = () => { const a = todayRec(); return `<div class="card today"><div><small>${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</small><h2>${a ? a.status : 'Belum tercatat'}</h2><small>Masuk ${a ? a.masuk : '-'} · Pulang ${a ? a.pulang : '-'} · Jam masuk sekolah ${db.settings.masuk}</small></div><small style="max-width:280px;display:flex;gap:8px;align-items:flex-start"><i data-lucide="scan-line"></i><span>Absensi dicatat otomatis saat barcode/QR kartu Anda dipindai petugas sekolah.</span></small></div>` };
const stats4 = c => sc('check-circle-2', 'Hadir', c.Hadir, '', 'ok') + sc('clock', 'Terlambat', c.Terlambat, '', 'warn') + sc('file-text', 'Izin + sakit', c.Izin + c.Sakit, '', 'info') + sc('user-x', 'Alpa', c.Alpa, '', 'bad');

U.dashboard = () => {
  const s = SIS(), rows = myAbs(), c = cnt(rows), pct = c.total ? Math.round((c.Hadir + c.Terlambat) / c.total * 100) : 0;
  $('#main').innerHTML = `<div class="ph"><div><h1>Halo, ${s.nama}</h1><p>NISN ${s.nisn} · Kelas ${s.kelas} · Kehadiran ${pct}%</p></div></div>${clockCard()}
  <div class="stats">${stats4(c)}</div>
  <div class="grid"><div class="card pad"><h3>Grafik kehadiran pribadi</h3><div class="chart"><canvas id="c1"></canvas></div></div>
  <div class="card pad"><h3>Riwayat terbaru</h3><ul class="acts">${rows.slice(0, 6).map(a => `<li><span class="ico ${MAP[a.status]}"><i data-lucide="calendar-check"></i></span><div><p>${tglID(a.tanggal)} · ${pill(a.status)}</p><small>Masuk ${a.masuk} · Pulang ${a.pulang}</small></div></li>`).join('') || '<li>Belum ada riwayat.</li>'}</ul></div></div>`;
  donut('#c1', c);
};

U.attendance = () => listPage({
  key: 'attendance', title: 'Absensi Saya', sub: 'Riwayat kehadiran Anda. Data dicatat otomatis melalui scan barcode.', csvName: 'riwayat-absensi', top: clockCard(),
  rows: myAbs, exp: r => ({ Tanggal: r.tanggal, Masuk: r.masuk, Pulang: r.pulang, Status: r.status, Metode: r.metode }),
  filters: [['status', 'Semua status', () => ST, r => r.status]], stats: rows => stats4(cnt(rows)),
  cols: [['Hari, tanggal', r => tglID(r.tanggal)], ['Jam masuk', r => r.masuk], ['Jam pulang', r => r.pulang], ['Status', r => pill(r.status)], ['Metode', r => r.metode]]
});

U.permission = () => listPage({
  key: 'permissions', title: 'Pengajuan Izin', sub: 'Ajukan izin atau sakit dan pantau statusnya.', csvName: 'pengajuan-saya',
  top: `<div class="card pad" style="margin-bottom:16px"><h3><i data-lucide="send"></i>Ajukan izin baru</h3><form id="zf" class="zf"><label class="fld"><span>Jenis</span><select name="jenis"><option>Izin</option><option>Sakit</option></select></label><label class="fld"><span>Tanggal</span><input type="date" name="tanggal" value="${today()}" required></label><label class="fld"><span>Alasan</span><input name="alasan" placeholder="Tuliskan alasan singkat" required></label><label class="fld"><span>Lampiran (opsional)</span><input type="file" name="lampiran"></label><button class="btn pri">Kirim pengajuan</button></form></div>`,
  bind: () => {
    $('#zf').onsubmit = e => {
      e.preventDefault(); const fd = new FormData(e.target), f = fd.get('lampiran');
      db.izin.unshift({ id: uid(), siswaId: SIS().id, tanggal: fd.get('tanggal'), jenis: fd.get('jenis'), alasan: fd.get('alasan').trim(), lampiran: f && f.name ? f.name : '-', status: 'Menunggu', diproses: '' });
      DB.log(`${SIS().nama} mengajukan ${fd.get('jenis').toLowerCase()}`); toast('Pengajuan terkirim, menunggu persetujuan'); redo()
    }
  },
  rows: () => db.izin.filter(z => z.siswaId === SIS().id), exp: r => ({ Tanggal: r.tanggal, Jenis: r.jenis, Alasan: r.alasan, Status: r.status }),
  filters: [['status', 'Semua status', () => ['Menunggu', 'Disetujui', 'Ditolak'], r => r.status]],
  stats: rows => [['Menunggu', 'hourglass', 'warn'], ['Disetujui', 'check-circle-2', 'ok'], ['Ditolak', 'x-circle', 'bad']].map(([k, i, c]) => sc(i, k, rows.filter(r => r.status === k).length, '', c)).join(''),
  cols: [['Tanggal', r => r.tanggal], ['Jenis', r => pill(r.jenis)], ['Alasan', r => r.alasan], ['Lampiran', r => `<small>${r.lampiran}</small>`], ['Status', r => pill(r.status)], ['Diproses oleh', r => r.diproses || '-']],
  acts: r => r.status === 'Menunggu' ? ['detail', 'del'] : ['detail'],
  on: {
    detail: r => detailModal('Detail pengajuan', [['Tanggal', r.tanggal], ['Jenis', r.jenis], ['Alasan', r.alasan], ['Lampiran', r.lampiran], ['Status', r.status], ['Diproses oleh', r.diproses]]),
    del: (r, d) => ask('Batalkan pengajuan ini?', () => { db.izin = db.izin.filter(x => x.id !== r.id); DB.log(`${SIS().nama} membatalkan pengajuan`); d(); toast('Pengajuan dibatalkan') }, 'Ya, batalkan')
  }
});

U.profile = () => profilePage('siswa');
boot();
