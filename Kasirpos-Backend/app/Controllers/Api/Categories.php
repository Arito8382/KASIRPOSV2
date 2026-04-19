<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class Categories extends ResourceController
{
    protected $format = 'json';

    // 1. READ (Ambil Semua Data Kategori)
    public function index()
    {
        $db = Database::connect();
        
        $categories = $db->table('categories')
                         ->orderBy('id', 'DESC')
                         ->get()->getResult();

        return $this->respond([
            'status'  => 200,
            'message' => 'Data Kategori Berhasil Diambil',
            'data'    => $categories
        ]);
    }

    // 2. CREATE (Tambah Kategori Baru)
    public function create()
    {
        $json = $this->request->getJSON(true);

        if (empty($json['category_name'])) {
            return $this->fail('Nama kategori wajib diisi!', 400);
        }

        $db = Database::connect();

        // Cek apakah nama kategori sudah ada
        $cekNama = $db->table('categories')->where('category_name', $json['category_name'])->countAllResults();
        if ($cekNama > 0) {
            return $this->fail('Nama kategori ini sudah ada!', 400);
        }

        // SEKARANG DESKRIPSINYA KITA MASUKKAN KE DATABASE
        $data = [
            'category_name' => $json['category_name'],
            'description'   => $json['description'] ?? null
        ];

        $db->table('categories')->insert($data);

        return $this->respondCreated([
            'status'  => 201,
            'message' => 'Kategori baru berhasil ditambahkan!'
        ]);
    }

    // 3. UPDATE (Edit Nama/Deskripsi Kategori)
    public function update($id = null)
    {
        $json = $this->request->getJSON(true);
        
        if (empty($json['category_name'])) {
            return $this->fail('Nama kategori wajib diisi!', 400);
        }

        $db = Database::connect();

        // DESKRIPSI JUGA KITA UPDATE
        $data = [
            'category_name' => $json['category_name'],
            'description'   => $json['description'] ?? null
        ];

        $db->table('categories')->where('id', $id)->update($data);

        return $this->respond([
            'status'  => 200,
            'message' => 'Kategori berhasil diperbarui!'
        ]);
    }

    // 4. DELETE (Hapus Kategori)
    public function delete($id = null)
    {
        $db = Database::connect();
        
        $cekProduk = $db->table('products')->where('category_id', $id)->countAllResults();
        
        if ($cekProduk > 0) {
            return $this->fail('Gagal! Kategori ini masih dipakai oleh ' . $cekProduk . ' produk. Pindahkan dulu produknya!', 400);
        }

        $db->table('categories')->where('id', $id)->delete();

        return $this->respondDeleted([
            'status'  => 200,
            'message' => 'Kategori berhasil dihapus!'
        ]);
    }
}

