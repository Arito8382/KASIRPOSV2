<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class ArchiveTransactions extends ResourceController
{
    protected $format = 'json';

    public function index()
    {
        $db = Database::connect();
        
        $search = $this->request->getGet('search');
        $startDate = $this->request->getGet('start_date');
        $endDate = $this->request->getGet('end_date');

        $builder = $db->table('transactions t')
                      ->select('t.*, u.name as cashier_name, c.name as customer_name')
                      ->join('users u', 'u.id = t.user_id', 'left')
                      ->join('customers c', 'c.id = t.customer_id', 'left')
                      ->orderBy('t.id', 'DESC')
                      ->limit(200); // Batasi 200 data terbaru biar browser nggak ngelag

        // Filter Pencarian
        if (!empty($search)) {
            $builder->groupStart()
                    ->like('t.receipt_no', $search)
                    ->orLike('u.name', $search)
                    ->orLike('c.name', $search)
                    ->groupEnd();
        }

        // Filter Tanggal
        if (!empty($startDate) && !empty($endDate)) {
            $builder->where('DATE(t.created_at) >=', $startDate);
            $builder->where('DATE(t.created_at) <=', $endDate);
        }

        $transactions = $builder->get()->getResult();

        // Tarik isi keranjang (detail barang) untuk setiap transaksi
        $tableExists = $db->query("SHOW TABLES LIKE 'transaction_details'")->getRow();
        
        foreach ($transactions as &$trx) {
            if ($tableExists) {
                $trx->cart = $db->table('transaction_details')
                                ->where('transaction_id', $trx->id)
                                ->get()->getResult();
            } else {
                $trx->cart = [];
            }
        }

        return $this->respond([
            'status'  => 200,
            'message' => 'Arsip Transaksi Berhasil Diambil',
            'data'    => $transactions
        ]);
    }
}
