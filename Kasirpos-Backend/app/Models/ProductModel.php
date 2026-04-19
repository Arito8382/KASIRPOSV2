<?php

namespace App\Models;

use CodeIgniter\Model;

class ProductModel extends Model
{
    protected $table            = 'products';
    protected $primaryKey       = 'id';
    protected $returnType       = 'array';
    protected $allowedFields    = ['category_id', 'sku', 'product_name', 'price_buy', 'price_sell', 'stock', 'image'];

    // Fungsi khusus untuk mengambil produk + nama kategori + fitur pencarian
    public function getProductsWithCategory($keyword = null)
    {
        $builder = $this->builder();
        $builder->select('products.*, categories.category_name');
        $builder->join('categories', 'categories.id = products.category_id', 'left');

        // Jika ada pencarian dari React, cari di nama produk, SKU, atau kategori
        if ($keyword) {
            $builder->like('products.product_name', $keyword);
            $builder->orLike('products.sku', $keyword);
            $builder->orLike('categories.category_name', $keyword);
        }

        $builder->orderBy('products.id', 'DESC');
        return $builder->get()->getResultArray();
    }
}
