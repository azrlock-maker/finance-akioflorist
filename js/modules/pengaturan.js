// Pengaturan Toko, Logo, Link Verifikasi Apps Script, & Google Drive Sync Module

let uploadedLogoBase64 = '';

async function renderPengaturanModule() {
  const container = document.getElementById('view-pengaturan');
  if (!container) return;

  const config = await db.pengaturan.get(1) || {
    nama_toko: 'AKIO FLORIST',
    tagline: 'Pusat Karangan Bunga',
    alamat: '',
    telepon: '',
    website_url: '',
    logo_path: '',
    gdrive_client_id: ''
  };

  uploadedLogoBase64 = config.logo_path || '';
  const activeClientId = typeof DEFAULT_GDRIVE_CLIENT_ID !== 'undefined' ? DEFAULT_GDRIVE_CLIENT_ID : (config.gdrive_client_id || localStorage.getItem('gdrive_client_id') || '');

  // Autoload GIS Auth jika client ID ada
  if (activeClientId && typeof initGoogleDriveAuth === 'function') {
    initGoogleDriveAuth(activeClientId);
  }

  let html = `
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap:1.5rem;">
      <!-- Card Profil Toko & Logo -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">🏪 Profil Toko & Logo Kwitansi</div>
        </div>

        <form id="form-pengaturan" onsubmit="savePengaturanForm(event)">
          <!-- Upload Logo Toko -->
          <div class="form-group">
            <label class="form-label">Logo Toko (Di Tampilkan pada Nota/Invoice)</label>
            <div style="display:flex; align-items:center; gap:1rem; margin-bottom:0.75rem;">
              <div id="logo-preview-box" style="width:70px; height:70px; border:2px dashed var(--border-color); border-radius:10px; display:flex; align-items:center; justify-content:center; overflow:hidden; background:transparent;">
                ${uploadedLogoBase64 ? `<img src="${uploadedLogoBase64}" style="max-width:100%; max-height:100%; object-fit:contain;">` : '<span style="font-size:1.5rem;">🖼️</span>'}
              </div>
              <div>
                <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('logo-file-input').click()">🖼️ Pilih Gambar Logo</button>
                ${uploadedLogoBase64 ? '<button type="button" class="btn btn-danger btn-sm" style="margin-left:0.4rem;" onclick="removeLogoImage()">Hapus Logo</button>' : ''}
                <div style="font-size:0.75rem; color:var(--text-muted); margin-top:0.3rem;">Format: PNG / JPG / ICO</div>
              </div>
            </div>
            <input type="file" id="logo-file-input" style="display:none;" accept="image/*" onchange="handleLogoUpload(event)">
          </div>

          <div class="form-group">
            <label class="form-label">Nama Toko / Florist</label>
            <input type="text" name="nama_toko" class="form-control" value="${config.nama_toko || ''}" required>
          </div>

          <div class="form-group">
            <label class="form-label">Tagline / Subtitle Nota</label>
            <input type="text" name="tagline" class="form-control" value="${config.tagline || ''}">
          </div>

          <div class="form-group">
            <label class="form-label">Alamat Toko</label>
            <textarea name="alamat" class="form-control" rows="2">${config.alamat || ''}</textarea>
          </div>

          <div class="form-group">
            <label class="form-label">No. Telepon / WhatsApp</label>
            <input type="text" name="telepon" class="form-control" value="${config.telepon || ''}">
          </div>

          <!-- Link Verifikasi Nota (Apps Script / Custom Web URL) -->
          <div class="form-group" style="background:rgba(37,99,235,0.1); border:1px solid rgba(37,99,235,0.3); padding:1rem; border-radius:10px;">
            <label class="form-label" style="color:#60a5fa;">🔗 Link Verifikasi Keaslian Nota (Google Apps Script / Web URL)</label>
            <input type="url" name="website_url" class="form-control" 
                   placeholder="Contoh: https://script.google.com/macros/s/.../exec atau https://toko-papan.vercel.app"
                   value="${config.website_url || ''}">
            <p style="font-size:0.75rem; color:var(--text-muted); margin-top:0.4rem; line-height:1.4;">
              💡 <b>Fungsi:</b> URL ini akan otomatis dimasukkan ke dalam QR Code Nota. Saat pelanggan men-scan QR Code dengan HP, browser akan membuka link ini untuk memverifikasi keaslian nota secara otomatis.
            </p>
          </div>

          <button type="submit" class="btn btn-primary" style="width:100%; margin-top:1rem;">💾 Simpan Pengaturan Toko & Logo</button>
        </form>
      </div>

      <!-- Column Kanan: Sync & Backup Data -->
      <div style="display:flex; flex-direction:column; gap:1.5rem;">
        
        <!-- Card 1 (Utama): Realtime Cloud Sync -->
        <div class="card" style="margin-bottom:0;">
          <div class="card-header">
            <div class="card-title">📡 Realtime Cloud Sync (PC & HP)</div>
          </div>

          <div style="background:rgba(37, 99, 235, 0.12); border:1px solid rgba(37, 99, 235, 0.3); border-radius:10px; padding:1rem; margin-bottom:1.25rem;">
            <h4 style="color:#60a5fa; margin-bottom:0.3rem;">⚡ Sinkron Instan Beda Wi-Fi / Pakai Kuota 4G</h4>
            <p style="font-size:0.8rem; color:var(--text-muted); line-height:1.4;">
              Cukup samakan <b>PIN Sync Toko</b> di PC dan HP Anda. Setiap kali ada pesanan baru/pelunasan, data langsung ter-update di layar HP dan PC <b>kurang dari 1 detik secara otomatis</b>.
            </p>
          </div>

          <div class="form-group">
            <label class="form-label">PIN Sync Toko (Pasangkan HP & PC)</label>
            <div style="display:flex; gap:0.5rem;">
              <input type="text" id="input-store-pin" class="form-control" style="font-weight:bold; letter-spacing:1px;" value="${localStorage.getItem('store_sync_pin') || ''}" placeholder="PIN rahasia Anda (min. 6 karakter)">
              <button class="btn btn-primary" onclick="handleSaveStorePin()">🔗 Hubungkan</button>
            </div>
            <div style="font-size:0.75rem; color:var(--text-muted); margin-top:0.4rem;">
              💡 Buat PIN sendiri minimal 6 huruf/angka, lalu samakan di HP & PC. PIN hanya disimpan di perangkat Anda, bukan di GitHub.
            </div>
          </div>

          <div style="margin-top:1rem; display:flex; gap:0.5rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" style="display:inline-flex; align-items:center; gap:0.35rem;" onclick="triggerManualRealtimeSync()">
              <span>🧪</span> Tes Koneksi & Sinkron Sekarang
            </button>
          </div>

          <!-- Accordion Toggle untuk Setting Firebase Custom (Opsional) -->
          <details style="margin-top:1rem; font-size:0.85rem; color:var(--text-muted); cursor:pointer;">
            <summary style="font-weight:600; color:var(--accent-primary);">⚙️ Custom Firebase Database URL (Opsional / Proyek Sendiri)</summary>
            <div class="form-group" style="margin-top:0.75rem; padding:0.75rem; background:rgba(0,0,0,0.2); border-radius:8px;">
              <input type="url" id="input-firebase-url" class="form-control" style="font-size:0.85rem;" 
                     value="${localStorage.getItem('custom_firebase_url') || ''}" 
                     placeholder="https://akio-florist-finance-default-rtdb.asia-southeast1.firebasedatabase.app">
              <div style="font-size:0.7rem; color:var(--text-muted); margin-top:0.3rem;">Default: akio-florist-finance-default-rtdb.asia-southeast1.firebasedatabase.app</div>
              <button class="btn btn-secondary btn-sm" style="margin-top:0.5rem;" onclick="handleSaveCustomFirebaseUrl()">💾 Simpan URL Firebase Custom</button>
            </div>
          </details>
        </div>

        <!-- Card Kunci Tanda Tangan Nota (Anti-Palsu) -->
        <div class="card" style="margin-bottom:0; border:1px solid rgba(52,211,153,0.35);">
          <div class="card-header">
            <div class="card-title">🛡️ Kunci Tanda Tangan Nota (Anti-Palsu)</div>
          </div>
          <p style="font-size:0.8rem; color:var(--text-muted); margin-bottom:0.85rem; line-height:1.45;">
            Kunci privat <b>tidak pernah dikirim ke GitHub</b>, dienkripsi dengan kata sandi (PBKDF2 + AES-GCM).
            Anda dapat membuka kunci langsung di browser ini (lokal maupun lewat impor file kunci), atau memakai Cloudflare Worker di halaman publik.
          </p>
          <div id="finance-key-status" style="font-size:0.82rem; margin-bottom:0.85rem; padding:0.65rem 0.75rem; border-radius:8px; background:rgba(148,163,184,0.12); line-height:1.45;">
            Memeriksa kunci…
          </div>

          <div id="finance-key-mismatch" style="display:none; font-size:0.8rem; margin-bottom:0.85rem; padding:0.75rem; border-radius:8px; background:rgba(245,158,11,0.12); border:1px solid rgba(245,158,11,0.35); color:#fbbf24; line-height:1.45;">
            <div id="finance-key-mismatch-text"></div>
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-top:0.55rem;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="handleFinanceKeyExport()">⬇️ Unduh signing-key.enc.json</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="handleFinanceDownloadVerifyConfig()">⬇️ Unduh verifikasi-kunci.js</button>
            </div>
          </div>

          <div class="form-group" id="finance-key-pass-group">
            <label class="form-label">Kata sandi kunci nota (browser / komputer ini)</label>
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
              <input type="password" id="finance-key-pass" class="form-control" style="flex:1; min-width:180px;" autocomplete="current-password" placeholder="Masukkan kata sandi kunci…" onkeydown="if(event.key==='Enter'){event.preventDefault();handleFinanceKeyUnlock();}">
              <button type="button" class="btn btn-primary btn-sm" onclick="handleFinanceKeyUnlock()">🔓 Buka kunci</button>
              <button type="button" class="btn btn-secondary btn-sm" id="finance-key-lock-btn" style="display:none;" onclick="handleFinanceKeyLock()">🔒 Kunci</button>
            </div>
          </div>

          <div id="finance-key-local-buttons" style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.75rem;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="toggleFinanceCreateKeyPanel()">🆕 Buat Kunci Baru</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('finance-key-import-input').click()">📂 Impor Kunci (.json)</button>
            <input type="file" id="finance-key-import-input" style="display:none;" accept=".json,application/json" onchange="handleFinanceKeyImport(event)">
            <button type="button" class="btn btn-secondary btn-sm" id="finance-key-changepass-btn" onclick="toggleFinanceChangePassPanel()">🔑 Ganti kata sandi</button>
            <button type="button" class="btn btn-secondary btn-sm" id="finance-key-export-btn" onclick="handleFinanceKeyExport()">📥 Ekspor kunci</button>
            <button type="button" class="btn btn-secondary btn-sm" id="finance-key-reload-btn" onclick="handleFinanceKeyReloadFromFile()">↺ Muat ulang dari file</button>
          </div>

          <!-- Panel Inline: Buat / Reset Kunci Baru -->
          <div id="finance-key-create-panel" style="display:none; padding:0.85rem; margin-bottom:0.85rem; border-radius:10px; background:rgba(37,99,235,0.1); border:1px solid rgba(37,99,235,0.3);">
            <div style="font-weight:600; font-size:0.85rem; color:#93c5fd; margin-bottom:0.4rem;">🆕 Buat Pasangan Kunci Baru (ECDSA P-256)</div>
            <p style="font-size:0.75rem; color:var(--text-muted); margin-bottom:0.65rem; line-height:1.4;">
              Gunakan fitur ini jika kata sandi lama lupa atau ingin membuat kunci baru. Kunci baru langsung aktif di browser ini, lalu simpan berkas <code>signing-key.enc.json</code> &amp; <code>verifikasi-kunci.js</code> yang diunduh ke folder proyek.
            </p>
            <div class="form-group" style="margin-bottom:0.5rem;">
              <input type="password" id="finance-new-key-pass" class="form-control" autocomplete="new-password" placeholder="Kata sandi baru (minimal 8 karakter)">
            </div>
            <div class="form-group" style="margin-bottom:0.65rem;">
              <input type="password" id="finance-new-key-pass2" class="form-control" autocomplete="new-password" placeholder="Ulangi kata sandi baru">
            </div>
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" onclick="handleFinanceKeyCreate()">✅ Buat &amp; Aktifkan Kunci</button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="toggleFinanceCreateKeyPanel(false)">Batal</button>
            </div>
          </div>

          <!-- Panel Inline: Ganti Kata Sandi -->
          <div id="finance-key-changepass-panel" style="display:none; padding:0.85rem; margin-bottom:0.85rem; border-radius:10px; background:rgba(148,163,184,0.08); border:1px solid rgba(148,163,184,0.25);">
            <div style="font-weight:600; font-size:0.85rem; margin-bottom:0.5rem;">🔑 Ganti Kata Sandi Kunci</div>
            <div class="form-group" style="margin-bottom:0.5rem;">
              <input type="password" id="finance-old-key-pass" class="form-control" autocomplete="current-password" placeholder="Kata sandi saat ini">
            </div>
            <div class="form-group" style="margin-bottom:0.5rem;">
              <input type="password" id="finance-chg-key-pass" class="form-control" autocomplete="new-password" placeholder="Kata sandi baru (minimal 8 karakter)">
            </div>
            <div class="form-group" style="margin-bottom:0.65rem;">
              <input type="password" id="finance-chg-key-pass2" class="form-control" autocomplete="new-password" placeholder="Ulangi kata sandi baru">
            </div>
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" onclick="handleFinanceKeyChangePassword()">💾 Simpan Kata Sandi Baru</button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="toggleFinanceChangePassPanel(false)">Batal</button>
            </div>
          </div>

          <details id="finance-worker-details" style="margin-top:0.5rem; font-size:0.82rem;">
            <summary style="cursor:pointer; font-weight:600; color:var(--accent-primary); margin-bottom:0.65rem;">☁️ Penandatanganan via Cloudflare Worker (Opsional / Halaman Publik)</summary>
            <div class="form-group" id="finance-worker-pass-group">
              <label class="form-label">Kata sandi kunci untuk Worker (sesi browser ini)</label>
              <div style="display:flex; gap:0.5rem;">
                <input type="password" id="finance-worker-pass" class="form-control" autocomplete="current-password" placeholder="Kata sandi pembuka SIGNING_KEY_BOX">
                <button type="button" class="btn btn-secondary btn-sm" onclick="handleSaveFinanceWorkerPass()">💾 Simpan sesi</button>
              </div>
              <div style="font-size:0.72rem; color:var(--text-muted); margin-top:0.4rem; line-height:1.4;">
                Harus sama dengan kata sandi berkas <code>signing-key.enc.json</code> yang diunggah ke secret <code>SIGNING_KEY_BOX</code> Worker. Hanya disimpan di sesi browser ini.
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">URL Worker Penandatanganan (khusus halaman publik)</label>
              <div style="display:flex; gap:0.5rem;">
                <input type="url" id="finance-sign-url" class="form-control" value="${localStorage.getItem('finance_sign_url') || ''}" placeholder="https://akio-finance-sign.<akun>.workers.dev/sign">
                <button type="button" class="btn btn-secondary btn-sm" onclick="handleSaveFinanceSignUrl()">💾 Simpan</button>
              </div>
              <div style="font-size:0.72rem; color:var(--text-muted); margin-top:0.4rem; line-height:1.4;">
                Isi URL Worker hasil deploy Cloudflare (folder <code>web/worker/</code>) agar halaman publik bisa menandatangani nota tanpa mengimpor kunci ke browser.
              </div>
            </div>
            <div id="finance-worker-test" style="margin-bottom:0.5rem;">
              <button type="button" class="btn btn-primary btn-sm" onclick="handleTestFinanceSign()">🧪 Uji Worker &amp; kata sandi</button>
              <div style="font-size:0.72rem; color:var(--text-muted); margin-top:0.4rem; line-height:1.4;">
                Klik ini sebelum mencetak nota lewat Worker untuk memastikan Worker aktif dan kata sandi kunci benar.
              </div>
            </div>
          </details>

          <p id="finance-key-help" style="font-size:0.72rem; color:var(--text-muted); margin-top:0.75rem; line-height:1.4;">
            Kata sandi tidak disimpan permanen (hanya selama tab ini terbuka). Jika lupa kata sandi, klik <b>🆕 Buat Kunci Baru</b> untuk membuat pasangan kunci baru dengan kata sandi pilihan Anda.
          </p>
        </div>

        <!-- Card 2 (Pengaman): Backup / Restore File Lokal (.json) -->
        <div class="card" style="margin-bottom:0;">
          <div class="card-header">
            <div class="card-title">💾 Backup & Restore File Lokal (.json)</div>
          </div>

          <p style="font-size:0.8rem; color:var(--text-muted); margin-bottom:1rem; line-height:1.4;">
            Unduh salinan file backup fisik ke komputer/flashdisk untuk pengarsipan offline 100% aman.
          </p>

          <div style="display:flex; gap:0.75rem; flex-wrap:wrap;">
            <button class="btn btn-secondary btn-sm" onclick="exportBackupJSONLokal()">📥 Download Backup (.json)</button>
            <button class="btn btn-secondary btn-sm" onclick="document.getElementById('file-restore-input').click()">📤 Restore File (.json)</button>
            <input type="file" id="file-restore-input" style="display:none;" accept=".json" onchange="importBackupJSONLokal(event)">
          </div>
        </div>

        <!-- Card 3 (Zona Bahaya): Reset / Kosongkan Database Transaksi -->
        <div class="card" style="border: 1px solid rgba(239, 68, 68, 0.35); background: rgba(239, 68, 68, 0.04); margin-bottom:0;">
          <div class="card-header">
            <div class="card-title" style="color: #ef4444; display: flex; align-items: center; gap: 0.5rem;">
              <span>⚠️ Zona Bahaya: Reset Database Transaksi</span>
            </div>
          </div>
          <p style="font-size:0.8rem; color:var(--text-muted); margin-bottom:1rem; line-height:1.4;">
            Fitur ini digunakan jika Anda ingin mengosongkan seluruh riwayat <b>Pesanan & Buku Kas Keuangan</b> (misalnya untuk memulai pembukuan baru). <b>Profil Toko & PIN Cloud tetap aman.</b><br>
            <span style="color:#ef4444; font-weight:600;">🛡️ Sistem akan otomatis mengunduh file backup .json ke komputer Anda sebelum data dihapus.</span>
          </p>
          <div>
            <button class="btn btn-danger btn-sm" style="background:#dc2626; border-color:#b91c1c;" onclick="handleResetDatabaseTransaksi()">
              🗑️ Reset / Kosongkan Seluruh Data Transaksi
            </button>
          </div>
        </div>

        <!-- Card 4 (Tambahan Opsional): Google Drive Backup -->
        <details style="font-size:0.85rem; color:var(--text-muted); cursor:pointer;" class="card">
          <summary style="font-weight:600; color:var(--text-muted);">☁️ Opsi Cadangan: Google Drive Auto-Sync (Opsional)</summary>
          <div style="margin-top:1rem;">
            <p style="font-size:0.8rem; color:var(--text-muted); margin-bottom:0.75rem;">
              Fitur cadangan berbasis file Google Drive. <i>(Sudah digantikan oleh Realtime Sync di atas).</i>
            </p>
            <button class="btn btn-secondary btn-sm" onclick="loginGoogleDrive()">🔑 Login Google Drive</button>
          </div>
        </details>

      </div>
    </div>
  `;

  container.innerHTML = html;
  updateFinanceKeyStatus();
}

