<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class ProductSeeder extends Seeder
{
    public function run()
    {
        // 1. Memasukkan Data Kategori
        $categories = [
            [
                'category_name' => 'Minuman Hangat',
                'created_at'    => date('Y-m-d H:i:s'),
                'updated_at'    => date('Y-m-d H:i:s')
            ],
            [
                'category_name' => 'Minuman Dingin',
                'created_at'    => date('Y-m-d H:i:s'),
                'updated_at'    => date('Y-m-d H:i:s')
            ],
            [
                'category_name' => 'Cemilan',
                'created_at'    => date('Y-m-d H:i:s'),
                'updated_at'    => date('Y-m-d H:i:s')
            ]
        ];
        // insertBatch digunakan untuk memasukkan banyak data sekaligus
        $this->db->table('categories')->insertBatch($categories);

        // 2. Memasukkan Data Produk
        $products = [
            [
                'category_id'  => 1, // Nyambung ke 'Minuman Hangat'
                'sku'          => 'AMB-WDG-001',
                'product_name' => 'Wedang Ronde Spesial',
                'price_buy'    => 5000,  // Harga Modal
                'price_sell'   => 12000, // Harga Jual
                'stock'        => 50,
                'created_at'   => date('Y-m-d H:i:s'),
                'updated_at'   => date('Y-m-d H:i:s')
            ],
            [
                'category_id'  => 2, // Nyambung ke 'Minuman Dingin'
                'sku'          => 'AMB-ES-001',
                'product_name' => 'Es Teh Kampul',
                'price_buy'    => 2000,
                'price_sell'   => 5000,
                'stock'        => 100,
                'created_at'   => date('Y-m-d H:i:s'),
                'updated_at'   => date('Y-m-d H:i:s')
            ],
            [
                'category_id'  => 3, // Nyambung ke 'Cemilan'
                'sku'          => 'AMB-SNK-001',
                'product_name' => 'Mendoan Anget',
                'price_buy'    => 1000,
                'price_sell'   => 2500,
                'stock'        => 200,
                'created_at'   => date('Y-m-d H:i:s'),
                'updated_at'   => date('Y-m-d H:i:s')
            ]
        ];
        $this->db->table('products')->insertBatch($products);
    }
}
