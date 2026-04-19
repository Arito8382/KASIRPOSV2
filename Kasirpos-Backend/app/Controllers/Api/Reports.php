<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class Reports extends ResourceController
{
    protected $format = 'json';

    private function isCashMethod(?string $paymentMethod): bool
    {
        $normalized = strtolower(trim((string) $paymentMethod));
        return str_contains($normalized, 'cash') || str_contains($normalized, 'tunai');
    }

    public function index()
    {
        $db = Database::connect();
        
        // Tangkap parameter filter tanggal dari React
        $startDate = $this->request->getGet('start_date');
        $endDate   = $this->request->getGet('end_date');

        // Query ke tabel transactions (Tarik juga nama kasir & pelanggan)
        $builder = $db->table('transactions t')
                      ->select('t.*, u.name as cashier_name, c.name as customer_name')
                      ->join('users u', 'u.id = t.user_id', 'left')
                      ->join('customers c', 'c.id = t.customer_id', 'left')
                      ->orderBy('t.id', 'DESC'); // Yang terbaru di atas

        // Kalau ada filter tanggal, aplikasikan ke Query
        if (!empty($startDate) && !empty($endDate)) {
            $builder->where('DATE(t.created_at) >=', $startDate);
            $builder->where('DATE(t.created_at) <=', $endDate);
        }

        $transactions = $builder->get()->getResult();

        // Hitung Summary yang konsisten dengan kas bulanan/harian
        $totalRevenue = 0;
        $totalDiscount = 0;
        $cashRevenue = 0;
        $nonCashRevenue = 0;
        $paymentBreakdown = [];
        
        foreach ($transactions as $trx) {
            $grandTotal = (float) $trx->grand_total;
            $discount = (float) $trx->discount;
            $paymentMethod = trim((string) ($trx->payment_method ?? 'Cash'));
            $paymentKey = $paymentMethod !== '' ? $paymentMethod : 'Cash';

            $trx->payment_group = $this->isCashMethod($paymentMethod) ? 'cash' : 'non_cash';

            $totalRevenue += $grandTotal;
            $totalDiscount += $discount;

            if ($trx->payment_group === 'cash') {
                $cashRevenue += $grandTotal;
            } else {
                $nonCashRevenue += $grandTotal;
            }

            if (!isset($paymentBreakdown[$paymentKey])) {
                $paymentBreakdown[$paymentKey] = [
                    'method' => $paymentKey,
                    'total' => 0,
                    'count' => 0,
                ];
            }

            $paymentBreakdown[$paymentKey]['total'] += $grandTotal;
            $paymentBreakdown[$paymentKey]['count']++;
        }

        usort($paymentBreakdown, static fn ($a, $b) => $b['total'] <=> $a['total']);

        return $this->respond([
            'status'  => 200,
            'message' => 'Laporan Penjualan Berhasil Diambil',
            'data'    => [
                'transactions' => $transactions,
                'summary'      => [
                    'total_revenue'      => $totalRevenue,
                    'cash_revenue'       => $cashRevenue,
                    'non_cash_revenue'   => $nonCashRevenue,
                    'total_transactions' => count($transactions),
                    'total_discount'     => $totalDiscount,
                ],
                'payment_breakdown' => $paymentBreakdown,
            ]
        ]);
    }
}
