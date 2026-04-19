<?php

namespace App\Models;

use CodeIgniter\Model;

class UserModel extends Model
{
    protected $table            = 'users';
    protected $primaryKey       = 'id';
    protected $returnType       = 'array';
    // Hanya kolom ini yang diizinkan untuk diisi/diubah nanti
    protected $allowedFields    = ['outlet_id', 'name', 'username', 'password', 'role'];
}
