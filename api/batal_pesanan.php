<?php
// POST: member membatalkan pesanannya sendiri.
//  - Hanya pesanan milik member yang sedang login.
//  - Hanya pesanan berstatus "Baru" (belum diproses admin) yang bisa dibatalkan.
//  - Stok produk dikembalikan.
require_once __DIR__ . '/../includes/bootstrap.php';
$u = api_mulai('POST', 'member');

$d = masukan();
$kode = strtoupper(teks($d, 'kode', 20));

$pdo = db();
$pdo->beginTransaction();
try {
    $st = $pdo->prepare('SELECT id, status FROM pesanan WHERE kode = ? AND user_id = ? FOR UPDATE');
    $st->execute([$kode, $u['id']]);
    $p = $st->fetch();

    if (!$p) {
        $pdo->rollBack();
        galat('Pesanan tidak ditemukan.', 404);
    }
    if ($p['status'] === 'Dibatalkan') {
        $pdo->rollBack();
        galat('Pesanan ini sudah dibatalkan.', 409);
    }
    if ($p['status'] !== 'Baru') {
        $pdo->rollBack();
        galat('Pesanan sudah diproses sehingga tidak bisa dibatalkan. Hubungi kami lewat WhatsApp.', 409);
    }

    // Kembalikan stok
    $st = $pdo->prepare('SELECT produk_id, jumlah FROM pesanan_item WHERE pesanan_id = ? AND produk_id IS NOT NULL ORDER BY produk_id');
    $st->execute([$p['id']]);
    $ubah = $pdo->prepare('UPDATE produk SET stok = stok + ? WHERE id = ?');
    foreach ($st->fetchAll() as $i) {
        $ubah->execute([$i['jumlah'], $i['produk_id']]);
    }

    $pdo->prepare("UPDATE pesanan SET status = 'Dibatalkan' WHERE id = ?")->execute([$p['id']]);
    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('Gagal membatalkan pesanan: ' . $e->getMessage());
    galat('Pesanan gagal dibatalkan. Silakan coba lagi.', 500);
}

json_keluar(['ok' => true, 'kode' => $kode]);
