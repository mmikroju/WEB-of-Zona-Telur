<?php
// POST: ubah status pesanan
// Stok ikut disesuaikan: pesanan Dibatalkan mengembalikan stok,
// membuka kembali pesanan yang dibatalkan mengurangi stok lagi.
require_once __DIR__ . '/../../includes/bootstrap.php';
api_mulai('POST', 'admin');
$d = masukan();
$id = (int) ($d['id'] ?? 0);
$status = teks($d, 'status', 20);

if (!in_array($status, ['Baru', 'Diproses', 'Selesai', 'Dibatalkan'], true)) galat('Status tidak valid.');

$pdo = db();
$pdo->beginTransaction();
try {
    $st = $pdo->prepare('SELECT status FROM pesanan WHERE id = ? FOR UPDATE');
    $st->execute([$id]);
    $lama = $st->fetchColumn();
    if ($lama === false) {
        $pdo->rollBack();
        galat('Pesanan tidak ditemukan.', 404);
    }

    $batal = $status === 'Dibatalkan';
    $dulunyaBatal = $lama === 'Dibatalkan';

    if ($batal !== $dulunyaBatal) {
        $st = $pdo->prepare('SELECT produk_id, nama, jumlah FROM pesanan_item WHERE pesanan_id = ? AND produk_id IS NOT NULL ORDER BY produk_id');
        $st->execute([$id]);
        $items = $st->fetchAll();

        if ($batal) {
            $ubah = $pdo->prepare('UPDATE produk SET stok = stok + ? WHERE id = ?');
            foreach ($items as $i) $ubah->execute([$i['jumlah'], $i['produk_id']]);
        } else {
            $ubah = $pdo->prepare('UPDATE produk SET stok = stok - ? WHERE id = ? AND stok >= ?');
            foreach ($items as $i) {
                $ubah->execute([$i['jumlah'], $i['produk_id'], $i['jumlah']]);
                if ($ubah->rowCount() === 0) {
                    $pdo->rollBack();
                    galat('Stok ' . $i['nama'] . ' tidak cukup untuk membuka kembali pesanan ini. Isi stok dulu.', 409);
                }
            }
        }
    }

    $pdo->prepare('UPDATE pesanan SET status = ? WHERE id = ?')->execute([$status, $id]);
    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('Gagal mengubah status pesanan: ' . $e->getMessage());
    galat('Gagal mengubah status.', 500);
}
json_keluar(['ok' => true]);
