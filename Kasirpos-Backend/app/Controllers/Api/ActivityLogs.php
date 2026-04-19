<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class ActivityLogs extends ResourceController
{
    protected $format = 'json';

    public function index()
    {
        $db = Database::connect();
        
        if (!$db->tableExists('activity_logs')) {
            return $this->respond(['status' => 200, 'data' => []]);
        }

        $search = $this->request->getGet('search');
        $startDate = $this->request->getGet('start_date');
        $endDate = $this->request->getGet('end_date');

        $builder = $db->table('activity_logs al')
                      ->select('al.*, u.name as user_name, u.role')
                      ->join('users u', 'u.id = al.user_id', 'left')
                      ->orderBy('al.id', 'DESC')
                      ->limit(500); // Limit dibesarin buat keperluan arsip

        // Filter Pencarian
        if (!empty($search)) {
            $builder->groupStart()
                    ->like('al.action', $search)
                    ->orLike('al.description', $search)
                    ->orLike('u.name', $search)
                    ->orLike('al.ip_address', $search)
                    ->groupEnd();
        }

        // Filter Tanggal
        if (!empty($startDate) && !empty($endDate)) {
            $builder->where('DATE(al.created_at) >=', $startDate);
            $builder->where('DATE(al.created_at) <=', $endDate);
        }

        $logs = $builder->get()->getResult();

        return $this->respond([
            'status'  => 200,
            'message' => 'Arsip Log berhasil diambil',
            'data'    => $logs
        ]);
    }
}
