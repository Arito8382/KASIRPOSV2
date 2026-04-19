<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class Users extends ResourceController
{
    protected $format = 'json';

    public function index()
    {
        $db = Database::connect();
        $users = $db->table('users')
                    ->select('id, name, username, role, avatar, created_at')
                    ->orderBy('role', 'ASC')
                    ->get()->getResult();

        return $this->respond([
            'status'  => 200,
            'message' => 'Data Karyawan Berhasil Diambil',
            'data'    => $users
        ]);
    }

    public function create()
    {
        $json = $this->request->getJSON(true);

        if (empty($json['name']) || empty($json['username']) || empty($json['password'])) {
            return $this->fail('Nama, Username, dan Password wajib diisi!', 400);
        }

        $db = Database::connect();

        $cekUser = $db->table('users')->where('username', $json['username'])->countAllResults();
        if ($cekUser > 0) return $this->fail('Username sudah terpakai!', 400);

        $data = [
            'name'     => $json['name'],
            'username' => $json['username'],
            'password' => password_hash($json['password'], PASSWORD_DEFAULT),
            'role'     => $json['role'] ?? 'kasir'
        ];

        $db->table('users')->insert($data);

        return $this->respondCreated(['status' => 201, 'message' => 'Akun karyawan berhasil dibuat!']);
    }

    public function update($id = null)
    {
        $json = $this->request->getJSON(true);
        
        if (empty($json['name']) || empty($json['username'])) {
            return $this->fail('Nama dan Username wajib diisi!', 400);
        }

        $db = Database::connect();

        $cekUser = $db->table('users')->where('username', $json['username'])->where('id !=', $id)->countAllResults();
        if ($cekUser > 0) return $this->fail('Username sudah terpakai oleh akun lain.', 400);

        $data = [
            'name'     => $json['name'],
            'username' => $json['username'],
            'role'     => $json['role']
        ];

        if (!empty($json['password'])) {
            $data['password'] = password_hash($json['password'], PASSWORD_DEFAULT);
        }

        // MESIN UPLOAD FOTO DARI BASE64
        if (!empty($json['avatar']) && strpos($json['avatar'], 'data:image') === 0) {
            $imageParts = explode(";base64,", $json['avatar']);
            $imageTypeAux = explode("image/", $imageParts[0]);
            $imageType = $imageTypeAux[1];
            $imageBase64 = base64_decode($imageParts[1]);
            
            $fileName = 'avatar_' . $id . '_' . time() . '.' . $imageType;
            $uploadPath = FCPATH . 'uploads/avatars/';
            
            if (!is_dir($uploadPath)) {
                mkdir($uploadPath, 0777, true);
            }
            
            file_put_contents($uploadPath . $fileName, $imageBase64);
            $data['avatar'] = 'uploads/avatars/' . $fileName; // Simpan path ke DB
        }

        $db->table('users')->where('id', $id)->update($data);

        // Ambil data terbaru untuk dikirim kembali ke React
        $updatedUser = $db->table('users')->select('avatar')->where('id', $id)->get()->getRow();

        return $this->respond([
            'status'  => 200,
            'message' => 'Data karyawan berhasil diperbarui!',
            'avatar'  => $updatedUser->avatar
        ]);
    }

    public function delete($id = null)
    {
        $db = Database::connect();
        if ($id == 1) return $this->fail('Akses ditolak! Akun Admin Utama tidak bisa dihapus.', 403);
        $db->table('users')->where('id', $id)->delete();
        return $this->respondDeleted(['status' => 200, 'message' => 'Akun karyawan berhasil dihapus!']);
    }
}
