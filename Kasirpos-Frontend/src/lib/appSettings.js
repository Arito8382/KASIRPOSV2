export const APP_SETTINGS_KEY = 'ambajoss_app_settings';
export const APP_SETTINGS_EVENT = 'ambajoss-settings-updated';

const DEFAULT_APP_SETTINGS = {
  shop_name: 'AmbaJoss',
  shop_logo: '',
  shop_address: '',
  shop_phone: '',
  tax_percentage: '0',
  receipt_footer: 'Terima kasih!',
  payment_methods: 'Cash, QRIS',
};

const DEFAULT_PRINTER_SETTINGS = {
  paperSize: '58mm',
  showLogo: true,
};

function safeParse(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export function readAppSettings() {
  const settings = safeParse(localStorage.getItem(APP_SETTINGS_KEY), {});
  return { ...DEFAULT_APP_SETTINGS, ...settings };
}

export function writeAppSettings(settings) {
  const normalized = { ...DEFAULT_APP_SETTINGS, ...settings };
  localStorage.setItem(APP_SETTINGS_KEY, JSON.stringify(normalized));
  window.dispatchEvent(
    new CustomEvent(APP_SETTINGS_EVENT, {
      detail: normalized,
    }),
  );
  return normalized;
}

export async function fetchAppSettings() {
  const response = await fetch('/api/settings');
  const result = await response.json();

  if (!response.ok || result.status !== 200 || !result.data) {
    throw new Error(result.message || 'Gagal memuat pengaturan toko.');
  }

  return writeAppSettings(result.data);
}

export function getPrinterSettings() {
  const savedPrinter = safeParse(localStorage.getItem('ambajoss_printer'), {});
  const appSettings = readAppSettings();

  return {
    ...DEFAULT_PRINTER_SETTINGS,
    ...savedPrinter,
    storeName: appSettings.shop_name || DEFAULT_APP_SETTINGS.shop_name,
    storeLogo: appSettings.shop_logo || '',
    storeAddress: appSettings.shop_address || '',
    footerText: appSettings.receipt_footer || DEFAULT_APP_SETTINGS.receipt_footer,
    storePhone: appSettings.shop_phone || '',
  };
}

export function savePrinterPreferences(preferences) {
  const current = safeParse(localStorage.getItem('ambajoss_printer'), {});
  const merged = {
    ...DEFAULT_PRINTER_SETTINGS,
    ...current,
    ...preferences,
  };

  localStorage.setItem('ambajoss_printer', JSON.stringify(merged));
  return merged;
}

export function syncPrinterIdentityWithAppSettings(settings) {
  const current = safeParse(localStorage.getItem('ambajoss_printer'), {});
  const merged = {
    ...DEFAULT_PRINTER_SETTINGS,
    ...current,
    storeName: settings.shop_name || DEFAULT_APP_SETTINGS.shop_name,
    storeLogo: settings.shop_logo || '',
    storeAddress: settings.shop_address || '',
    footerText: settings.receipt_footer || DEFAULT_APP_SETTINGS.receipt_footer,
    storePhone: settings.shop_phone || '',
  };

  localStorage.setItem('ambajoss_printer', JSON.stringify(merged));
  return merged;
}

export function formatReceiptDateTime(dateValue = new Date()) {
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return '-';
  }

  const datePart = date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return `${datePart} ${timePart}`;
}

export function getReceiptHeaderMarkup({
  showLogo,
  storeLogo,
  storeName,
  storeAddress,
  storePhone,
}) {
  const logoMarkup = showLogo && storeLogo
    ? `<div style="margin-bottom:6px;"><img src="${storeLogo}" alt="${storeName || 'Logo toko'}" style="display:block; margin:0 auto; max-width:88px; max-height:42px; object-fit:contain;" /></div>`
    : '';
  const nameMarkup = showLogo && storeName
    ? `<h2 style="margin:0; font-size:18px; line-height:1.2;">${storeName}</h2>`
    : '';
  const addressMarkup = storeAddress
    ? `<div style="font-size:12px; margin-top:${showLogo && (storeLogo || storeName) ? '4px' : '0'}; white-space:pre-wrap;">${storeAddress}</div>`
    : '';
  const phoneMarkup = storePhone ? `<div style="font-size:11px; margin-top:2px;">Telp: ${storePhone}</div>` : '';

  return `
    <div class="text-center mb-2">
      ${logoMarkup}
      ${nameMarkup}
      ${addressMarkup}
      ${phoneMarkup}
    </div>
  `;
}

export function getReceiptMetaMarkup({
  dateText,
  cashierName,
}) {
  return `
    <div class="border-b"></div>
    <div style="font-size:10px; margin:4px 0; line-height:1.5; text-align:left;">
      <div>Date: ${dateText || '-'}</div>
      <div>Cashier: ${cashierName || '-'}</div>
    </div>
    <div class="border-b"></div>
  `;
}
