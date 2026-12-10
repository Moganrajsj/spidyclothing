import ExcelJS from 'exceljs';
import { isSupportedImage, MAX_IMAGE_BYTES } from './image-store.js';

export const FIT_OPTIONS = ['Slim', 'Regular', 'Relaxed', 'Oversized', 'Baggy'];
export const STATUS_OPTIONS = ['active', 'draft', 'archived'];
export const YES_NO_OPTIONS = ['Yes', 'No'];
export const SIZE_OPTIONS = ['S', 'M', 'L', 'XL', 'XXL', '28', '30', '32', '34', '36', '38'];
export const COLOR_OPTIONS = [
  'Black', 'White', 'Blue', 'Grey', 'Beige', 'Navy',
  'Olive', 'Maroon', 'Brown', 'Green', 'Red', 'Yellow',
];
export const MAX_EXCEL_IMAGES = 5;

export const DEFAULT_CATEGORY_GROUPS = [
  ['Shirts', ['Cotton Shirts', 'Baggy Shirts', 'Party Wear Shirts', 'Linen Shirts', 'Embroidery Design Shirts', 'Body Fit Shirts', 'Trending Shirts']],
  ['Pants', ['Formal Pants', 'Linen Pants', 'Cargo Pants', 'Lycra Pants', 'Baggy Pants', 'Mom Fit Pants', 'Cotton Pants', 'Formal Baggy Pants']],
  ['T-Shirts', ['Printed T-Shirts', 'Oversized T-Shirts', 'Acid Wash T-Shirts', 'Collar T-Shirts']],
  ['Track Pants', ['All Track Pants']],
  ['Shorts', ['All Shorts']],
  ['Hoodies', ['Hoodies']],
  ['Shoes', ['Baggy Style Shoes', 'Formal Shoes', 'Casual Shoes']],
  ['Watches', ['All Watches']],
  ['Accessories', ['All Accessories']],
];

const HEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B1B40' } };
const HEADER_FONT = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
const SUBHEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEAF0FA' } };
const SAMPLE_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F9FC' } };
const BORDER_THIN = {
  top: { style: 'thin', color: { argb: 'FFD5DCE8' } },
  left: { style: 'thin', color: { argb: 'FFD5DCE8' } },
  bottom: { style: 'thin', color: { argb: 'FFD5DCE8' } },
  right: { style: 'thin', color: { argb: 'FFD5DCE8' } },
};

const toSlug = (value) => String(value || '')
  .toLowerCase()
  .normalize('NFKD')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '');

const normKey = (value) => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '');

function cellText(value) {
  if (value == null) return '';
  if (typeof value === 'object') {
    if (typeof value.hyperlink === 'string') return value.hyperlink.trim();
    if (typeof value.text === 'string') return value.text.trim();
    if (Array.isArray(value.richText)) return value.richText.map((part) => part.text || '').join('').trim();
    if (value.result != null) return String(value.result).trim();
  }
  return String(value).trim();
}

function parseBool(value, fallback = false) {
  const v = String(value || '').trim().toLowerCase();
  if (!v) return fallback;
  return ['yes', 'y', 'true', '1'].includes(v);
}

export function defaultCategoriesFromGroups() {
  const rows = [];
  let nextId = 1;
  for (let i = 0; i < DEFAULT_CATEGORY_GROUPS.length; i++) {
    const [mainName, children] = DEFAULT_CATEGORY_GROUPS[i];
    const mainId = nextId++;
    rows.push({ id: mainId, parentId: null, name: mainName, slug: toSlug(mainName), sortOrder: i, active: true });
    for (let j = 0; j < children.length; j++) {
      rows.push({ id: nextId++, parentId: mainId, name: children[j], slug: toSlug(children[j]), sortOrder: j, active: true });
    }
  }
  return rows;
}

