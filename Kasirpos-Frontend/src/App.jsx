import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';
import Users from './pages/Users';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Transactions from './pages/Transactions';
import Categories from './pages/Categories';
import Customers from './pages/Customers';
import DailyCash from './pages/DailyCash';
import Reports from './pages/Reports';
import PrinterSettings from './pages/PrinterSettings';
import Vouchers from './pages/Vouchers';
import CashMutations from './pages/CashMutations';
import MonthlyCash from './pages/MonthlyCash';
import OutletStocks from './pages/OutletStocks';
import StockMutations from './pages/StockMutations';
import Profile from './pages/Profile';
import PrintHistory from './pages/PrintHistory';
import Outlets from './pages/Outlets';
import Backup from './pages/Backup';
import ActivityLogs from './pages/ActivityLogs';
import ArchiveDashboard from './pages/ArchiveDashboard';
import ArchiveTransactions from './pages/ArchiveTransactions';
import Discounts from './pages/Discounts';import ArchiveLogs from './pages/ArchiveLogs';
import PaymentSystem from './pages/PaymentSystem';


// Penjaga Keamanan Halaman
const ProtectedRoute = ({ children, allowedRoles }) => {
  const userStr = localStorage.getItem('ambajoss_user');
  
  if (!userStr) return <Navigate to="/login" replace />;
  
  const user = JSON.parse(userStr);
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/transactions" replace />;
  }
  
  return children;
};

// Placeholder untuk halaman yang belum ada
const Archives = () => <div className="p-8 text-2xl font-bold text-slate-700">Halaman Arsip Segera Hadir</div>;

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
          {/* Dashboard cuma buat Admin */}
          <Route index element={<ProtectedRoute allowedRoles={['admin']}><Dashboard /></ProtectedRoute>} />
          
          {/* Operasional: Admin & Kasir */}
          <Route path="transactions" element={<Transactions />} />
          <Route path="products" element={<Products />} />
          <Route path="categories" element={<Categories />} />
          <Route path="customers" element={<Customers />} />
          <Route path="daily-cash" element={<DailyCash />} />
          <Route path="cash-mutations" element={<CashMutations />} />          
          <Route path="outlet-stocks" element={<OutletStocks />} />
          <Route path="stock-mutations" element={<StockMutations />} />
          <Route path="profile" element={<Profile />} />
          <Route path="print-history" element={<PrintHistory />} />

          {/* Admin Area */}
          <Route path="users" element={<ProtectedRoute allowedRoles={['admin']}><Users /></ProtectedRoute>} />
          <Route path="vouchers" element={<ProtectedRoute allowedRoles={['admin']}><Vouchers /></ProtectedRoute>} />
          <Route path="printer-settings" element={<ProtectedRoute allowedRoles={['admin']}><PrinterSettings /></ProtectedRoute>} />
          <Route path="reports" element={<ProtectedRoute allowedRoles={['admin']}><Reports /></ProtectedRoute>} />
          <Route path="archives" element={<ProtectedRoute allowedRoles={['admin']}><Archives /></ProtectedRoute>} />
          <Route path="monthly-cash" element={<ProtectedRoute allowedRoles={['admin']}><MonthlyCash /></ProtectedRoute>} />
          <Route path="outlets" element={<ProtectedRoute allowedRoles={['admin']}><Outlets /></ProtectedRoute>} />
          <Route path="backup" element={<ProtectedRoute allowedRoles={['admin']}><Backup /></ProtectedRoute>} />
          <Route path="activity-logs" element={<ProtectedRoute allowedRoles={['admin']}><ActivityLogs /></ProtectedRoute>} />  
          <Route path="archive-dashboard" element={<ProtectedRoute allowedRoles={['admin']}><ArchiveDashboard /></ProtectedRoute>} />
          <Route path="archive-transactions" element={<ProtectedRoute allowedRoles={['admin', 'kasir']}><ArchiveTransactions /></ProtectedRoute>} />
          <Route path="archive-logs" element={<ProtectedRoute allowedRoles={['admin']}><ArchiveLogs /></ProtectedRoute>} />
          <Route path="discounts" element={<ProtectedRoute allowedRoles={['admin']}><Discounts /></ProtectedRoute>} />
          <Route path="payment-system" element={<ProtectedRoute allowedRoles={['admin']}><PaymentSystem /></ProtectedRoute>} />

       </Route>
      </Routes>
    </BrowserRouter>	
  );
}

export default App;

