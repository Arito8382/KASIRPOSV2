<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class Transactions extends ResourceController
{
    protected $format = 'json';

    // 1. Ambil Riwayat Transaksi (Untuk Halaman Transaksi/Nota)
    public function index()
    {
        $db = Database::connect();
        
        // Join dengan nama kasir dan pelanggan
        $transactions = $db->table('transactions t')
                           ->select('t.*, u.name as cashier_name, c.name as customer_name')
                           ->join('users u', 'u.id = t.user_id', 'left')
                           ->join('customers c', 'c.id = t.customer_id', 'left')
                           ->orderBy('t.id', 'DESC')
                           ->get()->getResult();

        return $this->respond([
            'status'  => 200,
            'message' => 'Data Riwayat Transaksi Berhasil Diambil',
            'data'    => $transactions
        ]);
    }

    // 2. PROSES CHECKOUT (Kasir Bayar)
    public function create()
    {
        $json = $this->request->getJSON(true);
        $db = Database::connect();

        // Validasi dasar
        if (empty($json['user_id']) || empty($json['cart']) || count($json['cart']) === 0) {
            return $this->fail('Data tidak lengkap atau keranjang kosong!', 400);
        }

        $user = $db->table('users')
            ->where('id', $json['user_id'])
            ->get()
            ->getRowArray();

        if (!$user) {
            return $this->failNotFound('User tidak ditemukan.');
        }

        if (($user['role'] ?? 'kasir') !== 'admin') {
            $openSession = $db->table('daily_cash')
                ->where('user_id', $json['user_id'])
                ->where('status', 'open')
                ->countAllResults();

            if ($openSession === 0) {
                return $this->fail('Shift kasir belum dibuka. Silakan input modal di Kas Harian terlebih dahulu.', 403);
            }
        }

        if ($json['payment_amount'] < $json['grand_total']) {
            return $this->fail('Uang pembayaran kurang!', 400);
        }

        // Generate Nomor Nota Otomatis (Contoh: INV-20260220-001)
        $datePrefix = date('Ymd');
        $lastTx = $db->table('transactions')->like('receipt_no', 'INV-' . $datePrefix)->orderBy('id', 'DESC')->get()->getRow();
        $urut = $lastTx ? intval(substr($lastTx->receipt_no, -3)) + 1 : 1;
        $receiptNo = 'INV-' . $datePrefix . '-' . str_pad($urut, 3, '0', STR_PAD_LEFT);

        // Mulai Database Transaction (Biar kalau error di tengah jalan, di-cancel semua)
        $db->transStart();

        // 1. Simpan Data Induk Transaksi
        $txData = [
            'receipt_no'     => $receiptNo,
            'user_id'        => $json['user_id'],
            'customer_id'    => $json['customer_id'] ?? null,
            'subtotal'       => $json['subtotal'],
            'discount'       => $json['discount'] ?? 0,
            'grand_total'    => $json['grand_total'],
            'payment_method' => $json['payment_method'] ?? 'Cash',
            'payment_amount' => $json['payment_amount'],
            'change_amount'  => $json['change_amount'],
            'created_at'     => date('Y-m-d H:i:s')
        ];
        $db->table('transactions')->insert($txData);
        $transactionId = $db->insertID();

        // 2. Simpan Detail Keranjang & Potong Stok Produk
        foreach ($json['cart'] as $item) {
            // Cek stok dulu
            $product = $db->table('products')->where('id', $item['id'])->get()->getRow();
            if (!$product || $product->stock < $item['qty']) {
                $db->transRollback();
                return $this->fail('Stok produk ' . $item['product_name'] . ' tidak cukup!', 400);
            }

            // Simpan rincian nota
            $detailData = [
                'transaction_id' => $transactionId,
                'product_id'     => $item['id'],
                'product_name'   => $item['product_name'],
                'price'          => $item['price'],
                'qty'            => $item['qty'],
                'subtotal'       => $item['price'] * $item['qty']
            ];
            $db->table('transaction_details')->insert($detailData);

            // Potong stok produk di master data
            $newStock = $product->stock - $item['qty'];
            $db->table('products')->where('id', $item['id'])->update(['stock' => $newStock]);
        }

        // ==========================================
        // 3. SKRIP CCTV LOG AKTIVITAS (ISOLASI AMAN)
        // ==========================================
        try {
            if ($db->tableExists('activity_logs')) {
                $ipAddress = $this->request->getIPAddress();
                $db->table('activity_logs')->insert([
                    'user_id'     => $json['user_id'],
                    'action'      => 'Transaksi Baru',
                    'description' => 'Menerima pembayaran Nota ' . $receiptNo . ' menggunakan ' . ($json['payment_method'] ?? 'Cash') . ' sebesar Rp' . number_format($json['grand_total'], 0, ',', '.'),
                    'ip_address'  => $ipAddress,
                    'created_at'  => date('Y-m-d H:i:s')
                ]);
            }
        } catch (\Exception $e) {
            // Sengaja dibiarkan kosong agar kalau CCTV error, transaksi kasir tetap sukses 100%
        }

        // Selesaikan transaksi database
        $db->transComplete();

        if ($db->transStatus() === false) {
            return $this->failServerError('Terjadi kesalahan sistem saat memproses transaksi.');
        }

        return $this->respondCreated([
            'status'  => 201,
            'message' => 'Transaksi berhasil! Kembalian: Rp ' . number_format($json['change_amount'], 0, ',', '.'),
            'receipt' => $receiptNo
        ]);
    }
}