export async function buildProductTemplateBuffer(rawCategories = []) {
  const categories = (rawCategories && rawCategories.length ? rawCategories : defaultCategoriesFromGroups())
    .filter((c) => c.active !== false);

  const sortCats = (list) => [...list].sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0) || a.name.localeCompare(b.name));
  const mainCats = sortCats(categories.filter((c) => !c.parentId));
  const subCats = sortCats(categories.filter((c) => c.parentId));
  const uniqueSubNames = [...new Set(subCats.map((c) => c.name))];

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Spidy Clothing Admin';
  wb.created = new Date();

  // 1. Products Sheet
  const productsSheet = wb.addWorksheet('Products', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  productsSheet.columns = [
    { header: 'Product SKU *', key: 'sku', width: 20 },
    { header: 'Product Name *', key: 'name', width: 30 },
    { header: 'Product Slug', key: 'slug', width: 26 },
    { header: 'Category *', key: 'category', width: 18 },
    { header: 'Subcategory', key: 'subcategory', width: 26 },
    { header: 'Regular Price (₹) *', key: 'oldPrice', width: 19 },
    { header: 'Sale Price (₹) *', key: 'price', width: 17 },
    { header: 'Fit *', key: 'fit', width: 14 },
    { header: 'Status *', key: 'status', width: 13 },
    { header: 'Featured', key: 'featured', width: 12 },
    { header: 'Trending', key: 'trending', width: 12 },
    { header: 'Best Seller', key: 'bestSeller', width: 13 },
    { header: 'New Arrival', key: 'newArrival', width: 13 },
    { header: 'Badge', key: 'badge', width: 16 },
    { header: 'Description', key: 'description', width: 40 },
    { header: 'Fabric & Care', key: 'fabricCare', width: 34 },
    { header: 'Image 1 (Main) *', key: 'image1', width: 44 },
    { header: 'Image 2', key: 'image2', width: 44 },
    { header: 'Image 3', key: 'image3', width: 44 },
    { header: 'Image 4', key: 'image4', width: 44 },
    { header: 'Image 5', key: 'image5', width: 44 },
  ];

  const pHeader = productsSheet.getRow(1);
  pHeader.height = 28;
  pHeader.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = BORDER_THIN;
  });
  productsSheet.autoFilter = 'A1:U1';

  const firstMain = mainCats[0]?.name || 'Shirts';
  const firstSub = subCats.find((c) => Number(c.parentId) === Number(mainCats[0]?.id))?.name || 'Linen Shirts';

  const sampleProductRow = productsSheet.addRow({
    sku: 'SP-SHIRT-001',
    name: 'Classic Linen Shirt',
    slug: 'classic-linen-shirt',
    category: firstMain,
    subcategory: firstSub,
    oldPrice: 2499,
    price: 1799,
    fit: 'Regular',
    status: 'active',
    featured: 'Yes',
    trending: 'Yes',
    bestSeller: 'No',
    newArrival: 'Yes',
    badge: 'NEW',
    description: 'Breathable pure linen shirt tailored for everyday wear.',
    fabricCare: '100% Linen. Cold machine wash. Line dry in shade.',
    image1: 'https://drive.google.com/file/d/REPLACE_WITH_FILE_ID/view?usp=sharing',
    image2: '',
    image3: '',
    image4: '',
    image5: '',
  });
  sampleProductRow.eachCell((cell) => {
    cell.fill = SAMPLE_FILL;
    cell.border = BORDER_THIN;
    cell.alignment = { vertical: 'middle', wrapText: false };
  });

  // 2. Variants Sheet
  const variantsSheet = wb.addWorksheet('Variants', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  variantsSheet.columns = [
    { header: 'Product SKU *', key: 'productSku', width: 22 },
    { header: 'Size *', key: 'size', width: 12 },
    { header: 'Colour *', key: 'color', width: 16 },
    { header: 'Stock *', key: 'stock', width: 12 },
    { header: 'Variant SKU', key: 'variantSku', width: 28 },
    { header: 'Price Override (₹)', key: 'priceOverride', width: 18 },
  ];

  const vHeader = variantsSheet.getRow(1);
  vHeader.height = 28;
  vHeader.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = BORDER_THIN;
  });
  variantsSheet.autoFilter = 'A1:F1';

  const sampleVariants = [
    { productSku: 'SP-SHIRT-001', size: 'M', color: 'White', stock: 25, variantSku: 'SP-SHIRT-001-M-WHITE', priceOverride: '' },
    { productSku: 'SP-SHIRT-001', size: 'L', color: 'White', stock: 20, variantSku: 'SP-SHIRT-001-L-WHITE', priceOverride: '' },
    { productSku: 'SP-SHIRT-001', size: 'M', color: 'Navy', stock: 15, variantSku: 'SP-SHIRT-001-M-NAVY', priceOverride: '' },
  ];
  for (const sample of sampleVariants) {
    const row = variantsSheet.addRow(sample);
    row.eachCell((cell) => {
      cell.fill = SAMPLE_FILL;
      cell.border = BORDER_THIN;
      cell.alignment = { vertical: 'middle' };
    });
  }

  // 3. Hidden _Lists Sheet for Excel Data Validation dropdowns
  const listsSheet = wb.addWorksheet('_Lists', { state: 'hidden' });
  listsSheet.addRow(['Categories', 'Subcategories', 'Fits', 'Statuses', 'YesNo', 'Sizes', 'Colours']);
  const maxListLen = Math.max(
    mainCats.length,
    uniqueSubNames.length,
    FIT_OPTIONS.length,
    STATUS_OPTIONS.length,
    YES_NO_OPTIONS.length,
    SIZE_OPTIONS.length,
    COLOR_OPTIONS.length,
  );
  for (let i = 0; i < maxListLen; i++) {
    listsSheet.addRow([
      mainCats[i]?.name || '',
      uniqueSubNames[i] || '',
      FIT_OPTIONS[i] || '',
      STATUS_OPTIONS[i] || '',
      YES_NO_OPTIONS[i] || '',
      SIZE_OPTIONS[i] || '',
      COLOR_OPTIONS[i] || '',
    ]);
  }

  const catRange = `'_Lists'!$A$2:$A$${Math.max(2, mainCats.length + 1)}`;
  const subRange = `'_Lists'!$B$2:$B$${Math.max(2, uniqueSubNames.length + 1)}`;
  const fitRange = `'_Lists'!$C$2:$C$${FIT_OPTIONS.length + 1}`;
  const statusRange = `'_Lists'!$D$2:$D$${STATUS_OPTIONS.length + 1}`;
  const yesNoRange = `'_Lists'!$E$2:$E$${YES_NO_OPTIONS.length + 1}`;
  const sizeRange = `'_Lists'!$F$2:$F$${SIZE_OPTIONS.length + 1}`;
  const colorRange = `'_Lists'!$G$2:$G$${COLOR_OPTIONS.length + 1}`;

  const makeDropdown = (formula, { allowCustom = false, title = 'Invalid option', message = 'Please choose an option from the dropdown list.' } = {}) => ({
    type: 'list',
    allowBlank: true,
    formulae: [formula],
    showErrorMessage: !allowCustom,
    errorStyle: allowCustom ? 'information' : 'stop',
    errorTitle: title,
    error: message,
  });

  for (let r = 2; r <= 500; r++) {
    productsSheet.getCell(`D${r}`).dataValidation = makeDropdown(catRange, { title: 'Category', message: 'Select a valid Category from the dropdown.' });
    productsSheet.getCell(`E${r}`).dataValidation = makeDropdown(subRange, { title: 'Subcategory', message: 'Select a valid Subcategory from the dropdown.' });
    productsSheet.getCell(`H${r}`).dataValidation = makeDropdown(fitRange, { title: 'Fit', message: 'Select Slim, Regular, Relaxed, Oversized, or Baggy.' });
    productsSheet.getCell(`I${r}`).dataValidation = makeDropdown(statusRange, { title: 'Status', message: 'Select active, draft, or archived.' });
    productsSheet.getCell(`J${r}`).dataValidation = makeDropdown(yesNoRange, { title: 'Featured', message: 'Select Yes or No.' });
    productsSheet.getCell(`K${r}`).dataValidation = makeDropdown(yesNoRange, { title: 'Trending', message: 'Select Yes or No.' });
    productsSheet.getCell(`L${r}`).dataValidation = makeDropdown(yesNoRange, { title: 'Best Seller', message: 'Select Yes or No.' });
    productsSheet.getCell(`M${r}`).dataValidation = makeDropdown(yesNoRange, { title: 'New Arrival', message: 'Select Yes or No.' });
  }

  for (let r = 2; r <= 1500; r++) {
    variantsSheet.getCell(`B${r}`).dataValidation = makeDropdown(sizeRange, { title: 'Size', message: 'Select a valid size from the dropdown.' });
    variantsSheet.getCell(`C${r}`).dataValidation = makeDropdown(colorRange, {
      allowCustom: true,
      title: 'Colour',
      message: 'Pick a colour from the list or type a custom colour.',
    });
  }

  // 4. Instructions Sheet
  const guide = wb.addWorksheet('Instructions');
  guide.columns = [
    { header: 'Topic', key: 'topic', width: 28 },
    { header: 'Details', key: 'details', width: 92 },
  ];
  const gHeader = guide.getRow(1);
  gHeader.height = 26;
  gHeader.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: 'middle' };
  });

  const instructions = [
    ['1. Replace sample row', 'Row 2 in "Products" and Rows 2–4 in "Variants" are sample entries. Overwrite or delete them before uploading.'],
    ['2. Required fields (*)', 'Columns marked with * are required: Product SKU, Product Name, Category, Regular Price, Sale Price, Fit, Status, Image 1 (Main), and at least one Variant row (Product SKU, Size, Colour, Stock).'],
    ['3. Linking variants', 'Every row in the "Variants" sheet links to its product via the exact same "Product SKU". You can leave "Variant SKU" blank to auto-generate it as SKU-SIZE-COLOUR.'],
    ['4. Dropdown options', 'Use the dropdown arrows on Category, Subcategory, Fit, Status, Featured/Trending/Best Seller/New Arrival, Size, and Colour. Custom colours are also accepted.'],
    ['5. Google Drive images', 'You can paste normal Google Drive share links (e.g. https://drive.google.com/file/d/<FILE_ID>/view?usp=sharing) or direct https:// image URLs into Image 1–5.'],
    ['6. Drive sharing setting', 'IMPORTANT: Set each Google Drive image (or the whole product images folder) to "Anyone with the link → Viewer" before uploading.'],
    ['7. Image optimization', 'During upload, each image (JPG, PNG, or WebP, max 5 MB) is automatically downloaded from Google Drive, converted to WebP, and saved to Cloudinary.'],
    ['8. Uploading the file', 'Open Admin Panel → Products → click "Bulk upload (.xlsx)", choose this file, review the validation preview, and click Import.'],
  ];
  for (const [topic, details] of instructions) {
    const row = guide.addRow({ topic, details });
    row.getCell(1).font = { bold: true };
    row.eachCell((cell) => {
      cell.border = BORDER_THIN;
      cell.alignment = { vertical: 'top', wrapText: true };
    });
  }

  guide.addRow({});
  const mapTitle = guide.addRow({ topic: 'Category', details: 'Valid Subcategories for that Category' });
  mapTitle.eachCell((cell) => {
    cell.fill = SUBHEADER_FILL;
    cell.font = { bold: true };
    cell.border = BORDER_THIN;
  });
  for (const main of mainCats) {
    const children = subCats.filter((c) => Number(c.parentId) === Number(main.id)).map((c) => c.name);
    const row = guide.addRow({
      topic: main.name,
      details: children.length ? children.join(', ') : '(No subcategories)',
    });
    row.eachCell((cell) => {
      cell.border = BORDER_THIN;
      cell.alignment = { vertical: 'top', wrapText: true };
    });
  }

  return Buffer.from(await wb.xlsx.writeBuffer());
}

