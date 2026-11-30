<?php
// POST: admin mengisi stok produk
//   mode "tambah" : stok bertambah sebanyak jumlah (isi ulang)
//   mode "atur"   : stok diganti menjadi jumlah (koreksi hasil hitung fisik)
require_once __DIR__ . '/../../includes/bootstrap.php';
api_mulai('POST', 'admin');
$d = masukan();
$id = (int) ($d['id'] ?? 0);
$mode = teks($d, 'mode', 10);
$jumlah = $d['jumlah'] ?? null;

if (!in_array($mode, ['tambah', 'atur'], true)) galat('Mode tidak valid.');
if (!is_int($jumlah) || $jumlah < 0 || $jumlah > 100000) galat('Jumlah harus berupa angka bulat 0 sampai 100.000.');
if ($mode === 'tambah' && $jumlah < 1) galat('Jumlah tambahan minimal 1.');

$pdo = db();
if ($mode === 'tambah') {
    $pdo->prepare('UPDATE produk SET stok = stok + ? WHERE id = ?')->execute([$jumlah, $id]);
} else {
    $pdo->prepare('UPDATE produk SET stok = ? WHERE id = ?')->execute([$jumlah, $id]);
}

$st = $pdo->prepare('SELECT nama, stok FROM produk WHERE id = ?');
$st->execute([$id]);
$p = $st->fetch();
if (!$p) galat('Produk tidak ditemukan.', 404);

json_keluar(['ok' => true, 'nama' => $p['nama'], 'stok' => (int) $p['stok']]);
