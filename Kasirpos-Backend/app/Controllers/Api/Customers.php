<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class Customers extends ResourceController
{
    protected $format = 'json';

    // 1. READ (Ambil Semua Data Pelanggan)
    public function index()
    {
        $db = Database::connect();
        
        $customers = $db->table('customers')
                        ->orderBy('id', 'DESC')
                        ->get()->getResult();

        return $this->respond([
            'status'  => 200,
            'message' => 'Data Pelanggan Berhasil Diambil',
            'data'    => $customers
        ]);
    }

    // 2. CREATE (Tambah Pelanggan Baru)
    public function create()
    {
        $json = $this->request->getJSON(true);

        if (empty($json['name'])) {
            return $this->fail('Nama pelanggan wajib diisi!', 400);
        }

        $db = Database::connect();

        $data = [
            'name'    => $json['name'],
            'phone'   => $json['phone'] ?? null,
            'email'   => $json['email'] ?? null,
            'address' => $json['address'] ?? null
        ];

        $db->table('customers')->insert($data);

        return $this->respondCreated([
            'status'  => 201,
            'message' => 'Pelanggan baru berhasil ditambahkan ke database!'
        ]);
    }

    // 3. UPDATE (Edit Data Pelanggan)
    public function update($id = null)
    {
        $json = $this->request->getJSON(true);
        
        if (empty($json['name'])) {
            return $this->fail('Nama pelanggan wajib diisi!', 400);
        }

        $db = Database::connect();

        $data = [
            'name'    => $json['name'],
            'phone'   => $json['phone'] ?? null,
            'email'   => $json['email'] ?? null,
            'address' => $json['address'] ?? null
        ];

        $db->table('customers')->where('id', $id)->update($data);

        return $this->respond([
            'status'  => 200,
            'message' => 'Data pelanggan berhasil diperbarui!'
        ]);
    }

    // 4. DELETE (Hapus Pelanggan)
    public function delete($id = null)
    {
        $db = Database::connect();
        $db->table('customers')->where('id', $id)->delete();

        return $this->respondDeleted([
            'status'  => 200,
            'message' => 'Data pelanggan berhasil dihapus dari sistem!'
        ]);
    }
}