// === Kunci tanda tangan nota finance ===
async function updateFinanceKeyStatus() {
  const el = document.getElementById('finance-key-status');
  if (!el || !window.FinanceKey) return;
  try {
    const s = await window.FinanceKey.status();
    const localGroup = document.getElementById('finance-key-pass-group');
    const lockBtn = document.getElementById('finance-key-lock-btn');
    const changeBtn = document.getElementById('finance-key-changepass-btn');
    const exportBtn = document.getElementById('finance-key-export-btn');
    const reloadBtn = document.getElementById('finance-key-reload-btn');
    const mismatchBox = document.getElementById('finance-key-mismatch');
    const mismatchText = document.getElementById('finance-key-mismatch-text');
    const workerDetails = document.getElementById('finance-worker-details');

    if (localGroup) localGroup.style.display = s.hasBox ? '' : 'none';
    if (lockBtn) lockBtn.style.display = s.ready ? '' : 'none';
    if (changeBtn) changeBtn.style.display = s.hasBox ? '' : 'none';
    if (exportBtn) exportBtn.style.display = s.hasBox ? '' : 'none';
    if (reloadBtn) reloadBtn.style.display = (s.canFetchKeyFile && s.hasFileBox) ? '' : 'none';
    if (workerDetails && !s.isLocal && !s.hasBox) {
      workerDetails.open = true;
    }

    if (mismatchBox && mismatchText) {
      if (s.hasBox && s.publicKeyMismatch) {
        mismatchBox.style.display = '';
        mismatchText.innerHTML = `⚠️ <b>Kunci aktif (${s.fingerprint}) berbeda dengan <code>verifikasi-kunci.js</code> (${s.verifyFingerprint}).</b><br>Unduh kedua file di bawah, timpa <code>web/data/signing-key.enc.json</code> &amp; <code>web/js/verifikasi-kunci.js</code> (lalu push ke GitHub) agar QR code nota terbaca <b>SAH</b> saat di-scan.`;
      } else {
        mismatchBox.style.display = 'none';
      }
    }

    const hasWorkerUrl = !!String(localStorage.getItem('finance_sign_url') || '').trim();
    let workerPass = '';
    try { workerPass = sessionStorage.getItem('akioFinance.remotePass') || ''; } catch (e) {}

    if (s.ready) {
      el.style.color = '#34d399';
      el.textContent = `✅ Kunci terbuka dan siap dipakai · sidik ${s.fingerprint}`;
    } else if (s.hasBox) {
      el.style.color = '#fbbf24';
      el.textContent = `🔒 Kunci tersimpan terenkripsi · sidik ${s.fingerprint} · masukkan kata sandi lalu klik Buka kunci (atau klik 🆕 Buat Kunci Baru jika lupa sandi).`;
    } else if (!s.isLocal && hasWorkerUrl && workerPass) {
      el.style.color = '#34d399';
      el.textContent = '✅ Halaman publik siap menandatangani lewat Worker untuk sesi browser ini.';
    } else if (!s.isLocal) {
      el.style.color = '#fbbf24';
      el.textContent = 'Halaman publik: belum ada kunci di browser ini. Anda bisa 📂 Impor Kunci (.json), 🆕 Buat Kunci Baru, atau isi URL Worker + kata sandi di bawah.';
    } else {
      el.style.color = '#f87171';
      el.textContent = 'Berkas kunci tidak ditemukan di browser maupun web/data/signing-key.enc.json. Klik 🆕 Buat Kunci Baru atau 📂 Impor Kunci (.json).';
    }
  } catch (e) {
    el.style.color = '#f87171';
    el.textContent = 'Gagal membaca status kunci: ' + e.message;
  }
}

