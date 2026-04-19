<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class Stocks extends ResourceController
{
    protected $format = 'json';

    // 1. Ambil Riwayat Pergerakan Stok
    public function history()
    {
        $db = Database::connect();
        $movements = $db->table('stock_movements sm')
                        ->select('sm.*, p.product_name, u.name as user_name')
                        ->join('products p', 'p.id = sm.product_id')
                        ->join('users u', 'u.id = sm.user_id', 'left')
                        ->orderBy('sm.id', 'DESC')
                        ->limit(100) // Batasi 100 terbaru biar enteng
                        ->get()->getResult();

        return $this->respond([
            'status'  => 200,
            'message' => 'Riwayat Stok Berhasil Diambil',
            'data'    => $movements
        ]);
    }

    // 2. Proses Penyesuaian Stok (Tambah/Kurang)
    public function adjust()
    {
        $json = $this->request->getJSON(true);

        if (empty($json['product_id']) || empty($json['user_id']) || empty($json['type']) || empty($json['qty'])) {
            return $this->fail('Data tidak lengkap!', 400);
        }

        if ($json['qty'] <= 0) {
            return $this->fail('Jumlah (Qty) harus lebih dari 0!', 400);
        }

        $db = Database::connect();
        $product = $db->table('products')->where('id', $json['product_id'])->get()->getRow();

        if (!$product) {
            return $this->fail('Produk tidak ditemukan!', 404);
        }

        $newStock = $product->stock;

        // Hitung stok baru
        if ($json['type'] === 'in') {
            $newStock += $json['qty'];
        } else {
            if ($product->stock < $json['qty']) {
                return $this->fail('Gagal! Stok saat ini (' . $product->stock . ') tidak cukup untuk dikurangi.', 400);
            }
            $newStock -= $json['qty'];
        }

        // Mulai Transaksi Database (Biar aman kalau mati lampu di tengah jalan)
        $db->transStart();

        // 1. Simpan catatan riwayat
        $db->table('stock_movements')->insert([
            'product_id'  => $json['product_id'],
            'user_id'     => $json['user_id'],
            'type'        => $json['type'],
            'qty'         => $json['qty'],
            'description' => $json['description'] ?? '-',
            'created_at'  => date('Y-m-d H:i:s')
        ]);

        // 2. Update stok di tabel produk utama
        $db->table('products')->where('id', $json['product_id'])->update(['stock' => $newStock]);

        $db->transComplete();

        if ($db->transStatus() === false) {
            return $this->failServerError('Terjadi kesalahan sistem saat update stok.');
        }

        return $this->respondCreated([
            'status'  => 201,
            'message' => 'Stok produk berhasil diperbarui!',
            'new_stock' => $newStock
        ]);
    }
}
