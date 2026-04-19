<?php

namespace App\Libraries;

use CodeIgniter\Database\BaseConnection;
use Config\Database;

class CashSyncService
{
    private BaseConnection $db;

    public function __construct(?BaseConnection $db = null)
    {
        $this->db = $db ?? Database::connect();
    }

    public function getSessionSummary(object $session): array
    {
        $date = $session->date ?? substr((string) ($session->created_at ?? ''), 0, 10) ?: date('Y-m-d');
        $userId = (int) ($session->user_id ?? 0);

        $salesRow = $this->db->query(
            "SELECT
                COALESCE(SUM(grand_total), 0) AS sales_total,
                COALESCE(SUM(CASE
                    WHEN LOWER(payment_method) LIKE '%cash%' OR LOWER(payment_method) LIKE '%tunai%'
                    THEN grand_total ELSE 0
                END), 0) AS cash_sales,
                COALESCE(SUM(CASE
                    WHEN LOWER(payment_method) LIKE '%cash%' OR LOWER(payment_method) LIKE '%tunai%'
                    THEN 0 ELSE grand_total
                END), 0) AS non_cash_sales
             FROM transactions
             WHERE user_id = ? AND DATE(created_at) = ?",
            [$userId, $date]
        )->getRowArray() ?? [];

        $mutationRow = $this->db->query(
            "SELECT
                COALESCE(SUM(CASE WHEN type = 'in' THEN amount ELSE 0 END), 0) AS cash_in,
                COALESCE(SUM(CASE WHEN type = 'out' THEN amount ELSE 0 END), 0) AS cash_out
             FROM cash_mutations
             WHERE user_id = ? AND DATE(created_at) = ?",
            [$userId, $date]
        )->getRowArray() ?? [];

        $startingCash = (float) ($session->starting_cash ?? 0);
        $cashSales = (float) ($salesRow['cash_sales'] ?? 0);
        $nonCashSales = (float) ($salesRow['non_cash_sales'] ?? 0);
        $salesTotal = (float) ($salesRow['sales_total'] ?? 0);
        $cashIn = (float) ($mutationRow['cash_in'] ?? 0);
        $cashOut = (float) ($mutationRow['cash_out'] ?? 0);
        $expectedEndingCash = $startingCash + $cashSales + $cashIn - $cashOut;

        $isClosed = ($session->status ?? 'open') === 'closed';
        $actualEndingCash = $isClosed ? (float) ($session->actual_ending_cash ?? 0) : null;
        $difference = $isClosed ? $actualEndingCash - $expectedEndingCash : null;

        return [
            'date' => $date,
            'sales_total' => $salesTotal,
            'cash_sales' => $cashSales,
            'non_cash_sales' => $nonCashSales,
            'cash_in' => $cashIn,
            'cash_out' => $cashOut,
            'cash_received' => $cashSales + $cashIn,
            'expected_ending_cash' => $expectedEndingCash,
            'actual_ending_cash' => $actualEndingCash,
            'difference' => $difference,
        ];
    }

