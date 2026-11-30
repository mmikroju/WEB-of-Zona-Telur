// =========================================================
// Zona Telur - script.js
// Materi yang dipakai: variabel (const/let), array, fungsi,
// DOM, event (addEventListener), if/else, loop, template string,
// fetch (mengirim pesanan ke server PHP)
// =========================================================

// Keranjang disimpan dalam array. Setiap barang berbentuk:
// { id, nama, harga, satuan, gambar, jumlah }
let keranjang = [];

// ---------- Mengambil elemen dari HTML ----------
const tombolMenu = document.getElementById("tombolMenu");
const navigasi = document.getElementById("navigasi");
const tombolKeranjang = document.getElementById("tombolKeranjang");
const tutupKeranjang = document.getElementById("tutupKeranjang");
const panelKeranjang = document.getElementById("keranjang");
const layarGelap = document.getElementById("gelap");
const jumlahKeranjang = document.getElementById("jumlahKeranjang");
const daftarBarang = document.getElementById("daftarBarang");
const totalHarga = document.getElementById("totalHarga");
const formPesan = document.getElementById("formPesan");
const barisAlamat = document.getElementById("barisAlamat");
const pesanError = document.getElementById("pesanError");
const toast = document.getElementById("toast");

// ---------- Fungsi bantu ----------

// Mengubah angka 12000 menjadi "Rp12.000"
function formatRupiah(angka) {
  return "Rp" + angka.toLocaleString("id-ID");
}

// Menampilkan notifikasi kecil selama 2 detik
function tampilkanToast(teks) {
  toast.textContent = teks;
  toast.classList.add("tampil");
  setTimeout(function () {
    toast.classList.remove("tampil");
  }, 2000);
}

// ---------- 1. Tahun otomatis di footer ----------
document.getElementById("tahun").textContent = new Date().getFullYear();

// ---------- 2. Menu hamburger (untuk HP) ----------
tombolMenu.addEventListener("click", function () {
  navigasi.classList.toggle("buka");
});

// Tutup menu setelah salah satu link diklik
const linkNavigasi = navigasi.querySelectorAll("a");
linkNavigasi.forEach(function (link) {
  link.addEventListener("click", function () {
    navigasi.classList.remove("buka");
  });
});

// ---------- 3. Buka dan tutup keranjang ----------
function bukaKeranjang() {
  panelKeranjang.classList.add("buka");
  panelKeranjang.setAttribute("aria-hidden", "false");
  layarGelap.hidden = false;
}

function tutupPanel() {
  panelKeranjang.classList.remove("buka");
  panelKeranjang.setAttribute("aria-hidden", "true");
  layarGelap.hidden = true;
}

tombolKeranjang.addEventListener("click", bukaKeranjang);
tutupKeranjang.addEventListener("click", tutupPanel);
layarGelap.addEventListener("click", tutupPanel);

// Tombol Escape juga menutup keranjang
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    tutupPanel();
  }
});

// ---------- 4. Kartu menu: tombol - + dan + KERANJANG ----------
const semuaKartu = document.querySelectorAll(".kartu-menu");

