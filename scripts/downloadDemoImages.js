
const fs = require('node:fs/promises');
const path = require('node:path');

const API = 'https://commons.wikimedia.org/w/api.php';

const outputDir = path.resolve(
    __dirname,
    '../frontend/public/demo'
);

const categories = [
    { query: 'living room interior', name: 'salon', count: 5 },
    { query: 'modern kitchen interior', name: 'cocina', count: 3 },
    { query: 'bedroom interior', name: 'dormitorio', count: 3 },
    { query: 'bathroom interior', name: 'bano', count: 2 },
    { query: 'apartment terrace', name: 'terraza', count: 2 },
   { query: 'house', name: 'casa', count: 2 },
    { query: 'office interior', name: 'oficina', count: 1 },
    { query: 'retail shop interior', name: 'local', count: 1 },
    { query: 'parking garage interior', name: 'garaje', count: 1 }
];

const allowedLicenses = new Set([
    'CC0',
    'CC0 1.0',
    'CC BY 4.0',
    'CC BY 3.0',
    'CC BY 2.5',
    'CC BY 2.0',
    'CC BY 1.0'
]);

const headers = {
    'User-Agent': 'RealistaDemoImageDownloader/1.0 (https://github.com/fgaletic/realista)'
};

const usedImages = new Set();

let attributions = [
    '# Demo image attributions',
    '',
    'Illustrative images for fictional property listings.',
    'These photographs do not depict the actual advertised properties.',
    ''
];

function cleanText(text = '') {
    return text.replace(/<[^>]*>/g, '').trim();
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function searchImagesOnce(query) {
    const params = new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrsearch: `${query} filetype:bitmap`,
        gsrnamespace: '6',
        gsrlimit: '20',
        prop: 'imageinfo',
        iiprop: 'url|extmetadata|mime',
        iiurlwidth: '800',
        format: 'json'
    });

    const response = await fetch(
        `${API}?${params}`,
        { headers }
    );

    if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();

    if (data.error) {
        throw new Error(data.error.info);
    }

    return Object.values(data.query?.pages || {})
        .sort((a, b) => a.index - b.index);
}
async function searchImages(query) {
    const maxAttempts = 4;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            return await searchImagesOnce(query);
        } catch (error) {
            if (attempt === maxAttempts) {
                throw error;
            }

            const waitTime = 5000 * attempt;

            console.log(
                `Search failed: ${query}. Retrying in ${waitTime / 1000}s`
            );

            await delay(waitTime);
        }
    }
}
async function downloadImages(category) {
    let downloaded = 0;

const files = await fs.readdir(outputDir);

for (const file of files) {
    if (
        file.startsWith(`${category.name}-`) &&
        file.endsWith('.jpg')
    ) {
        downloaded++;
    }
}

if (downloaded >= category.count) {
    console.log(`${category.name}: already completed`);
    return downloaded;
}

const pages = await searchImages(category.query);

    for (const page of pages) {
        if (downloaded >= category.count) break;

        const info = page.imageinfo?.[0];

        if (!info) continue;

        const metadata = info.extmetadata || {};
        const license = metadata.LicenseShortName?.value;
        const author = cleanText(metadata.Artist?.value);
        const licenseUrl = metadata.LicenseUrl?.value;
        const source = info.descriptionurl;

        if (!allowedLicenses.has(license)) continue;
        if (!author || !licenseUrl || !source) continue;
        if (metadata.Restrictions?.value) continue;
        if (usedImages.has(page.pageid)) continue;
        if (attributions.includes(`- Source: ${source}`)) continue;
        if (info.mime !== 'image/jpeg') continue;
        if (!info.thumburl) continue;

        const number = String(downloaded + 1)
            .padStart(2, '0');

        const filename = `${category.name}-${number}.jpg`;

        await delay(1500);

        const response = await fetch(info.thumburl, {
            headers
        });

        if (!response.ok) {
            console.log(`Download skipped: ${response.status}`);
            continue;
        }

        const buffer = Buffer.from(
            await response.arrayBuffer()
        );

        if (buffer[0] !== 0xff || buffer[1] !== 0xd8) {
            continue;
        }

        await fs.writeFile(
            path.join(outputDir, filename),
            buffer
        );

        usedImages.add(page.pageid);

        attributions.push(
            `## ${filename}`,
            `- Original: ${page.title}`,
            `- Author: ${author}`,
            `- License: ${license}`,
            `- License URL: ${licenseUrl}`,
            `- Source: ${source}`,
            '- Modification: resized thumbnail (800px width).',
            ''
        );

        downloaded++;

        console.log(
            `Downloaded: ${filename} (${Math.round(buffer.length / 1024)} KB)`
        );
    }

    console.log(
        `${category.name}: ${downloaded}/${category.count}`
    );

    return downloaded;
}
async function loadExistingAttributions() {
    const filePath = path.join(outputDir, 'ATTRIBUTIONS.md');

    try {
        const content = await fs.readFile(filePath, 'utf-8');

        attributions = content.trimEnd().split('\n');
        attributions.push('');

        console.log('Existing attributions loaded');
    } catch (error) {
        if (error.code !== 'ENOENT') {
            throw error;
        }

        console.log('No previous attributions found');
    }
}
async function main() {
    await fs.mkdir(outputDir, { recursive: true });
    await loadExistingAttributions();
    let total = 0;

    for (const category of categories) {
        try {
            total += await downloadImages(category);
        } catch (error) {
            console.error(category.name, error.message);
        } finally {
            await fs.writeFile(
                path.join(outputDir, 'ATTRIBUTIONS.md'),
                attributions.join('\n')
            );
        }

        await delay(1500);
    }

    console.log(`Total images available: ${total}/20`);
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
