<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class Discounts extends ResourceController
{
    protected $format = 'json';

    // ==========================================
    // FUNGSI CCTV ISOLASI (ANTI-CRASH)
    // ==========================================
    private function logActivity($action, $description, $userId = 1) 
    {
        try {
            $db = Database::connect();
            if ($db->tableExists('activity_logs')) {
                $logData = [
                    'user_id'     => $userId,
                    'action'      => $action,
                    'description' => $description,
                    'created_at'  => date('Y-m-d H:i:s')
                ];
                if ($db->fieldExists('ip_address', 'activity_logs')) {
                    $logData['ip_address'] = $this->request->getIPAddress();
                }
                $db->query("SET FOREIGN_KEY_CHECKS=0");
                $db->table('activity_logs')->insert($logData);
                $db->query("SET FOREIGN_KEY_CHECKS=1");
            }
        } catch (\Exception $e) {}
    }

    // 1. Tampilkan Semua Diskon (Untuk Halaman Manajemen)
    public function index()
    {
        $db = Database::connect();
        $discounts = $db->table('discounts')->orderBy('id', 'DESC')->get()->getResult();

        return $this->respond([
            'status'  => 200,
            'message' => 'Data Diskon Berhasil Diambil',
            'data'    => $discounts
        ]);
    }

    // 2. Tampilkan Diskon AKTIF saja (Untuk ditarik otomatis oleh Mesin Kasir)
    public function active()
    {
        $db = Database::connect();
        $today = date('Y-m-d');
        
        $builder = $db->table('discounts')->where('status', 'active');
        
        // Cek masa berlaku jika start_date dan end_date diisi
        $builder->groupStart()
                    ->where('start_date IS NULL')
                    ->orWhere('start_date <=', $today)
                ->groupEnd();
                
        $builder->groupStart()
                    ->where('end_date IS NULL')
                    ->orWhere('end_date >=', $today)
                ->groupEnd();

        $activeDiscounts = $builder->orderBy('min_purchase', 'DESC')->get()->getResult();

        return $this->respond([
            'status'  => 200,
            'message' => 'Diskon aktif berhasil diambil',
            'data'    => $activeDiscounts
        ]);
    }

    // 3. Tambah Promo Diskon Baru
    public function create()
    {
        $json = $this->request->getJSON(true);
        if (empty($json['name']) || empty($json['value'])) {
            return $this->fail('Nama promo dan nominal/persentase wajib diisi', 400);
        }

        $db = Database::connect();
        $data = [
            'name'         => $json['name'],
            'type'         => $json['type'] ?? 'percentage',
            'value'        => $json['value'],
            'min_purchase' => $json['min_purchase'] ?? 0,
            'start_date'   => !empty($json['start_date']) ? $json['start_date'] : null,
            'end_date'     => !empty($json['end_date']) ? $json['end_date'] : null,
            'status'       => $json['status'] ?? 'active',
            'created_at'   => date('Y-m-d H:i:s')
        ];

        $db->table('discounts')->insert($data);
        
        $this->logActivity('Tambah Diskon', 'Membuat promo baru: ' . $json['name'], $json['user_id'] ?? 1);

        return $this->respondCreated(['status' => 201, 'message' => 'Promo Diskon berhasil ditambahkan!']);
    }

    // 4. Update Promo Diskon
    public function update($id = null)
    {
        $json = $this->request->getJSON(true);
        $db = Database::connect();
        
        $oldData = $db->table('discounts')->where('id', $id)->get()->getRow();
        if (!$oldData) return $this->failNotFound('Diskon tidak ditemukan!');

        $data = [
            'name'         => $json['name'],
            'type'         => $json['type'],
            'value'        => $json['value'],
            'min_purchase' => $json['min_purchase'],
            'start_date'   => !empty($json['start_date']) ? $json['start_date'] : null,
            'end_date'     => !empty($json['end_date']) ? $json['end_date'] : null,
            'status'       => $json['status']
        ];

        $db->table('discounts')->where('id', $id)->update($data);
        
        $this->logActivity('Edit Diskon', 'Mengubah promo diskon: ' . $oldData->name, $json['user_id'] ?? 1);

        return $this->respond(['status' => 200, 'message' => 'Promo Diskon berhasil diupdate!']);
    }

    // 5. Hapus Promo Diskon
    public function delete($id = null)
    {
        $db = Database::connect();
        $oldData = $db->table('discounts')->where('id', $id)->get()->getRow();
        
        if (!$oldData) return $this->failNotFound('Diskon tidak ditemukan!');

        $db->table('discounts')->where('id', $id)->delete();
        
        $this->logActivity('Hapus Diskon', 'Menghapus promo diskon permanen: ' . $oldData->name, $this->request->getJSON(true)['user_id'] ?? 1);

        return $this->respondDeleted(['status' => 200, 'message' => 'Promo Diskon berhasil dihapus!']);
    }
}
