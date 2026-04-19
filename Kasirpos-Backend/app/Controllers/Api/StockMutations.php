<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class StockMutations extends ResourceController
{
    protected $format = 'json';

    // Ambil Semua Data Laporan Mutasi Stok (Bebas Error)
    public function index()
    {
        $db = Database::connect();
        
        // Perbaikan: Hapus p.barcode dari select agar tidak bentrok dengan database
        $mutations = $db->table('outlet_stock_movements osm')
                        ->select('osm.*, p.product_name, u.name as user_name')
                        ->join('products p', 'p.id = osm.product_id', 'left')
                        ->join('users u', 'u.id = osm.user_id', 'left')
                        ->orderBy('osm.id', 'DESC')
                        ->get()->getResult();

        return $this->respond([
            'status'  => 200,
            'message' => 'Laporan Mutasi Stok Berhasil Diambil',
            'data'    => $mutations
        ]);
    }
}
