// Using global CONFIG from config.js


document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const cover = document.getElementById('cover');
  const btnOpen = document.getElementById('btn-open');
  const guestName = document.getElementById('guest-name');
  const bgMusic = document.getElementById('bg-music');
  const btnMusic = document.getElementById('btn-music');
  const rsvpForm = document.getElementById('rsvp-form');
  const attendanceRadios = document.getElementsByName('attendance');
  const guestCountGroup = document.getElementById('guest-count-group');
  const inputCount = document.getElementById('input-count');
  const rsvpStatus = document.getElementById('rsvp-status-message');
  const wishesContainer = document.getElementById('wishes-container');

  // 1. Get Guest Name from URL Parameter (?to=Nama+Tamu)
  const urlParams = new URLSearchParams(window.location.search);
  const toGuest = urlParams.get('to');
  if (toGuest) {
    // Replace "+" or "%20" with space
    guestName.textContent = decodeURIComponent(toGuest);
  } else {
    guestName.textContent = "Tamu Undangan";
  }

  // 2. Open Invitation Action
  btnOpen.addEventListener('click', () => {
    // Fade out cover
    cover.style.opacity = '0';
    setTimeout(() => {
      cover.style.display = 'none';
    }, 800);

    // Play Background Music
    playMusic();
    btnMusic.style.display = 'flex';
  });

  // Smooth Scroll to target sections (Netflix nav links & banner buttons)
  const scrollButtons = document.querySelectorAll('.scroll-to');
  scrollButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = button.getAttribute('data-target');
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        // Adjust for floating navbar height
        const navHeight = 68;
        const targetPosition = targetElement.getBoundingClientRect().top + window.scrollY - navHeight;
        
        window.scrollTo({
          top: targetPosition,
          behavior: 'smooth'
        });

        // Toggle active class for mobile bottom navigation items
        if (button.classList.contains('mobile-nav-item')) {
          document.querySelectorAll('.mobile-nav-item').forEach(item => item.classList.remove('active'));
          button.classList.add('active');
        }
      }
    });
  });

  // Navbar transparent background transition on scroll
  const nav = document.querySelector('.netflix-nav');
  if (nav) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 50) {
        nav.classList.add('scrolled');
      } else {
        nav.classList.remove('scrolled');
      }
    });
  }


  // 3. Audio Controller
  function playMusic() {
    bgMusic.play().then(() => {
      btnMusic.classList.remove('paused');
      btnMusic.innerHTML = '<i class="fa-solid fa-music"></i>';
    }).catch(err => {
      console.log("Autoplay blocked or music loading failed: ", err);
    });
  }

  function pauseMusic() {
    bgMusic.pause();
    btnMusic.classList.add('paused');
    btnMusic.innerHTML = '<i class="fa-solid fa-play"></i>';
  }

  btnMusic.addEventListener('click', () => {
    if (bgMusic.paused) {
      playMusic();
    } else {
      pauseMusic();
    }
  });

  // 4. Toggle Guest Count Field based on Attendance selection
  attendanceRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      if (e.target.value === 'Tidak Hadir') {
        guestCountGroup.style.display = 'none';
        inputCount.value = "0"; // Set count to 0 if not attending
      } else {
        guestCountGroup.style.display = 'block';
        inputCount.value = "1"; // Reset to 1
      }
    });
  });

  // 5. Countdown Timer
  const targetDate = new Date(CONFIG.WEDDING_DATE).getTime();

  const updateCountdown = () => {
    const now = new Date().getTime();
    const distance = targetDate - now;

    if (distance < 0) {
      document.getElementById('days').textContent = '00';
      document.getElementById('hours').textContent = '00';
      document.getElementById('minutes').textContent = '00';
      document.getElementById('seconds').textContent = '00';
      return;
    }

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    document.getElementById('days').textContent = String(days).padStart(2, '0');
    document.getElementById('hours').textContent = String(hours).padStart(2, '0');
    document.getElementById('minutes').textContent = String(minutes).padStart(2, '0');
    document.getElementById('seconds').textContent = String(seconds).padStart(2, '0');
  };

  updateCountdown();
  setInterval(updateCountdown, 1000);

  // 6. Submit RSVP
  rsvpForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('input-name').value.trim();
    const attendance = document.querySelector('input[name="attendance"]:checked').value;
    const count = parseInt(inputCount.value) || 1;
    const wishes = document.getElementById('input-wishes').value.trim();

    const submitBtn = document.getElementById('btn-submit-rsvp');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Mengirim...';

    const rsvpData = {
      nama: name,
      kehadiran: attendance,
      jumlahTamu: attendance === 'Tidak Hadir' ? 0 : count,
      ucapan: wishes
    };

    // If GOOGLE_SCRIPT_URL is not set, use LocalStorage as fallback
    if (!CONFIG.GOOGLE_SCRIPT_URL) {
      setTimeout(() => {
        saveToLocalStorage(rsvpData);
        showStatus('RSVP berhasil disimpan! (Menggunakan LocalStorage Mock)', 'success');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Kirim RSVP';
        rsvpForm.reset();
        loadWishes();
      }, 1000);
      return;
    }

    try {
      // POST RSVP data using no-cors to avoid preflight blocks
      await fetch(CONFIG.GOOGLE_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(rsvpData)
      });

      // Show success (under no-cors we assume it's successful if fetch doesn't throw)
      showStatus('RSVP Anda berhasil dikirim!', 'success');
      rsvpForm.reset();
      
      // Reload wishes
      setTimeout(loadWishes, 1500);

    } catch (err) {
      console.error(err);
      showStatus('Gagal mengirim RSVP. Silakan coba lagi.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Kirim RSVP';
    }
  });

  function showStatus(msg, type) {
    rsvpStatus.textContent = msg;
    rsvpStatus.className = `status-msg ${type}`;
    setTimeout(() => {
      rsvpStatus.className = 'status-msg hide';
    }, 6000);
  }

  // 7. Load Wishes
  async function loadWishes() {
    wishesContainer.innerHTML = '<div class="loading-wishes text-center"><i class="fa-solid fa-circle-notch fa-spin"></i> Memuat ucapan...</div>';

    if (!CONFIG.GOOGLE_SCRIPT_URL) {
      const mockWishes = getFromLocalStorage();
      displayWishes(mockWishes);
      return;
    }

    try {
      const response = await fetch(CONFIG.GOOGLE_SCRIPT_URL);
      const wishes = await response.json();
      displayWishes(wishes);
    } catch (err) {
      console.error(err);
      wishesContainer.innerHTML = '<div class="text-center" style="padding:20px; color:#d9534f;"><i class="fa-solid fa-circle-xmark"></i> Gagal memuat ucapan. Silakan segarkan halaman.</div>';
    }
  }

  function displayWishes(wishesList) {
    if (!wishesList || wishesList.length === 0) {
      wishesContainer.innerHTML = '<p class="text-center" style="color:#777; padding: 20px;">Belum ada ucapan. Jadilah yang pertama!</p>';
      return;
    }

    // Sort wishes: newest first
    const sortedWishes = [...wishesList].reverse();

    wishesContainer.innerHTML = sortedWishes.map(wish => {
      const badgeClass = wish.kehadiran === 'Hadir' ? 'badge-hadir' : 'badge-tidak-hadir';
      const dateText = wish.timestamp ? formatDate(wish.timestamp) : '';
      
      return `
        <div class="wish-item">
          <div class="wish-header">
            <span class="wish-name">${escapeHTML(wish.nama)}</span>
            <span class="wish-badge ${badgeClass}">${wish.kehadiran}</span>
          </div>
          <p class="wish-text">${escapeHTML(wish.ucapan)}</p>
          ${dateText ? `<div class="wish-date">${dateText}</div>` : ''}
        </div>
      `;
    }).join('');
  }

  // Helper formatting & escaping functions
  function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
  }

  function formatDate(isoString) {
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }) + ' WIB';
    } catch (e) {
      return '';
    }
  }

  // Fallback Mock LocalStorage operations
  function saveToLocalStorage(data) {
    const list = getFromLocalStorage();
    data.timestamp = new Date().toISOString();
    list.push(data);
    localStorage.setItem('rsvp_mock_db', JSON.stringify(list));
  }

  function getFromLocalStorage() {
    const data = localStorage.getItem('rsvp_mock_db');
    return data ? JSON.parse(data) : [];
  }

  // Initial loading
  loadWishes();
});
