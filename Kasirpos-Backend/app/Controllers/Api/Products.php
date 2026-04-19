<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use App\Models\ProductModel;
use Config\Database; // Wajib dipanggil untuk CCTV

class Products extends ResourceController
{
    protected $modelName = 'App\Models\ProductModel';
    protected $format    = 'json';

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
                
                // Amankan IP Address kalau kolomnya ada
                if ($db->fieldExists('ip_address', 'activity_logs')) {
                    $logData['ip_address'] = $this->request->getIPAddress();
                }
                
                $db->query("SET FOREIGN_KEY_CHECKS=0");
                $db->table('activity_logs')->insert($logData);
                $db->query("SET FOREIGN_KEY_CHECKS=1");
            }
        } catch (\Exception $e) {
            // CCTV Error? Abaikan saja biar aplikasi nggak hancur!
        }
    }

    // 1. READ (Ambil Data & Pencarian)
    public function index()
    {
        $keyword = $this->request->getGet('search');
        $data = $this->model->getProductsWithCategory($keyword);

        return $this->respond([
            'status'  => 200,
            'message' => 'Data Produk Berhasil Diambil',
            'total'   => count($data),
            'data'    => $data
        ]);
    }

    // 2. CREATE (Tambah Produk Baru)
    public function create()
    {
        // Tangkap JSON dari React
        $json = $this->request->getJSON(true); 

        // Aturan ketat: SKU tidak boleh kembar
        $rules = [
            'category_id'  => 'required|numeric',
            'sku'          => 'required|is_unique[products.sku]',
            'product_name' => 'required',
            'price_buy'    => 'required|numeric',
            'price_sell'   => 'required|numeric',
            'stock'        => 'required|numeric'
        ];

        // Validasi data JSON 
        $validation = \Config\Services::validation();
        $validation->setRules($rules); 

        if (!$validation->run($json)) { 
            return $this->failValidationErrors($validation->getErrors());
        }

        $data = [
            'category_id'  => $json['category_id'],
            'sku'          => $json['sku'],
            'product_name' => $json['product_name'],
            'price_buy'    => $json['price_buy'],
            'price_sell'   => $json['price_sell'],
            'stock'        => $json['stock'],
            'image'        => null 
        ];

        $this->model->insert($data);
        
        // --- PANGGIL CCTV ---
        $userId = $json['user_id'] ?? 1;
        $this->logActivity('Tambah Produk', 'Menambahkan menu baru: ' . $json['product_name'], $userId);
        
        return $this->respondCreated([
            'status'  => 201,
            'message' => 'Menu baru berhasil ditambahkan!',
            'data'    => $data
        ]);
    }

    // 3. UPDATE (Edit Produk)
    public function update($id = null)
    {
        // Tangkap data JSON dari React dengan getJSON(true) agar jadi array
        $json = $this->request->getJSON(true); 

        // Cek apakah ID produknya beneran ada di database
        $oldProduct = $this->model->find($id);
        if (!$oldProduct) {
            return $this->failNotFound('Data menu tidak ditemukan!');
        }

        // Amankan proses update (jangan ubah ID)
        if (isset($json['id'])) {
            unset($json['id']);
        }

        // Update datanya ke database
        $this->model->update($id, $json);

        // --- PANGGIL CCTV ---
        $userId = $json['user_id'] ?? 1;
        $newName = $json['product_name'] ?? $oldProduct['product_name'];
        $this->logActivity('Edit Produk', 'Mengubah data menu: ' . $oldProduct['product_name'] . ' menjadi ' . $newName, $userId);

        return $this->respond([
            'status'  => 200,
            'message' => 'Data menu berhasil diubah!'
        ]);
    }

    // 4. DELETE (Hapus Produk)
    public function delete($id = null)
    {
        $oldProduct = $this->model->find($id);
        if (!$oldProduct) {
            return $this->failNotFound('Data menu tidak ditemukan!');
        }

        $this->model->delete($id);

        // --- PANGGIL CCTV ---
        // Karena proses delete dari React biasanya tidak mengirim JSON body, set user default atau ambil param
        $json = $this->request->getJSON(true);
        $userId = $json['user_id'] ?? 1;
        $this->logActivity('Hapus Produk', 'Menghapus menu secara permanen: ' . $oldProduct['product_name'], $userId);

        return $this->respondDeleted([
            'status'  => 200,
            'message' => 'Menu berhasil dihapus dari sistem!'
        ]);
    }
}