async function handleFinanceKeyUnlock() {
  const input = document.getElementById('finance-key-pass');
  const pass = input ? input.value : '';
  try {
    await window.FinanceKey.unlock(pass);
    if (input) input.value = '';
    alert('✅ Kunci nota terbuka. Anda sudah bisa mencetak nota dengan QR yang valid.');
    updateFinanceKeyStatus();
  } catch (e) {
    alert('⚠️ Gagal membuka kunci: ' + e.message);
  }
}

function handleFinanceKeyLock() {
  if (window.FinanceKey && typeof window.FinanceKey.lock === 'function') {
    window.FinanceKey.lock();
  }
  updateFinanceKeyStatus();
}

function toggleFinanceCreateKeyPanel(forceState) {
  const panel = document.getElementById('finance-key-create-panel');
  const chgPanel = document.getElementById('finance-key-changepass-panel');
  if (!panel) return;
  if (chgPanel) chgPanel.style.display = 'none';
  const show = typeof forceState === 'boolean' ? forceState : (panel.style.display === 'none');
  panel.style.display = show ? '' : 'none';
  if (show) {
    const p1 = document.getElementById('finance-new-key-pass');
    if (p1) p1.focus();
  }
}

function toggleFinanceChangePassPanel(forceState) {
  const panel = document.getElementById('finance-key-changepass-panel');
  const createPanel = document.getElementById('finance-key-create-panel');
  if (!panel) return;
  if (createPanel) createPanel.style.display = 'none';
  const show = typeof forceState === 'boolean' ? forceState : (panel.style.display === 'none');
  panel.style.display = show ? '' : 'none';
  if (show) {
    const oldEl = document.getElementById('finance-old-key-pass');
    if (oldEl) oldEl.focus();
  }
}