    public function getMonthlyReport(string $month, string $year): array
    {
        $month = str_pad((string) ((int) $month), 2, '0', STR_PAD_LEFT);
        $year = (string) ((int) $year);

        $transactionSummary = $this->db->query(
            "SELECT
                COALESCE(SUM(grand_total), 0) AS sales_total,
                COALESCE(SUM(CASE
                    WHEN LOWER(payment_method) LIKE '%cash%' OR LOWER(payment_method) LIKE '%tunai%'
                    THEN grand_total ELSE 0
                END), 0) AS cash_sales,
                COALESCE(SUM(CASE
                    WHEN LOWER(payment_method) LIKE '%cash%' OR LOWER(payment_method) LIKE '%tunai%'
                    THEN 0 ELSE grand_total
                END), 0) AS non_cash_sales
             FROM transactions
             WHERE MONTH(created_at) = ? AND YEAR(created_at) = ?",
            [$month, $year]
        )->getRowArray() ?? [];

        $mutationSummary = $this->db->query(
            "SELECT
                COALESCE(SUM(CASE WHEN type = 'in' THEN amount ELSE 0 END), 0) AS cash_in,
                COALESCE(SUM(CASE WHEN type = 'out' THEN amount ELSE 0 END), 0) AS cash_out
             FROM cash_mutations
             WHERE MONTH(created_at) = ? AND YEAR(created_at) = ?",
            [$month, $year]
        )->getRowArray() ?? [];

        $transactionDailyRows = $this->db->query(
            "SELECT
                DATE(created_at) AS cash_date,
                COALESCE(SUM(grand_total), 0) AS sales_total,
                COALESCE(SUM(CASE
                    WHEN LOWER(payment_method) LIKE '%cash%' OR LOWER(payment_method) LIKE '%tunai%'
                    THEN grand_total ELSE 0
                END), 0) AS cash_sales,
                COALESCE(SUM(CASE
                    WHEN LOWER(payment_method) LIKE '%cash%' OR LOWER(payment_method) LIKE '%tunai%'
                    THEN 0 ELSE grand_total
                END), 0) AS non_cash_sales
             FROM transactions
             WHERE MONTH(created_at) = ? AND YEAR(created_at) = ?
             GROUP BY DATE(created_at)",
            [$month, $year]
        )->getResultArray();

        $mutationDailyRows = $this->db->query(
            "SELECT
                DATE(created_at) AS cash_date,
                COALESCE(SUM(CASE WHEN type = 'in' THEN amount ELSE 0 END), 0) AS cash_in,
                COALESCE(SUM(CASE WHEN type = 'out' THEN amount ELSE 0 END), 0) AS cash_out
             FROM cash_mutations
             WHERE MONTH(created_at) = ? AND YEAR(created_at) = ?
             GROUP BY DATE(created_at)",
            [$month, $year]
        )->getResultArray();

        $sessionRows = $this->db->query(
            "SELECT *
             FROM daily_cash
             WHERE MONTH(date) = ? AND YEAR(date) = ?
             ORDER BY date ASC, id ASC",
            [$month, $year]
        )->getResult();

        $daysInMonth = (int) date('t', strtotime("$year-$month-01"));
        $dailyMap = [];

        for ($day = 1; $day <= $daysInMonth; $day++) {
            $dateString = sprintf('%04d-%02d-%02d', (int) $year, (int) $month, $day);
            $dailyMap[$dateString] = [
                'date' => $day,
                'full_date' => $dateString,
                'sales' => 0.0,
                'cash_sales' => 0.0,
                'non_cash_sales' => 0.0,
                'cash_in' => 0.0,
                'cash_out' => 0.0,
                'cash_received' => 0.0,
                'starting_cash' => 0.0,
                'expected_cash' => 0.0,
                'actual_cash' => 0.0,
                'difference' => 0.0,
                'session_count' => 0,
                'closed_sessions' => 0,
                'open_sessions' => 0,
                'net' => 0.0,
            ];
        }

        foreach ($transactionDailyRows as $row) {
            if (!isset($dailyMap[$row['cash_date']])) {
                continue;
            }

            $dailyMap[$row['cash_date']]['sales'] = (float) ($row['sales_total'] ?? 0);
            $dailyMap[$row['cash_date']]['cash_sales'] = (float) ($row['cash_sales'] ?? 0);
            $dailyMap[$row['cash_date']]['non_cash_sales'] = (float) ($row['non_cash_sales'] ?? 0);
        }

        foreach ($mutationDailyRows as $row) {
            if (!isset($dailyMap[$row['cash_date']])) {
                continue;
            }

            $dailyMap[$row['cash_date']]['cash_in'] = (float) ($row['cash_in'] ?? 0);
            $dailyMap[$row['cash_date']]['cash_out'] = (float) ($row['cash_out'] ?? 0);
        }

        foreach ($sessionRows as $session) {
            $summary = $this->getSessionSummary($session);
            $dateKey = $summary['date'];

            if (!isset($dailyMap[$dateKey])) {
                continue;
            }

            $dailyMap[$dateKey]['starting_cash'] += (float) ($session->starting_cash ?? 0);
            $dailyMap[$dateKey]['expected_cash'] += (float) ($summary['expected_ending_cash'] ?? 0);
            $dailyMap[$dateKey]['actual_cash'] += (float) ($summary['actual_ending_cash'] ?? 0);
            $dailyMap[$dateKey]['difference'] += (float) ($summary['difference'] ?? 0);
            $dailyMap[$dateKey]['session_count']++;

            if (($session->status ?? 'open') === 'closed') {
                $dailyMap[$dateKey]['closed_sessions']++;
            } else {
                $dailyMap[$dateKey]['open_sessions']++;
            }
        }

        $dailyData = [];
        $sessionCount = 0;
        $closedSessions = 0;
        $openSessions = 0;
        $differenceTotal = 0.0;

        foreach ($dailyMap as $row) {
            $row['cash_received'] = $row['cash_sales'] + $row['cash_in'];
            $row['net'] = $row['cash_sales'] + $row['cash_in'] - $row['cash_out'];

            $sessionCount += $row['session_count'];
            $closedSessions += $row['closed_sessions'];
            $openSessions += $row['open_sessions'];
            $differenceTotal += $row['difference'];
            $dailyData[] = $row;
        }

        $salesTotal = (float) ($transactionSummary['sales_total'] ?? 0);
        $cashSales = (float) ($transactionSummary['cash_sales'] ?? 0);
        $nonCashSales = (float) ($transactionSummary['non_cash_sales'] ?? 0);
        $cashIn = (float) ($mutationSummary['cash_in'] ?? 0);
        $cashOut = (float) ($mutationSummary['cash_out'] ?? 0);

        return [
            'summary' => [
                'sales' => $salesTotal,
                'cash_sales' => $cashSales,
                'non_cash_sales' => $nonCashSales,
                'cash_in' => $cashIn,
                'cash_out' => $cashOut,
                'cash_received' => $cashSales + $cashIn,
                'net_balance' => $cashSales + $cashIn - $cashOut,
                'session_count' => $sessionCount,
                'closed_sessions' => $closedSessions,
                'open_sessions' => $openSessions,
                'difference_total' => $differenceTotal,
            ],
            'daily' => $dailyData,
        ];
    }
}
