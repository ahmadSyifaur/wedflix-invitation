// Using global CONFIG from config.js


document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements - Auth
  const pinOverlay = document.getElementById('pin-overlay');
  const pinForm = document.getElementById('pin-form');
  const inputPin = document.getElementById('input-pin');
  const pinError = document.getElementById('pin-error');
  const dashboardContainer = document.getElementById('dashboard-container');
  const btnLogout = document.getElementById('btn-logout');

  // DOM Elements - Link Gen
  const linkGenForm = document.getElementById('link-gen-form');
  const genName = document.getElementById('gen-name');
  const linkResultBox = document.getElementById('link-result-box');
  const genUrlOutput = document.getElementById('gen-url-output');
  const btnCopyLink = document.getElementById('btn-copy-link');
  const copySuccess = document.getElementById('copy-success');

  // DOM Elements - Stats & Info
  const dbSourceBadge = document.getElementById('db-source-badge');
  const statTotalRsvp = document.getElementById('stat-total-rsvp');
  const statTotalHadir = document.getElementById('stat-total-hadir');
  const statTotalPax = document.getElementById('stat-total-pax');
  const statTotalAbsen = document.getElementById('stat-total-absen');

  // DOM Elements - Actions & Table
  const btnRefresh = document.getElementById('btn-refresh');
  const btnExport = document.getElementById('btn-export');
  const tableSearch = document.getElementById('table-search');
  const rsvpTableBody = document.getElementById('rsvp-table-body');

  let rsvpDataCache = []; // Store fetched data locally for searching and exporting

  // =========================================================================
  // 1. PIN PASSWORD PROTECTION
  // =========================================================================
  const checkAuth = () => {
    const isLoggedIn = sessionStorage.getItem('wedding_dashboard_logged_in');
    if (isLoggedIn === 'true') {
      pinOverlay.style.display = 'none';
      dashboardContainer.classList.remove('hide');
      initDashboard();
    } else {
      pinOverlay.style.display = 'flex';
      dashboardContainer.classList.add('hide');
    }
  };

  pinForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const pin = inputPin.value;
    
    if (pin === CONFIG.DASHBOARD_PIN) {
      sessionStorage.setItem('wedding_dashboard_logged_in', 'true');
      pinError.classList.add('hide');
      inputPin.value = '';
      checkAuth();
    } else {
      pinError.classList.remove('hide');
      inputPin.value = '';
    }
  });

  btnLogout.addEventListener('click', () => {
    sessionStorage.removeItem('wedding_dashboard_logged_in');
    checkAuth();
  });

  // Run Auth Check on start
  checkAuth();

  // =========================================================================
  // 2. DASHBOARD INITIALIZATION & FETCH
  // =========================================================================
  function initDashboard() {
    updateDatabaseStatus();
    loadRsvpData();
  }

  function updateDatabaseStatus() {
    if (CONFIG.GOOGLE_SCRIPT_URL) {
      dbSourceBadge.className = 'db-status-badge online';
      dbSourceBadge.querySelector('span').textContent = 'Google Sheets (Online)';
      dbSourceBadge.querySelector('i').className = 'fa-solid fa-cloud';
    } else {
      dbSourceBadge.className = 'db-status-badge offline';
      dbSourceBadge.querySelector('span').textContent = 'Local Storage (Demo/Offline)';
      dbSourceBadge.querySelector('i').className = 'fa-solid fa-database';
    }
  }

  async function loadRsvpData() {
    rsvpTableBody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center" style="padding: 40px; color: #888;">
          <i class="fa-solid fa-circle-notch fa-spin"></i> Memuat data terbaru dari database...
        </td>
      </tr>
    `;

    // LocalStorage Fallback if URL is empty
    if (!CONFIG.GOOGLE_SCRIPT_URL) {
      setTimeout(() => {
        const localData = JSON.parse(localStorage.getItem('rsvp_mock_db')) || [];
        rsvpDataCache = localData;
        displayRsvpTable(localData);
        calculateStats(localData);
      }, 500);
      return;
    }

    try {
      const response = await fetch(CONFIG.GOOGLE_SCRIPT_URL);
      const data = await response.json();
      rsvpDataCache = data;
      displayRsvpTable(data);
      calculateStats(data);
    } catch (error) {
      console.error(error);
      rsvpTableBody.innerHTML = `
        <tr>
          <td colspan="5" class="text-center" style="padding: 40px; color: var(--color-danger);">
            <i class="fa-solid fa-triangle-exclamation"></i> Gagal sinkronisasi data dari Google Sheets. Pastikan Web App Anda aktif.
          </td>
        </tr>
      `;
    }
  }

  // =========================================================================
  // 3. STATS & TABLES RENDER
  // =========================================================================
  function calculateStats(data) {
    const totalRsvp = data.length;
    let totalHadir = 0;
    let totalPax = 0;
    let totalAbsen = 0;

    data.forEach(item => {
      if (item.kehadiran === 'Hadir') {
        totalHadir++;
        totalPax += parseInt(item.jumlahTamu) || 1;
      } else {
        totalAbsen++;
      }
    });

    statTotalRsvp.textContent = totalRsvp;
    statTotalHadir.textContent = totalHadir;
    statTotalPax.textContent = totalPax;
    statTotalAbsen.textContent = totalAbsen;
  }

  function displayRsvpTable(data) {
    if (data.length === 0) {
      rsvpTableBody.innerHTML = `
        <tr>
          <td colspan="5" class="text-center" style="padding: 40px; color: #888;">
            Belum ada data RSVP masuk dari tamu undangan.
          </td>
        </tr>
      `;
      return;
    }

    rsvpTableBody.innerHTML = data.map(item => {
      const dateText = item.timestamp ? formatDate(item.timestamp) : '-';
      const badgeClass = item.kehadiran === 'Hadir' ? 'badge-hadir' : 'badge-tidak-hadir';
      const pax = item.kehadiran === 'Hadir' ? `${item.jumlahTamu} Pax` : '-';
      
      return `
        <tr>
          <td>${dateText}</td>
          <td><strong>${escapeHTML(item.nama)}</strong></td>
          <td><span class="${badgeClass}">${item.kehadiran}</span></td>
          <td>${pax}</td>
          <td>${escapeHTML(item.ucapan || '-')}</td>
        </tr>
      `;
    }).join('');
  }

  // Search filtering
  tableSearch.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    const filtered = rsvpDataCache.filter(item => 
      item.nama.toLowerCase().includes(query) || 
      (item.ucapan && item.ucapan.toLowerCase().includes(query))
    );
    displayRsvpTable(filtered);
  });

  btnRefresh.addEventListener('click', loadRsvpData);

  // =========================================================================
  // 4. LINK GENERATOR
  // =========================================================================
  linkGenForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const guestNameInput = genName.value.trim();
    if (!guestNameInput) return;

    // Get current directory path
    const path = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
    const origin = window.location.origin;
    
    // Build invitation URL
    const encodedName = encodeURIComponent(guestNameInput);
    const guestUrl = `${origin}${path}index.html?to=${encodedName}`;

    genUrlOutput.value = guestUrl;
    linkResultBox.classList.remove('hide');
    copySuccess.classList.add('hide'); // Reset success text
  });

  btnCopyLink.addEventListener('click', () => {
    genUrlOutput.select();
    genUrlOutput.setSelectionRange(0, 99999); // For mobile devices
    
    navigator.clipboard.writeText(genUrlOutput.value).then(() => {
      copySuccess.classList.remove('hide');
      setTimeout(() => {
        copySuccess.classList.add('hide');
      }, 3000);
    }).catch(err => {
      console.error('Failed to copy: ', err);
    });
  });

  // =========================================================================
  // 5. EXPORT CSV
  // =========================================================================
  btnExport.addEventListener('click', () => {
    if (rsvpDataCache.length === 0) {
      alert("Tidak ada data untuk diekspor!");
      return;
    }

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Waktu Mengisi,Nama Tamu,Status Kehadiran,Jumlah Pax,Ucapan/Doa Restu\r\n";

    rsvpDataCache.forEach(item => {
      const row = [
        item.timestamp ? formatDate(item.timestamp) : '-',
        `"${item.nama.replace(/"/g, '""')}"`,
        item.kehadiran,
        item.kehadiran === 'Hadir' ? item.jumlahTamu : 0,
        `"${(item.ucapan || '').replace(/"/g, '""')}"`
      ];
      csvContent += row.join(",") + "\r\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `RSVP_Undangan_Romeo_Juliet_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });

  // =========================================================================
  // HELPER FUNCTIONS
  // =========================================================================
  function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
  }

  function formatDate(isoString) {
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return '-';
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }) + ' WIB';
    } catch (e) {
      return '-';
    }
  }
});