async function handleFinanceKeyCreate() {
  const p1 = (document.getElementById('finance-new-key-pass') || {}).value || '';
  const p2 = (document.getElementById('finance-new-key-pass2') || {}).value || '';
  if (p1.length < 8) {
    alert('⚠️ Kata sandi baru minimal 8 karakter.');
    return;
  }
  if (p1 !== p2) {
    alert('⚠️ Ulangi kata sandi tidak cocok.');
    return;
  }
  if (!confirm('Buat pasangan kunci tanda tangan baru? Kunci baru akan langsung aktif di browser ini. Nota lama tetap memakai kunci lama sampai Anda mengganti verifikasi-kunci.js. Lanjutkan?')) {
    return;
  }
  try {
    const box = await window.FinanceKey.generateNewKey(p1);
    document.getElementById('finance-new-key-pass').value = '';
    document.getElementById('finance-new-key-pass2').value = '';
    toggleFinanceCreateKeyPanel(false);

    const encJson = await window.FinanceKey.exportEncrypted();
    downloadFinanceKeyFile(encJson, 'signing-key.enc.json');
    const verifyJs = await window.FinanceKey.buildVerifyConfigJs(box);
    setTimeout(() => downloadFinanceKeyFile(verifyJs, 'verifikasi-kunci.js'), 350);

    alert(
      `✅ Kunci baru berhasil dibuat dan langsung terbuka (sidik ${box.fingerprint})!\n\n` +
      `Dua berkas sedang diunduh:\n` +
      `1. signing-key.enc.json → taruh di web/data/signing-key.enc.json (atau unggah ke Worker SIGNING_KEY_BOX)\n` +
      `2. verifikasi-kunci.js → taruh di web/js/verifikasi-kunci.js lalu push ke GitHub\n\n` +
      `Simpan kata sandi Anda di tempat aman.`
    );
    updateFinanceKeyStatus();
  } catch (e) {
    alert('⚠️ Gagal membuat kunci baru: ' + e.message);
  }
}

