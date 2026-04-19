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

export function getReceiptHeaderMarkup({
  showLogo,
  storeName,
  storeAddress,
  storePhone,
}) {
  const identityMarkup = showLogo ? `<h2 style="margin:0;">${storeName}</h2>` : '';

  return `
    <div class="text-center mb-2">
      ${identityMarkup}
      <div style="font-size:12px; margin-top:3px">${storeAddress || ''}</div>
      ${storePhone ? `<div style="font-size:11px">Telp: ${storePhone}</div>` : ''}
    </div>
  `;
}
