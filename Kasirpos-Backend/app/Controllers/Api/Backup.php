<?php

namespace App\Controllers\Api;

use CodeIgniter\RESTful\ResourceController;
use Config\Database;

class Backup extends ResourceController
{
    protected $format = 'json';
    protected $backupDir = WRITEPATH . 'backups/';

    public function __construct()
    {
        // Pastikan folder backups selalu ada
        if (!is_dir($this->backupDir)) {
            mkdir($this->backupDir, 0777, true);
        }
    }

    // 1. Tampilkan Daftar Backup yang Tersimpan
    public function index()
    {
        $files = scandir($this->backupDir);
        $backups = [];

        foreach ($files as $file) {
            if ($file !== '.' && $file !== '..' && pathinfo($file, PATHINFO_EXTENSION) === 'sql') {
                $backups[] = [
                    'filename' => $file,
                    'size'     => round(filesize($this->backupDir . $file) / 1024, 2) . ' KB',
                    'date'     => date('Y-m-d H:i:s', filemtime($this->backupDir . $file))
                ];
            }
        }

        // Urutkan dari yang terbaru
        usort($backups, function($a, $b) {
            return strtotime($b['date']) - strtotime($a['date']);
        });

        return $this->respond(['status' => 200, 'data' => $backups]);
    }

    // 2. Buat Backup Baru (Pure PHP - Tanpa exec Terminal)
    public function create()
    {
        $db = Database::connect();
        $tables = $db->listTables();
        
        $sql = "-- Backup Database AmbaJoss POS\n";
        $sql .= "-- Waktu: " . date('Y-m-d H:i:s') . "\n\n";
        $sql .= "SET FOREIGN_KEY_CHECKS = 0;\n\n";

        foreach ($tables as $table) {
            $sql .= "DROP TABLE IF EXISTS `$table`;\n";
            $createTable = $db->query("SHOW CREATE TABLE `$table`")->getRowArray();
            $sql .= $createTable['Create Table'] . ";\n\n";

            $rows = $db->query("SELECT * FROM `$table`")->getResultArray();
            if (count($rows) > 0) {
                foreach ($rows as $row) {
                    $keys = array_keys($row);
                    $values = array_map(function($val) use ($db) {
                        return ($val === null) ? 'NULL' : $db->escape($val);
                    }, array_values($row));
                    
                    $sql .= "INSERT INTO `$table` (`" . implode("`, `", $keys) . "`) VALUES (" . implode(", ", $values) . ");\n";
                }
                $sql .= "\n";
            }
        }
        $sql .= "SET FOREIGN_KEY_CHECKS = 1;\n";

        $fileName = 'Backup_AmbaJoss_' . date('Y-m-d_H-i-s') . '.sql';
        file_put_contents($this->backupDir . $fileName, $sql);

        return $this->respondCreated(['status' => 201, 'message' => 'Backup berhasil dibuat dan disimpan di server!']);
    }

    // 3. Download File Backup
    public function download($filename = null)
    {
        if (!$filename || !file_exists($this->backupDir . $filename)) {
            return $this->failNotFound('File backup tidak ditemukan!');
        }

        $fileData = file_get_contents($this->backupDir . $filename);
        return $this->response->download($filename, $fileData);
    }

    // 4. Hapus File Backup dari Server
    public function delete($filename = null)
    {
        if (!$filename || !file_exists($this->backupDir . $filename)) {
            return $this->failNotFound('File backup tidak ditemukan!');
        }

        unlink($this->backupDir . $filename);
        return $this->respondDeleted(['status' => 200, 'message' => 'File backup berhasil dihapus!']);
    }
}
