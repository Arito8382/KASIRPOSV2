<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class CashMutations extends ResourceController
{
    protected $format = 'json';

    // 1. READ (Ambil Semua Riwayat Mutasi)
    public function index()
    {
        $db = Database::connect();
        
        // Join dengan tabel users biar tahu siapa yang nyatet
        $mutations = $db->table('cash_mutations cm')
                        ->select('cm.*, u.name as user_name')
                        ->join('users u', 'u.id = cm.user_id', 'left')
                        ->orderBy('cm.id', 'DESC')
                        ->get()->getResult();

        return $this->respond([
            'status'  => 200,
            'message' => 'Data Mutasi Kas Berhasil Diambil',
            'data'    => $mutations
        ]);
    }

    // 2. CREATE (Tambah Catatan Kas Masuk/Keluar)
    public function create()
    {
        $json = $this->request->getJSON(true);

        if (empty($json['user_id']) || empty($json['type']) || empty($json['amount']) || empty($json['description'])) {
            return $this->fail('Semua field (Tipe, Nominal, Keterangan) wajib diisi!', 400);
        }

        if ($json['amount'] <= 0) {
            return $this->fail('Nominal harus lebih dari 0!', 400);
        }

        $db = Database::connect();

        $data = [
            'user_id'     => $json['user_id'],
            'type'        => $json['type'], // 'in' atau 'out'
            'amount'      => $json['amount'],
            'description' => $json['description'],
            'created_at'  => date('Y-m-d H:i:s')
        ];

        $db->table('cash_mutations')->insert($data);

        $msgType = $json['type'] === 'in' ? 'Kas Masuk' : 'Kas Keluar';

        return $this->respondCreated([
            'status'  => 201,
            'message' => "Catatan $msgType berhasil ditambahkan!"
        ]);
    }

    // 3. DELETE (Hapus Catatan - Biasanya cuma buat Admin kalau salah input)
    public function delete($id = null)
    {
        $db = Database::connect();
        $db->table('cash_mutations')->where('id', $id)->delete();

        return $this->respondDeleted([
            'status'  => 200,
            'message' => 'Catatan mutasi kas berhasil dibatalkan/dihapus!'
        ]);
    }
}
