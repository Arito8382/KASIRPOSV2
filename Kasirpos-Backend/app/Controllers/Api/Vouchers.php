<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class Vouchers extends ResourceController
{
    protected $format = 'json';

    // 1. READ (Ambil Semua Data Voucher)
    public function index()
    {
        $db = Database::connect();
        
        $vouchers = $db->table('vouchers')
                       ->orderBy('id', 'DESC')
                       ->get()->getResult();

        return $this->respond([
            'status'  => 200,
            'message' => 'Data Voucher Berhasil Diambil',
            'data'    => $vouchers
        ]);
    }

    // 2. CREATE (Tambah Voucher Baru)
    public function create()
    {
        $json = $this->request->getJSON(true);

        if (empty($json['code']) || empty($json['discount_value']) || empty($json['valid_until'])) {
            return $this->fail('Kode, Nilai Diskon, dan Tanggal Kadaluarsa wajib diisi!', 400);
        }

        $db = Database::connect();

        // Cek apakah kode voucher sudah ada
        $cekKode = $db->table('vouchers')->where('code', strtoupper($json['code']))->countAllResults();
        if ($cekKode > 0) {
            return $this->fail('Kode voucher ini sudah digunakan! Buat kode lain.', 400);
        }

        $data = [
            'code'           => strtoupper($json['code']),
            'discount_type'  => $json['discount_type'] ?? 'nominal',
            'discount_value' => $json['discount_value'],
            'min_purchase'   => $json['min_purchase'] ?? 0,
            'valid_until'    => $json['valid_until'],
            'status'         => $json['status'] ?? 'active'
        ];

        $db->table('vouchers')->insert($data);

        return $this->respondCreated([
            'status'  => 201,
            'message' => 'Voucher promo berhasil dibuat!'
        ]);
    }

    // 3. UPDATE (Edit Voucher)
    public function update($id = null)
    {
        $json = $this->request->getJSON(true);
        
        if (empty($json['code']) || empty($json['discount_value']) || empty($json['valid_until'])) {
            return $this->fail('Data tidak lengkap!', 400);
        }

        $db = Database::connect();

        // Cek apakah kode dipakai voucher lain
        $cekKode = $db->table('vouchers')
                      ->where('code', strtoupper($json['code']))
                      ->where('id !=', $id)
                      ->countAllResults();
        if ($cekKode > 0) {
            return $this->fail('Kode voucher ini sudah dipakai voucher lain.', 400);
        }

        $data = [
            'code'           => strtoupper($json['code']),
            'discount_type'  => $json['discount_type'],
            'discount_value' => $json['discount_value'],
            'min_purchase'   => $json['min_purchase'],
            'valid_until'    => $json['valid_until'],
            'status'         => $json['status']
        ];

        $db->table('vouchers')->where('id', $id)->update($data);

        return $this->respond([
            'status'  => 200,
            'message' => 'Data voucher berhasil diperbarui!'
        ]);
    }

    // 4. DELETE (Hapus Voucher)
    public function delete($id = null)
    {
        $db = Database::connect();
        $db->table('vouchers')->where('id', $id)->delete();

        return $this->respondDeleted([
            'status'  => 200,
            'message' => 'Voucher berhasil dihapus dari sistem!'
        ]);
    }
}