export function extractGoogleDriveFileId(rawUrl) {
  const input = String(rawUrl || '').trim();
  if (!input) return null;
  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'drive.google.com' || host === 'drive.usercontent.google.com') {
    const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
    if (fileMatch) return fileMatch[1];
    const idParam = parsed.searchParams.get('id');
    if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) return idParam;
  }
  if (host === 'lh3.googleusercontent.com') {
    const lhMatch = parsed.pathname.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
    if (lhMatch) return lhMatch[1];
  }
  return null;
}

function isDisallowedHost(hostname) {
  const host = String(hostname || '').toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return true;
  if (host === '127.0.0.1' || host === '0.0.0.0' || host === '::1') return true;
  if (/^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return true;
  return false;
}

async function fetchWithTimeout(url, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'user-agent': 'SpidyClothingImporter/1.0' },
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function downloadRemoteImage(rawUrl) {
  const url = String(rawUrl || '').trim();
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid image URL: ${url}`);
  }
  if (parsed.protocol !== 'https:') {
    throw new Error(`Image URL must use https:// (${url})`);
  }
  if (isDisallowedHost(parsed.hostname)) {
    throw new Error('Private or local network image URLs are not allowed.');
  }

  const driveId = extractGoogleDriveFileId(url);
  const fetchUrl = driveId
    ? `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveId)}`
    : url;

  let response = await fetchWithTimeout(fetchUrl);
  if (!response.ok) {
    throw new Error(driveId
      ? `Google Drive returned HTTP ${response.status}. Ensure the file is shared as "Anyone with the link → Viewer".`
      : `Could not download image (HTTP ${response.status}).`);
  }

  let contentType = (response.headers.get('content-type') || '').toLowerCase();
  let buffer = Buffer.from(await response.arrayBuffer());

  // Handle Google Drive virus-scan / large-file HTML confirmation interstitial
  if (driveId && contentType.includes('text/html')) {
    const html = buffer.toString('utf8');
    const confirmMatch = html.match(/confirm=([0-9A-Za-z_-]+)/) || html.match(/name="confirm"\s+value="([^"]+)"/);
    const uuidMatch = html.match(/name="uuid"\s+value="([^"]+)"/);
    if (confirmMatch) {
      const retryUrl = new URL('https://drive.usercontent.google.com/download');
      retryUrl.searchParams.set('id', driveId);
      retryUrl.searchParams.set('export', 'download');
      retryUrl.searchParams.set('confirm', confirmMatch[1]);
      if (uuidMatch) retryUrl.searchParams.set('uuid', uuidMatch[1]);
      response = await fetchWithTimeout(retryUrl.toString());
      if (response.ok) {
        contentType = (response.headers.get('content-type') || '').toLowerCase();
        buffer = Buffer.from(await response.arrayBuffer());
      }
    }
  }

  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new Error(`Image is larger than 5 MB (${(buffer.length / (1024 * 1024)).toFixed(1)} MB).`);
  }

  if (!isSupportedImage(buffer)) {
    if (driveId) {
      throw new Error('Google Drive did not return a valid JPG/PNG/WebP image. Check that sharing is set to "Anyone with the link → Viewer" and that the link points to an image file (not a folder).');
    }
    throw new Error('Downloaded file is not a supported JPG, PNG, or WebP image.');
  }

  return { buffer, contentType, driveId };
}