semuaKartu.forEach(function (kartu) {
  const angka = kartu.querySelector(".angka");
  const tombolKurang = kartu.querySelector(".kurang");
  const tombolTambah = kartu.querySelector(".tambah");
  const tombolMasuk = kartu.querySelector(".masuk-keranjang");

  tombolKurang.addEventListener("click", function () {
    let jumlah = Number(angka.textContent);
    if (jumlah > 1) {
      angka.textContent = jumlah - 1;
    }
  });

  tombolTambah.addEventListener("click", function () {
    let jumlah = Number(angka.textContent);
    // Batas: 99 per pesanan dan tidak melebihi stok yang belum masuk keranjang
    if (jumlah < 99 && jumlah < stokTersedia(kartu.dataset.id)) {
      angka.textContent = jumlah + 1;
    } else if (jumlah >= stokTersedia(kartu.dataset.id)) {
      tampilkanToast("Stok " + kartu.dataset.nama + " hanya " + kartu.dataset.stok + " " + kartu.dataset.satuan);
    }
  });

  tombolMasuk.addEventListener("click", function () {
    // Data produk dibaca dari atribut data-* di HTML
    const produk = {
      id: kartu.dataset.id,
      nama: kartu.dataset.nama,
      harga: Number(kartu.dataset.harga),
      satuan: kartu.dataset.satuan,
      gambar: kartu.dataset.gambar,
      stok: Number(kartu.dataset.stok),
    };
    const jumlah = Number(angka.textContent);

    // Stok habis atau jumlah melebihi sisa stok: tolak
    if (produk.stok <= 0) {
      tampilkanToast(produk.nama + " sedang habis");
      return;
    }
    if (jumlah > stokTersedia(produk.id)) {
      tampilkanToast("Stok " + produk.nama + " tinggal " + produk.stok + " " + produk.satuan + ", sebagian sudah di keranjang");
      return;
    }

    masukKeranjang(produk, jumlah);
    angka.textContent = 1; // kembalikan ke 1
    tampilkanToast(produk.nama + " ditambahkan ke keranjang");
  });

  segarkanKartu(kartu);
});

// ---------- Stok ----------
// Stok disimpan di data-stok pada kartu (dari database saat halaman dimuat).
// Server tetap memeriksa ulang saat pesanan dikirim.
function cariKartu(id) {
  for (let i = 0; i < semuaKartu.length; i++) {
    if (semuaKartu[i].dataset.id === id) return semuaKartu[i];
  }
  return null;
}

function jumlahDiKeranjang(id) {
  for (let i = 0; i < keranjang.length; i++) {
    if (keranjang[i].id === id) return keranjang[i].jumlah;
  }
  return 0;
}

// Sisa yang masih boleh ditambahkan ke keranjang
function stokTersedia(id) {
  const kartu = cariKartu(id);
  if (!kartu) return 0;
  return Math.max(0, Number(kartu.dataset.stok) - jumlahDiKeranjang(id));
}

// Perbarui tampilan kartu: sisa stok, lencana Habis, tombol nonaktif
function segarkanKartu(kartu) {
  const stok = Number(kartu.dataset.stok);
  const habis = stok <= 0;
  const info = kartu.querySelector(".stok-info");
  const angka = kartu.querySelector(".angka");
  const foto = kartu.querySelector(".menu-foto");
  let lencanaHabis = foto.querySelector(".lencana-habis");

  info.className = "stok-info" + (habis ? " habis" : stok <= 10 ? " tipis" : "");
  info.textContent = habis ? "Stok habis" : "Sisa stok: " + stok + " " + kartu.dataset.satuan;

  kartu.classList.toggle("habis", habis);
  kartu.querySelector(".kurang").disabled = habis;
  kartu.querySelector(".tambah").disabled = habis;

  const tombol = kartu.querySelector(".masuk-keranjang");
  tombol.disabled = habis;
  tombol.textContent = habis ? "STOK HABIS" : "+ KERANJANG";

  if (habis) {
    angka.textContent = 1;
    if (!lencanaHabis) {
      lencanaHabis = document.createElement("span");
      lencanaHabis.className = "lencana lencana-habis";
      lencanaHabis.textContent = "Habis";
      foto.appendChild(lencanaHabis);
      const lencanaLama = foto.querySelector(".lencana:not(.lencana-habis)");
      if (lencanaLama) lencanaLama.hidden = true;
    }
  } else if (lencanaHabis) {
    lencanaHabis.remove();
    const lencanaLama = foto.querySelector(".lencana");
    if (lencanaLama) lencanaLama.hidden = false;
  }
}

// ---------- 5. Mengelola isi keranjang ----------
function masukKeranjang(produk, jumlah) {
  // Cek apakah produk sudah ada di keranjang
  let sudahAda = null;
  for (let i = 0; i < keranjang.length; i++) {
    if (keranjang[i].id === produk.id) {
      sudahAda = keranjang[i];
    }
  }

  if (sudahAda) {
    sudahAda.jumlah = sudahAda.jumlah + jumlah; // tambah jumlahnya
  } else {
    produk.jumlah = jumlah;
    keranjang.push(produk); // barang baru
  }

  tampilkanKeranjang();
}

