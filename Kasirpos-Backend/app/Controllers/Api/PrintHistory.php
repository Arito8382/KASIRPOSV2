<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class PrintHistory extends ResourceController
{
    protected $format = 'json';

    public function index()
    {
        $db = Database::connect();
        $search = $this->request->getGet('search');

        // Tarik 50 transaksi terbaru biar enteng
        $builder = $db->table('transactions t')
                      ->select('t.*, u.name as cashier_name')
                      ->join('users u', 'u.id = t.user_id', 'left')
                      ->orderBy('t.id', 'DESC')
                      ->limit(50);

        if (!empty($search)) {
            $builder->like('t.receipt_no', $search);
        }

        $transactions = $builder->get()->getResult();

        // Cek apakah tabel transaction_details ada (untuk narik daftar barangnya)
        $tableExists = $db->query("SHOW TABLES LIKE 'transaction_details'")->getRow();

        foreach ($transactions as &$trx) {
            if ($tableExists) {
                // Ambil daftar barang yang dibeli di nota ini
                $trx->cart = $db->table('transaction_details')
                                ->where('transaction_id', $trx->id)
                                ->get()->getResult();
            } else {
                $trx->cart = []; // Kosongkan jika tabel detail tidak ada
            }
        }

        return $this->respond([
            'status'  => 200,
            'message' => 'Riwayat Cetak Berhasil Diambil',
            'data'    => $transactions
        ]);
    }
}