async function handleFinanceKeyImport(event) {
  const file = event && event.target && event.target.files && event.target.files[0];
  if (event && event.target) event.target.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    const box = await window.FinanceKey.importEncrypted(text);
    alert(`✅ Berkas kunci berhasil diimpor (sidik ${box.fingerprint}). Sekarang masukkan kata sandinya lalu klik 🔓 Buka kunci.`);
    updateFinanceKeyStatus();
    const passInput = document.getElementById('finance-key-pass');
    if (passInput) passInput.focus();
  } catch (e) {
    alert('⚠️ Gagal mengimpor kunci: ' + e.message);
  }
}

async function handleFinanceKeyChangePassword() {
  const oldPass = (document.getElementById('finance-old-key-pass') || {}).value || '';
  const newPass = (document.getElementById('finance-chg-key-pass') || {}).value || '';
  const newPass2 = (document.getElementById('finance-chg-key-pass2') || {}).value || '';
  if (!oldPass) { alert('⚠️ Isi kata sandi saat ini.'); return; }
  if (newPass.length < 8) { alert('⚠️ Kata sandi baru minimal 8 karakter.'); return; }
  if (newPass !== newPass2) { alert('⚠️ Ulangi kata sandi baru tidak cocok.'); return; }

  try {
    await window.FinanceKey.changePassword(oldPass, newPass);
    document.getElementById('finance-old-key-pass').value = '';
    document.getElementById('finance-chg-key-pass').value = '';
    document.getElementById('finance-chg-key-pass2').value = '';
    toggleFinanceChangePassPanel(false);

    const text = await window.FinanceKey.exportEncrypted();
    downloadFinanceKeyFile(text, 'signing-key.enc.json');
    alert('✅ Kata sandi kunci berhasil diganti. Timpa web/data/signing-key.enc.json (dan perbarui Worker SIGNING_KEY_BOX jika pakai Worker) dengan berkas yang baru diunduh.');
    updateFinanceKeyStatus();
  } catch (e) {
    alert('⚠️ Gagal mengganti kata sandi: ' + e.message);
  }
}