function ubahJumlah(id, perubahan) {
  // Menambah di keranjang tidak boleh melebihi stok
  if (perubahan > 0 && stokTersedia(id) < perubahan) {
    tampilkanToast("Stok tidak mencukupi");
    return;
  }
  for (let i = 0; i < keranjang.length; i++) {
    if (keranjang[i].id === id) {
      keranjang[i].jumlah = keranjang[i].jumlah + perubahan;

      // Jika jumlah jadi 0, hapus barang dari array
      if (keranjang[i].jumlah <= 0) {
        keranjang.splice(i, 1);
      }
      break;
    }
  }
  tampilkanKeranjang();
}

function hitungTotal() {
  let total = 0;
  for (let i = 0; i < keranjang.length; i++) {
    total = total + keranjang[i].harga * keranjang[i].jumlah;
  }
  return total;
}

// Menggambar ulang isi keranjang di layar
function tampilkanKeranjang() {
  if (keranjang.length === 0) {
    daftarBarang.innerHTML = '<p class="kosong">Keranjang masih kosong.<br>Pilih menu dulu, ya.</p>';
  } else {
    let html = "";
    for (let i = 0; i < keranjang.length; i++) {
      const b = keranjang[i];
      html += `
        <div class="barang">
          <img src="${b.gambar}" alt="">
          <div>
            <b>${b.nama}</b>
            <small>${formatRupiah(b.harga)} / ${b.satuan}</small>
          </div>
          <div class="qty">
            <button type="button" data-id="${b.id}" data-ubah="-1" aria-label="Kurangi">−</button>
            <span>${b.jumlah}</span>
            <button type="button" data-id="${b.id}" data-ubah="1" aria-label="Tambah">+</button>
          </div>
        </div>`;
    }
    daftarBarang.innerHTML = html;
  }

  // Perbarui total dan angka di tombol keranjang
  totalHarga.textContent = formatRupiah(hitungTotal());

  let jumlahSemua = 0;
  for (let i = 0; i < keranjang.length; i++) {
    jumlahSemua = jumlahSemua + keranjang[i].jumlah;
  }
  jumlahKeranjang.textContent = jumlahSemua;
}

// Tombol - dan + di dalam keranjang (dibuat ulang oleh JS,
// jadi klik dibaca dari elemen induknya)
daftarBarang.addEventListener("click", function (e) {
  const tombol = e.target.closest("button");
  if (tombol && tombol.dataset.id) {
    ubahJumlah(tombol.dataset.id, Number(tombol.dataset.ubah));
  }
});

// ---------- 6. Form: tampilkan alamat jika dipilih "Diantar" ----------
const pilihanAmbil = document.querySelectorAll('input[name="ambil"]');
pilihanAmbil.forEach(function (radio) {
  radio.addEventListener("change", function () {
    barisAlamat.hidden = radio.value !== "Diantar";
  });
});

// ---------- 7. Kirim pesanan ke server ----------

