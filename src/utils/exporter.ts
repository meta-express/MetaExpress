import { StockMetadataResult, PlatformId } from '../types';
import { PLATFORMS } from '../data/platforms';

/**
 * Clean string for CSV fields
 */
function escapeCsv(field: string | number | undefined): string {
  if (field === undefined || field === null) return '""';
  const str = String(field).replace(/"/g, '""');
  return `"${str}"`;
}

/**
 * Generate standard CSV with format: filename, title, description, keywords
 */
export function generateStandardCsv(results: StockMetadataResult[]): string {
  const rows: string[] = [];

  // If results are all prompt items, export clean prompt CSV
  const isAllPrompts = results.length > 0 && results.every(r => r.mode === 'prompts' || Boolean(r.prompt));
  if (isAllPrompts) {
    return generatePromptCsv(results);
  }

  // Header row
  rows.push(['filename', 'title', 'description', 'keywords'].map(h => escapeCsv(h)).join(','));

  // Data rows
  results.forEach(res => {
    const filename = res.fileName;
    const title = res.title || '';
    const description = res.description || '';
    const keywordsStr = (res.keywords || []).join(', ');

    const rowFields = [filename, title, description, keywordsStr];
    rows.push(rowFields.map(f => escapeCsv(f)).join(','));
  });

  return rows.join('\n');
}

/**
 * Generate clean Prompt CSV with format: filename, prompt, negative_prompt
 */
export function generatePromptCsv(results: StockMetadataResult[]): string {
  const rows: string[] = [];
  rows.push(['filename', 'prompt', 'negative_prompt'].map(h => escapeCsv(h)).join(','));

  results.forEach(res => {
    const filename = res.fileName;
    const prompt = res.prompt || res.description || '';
    const negativePrompt = res.negativePrompt || '';

    const rowFields = [filename, prompt, negativePrompt];
    rows.push(rowFields.map(f => escapeCsv(f)).join(','));
  });

  return rows.join('\n');
}

/**
 * Export prompts as Midjourney /imagine format TXT
 */
export function generatePromptTxt(results: StockMetadataResult[]): string {
  return results.map((res, i) => {
    const promptText = res.prompt || res.description || '';
    const negText = res.negativePrompt ? ` --no ${res.negativePrompt}` : '';
    return `[${i + 1}] ${res.fileName}
/imagine prompt: ${promptText}${negText}
`;
  }).join('\n');
}

/**
 * Generate CSV string tailored for specific platform or standard
 */
export function generatePlatformCsv(results: StockMetadataResult[], platformId: PlatformId): string {
  const config = PLATFORMS[platformId] || PLATFORMS.adobe;
  const rows: string[] = [];

  // Header row
  rows.push(config.csvHeaders.map(h => escapeCsv(h)).join(','));

  // Data rows
  results.forEach(res => {
    const title = res.title;
    const description = res.description;
    const keywordsStr = res.keywords.join(', ');
    const filename = res.fileName;

    let rowFields: string[] = [];

    switch (platformId) {
      case 'adobe':
        // ['Filename', 'Title', 'Keywords', 'Category', 'Releases']
        rowFields = [
          filename,
          title,
          keywordsStr,
          res.visionData?.category || '1', // Default category index or name
          '', // Releases
        ];
        break;

      case 'shutterstock':
        // ['Filename', 'Description', 'Keywords', 'Categories', 'Illustration', 'Mature Content', 'Editorial']
        rowFields = [
          filename,
          description || title,
          keywordsStr,
          res.visionData?.category || 'Technology, Business',
          res.mediaType === 'illustration' || res.mediaType === 'vector' ? 'Yes' : 'No',
          'No', // Mature
          'No', // Editorial
        ];
        break;

      case 'freepik':
        // ['File Name', 'Title', 'Tags']
        rowFields = [
          filename,
          title,
          res.keywords.slice(0, 30).join(', '),
        ];
        break;

      case 'getty':
        // ['File Name', 'Caption', 'Keywords', 'Date Created', 'Country', 'State/Province', 'City']
        rowFields = [
          filename,
          description || title,
          keywordsStr,
          new Date().toISOString().split('T')[0],
          'United States',
          '',
          '',
        ];
        break;

      case 'istock':
        // ['Filename', 'Title', 'Description', 'Keywords', 'Country']
        rowFields = [
          filename,
          title,
          description,
          keywordsStr,
          'United States',
        ];
        break;

      case 'dreamstime':
        // ['Image Name', 'Title', 'Description', 'Keywords', 'Category 1', 'Category 2']
        rowFields = [
          filename,
          title,
          description,
          keywordsStr,
          res.visionData?.category || 'Technology',
          'Business',
        ];
        break;

      case 'vecteezy':
        // ['filename', 'title', 'keywords', 'license_type']
        rowFields = [
          filename,
          title,
          keywordsStr,
          'Free/Pro',
        ];
        break;

      case '123rf':
      case 'alamy':
      default:
        // Standard ['filename', 'title', 'description', 'keywords']
        rowFields = [
          filename,
          title,
          description,
          keywordsStr,
        ];
        break;
    }

    rows.push(rowFields.map(f => escapeCsv(f)).join(','));
  });

  return rows.join('\n');
}

/**
 * Trigger browser file download
 */
export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Export results as TXT format
 */
export function generateTxtExport(results: StockMetadataResult[]): string {
  return results.map((res, i) => {
    return `[ITEM ${i + 1}] - ${res.fileName}
Title: ${res.title}
Description: ${res.description}
Keywords (${res.keywords.length}): ${res.keywords.join(', ')}
SEO Score: ${res.seoScore}/100 | Commercial Score: ${res.commercialScore}/100
Category: ${res.visionData?.category || 'General'}
--------------------------------------------------------------------------------
`;
  }).join('\n');
}

/**
 * Export results as JSON
 */
export function generateJsonExport(results: StockMetadataResult[]): string {
  return JSON.stringify(results, null, 2);
}