function downloadFinanceKeyFile(text, filename) {
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function handleFinanceDownloadVerifyConfig() {
  try {
    const jsText = await window.FinanceKey.buildVerifyConfigJs();
    downloadFinanceKeyFile(jsText, 'verifikasi-kunci.js');
  } catch (e) {
    alert('⚠️ Gagal membuat verifikasi-kunci.js: ' + e.message);
  }
}

async function handleFinanceKeyExport() {
  try {
    const text = await window.FinanceKey.exportEncrypted();
    downloadFinanceKeyFile(text, 'signing-key.enc.json');
    alert('Kunci terenkripsi diunduh (signing-key.enc.json). Simpan di tempat aman bersama catatan kata sandinya.');
  } catch (e) {
    alert('⚠️ Gagal mengekspor kunci: ' + e.message);
  }
}

function handleSaveFinanceSignUrl() {
  const input = document.getElementById('finance-sign-url');
  if (!input) return;
  const url = String(input.value || '').trim();
  if (url) {
    localStorage.setItem('finance_sign_url', url);
    try { sessionStorage.removeItem('akioFinance.remotePass'); } catch (e) {}
    alert('URL Worker penandatanganan disimpan di perangkat ini.');
  } else {
    localStorage.removeItem('finance_sign_url');
    alert('URL Worker dihapus.');
  }
  updateFinanceKeyStatus();
}

function handleSaveFinanceWorkerPass() {
  const input = document.getElementById('finance-worker-pass');
  if (!input) return;
  const pass = String(input.value || '');
  if (!pass) {
    try { sessionStorage.removeItem('akioFinance.remotePass'); } catch (e) {}
    alert('Kata sandi Worker dihapus dari sesi ini.');
  } else {
    try { sessionStorage.setItem('akioFinance.remotePass', pass); } catch (e) {}
    alert('Kata sandi kunci disimpan untuk sesi browser ini saja. Tutup browser untuk menghapusnya.');
  }
  input.value = '';
  updateFinanceKeyStatus();
}

async function handleTestFinanceSign() {
  const endpoint = String(localStorage.getItem('finance_sign_url') || '').trim();
  if (!endpoint) { alert('⚠️ Isi URL Worker dulu, lalu klik 💾 Simpan.'); return; }
  let pass = '';
  try { pass = sessionStorage.getItem('akioFinance.remotePass') || ''; } catch (e) {}
  if (!pass) { alert('⚠️ Isi kata sandi kunci untuk Worker, lalu klik 💾 Simpan sesi.'); return; }

  const tanggal = typeof getTodayLocal === 'function' ? getTodayLocal() : new Date().toISOString().split('T')[0];
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ no: 'UJI-WORKER', tanggal, nama: 'Uji Worker', total: 1, password: pass })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.signature) {
      if (res.status === 401 || res.status === 403) {
        try { sessionStorage.removeItem('akioFinance.remotePass'); } catch (e) {}
        updateFinanceKeyStatus();
      }
      throw new Error(data.error || ('HTTP ' + res.status));
    }
    alert('✅ Worker aktif dan kata sandi kunci benar. Sidik ' + data.k + '. Nota sekarang bisa dibuat.');
  } catch (e) {
    alert('⚠️ Worker gagal: ' + e.message + '\n\nCek URL Worker, lalu pastikan kata sandi sama dengan berkas signing-key.enc.json yang diunggah ke SIGNING_KEY_BOX.');
  }
}

