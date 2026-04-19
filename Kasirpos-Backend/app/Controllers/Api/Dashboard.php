<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class Dashboard extends ResourceController
{
    public function index()
    {
        $db = Database::connect();
        $today = date('Y-m-d');

        // 1. Hitung Omzet & Total Transaksi Hari Ini
        $omzetQuery = $db->query("SELECT SUM(grand_total) as omzet, COUNT(id) as total_trx FROM transactions WHERE DATE(created_at) = '$today'")->getRow();
        $omzet = $omzetQuery->omzet ?? 0;
        $totalTrx = $omzetQuery->total_trx ?? 0;

        // 2. Hitung Profit Hari Ini (Harga Jual - Harga Modal x Qty)
        $profitQuery = $db->query("
            SELECT SUM((td.price - p.price_buy) * td.qty) as profit
            FROM transaction_details td
            JOIN transactions t ON td.transaction_id = t.id
            JOIN products p ON td.product_id = p.id
            WHERE DATE(t.created_at) = '$today'
        ")->getRow();
        $profit = $profitQuery->profit ?? 0;

        // 3. Ambil Data Stok Kritis (Stok <= 10)
        $stokKritis = $db->table('products')
                         ->select('id, product_name, stock, category_id')
                         ->where('stock <=', 10)
                         ->orderBy('stock', 'ASC')
                         ->limit(6)
                         ->get()->getResult();

        // 4. Bangun Data Grafik 7 Hari Terakhir
        $grafik = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = date('Y-m-d', strtotime("-$i days"));
            $label = date('d M', strtotime($date)); // Contoh: 20 Feb

            $dailyQuery = $db->query("SELECT SUM(grand_total) as daily_omzet FROM transactions WHERE DATE(created_at) = '$date'")->getRow();

            $grafik[] = [
                'name'  => $label,
                'omzet' => (float)($dailyQuery->daily_omzet ?? 0)
            ];
        }

        return $this->respond([
            'status' => 200,
            'data'   => [
                'omzet_hari_ini'  => (float)$omzet,
                'profit_hari_ini' => (float)$profit,
                'total_transaksi' => (int)$totalTrx,
                'stok_kritis'     => $stokKritis,
                'grafik'          => $grafik
            ]
        ]);
    }
}

