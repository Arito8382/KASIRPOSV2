export const NOTIFICATION_READ_KEY = 'ambajoss_notification_reads';
export const NOTIFICATION_EVENT = 'ambajoss-notifications-updated';

function safeParse(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function normalizeActionTone(action = '') {
  const text = action.toLowerCase();

  if (text.includes('delete') || text.includes('hapus') || text.includes('fail') || text.includes('error')) {
    return 'critical';
  }

  if (text.includes('create') || text.includes('tambah') || text.includes('login') || text.includes('sukses')) {
    return 'success';
  }

  return 'neutral';
}

function buildActivityNotification(log) {
  return {
    id: `activity-${log.id}`,
    title: log.action || 'Aktivitas baru',
    message: log.description || `${log.user_name || 'Sistem'} membuat perubahan baru di sistem.`,
    createdAt: log.created_at || new Date().toISOString(),
    href: '/activity-logs',
    source: 'activity',
    tone: normalizeActionTone(log.action),
    userName: log.user_name || 'Sistem',
    priority: 2,
  };
}

function buildStockNotification(item) {
  const stock = Number(item.stock) || 0;

  return {
    id: `stock-${item.id}-${stock}`,
    title: stock <= 0 ? 'Stok produk habis' : 'Stok produk menipis',
    message: stock <= 0
      ? `${item.product_name} sudah habis dan perlu restock segera.`
      : `${item.product_name} tersisa ${stock} item dan perlu dipantau.`,
    createdAt: new Date().toISOString(),
    href: '/products',
    source: 'inventory',
    tone: stock <= 0 ? 'critical' : 'warning',
    userName: 'Sistem Inventori',
    priority: stock <= 0 ? 5 : 4,
  };
}

export function readNotificationState() {
  const data = safeParse(localStorage.getItem(NOTIFICATION_READ_KEY), []);
  return Array.isArray(data) ? data : [];
}

export function writeNotificationState(ids) {
  const uniqueIds = [...new Set(ids)];
  localStorage.setItem(NOTIFICATION_READ_KEY, JSON.stringify(uniqueIds));
  window.dispatchEvent(
    new CustomEvent(NOTIFICATION_EVENT, {
      detail: uniqueIds,
    }),
  );
  return uniqueIds;
}

export function markNotificationRead(id) {
  if (!id) return readNotificationState();
  return writeNotificationState([...readNotificationState(), id]);
}

export function markNotificationsRead(ids) {
  return writeNotificationState([...readNotificationState(), ...(ids || [])]);
}

export function attachReadState(notifications, readIds = readNotificationState()) {
  const readSet = new Set(readIds);
  const mappedNotifications = (notifications || []).map((item) => ({
    ...item,
    isRead: readSet.has(item.id),
  }));

  return {
    notifications: mappedNotifications,
    unreadCount: mappedNotifications.filter((item) => !item.isRead).length,
  };
}

export async function fetchNotifications() {
  const [dashboardResponse, activityResponse] = await Promise.all([
    fetch('/api/dashboard').then((res) => res.json()).catch(() => ({ data: {} })),
    fetch('/api/activity-logs').then((res) => res.json()).catch(() => ({ data: [] })),
  ]);

  const stockNotifications = (dashboardResponse?.data?.stok_kritis || [])
    .slice(0, 4)
    .map(buildStockNotification);

  const activityNotifications = (activityResponse?.data || [])
    .slice(0, 6)
    .map(buildActivityNotification);

  return [...stockNotifications, ...activityNotifications]
    .sort((left, right) => {
      if (right.priority !== left.priority) {
        return right.priority - left.priority;
      }

      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    })
    .slice(0, 8);
}