async function handleFinanceKeyReloadFromFile() {
  const ok = confirm('Hapus salinan kunci di browser lalu baca ulang web/data/signing-key.enc.json?\n\nKata sandi yang berlaku adalah kata sandi file di komputer ini. Setelah ini halaman akan dimuat ulang.');
  if (!ok) return;
  try {
    localStorage.removeItem('akioFinance.signing.v1');
    sessionStorage.removeItem('akioFinance.unlock');
    if (window.FinanceKey && typeof window.FinanceKey.lock === 'function') window.FinanceKey.lock();
  } catch (e) {}
  location.reload();
}

// Upload Handler Gambar Logo Toko
function handleLogoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (evt) => {
    uploadedLogoBase64 = evt.target.result;
    const box = document.getElementById('logo-preview-box');
    if (box) {
      box.innerHTML = `<img src="${uploadedLogoBase64}" style="max-width:100%; max-height:100%; object-fit:contain;">`;
    }
  };
  reader.readAsDataURL(file);
}

function removeLogoImage() {
  uploadedLogoBase64 = '';
  const box = document.getElementById('logo-preview-box');
  if (box) box.innerHTML = '<span style="font-size:1.5rem;">🖼️</span>';
}

async function savePengaturanForm(e) {
  e.preventDefault();
  const form = e.target;
  const existingConfig = await db.pengaturan.get(1) || {};

  await db.pengaturan.put({
    id: 1,
    nama_toko: form.nama_toko.value,
    tagline: form.tagline.value,
    alamat: form.alamat.value,
    telepon: form.telepon.value,
    website_url: form.website_url.value,
    logo_path: uploadedLogoBase64,
    gdrive_client_id: existingConfig.gdrive_client_id || DEFAULT_GDRIVE_CLIENT_ID
  });

  alert('✅ Pengaturan profil toko berhasil disimpan!');
  if (typeof loadHeaderStoreProfile === 'function') loadHeaderStoreProfile();
  if (typeof pushRealtimeChange === 'function') pushRealtimeChange('full_sync');
}