function buildHeaderMap(row) {
  const map = new Map();
  row.eachCell((cell, colNumber) => {
    const label = normKey(cellText(cell.value));
    if (label) map.set(label, colNumber);
  });
  return map;
}

function colOf(headerMap, aliases) {
  for (const alias of aliases) {
    const idx = headerMap.get(normKey(alias));
    if (idx) return idx;
  }
  return null;
}

export async function parseProductWorkbook(buffer, rawCategories = [], existingSkuMap = new Map()) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);

  const productsSheet = wb.getWorksheet('Products') || wb.worksheets[0];
  if (!productsSheet) {
    throw Object.assign(new Error('Workbook is missing the "Products" sheet.'), { status: 400 });
  }
  const variantsSheet = wb.getWorksheet('Variants');

  const categories = rawCategories.filter((c) => c.active !== false);
  const mainByKey = new Map();
  const subByParentAndKey = new Map();
  for (const cat of categories) {
    if (!cat.parentId) {
      mainByKey.set(normKey(cat.name), cat);
      mainByKey.set(normKey(cat.slug), cat);
    } else {
      const parentId = Number(cat.parentId);
      if (!subByParentAndKey.has(parentId)) subByParentAndKey.set(parentId, new Map());
      const subMap = subByParentAndKey.get(parentId);
      subMap.set(normKey(cat.name), cat);
      subMap.set(normKey(cat.slug), cat);
    }
  }

  const errors = [];

  // Parse Variants sheet first and group by Product SKU
  const variantsBySku = new Map();
  if (variantsSheet) {
    const vMap = buildHeaderMap(variantsSheet.getRow(1));
    const colProductSku = colOf(vMap, ['Product SKU *', 'Product SKU', 'SKU']);
    const colSize = colOf(vMap, ['Size *', 'Size']);
    const colColor = colOf(vMap, ['Colour *', 'Colour', 'Color *', 'Color']);
    const colStock = colOf(vMap, ['Stock *', 'Stock', 'Qty', 'Quantity']);
    const colVarSku = colOf(vMap, ['Variant SKU', 'VariantSKU']);
    const colOverride = colOf(vMap, ['Price Override (₹)', 'Price Override', 'PriceOverride']);

    for (let r = 2; r <= variantsSheet.rowCount; r++) {
      const row = variantsSheet.getRow(r);
      const productSku = colProductSku ? cellText(row.getCell(colProductSku).value) : '';
      const size = colSize ? cellText(row.getCell(colSize).value) : '';
      const color = colColor ? cellText(row.getCell(colColor).value) : '';
      const stockRaw = colStock ? cellText(row.getCell(colStock).value) : '';
      const variantSku = colVarSku ? cellText(row.getCell(colVarSku).value) : '';
      const overrideRaw = colOverride ? cellText(row.getCell(colOverride).value) : '';

      if (!productSku && !size && !color && !stockRaw && !variantSku) continue;

      const rowErrors = [];
      if (!productSku) rowErrors.push('Missing Product SKU');
      if (!size || size.length > 24) rowErrors.push('Invalid Size');
      if (!color || color.length > 48) rowErrors.push('Invalid Colour');
      const stock = Number(stockRaw === '' ? NaN : stockRaw);
      if (!Number.isInteger(stock) || stock < 0 || stock > 1_000_000) rowErrors.push('Stock must be a whole number >= 0');
      let priceOverride = null;
      if (overrideRaw !== '') {
        const parsedOverride = Number(overrideRaw);
        if (!Number.isFinite(parsedOverride) || parsedOverride < 0) rowErrors.push('Invalid Price Override');
        else priceOverride = Math.round(parsedOverride);
      }

      if (rowErrors.length) {
        errors.push({ sheet: 'Variants', row: r, sku: productSku || '(blank)', message: rowErrors.join('; ') });
        continue;
      }

      const key = productSku.toUpperCase();
      if (!variantsBySku.has(key)) variantsBySku.set(key, []);
      variantsBySku.get(key).push({
        size,
        color,
        stock,
        sku: variantSku || `${productSku}-${size}-${toSlug(color)}`.toUpperCase().slice(0, 80),
        priceOverride,
        available: true,
      });
    }
  }

  // Parse Products sheet
  const pMap = buildHeaderMap(productsSheet.getRow(1));
  const cSku = colOf(pMap, ['Product SKU *', 'Product SKU', 'SKU']);
  const cName = colOf(pMap, ['Product Name *', 'Product Name', 'Name']);
  const cSlug = colOf(pMap, ['Product Slug', 'Slug']);
  const cCat = colOf(pMap, ['Category *', 'Category']);
  const cSub = colOf(pMap, ['Subcategory', 'Sub Category']);
  const cOldPrice = colOf(pMap, ['Regular Price (₹) *', 'Regular Price (₹)', 'Regular Price', 'Old Price', 'MRP']);
  const cPrice = colOf(pMap, ['Sale Price (₹) *', 'Sale Price (₹)', 'Sale Price', 'Price']);
  const cFit = colOf(pMap, ['Fit *', 'Fit']);
  const cStatus = colOf(pMap, ['Status *', 'Status']);
  const cFeatured = colOf(pMap, ['Featured']);
  const cTrending = colOf(pMap, ['Trending']);
  const cBestSeller = colOf(pMap, ['Best Seller', 'BestSeller']);
  const cNewArrival = colOf(pMap, ['New Arrival', 'NewArrival']);
  const cBadge = colOf(pMap, ['Badge']);
  const cDesc = colOf(pMap, ['Description']);
  const cFabric = colOf(pMap, ['Fabric & Care', 'Fabric Care', 'FabricCare']);
  const cImages = [
    colOf(pMap, ['Image 1 (Main) *', 'Image 1 (Main)', 'Image 1', 'Main Image']),
    colOf(pMap, ['Image 2']),
    colOf(pMap, ['Image 3']),
    colOf(pMap, ['Image 4']),
    colOf(pMap, ['Image 5']),
  ];

  const items = [];
  const seenSkus = new Set();

  for (let r = 2; r <= productsSheet.rowCount; r++) {
    const row = productsSheet.getRow(r);
    const sku = cSku ? cellText(row.getCell(cSku).value) : '';
    const name = cName ? cellText(row.getCell(cName).value) : '';
    const slugVal = cSlug ? cellText(row.getCell(cSlug).value) : '';
    const catName = cCat ? cellText(row.getCell(cCat).value) : '';
    const subName = cSub ? cellText(row.getCell(cSub).value) : '';
    const oldPriceRaw = cOldPrice ? cellText(row.getCell(cOldPrice).value) : '';
    const priceRaw = cPrice ? cellText(row.getCell(cPrice).value) : '';
    const fitRaw = cFit ? cellText(row.getCell(cFit).value) : 'Regular';
    const statusRaw = (cStatus ? cellText(row.getCell(cStatus).value) : 'active').toLowerCase() || 'active';
    const imageUrls = cImages
      .map((col) => (col ? cellText(row.getCell(col).value) : ''))
      .filter(Boolean)
      .slice(0, MAX_EXCEL_IMAGES);

    if (!sku && !name && !catName && !priceRaw && !imageUrls.length) continue;

    const rowErrors = [];
    if (!sku || sku.length < 2 || sku.length > 80) rowErrors.push('Product SKU must be 2–80 characters');
    if (sku && seenSkus.has(sku.toUpperCase())) rowErrors.push('Duplicate Product SKU inside the Excel file');
    if (!name || name.length < 2 || name.length > 180) rowErrors.push('Product Name must be 2–180 characters');

    const mainCat = mainByKey.get(normKey(catName));
    if (!mainCat) rowErrors.push(`Unknown Category "${catName || '(blank)'}"`);

    let subCat = null;
    if (subName && mainCat) {
      subCat = subByParentAndKey.get(Number(mainCat.id))?.get(normKey(subName)) || null;
      if (!subCat) rowErrors.push(`Subcategory "${subName}" does not belong to "${mainCat.name}"`);
    }

    const oldPrice = Number(oldPriceRaw === '' ? NaN : oldPriceRaw);
    const price = Number(priceRaw === '' ? NaN : priceRaw);
    if (!Number.isFinite(oldPrice) || oldPrice < 0) rowErrors.push('Regular Price must be a valid number');
    if (!Number.isFinite(price) || price < 0) rowErrors.push('Sale Price must be a valid number');

    const fit = FIT_OPTIONS.find((opt) => opt.toLowerCase() === fitRaw.toLowerCase());
    if (!fit) rowErrors.push(`Fit must be one of: ${FIT_OPTIONS.join(', ')}`);

    if (!STATUS_OPTIONS.includes(statusRaw)) rowErrors.push(`Status must be one of: ${STATUS_OPTIONS.join(', ')}`);

    if (!imageUrls.length) {
      rowErrors.push('At least 1 image link is required in Image 1 (Main)');
    } else {
      for (const imgUrl of imageUrls) {
        if (!/^https:\/\//i.test(imgUrl)) {
          rowErrors.push(`Image link must start with https:// (${imgUrl.slice(0, 40)})`);
        } else if (imgUrl.includes('REPLACE_WITH_FILE_ID')) {
          rowErrors.push('Replace the sample Google Drive link placeholder with a real image link');
        }
      }
    }

    const variants = sku ? (variantsBySku.get(sku.toUpperCase()) || []) : [];
    if (!variants.length) {
      rowErrors.push('No variants found in the "Variants" sheet for this Product SKU');
    }

    if (sku) seenSkus.add(sku.toUpperCase());

    if (rowErrors.length) {
      errors.push({ sheet: 'Products', row: r, sku: sku || '(blank)', name: name || '(blank)', message: rowErrors.join('; ') });
      continue;
    }

    const existingId = existingSkuMap.get(sku.toUpperCase()) || null;
    const colors = [...new Set(variants.map((v) => v.color))];

    items.push({
      rowNumber: r,
      existingProductId: existingId,
      sku,
      name,
      slug: toSlug(slugVal || name),
      categoryId: Number(mainCat.id),
      categoryName: mainCat.name,
      subcategoryId: subCat ? Number(subCat.id) : null,
      subcategory: subCat ? subCat.name : null,
      oldPrice: Math.round(oldPrice),
      price: Math.round(price),
      fit,
      status: statusRaw,
      featured: parseBool(cFeatured ? cellText(row.getCell(cFeatured).value) : '', false),
      trending: parseBool(cTrending ? cellText(row.getCell(cTrending).value) : '', false),
      bestSeller: parseBool(cBestSeller ? cellText(row.getCell(cBestSeller).value) : '', false),
      newArrival: parseBool(cNewArrival ? cellText(row.getCell(cNewArrival).value) : '', false),
      badge: (cBadge ? cellText(row.getCell(cBadge).value) : '').slice(0, 40),
      description: cDesc ? cellText(row.getCell(cDesc).value) : '',
      fabricCare: cFabric ? cellText(row.getCell(cFabric).value) : '',
      colors,
      imageUrls,
      variants,
    });
  }

  return {
    items,
    errors,
    summary: {
      totalValid: items.length,
      totalErrors: errors.length,
      existingMatches: items.filter((item) => item.existingProductId).length,
      newProducts: items.filter((item) => !item.existingProductId).length,
    },
  };
}
