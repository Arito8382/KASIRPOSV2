<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class Outlets extends ResourceController
{
    protected $format = 'json';

    // 1. READ (Ambil Semua Cabang)
    public function index()
    {
        $db = Database::connect();
        $outlets = $db->table('outlets')->orderBy('id', 'ASC')->get()->getResult();

        return $this->respond([
            'status'  => 200,
            'message' => 'Data Outlet Berhasil Diambil',
            'data'    => $outlets
        ]);
    }

    // 2. CREATE (Tambah Cabang Baru)
    public function create()
    {
        $json = $this->request->getJSON(true);

        if (empty($json['name']) || empty($json['address'])) {
            return $this->fail('Nama Cabang dan Alamat wajib diisi!', 400);
        }

        $db = Database::connect();
        $data = [
            'name'    => $json['name'],
            'address' => $json['address'],
            'phone'   => $json['phone'] ?? '-',
            'status'  => $json['status'] ?? 'active',
            'created_at' => date('Y-m-d H:i:s')
        ];

        $db->table('outlets')->insert($data);

        return $this->respondCreated([
            'status'  => 201,
            'message' => 'Cabang Outlet berhasil ditambahkan!'
        ]);
    }

    // 3. UPDATE (Edit Cabang)
    public function update($id = null)
    {
        $json = $this->request->getJSON(true);
        
        if (empty($json['name']) || empty($json['address'])) {
            return $this->fail('Nama Cabang dan Alamat wajib diisi!', 400);
        }

        $db = Database::connect();
        $data = [
            'name'    => $json['name'],
            'address' => $json['address'],
            'phone'   => $json['phone'] ?? '-',
            'status'  => $json['status'] ?? 'active'
        ];

        $db->table('outlets')->where('id', $id)->update($data);

        return $this->respond([
            'status'  => 200,
            'message' => 'Data Outlet berhasil diperbarui!'
        ]);
    }

    // 4. DELETE (Hapus Cabang)
    public function delete($id = null)
    {
        $db = Database::connect();
        
        // Proteksi: Outlet Pusat (ID 1) tidak boleh dihapus
        if ($id == 1) {
            return $this->fail('Akses ditolak! Outlet Pusat tidak boleh dihapus.', 403);
        }

        $db->table('outlets')->where('id', $id)->delete();

        return $this->respondDeleted([
            'status'  => 200,
            'message' => 'Outlet berhasil dihapus dari sistem!'
        ]);
    }
}
