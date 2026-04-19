<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run()
    {
        // 1. Matikan satpam relasi database sementara
        $this->db->disableForeignKeyChecks();

        $data = [
            [
                'name'      => 'Riko',
                'username'  => 'admin',
                'password'  => 'admin123', 
                'role'      => 'admin',
                'outlet_id' => 1 // Ubah jadi angka 1
            ],
            [
                'name'      => 'Kasir Depan',
                'username'  => 'kasir',
                'password'  => 'kasir123',
                'role'      => 'kasir',
                'outlet_id' => 1 // Ubah jadi angka 1
            ]
        ];
        
        // 2. Kosongkan tabel dan suntik datanya
        $this->db->table('users')->emptyTable();
        $this->db->table('users')->insertBatch($data);

        // 3. Nyalakan lagi satpam relasinya biar sistem tetap aman
        $this->db->enableForeignKeyChecks();
    }
}

