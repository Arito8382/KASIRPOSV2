<?php

namespace App\Controllers\Api;

use App\Libraries\CashSyncService;
use CodeIgniter\RESTful\ResourceController;

class MonthlyCash extends ResourceController
{
    public function index()
    {
        $month = $this->request->getGet('month') ?? date('m');
        $year = $this->request->getGet('year') ?? date('Y');
        $cashSync = new CashSyncService();
        $report = $cashSync->getMonthlyReport($month, $year);

        return $this->respond([
            'status' => 200,
            'data'   => $report
        ]);
    }
}
