<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class Outlets extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'id' => [
                'type'           => 'INT',
                'constraint'     => 11,
                'unsigned'       => true,
                'auto_increment' => true,
            ],
            'outlet_name' => [
                'type'       => 'VARCHAR',
                'constraint' => '100',
            ],
            'address' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'phone' => [
                'type'       => 'VARCHAR',
                'constraint' => '20',
                'null'       => true,
            ],
            'is_central' => [
                'type'       => 'TINYINT',
                'constraint' => 1,
                'default'    => 0, // 1 = Outlet Pusat/Gudang, 0 = Cabang biasa
            ],
            'created_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'updated_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('outlets');
    }

    public function down()
    {
        $this->forge->dropTable('outlets');
    }
}
