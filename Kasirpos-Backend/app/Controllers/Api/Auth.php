<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class Auth extends ResourceController
{
    public function login()
    {
        $json = $this->request->getJSON();

        if (!$json || empty($json->username) || empty($json->password)) {
            return $this->fail('Username dan password wajib diisi');
        }

        $db = Database::connect();

        // Cari user berdasarkan username
        $user = $db->table('users')->where('username', $json->username)->get()->getRowArray();

        if (!$user) {
            return $this->failNotFound('Username tidak terdaftar');
        }

        // Cek Password (Mendukung plain text untuk testing, atau hash standar)
        $isPasswordValid = false;
        if (password_verify($json->password, $user['password']) || $json->password === $user['password']) {
            $isPasswordValid = true;
        }

        if (!$isPasswordValid) {
            return $this->failUnauthorized('Password yang dimasukkan salah');
        }

        // --- SKRIP PENYADAP CCTV MULAI DARI SINI ---
        $ipAddress = $this->request->getIPAddress(); // Tangkap IP Address
        
        // Pengecekan aman agar tidak error jika tabel belum ada (opsional)
        if ($db->tableExists('activity_logs')) {
            $db->table('activity_logs')->insert([
                'user_id'     => $user['id'], // Pakai array index karena pakai getRowArray()
                'action'      => 'Login',
                'description' => $user['name'] . ' berhasil login ke dalam sistem.',
                'ip_address'  => $ipAddress,
                'created_at'  => date('Y-m-d H:i:s')
            ]);
        }
        // --- SKRIP PENYADAP CCTV SELESAI ---

        // Jangan kirim password kembali ke frontend demi keamanan
        unset($user['password']);

        return $this->respond([
            'status'  => 200,
            'message' => 'Login berhasil!',
            'data'    => $user // Mengirim name, username, dan role
        ]);
    }
}
