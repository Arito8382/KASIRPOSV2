<?php

namespace App\Controllers\Api;

use App\Libraries\CashSyncService;
use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class DailyCash extends ResourceController
{
    protected $format = 'json';

    // 1. Cek Kas Hari Ini (Apakah Kasir sudah input modal awal?)
    public function current()
    {
        $userId = $this->request->getGet('user_id');
        if (!$userId) return $this->fail('User ID diperlukan', 400);

        $db = Database::connect();
        $cashSync = new CashSyncService($db);
        $cash = $db->table('daily_cash')
                   ->where('user_id', $userId)
                   ->where('status', 'open')
                   ->orderBy('id', 'DESC')
                   ->get()->getRow();

        if ($cash) {
            $summary = $cashSync->getSessionSummary($cash);

            return $this->respond([
                'status' => 200,
                'message' => 'Sesi kasir aktif ditemukan',
                'data' => array_merge((array) $cash, $summary)
            ]);
        }

        return $this->respond([
            'status' => 404,
            'message' => 'Belum ada sesi kasir yang terbuka'
        ]);
    }

    // 2. BUKA KASIR (Input Modal Awal Kembalian)
    public function openCash()
    {
        $json = $this->request->getJSON(true);
        if (!isset($json['user_id']) || !isset($json['starting_cash'])) {
            return $this->fail('User ID dan Modal Awal wajib diisi!', 400);
        }

        $db = Database::connect();

        // Pastikan kasir tidak membuka 2 sesi di hari yang sama sebelum ditutup
        $cekOpen = $db->table('daily_cash')
                      ->where('user_id', $json['user_id'])
                      ->where('status', 'open')
                      ->countAllResults();

        if ($cekOpen > 0) {
            return $this->fail('Gagal! Anda masih memiliki sesi kasir yang belum ditutup.', 400);
        }

        $data = [
            'user_id'       => $json['user_id'],
            'date'          => date('Y-m-d'),
            'starting_cash' => $json['starting_cash'],
            'status'        => 'open',
            'created_at'    => date('Y-m-d H:i:s'),
            'updated_at'    => date('Y-m-d H:i:s')
        ];

        $db->table('daily_cash')->insert($data);

        return $this->respondCreated([
            'status'  => 201,
            'message' => 'Kasir berhasil dibuka! Selamat bertugas.'
        ]);
    }

    // 3. TUTUP KASIR (Laporan Uang Fisik dan Hitung Selisih)
    public function closeCash()
    {
        $json = $this->request->getJSON(true);
        if (empty($json['id']) || !isset($json['actual_ending_cash'])) {
            return $this->fail('ID Kas dan Nominal Uang Fisik wajib diisi!', 400);
        }

        $db = Database::connect();
        $cashSync = new CashSyncService($db);
        $session = $db->table('daily_cash')
            ->where('id', $json['id'])
            ->where('status', 'open')
            ->get()
            ->getRow();

        if (!$session) {
            return $this->fail('Sesi kasir tidak ditemukan atau sudah ditutup.', 404);
        }

        $summary = $cashSync->getSessionSummary($session);
        $expectedEndingCash = (float) $summary['expected_ending_cash'];
        $actualEndingCash = (float) $json['actual_ending_cash'];

        $data = [
            'expected_ending_cash' => $expectedEndingCash,
            'actual_ending_cash'   => $actualEndingCash,
            'difference'           => $actualEndingCash - $expectedEndingCash,
            'status'               => 'closed',
            'updated_at'           => date('Y-m-d H:i:s')
        ];

        $db->table('daily_cash')->where('id', $json['id'])->update($data);

        return $this->respond([
            'status'  => 200,
            'message' => 'Sesi kasir berhasil ditutup! Laporan telah tersimpan ke sistem.',
            'data'    => [
                'expected_ending_cash' => $expectedEndingCash,
                'actual_ending_cash'   => $actualEndingCash,
                'difference'           => $actualEndingCash - $expectedEndingCash,
            ],
        ]);
    }
}
