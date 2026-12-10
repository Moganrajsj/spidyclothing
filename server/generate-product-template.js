import path from 'node:path';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createPool } from './db.js';
import { buildProductTemplateBuffer, defaultCategoriesFromGroups } from './product-excel.js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = path.join(rootDir, process.argv[2] || 'spidy-products-template.xlsx');

let categories = [];
let pool = null;

try {
  pool = createPool();
  const [rows] = await pool.query(
    'SELECT id, parent_id AS parentId, name, slug, sort_order AS sortOrder, is_active AS active FROM categories WHERE is_active = TRUE ORDER BY parent_id IS NOT NULL, parent_id, sort_order, name',
  );
  categories = rows;
  console.log(`Loaded ${categories.length} active categories from MySQL.`);
} catch (error) {
  console.warn(`Using default categories (${error.message}).`);
  categories = defaultCategoriesFromGroups();
} finally {
  if (pool) await pool.end().catch(() => {});
}

const buffer = await buildProductTemplateBuffer(categories);
await writeFile(outputPath, buffer);
console.log(`Excel template written to: ${outputPath}`);
