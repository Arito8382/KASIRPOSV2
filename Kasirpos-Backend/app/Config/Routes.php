<?php

use CodeIgniter\Router\RouteCollection;

/**
 * @var RouteCollection $routes
 */
$routes->get('/', 'Home::index');
// Rute Manajemen User (Karyawan)
$routes->get('api/users', 'Api\Users::index');
$routes->post('api/users', 'Api\Users::create');
$routes->put('api/users/(:num)', 'Api\Users::update/$1');
$routes->delete('api/users/(:num)', 'Api\Users::delete/$1');

// Rute Kategori Produk (CRUD)
$routes->get('api/categories', 'Api\Categories::index');
$routes->post('api/categories', 'Api\Categories::create');
$routes->put('api/categories/(:num)', 'Api\Categories::update/$1');
$routes->delete('api/categories/(:num)', 'Api\Categories::delete/$1');


// Rute CRUD Produk AmbaJoss
$routes->get('api/products', 'Api\Products::index');
$routes->post('api/products', 'Api\Products::create');
$routes->put('api/products/(:num)', 'Api\Products::update/$1');
$routes->delete('api/products/(:num)', 'Api\Products::delete/$1');

// Rute Sistem Login
$routes->post('api/login', 'Api\Auth::login');

// Rute Kas Harian (Daily Cash)
$routes->get('api/daily-cash/current', 'Api\DailyCash::current');
$routes->post('api/daily-cash/open', 'Api\DailyCash::openCash');
$routes->put('api/daily-cash/close', 'Api\DailyCash::closeCash');

// Rute Pelanggan (CRM)
$routes->get('api/customers', 'Api\Customers::index');
$routes->post('api/customers', 'Api\Customers::create');
$routes->put('api/customers/(:num)', 'Api\Customers::update/$1');
$routes->delete('api/customers/(:num)', 'Api\Customers::delete/$1');

// Rute Transaksi (Mesin Kasir POS)
$routes->get('api/transactions', 'Api\Transactions::index');
$routes->post('api/transactions/checkout', 'Api\Transactions::create');

// Rute Dashboard Statistik
$routes->get('api/dashboard', 'Api\Dashboard::index');

// Rute Promo & Voucher
$routes->get('api/vouchers', 'Api\Vouchers::index');
$routes->post('api/vouchers', 'Api\Vouchers::create');
$routes->put('api/vouchers/(:num)', 'Api\Vouchers::update/$1');
$routes->delete('api/vouchers/(:num)', 'Api\Vouchers::delete/$1');

// Rute Mutasi Kas (Arus Kas)
$routes->get('api/cash-mutations', 'Api\CashMutations::index');
$routes->post('api/cash-mutations', 'Api\CashMutations::create');
$routes->delete('api/cash-mutations/(:num)', 'Api\CashMutations::delete/$1');

// Rute Laporan Kas Bulanan
$routes->get('api/monthly-cash', 'Api\MonthlyCash::index');

// Rute Manajemen Stok Outlet
$routes->get('api/outlet-stocks/history', 'Api\OutletStocks::history');
$routes->post('api/outlet-stocks/adjust', 'Api\OutletStocks::adjust');

// Rute Laporan Mutasi Stok
$routes->get('api/stock-mutations', 'Api\StockMutations::index');

// Rute Laporan Penjualan
$routes->get('api/reports', 'Api\Reports::index');

// Rute Riwayat Cetak (Re-print)
$routes->get('api/print-history', 'Api\PrintHistory::index');

// Rute Manajemen Cabang Outlet
$routes->get('api/outlets', 'Api\Outlets::index');
$routes->post('api/outlets', 'Api\Outlets::create');
$routes->put('api/outlets/(:num)', 'Api\Outlets::update/$1');
$routes->delete('api/outlets/(:num)', 'Api\Outlets::delete/$1');

// Rute Manajemen Backup Database (Penyimpanan Server)
$routes->get('api/backups', 'Api\Backup::index');
$routes->post('api/backups', 'Api\Backup::create');
$routes->get('api/backups/download/(:any)', 'Api\Backup::download/$1');
$routes->delete('api/backups/(:any)', 'Api\Backup::delete/$1');

// Rute Log Aktivitas (CCTV Sistem)
$routes->get('api/activity-logs', 'Api\ActivityLogs::index');

// Rute Arsip Transaksi Detail
$routes->get('api/archive-transactions', 'Api\ArchiveTransactions::index');

// Rute AI Assistant POS
$routes->post('api/ai/chat', 'Api\AiAssistant::chat');

// Rute Manajemen Diskon Otomatis
$routes->get('api/discounts/active', 'Api\Discounts::active'); // Khusus ditarik oleh Kasir
$routes->get('api/discounts', 'Api\Discounts::index');
$routes->post('api/discounts', 'Api\Discounts::create');
$routes->put('api/discounts/(:num)', 'Api\Discounts::update/$1');
$routes->delete('api/discounts/(:num)', 'Api\Discounts::delete/$1');

// Rute Pengaturan Sistem & Payment
$routes->get('api/settings', 'Api\Settings::index');
$routes->post('api/settings/update', 'Api\Settings::update_settings');
