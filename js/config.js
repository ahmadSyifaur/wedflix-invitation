// Konfigurasi Aplikasi Undangan Digital
const CONFIG = {
  // Masukkan URL Web App Google Apps Script Anda setelah dideploy di sini
  // Contoh: "https://script.google.com/macros/s/AKfycb...xxxxx/exec"
  GOOGLE_SCRIPT_URL: "",

  // PIN untuk mengakses Dashboard Admin (dashboard.html)
  // Ubah sesuai keinginan Anda.
  DASHBOARD_PIN: "123456",

  // Detail Mempelai & Acara (Opsional untuk mempermudah kustomisasi konten)
  WEDDING_DATE: "2026-10-18T10:00:00", // Format: YYYY-MM-DDTHH:mm:ss
};

/* =========================================================================
   PANDUAN SETUP GOOGLE APPS SCRIPT:
   =========================================================================
   1. Buka Google Sheets baru, beri nama (misal: "Database Undangan Digital").
   2. Pada baris pertama (Header), buat kolom berikut:
      A1: Timestamp  |  B1: Nama  |  C1: Kehadiran  |  D1: Jumlah Tamu  |  E1: Ucapan
   3. Pilih menu "Extensions" (Ekstensi) -> "Apps Script".
   4. Hapus semua kode bawaan, lalu salin dan tempel kode Google Apps Script berikut:

      ```javascript
      function doGet(e) {
        var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
        var data = sheet.getDataRange().getValues();
        var rows = [];
        
        // Lewati baris pertama (header)
        for (var i = 1; i < data.length; i++) {
          rows.push({
            timestamp: data[i][0],
            nama: data[i][1],
            kehadiran: data[i][2],
            jumlahTamu: data[i][3],
            ucapan: data[i][4]
          });
        }
        
        return ContentService.createTextOutput(JSON.stringify(rows))
          .setMimeType(ContentService.MimeType.JSON)
          .setHeader("Access-Control-Allow-Origin", "*");
      }

      function doPost(e) {
        var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
        
        try {
          var params = JSON.parse(e.postData.contents);
          var timestamp = new Date();
          var nama = params.nama;
          var kehadiran = params.kehadiran;
          var jumlahTamu = params.jumlahTamu || 1;
          var ucapan = params.ucapan;
          
          sheet.appendRow([timestamp, nama, kehadiran, jumlahTamu, ucapan]);
          
          return ContentService.createTextOutput(JSON.stringify({ status: "success", message: "RSVP berhasil disimpan!" }))
            .setMimeType(ContentService.MimeType.JSON)
            .setHeader("Access-Control-Allow-Origin", "*");
            
        } catch (error) {
          return ContentService.createTextOutput(JSON.stringify({ status: "error", message: error.toString() }))
            .setMimeType(ContentService.MimeType.JSON)
            .setHeader("Access-Control-Allow-Origin", "*");
        }
      }
      ```

   5. Klik tombol "Save" (simpan).
   6. Klik tombol "Deploy" -> "New deployment".
   7. Pilih jenis deployment: "Web app" (ikon gir/roda gigi jika belum muncul).
   8. Konfigurasi:
      - Description: RSVP API
      - Execute as: "Me" (Email Google Anda)
      - Who has access: "Anyone" (Siapa saja - agar tamu bisa mengisi RSVP)
   9. Klik "Deploy". Google akan meminta izin akses (Authorize access), setujui saja.
   10. Salin "Web app URL" yang muncul, lalu tempel pada variabel GOOGLE_SCRIPT_URL di atas.
   ========================================================================= */
// Register CONFIG globally so it works without ES Modules (allowing double-click file:// execution)
window.CONFIG = CONFIG;

