<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class Settings extends ResourceController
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

    // 1. Ambil Semua Pengaturan
    public function index()
    {
        $db = Database::connect();
        $data = $db->table('settings')->get()->getResult();
        
        // Ubah format array object jadi object Key-Value biar gampang dibaca React
        $settings = [];
        foreach ($data as $row) {
            $settings[$row->setting_key] = $row->setting_value;
        }

        return $this->respond([
            'status'  => 200,
            'message' => 'Pengaturan berhasil diambil',
            'data'    => $settings
        ]);
    }

    // 2. Simpan/Update Pengaturan
    public function update_settings()
    {
        $json = $this->request->getJSON(true);
        $db = Database::connect();
        
        $db->transStart();
        
        foreach ($json as $key => $value) {
            // Abaikan user_id karena itu cuma buat log CCTV
            if ($key === 'user_id') continue; 

            // Cek apakah key sudah ada di database
            $exists = $db->table('settings')->where('setting_key', $key)->countAllResults();
            
            if ($exists > 0) {
                $db->table('settings')->where('setting_key', $key)->update(['setting_value' => $value]);
            } else {
                $db->table('settings')->insert(['setting_key' => $key, 'setting_value' => $value]);
            }
        }
        
        $db->transComplete();

        if ($db->transStatus() === false) {
            return $this->failServerError('Gagal menyimpan pengaturan ke database.');
        }

        // Panggil CCTV
        $userId = $json['user_id'] ?? 1;
        $this->logActivity('Update Sistem', 'Mengubah konfigurasi Sistem, Pajak & Payment Toko', $userId);

        return $this->respond([
            'status'  => 200,
            'message' => 'Pengaturan sistem berhasil disimpan!'
        ]);
    }
}