formPesan.addEventListener("submit", async function (e) {
  e.preventDefault(); // cegah halaman reload

  const nama = document.getElementById("nama");
  const telepon = document.getElementById("telepon");
  const alamat = document.getElementById("alamat");
  const catatan = document.getElementById("catatan");
  const ambil = document.querySelector('input[name="ambil"]:checked').value;
  const bayar = document.querySelector('input[name="bayar"]:checked').value;

  // Hapus tanda merah dari percobaan sebelumnya
  nama.classList.remove("salah");
  telepon.classList.remove("salah");
  alamat.classList.remove("salah");
  pesanError.textContent = "";

  // --- Validasi ---
  if (keranjang.length === 0) {
    pesanError.textContent = "Keranjang masih kosong. Pilih menu dulu.";
    return;
  }
  if (nama.value.trim().length < 3) {
    nama.classList.add("salah");
    pesanError.textContent = "Nama minimal 3 huruf.";
    nama.focus();
    return;
  }
  // Nomor WA Indonesia: diawali 08 atau 62, panjang 10-15 digit
  const polaTelepon = /^(08|62)[0-9]{8,13}$/;
  if (!polaTelepon.test(telepon.value.trim().replace(/[\s-]/g, ""))) {
    telepon.classList.add("salah");
    pesanError.textContent = "Nomor WhatsApp tidak valid. Contoh: 08123456789";
    telepon.focus();
    return;
  }
  if (ambil === "Diantar" && alamat.value.trim().length < 5) {
    alamat.classList.add("salah");
    pesanError.textContent = "Alamat pengantaran wajib diisi.";
    alamat.focus();
    return;
  }

  // --- Kirim ke server (harga dihitung ulang oleh server dari database) ---
  const tombolKirim = formPesan.querySelector('button[type="submit"]');
  tombolKirim.disabled = true;
  tombolKirim.textContent = "MENGIRIM...";

  try {
    const hasil = await api("api/pesan.php", {
      nama: nama.value.trim(),
      telepon: telepon.value.trim(),
      ambil: ambil,
      alamat: ambil === "Diantar" ? alamat.value.trim() : "",
      bayar: bayar,
      catatan: catatan.value.trim(),
      items: keranjang.map(function (b) {
        return { id: b.id, jumlah: b.jumlah };
      }),
    });

    tampilkanSukses(hasil);
    // Stok di server sudah berkurang: samakan tampilan kartu
    keranjang.forEach(function (b) {
      const kartu = cariKartu(b.id);
      if (kartu) {
        kartu.dataset.stok = Math.max(0, Number(kartu.dataset.stok) - b.jumlah);
        segarkanKartu(kartu);
      }
    });
    keranjang = [];
    tampilkanKeranjang();
    formPesan.reset();
    barisAlamat.hidden = true;
    isiDataMember(); // member: isi lagi nama & nomor untuk pesanan berikutnya
  } catch (err) {
    pesanError.textContent = err.message;
    if (err.status === 409) pesanError.textContent += " (Muat ulang halaman untuk melihat stok terbaru.)";
  } finally {
    tombolKirim.disabled = false;
    tombolKirim.textContent = "KIRIM PESANAN";
  }
});

// ---------- 8. Tampilan "Pesanan terkirim" ----------
const pesananSukses = document.getElementById("pesananSukses");

function tampilkanSukses(hasil) {
  document.getElementById("suksesKode").textContent = hasil.kode;
  document.getElementById("suksesTotal").textContent = formatRupiah(hasil.total);
  document.getElementById("suksesInfo").textContent = hasil.member
    ? "Admin akan menghubungi lewat WhatsApp. Pantau statusnya dan kumpulkan poin di Dashboard."
    : "Admin akan menghubungi lewat WhatsApp untuk konfirmasi. Simpan kode pesanan ini.";
  daftarBarang.hidden = true;
  formPesan.hidden = true;
  pesananSukses.hidden = false;
}

function kembaliKeFormPesan() {
  pesananSukses.hidden = true;
  daftarBarang.hidden = false;
  formPesan.hidden = false;
}

document.getElementById("pesanLagi").addEventListener("click", function () {
  kembaliKeFormPesan();
  tutupPanel();
  document.getElementById("menu").scrollIntoView();
});

// Isi nama & nomor WhatsApp otomatis untuk member yang sedang login
function isiDataMember() {
  const user = window.ZT_USER;
  if (!user || user.peran !== "member") return;
  const nama = document.getElementById("nama");
  const telepon = document.getElementById("telepon");
  if (nama.value === "") nama.value = user.nama;
  if (telepon.value === "") telepon.value = user.telepon;
}

// Buka keranjang lagi -> pastikan yang tampil formulir (bukan layar sukses)
tombolKeranjang.addEventListener("click", function () {
  if (!pesananSukses.hidden && keranjang.length > 0) kembaliKeFormPesan();
});

// Tampilan awal keranjang
tampilkanKeranjang();
isiDataMember();
