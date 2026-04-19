<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class InitSeeder extends Seeder
{
    public function run()
    {
        // 1. Memasukkan data Outlet Pusat
        $outletData = [
            'outlet_name' => 'AmbaJoss Pusat',
            'address'     => 'Jl. Raya Utama No. 1, Bandung',
            'phone'       => '081234567890',
            'is_central'  => 1, // Menandakan ini adalah Gudang/Pusat
            'created_at'  => date('Y-m-d H:i:s'),
            'updated_at'  => date('Y-m-d H:i:s'),
        ];
        $this->db->table('outlets')->insert($outletData);

        // Mengambil ID outlet yang baru saja dibuat (otomatis ID = 1)
        $outletId = $this->db->insertID();

        // 2. Memasukkan data User (Super Admin)
        $userData = [
            'outlet_id'  => $outletId,
            'name'       => 'Riko Admin',
            'username'   => 'admin',
            'password'   => password_hash('admin123', PASSWORD_BCRYPT), // Password dienkripsi agar aman
            'role'       => 'admin',
            'created_at' => date('Y-m-d H:i:s'),
            'updated_at' => date('Y-m-d H:i:s'),
        ];
        $this->db->table('users')->insert($userData);
    }
}
