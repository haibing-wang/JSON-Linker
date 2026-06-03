import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Helper for __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Paths
const inputFile = path.join(__dirname, 'universities.json');
const outputFile = path.join(__dirname, 'data.json');

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-');
}

try {
  console.log('Reading universities.json...');
  const rawData = fs.readFileSync(inputFile, 'utf8');
  const universities = JSON.parse(rawData);

  console.log(`Processing ${universities.length} items...`);

  const projects = universities
    .filter(u => u.status === 'active')
    .map((u, index) => {
      const idBase = u.en_title || u.title;
      const id = `${slugify(idBase)}-${Math.random().toString(36).substring(2, 7)}`;
      const homepage = u.official_website || '';

      return {
        id: id,
        name: u.title,
        homepage: homepage,
        urls: [
          { name: '招生页', url: '', tag: 'admissions', status: 'pending' },
          { name: '総合型選抜', url: '', tag: 'sougou', status: 'pending' },
          { name: '学校推薦型選抜', url: '', tag: 'suisen', status: 'pending' },
          { name: '一般選抜', url: '', tag: 'ippan', status: 'pending' },
          { name: '特別型选抜', url: '', tag: 'tokubetsu', status: 'pending' },
          { name: 'その他選抜', url: '', tag: 'others', status: 'pending' }
        ],
        meta: {
          createdAt: new Date().toISOString(),
          lastChecked: null
        }
      };
    });

  const result = {
    version: "1.2",
    projects: projects
  };

  fs.writeFileSync(outputFile, JSON.stringify(result, null, 2));
  console.log(`Successfully generated data.json with ${projects.length} projects.`);
  console.log(`Output path: ${outputFile}`);

} catch (error) {
  console.error('Error generating data.json:', error);
  process.exit(1);
}