// Handler Reset Database Transaksi Aman (dengan Auto-Backup)
async function handleResetDatabaseTransaksi() {
  const pesananCount = await db.pesanan.count();
  const keuanganCount = await db.keuangan.count();

  const confirmMsg = `⚠️ PERINGATAN KESELAMATAN!\n\n` +
    `Anda akan menghapus:\n` +
    `• ${pesananCount} Data Pesanan\n` +
    `• ${keuanganCount} Catatan Buku Kas Keuangan\n\n` +
    `Sistem akan secara OTOMATIS mengunduh file backup (.json) ke komputer/perangkat Anda terlebih dahulu agar data Anda selalu bisa dikembalikan.\n\n` +
    `Apakah Anda yakin ingin melanjutkan?`;

  if (!confirm(confirmMsg)) return;

  const typeConfirm = prompt(`Ketik kata "RESET" (huruf besar) untuk mengonfirmasi pengosongan database:`);
  if (typeConfirm !== 'RESET') {
    alert('Konfirmasi dibatalkan. Data Anda tetap aman dan tidak ada yang dihapus.');
    return;
  }

  try {
    await dbResetSemuaDataTransaksi();
    alert('✅ File backup otomatis telah diunduh dan seluruh data transaksi berhasil dikosongkan.');
    window.location.reload();
  } catch (err) {
    console.error('Gagal me-reset database:', err);
    alert(`⚠️ Terjadi kesalahan saat me-reset database: ${err.message}`);
  }
}

// Backup & Restore Lokal File .json
async function exportBackupJSONLokal() {
  const jsonStr = await dbExportFullBackupJSON();
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.setAttribute('download', `backup_papanbunga_${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

async function importBackupJSONLokal(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (evt) => {
    try {
      await dbImportFullBackupJSON(evt.target.result);
      alert('✅ Data dari file backup berhasil di-restore!');
      window.location.reload();
    } catch (err) {
      alert(`⚠️ Gagal me-restore data: ${err.message}`);
    }
  };
  reader.readAsText(file);
}

// Handler simpan PIN Store Realtime
function handleSaveStorePin() {
  const pinInput = document.getElementById('input-store-pin');
  if (pinInput && pinInput.value) {
    if (typeof setStoreSyncPin === 'function') {
      setStoreSyncPin(pinInput.value);
    }
  }
}

function handleSaveCustomFirebaseUrl() {
  const urlInput = document.getElementById('input-firebase-url');
  if (urlInput) {
    const val = (urlInput.value || '').trim();
    if (val) {
      localStorage.setItem('custom_firebase_url', val);
      alert('✅ Firebase Database URL Custom berhasil disimpan! Aplikasi akan menghubungkan ke Realtime DB milik Anda.');
      if (typeof initFirebaseRealtimeSync === 'function') initFirebaseRealtimeSync();
    } else {
      localStorage.removeItem('custom_firebase_url');
      alert('ℹ️ Menggunakan default Firebase Realtime DB.');
      if (typeof initFirebaseRealtimeSync === 'function') initFirebaseRealtimeSync();
    }
  }
}


