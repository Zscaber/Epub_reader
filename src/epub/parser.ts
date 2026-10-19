import JSZip from 'jszip';
import DOMPurify from 'dompurify';
import { Book, Chapter } from '../types';

interface ParsedEpub {
  book: Omit<Book, 'id' | 'addedAt' | 'lastReadAt'>;
  chapters: Omit<Chapter, 'id' | 'bookId'>[];
}

interface ManifestItem {
  id: string;
  href: string;
  mediaType: string;
  properties?: string;
}

interface TocEntry {
  title: string;
  href: string;
  order: number;
}

export async function parseEpub(file: File): Promise<ParsedEpub> {
  const zip = await JSZip.loadAsync(file);

  const containerXml = await zip.file('META-INF/container.xml')?.async('text');
  if (!containerXml) {
    throw new Error('EPUB inválido: container.xml não encontrado');
  }

  const opfPath = extractOpfPath(containerXml);
  if (!opfPath) {
    throw new Error('EPUB inválido: caminho do OPF não encontrado');
  }

  const opfDir = opfPath.substring(0, opfPath.lastIndexOf('/') + 1);
  const opfContent = await zip.file(opfPath)?.async('text');
  if (!opfContent) {
    throw new Error('EPUB inválido: arquivo OPF não encontrado');
  }

  const { metadata, manifest, spine, tocId } = parseOpf(opfContent);
  const coverDataUrl = await extractCover(zip, manifest, opfContent, opfDir, spine);

  let chapters = await extractChaptersWithFallbacks(zip, manifest, spine, tocId, opfDir);

  if (chapters.length === 0) {
    chapters = await extractChaptersFromSpine(zip, manifest, spine, opfDir);
  }

  if (chapters.length === 0) {
    throw new Error('EPUB inválido: nenhum capítulo encontrado');
  }

  return {
    book: {
      title: metadata.title || file.name.replace('.epub', ''),
      author: metadata.creator || 'Autor desconhecido',
      language: metadata.language || 'pt',
      description: metadata.description || '',
      coverDataUrl,
      totalChapters: chapters.length,
      filePath: file.name,
    },
    chapters,
  };
}

async function extractChaptersWithFallbacks(
  zip: JSZip,
  manifest: ManifestItem[],
  spine: string[],
  tocId: string | null,
  opfDir: string
): Promise<Omit<Chapter, 'id' | 'bookId'>[]> {
  let chapters = await tryExtractFromNavXhtml(zip, manifest, opfDir);
  if (chapters.length > 0) return chapters;

  if (tocId) {
    chapters = await tryExtractFromNcx(zip, manifest, tocId, opfDir);
    if (chapters.length > 0) return chapters;
  }

  chapters = await tryExtractFromSpineWithModerateFiltering(zip, manifest, spine, opfDir);
  if (chapters.length > 0) return chapters;

  return [];
}

async function tryExtractFromNavXhtml(
  zip: JSZip,
  manifest: ManifestItem[],
  opfDir: string
): Promise<Omit<Chapter, 'id' | 'bookId'>[]> {
  const navItem = manifest.find(m => m.properties?.includes('nav'));
  if (!navItem) return [];

  const navPath = resolvePath(opfDir, navItem.href);
  const navContent = await zip.file(navPath)?.async('text');
  if (!navContent) return [];

  const tocEntries = parseNav(navContent);
  if (tocEntries.length === 0) return [];

  return await buildChaptersFromTocEntries(zip, manifest, tocEntries, opfDir);
}

async function tryExtractFromNcx(
  zip: JSZip,
  manifest: ManifestItem[],
  tocId: string,
  opfDir: string
): Promise<Omit<Chapter, 'id' | 'bookId'>[]> {
  const ncxItem = manifest.find(m => m.id === tocId);
  if (!ncxItem) return [];

  const ncxPath = resolvePath(opfDir, ncxItem.href);
  const ncxContent = await zip.file(ncxPath)?.async('text');
  if (!ncxContent) return [];

  const tocEntries = parseNcx(ncxContent);
  if (tocEntries.length === 0) return [];

  return await buildChaptersFromTocEntries(zip, manifest, tocEntries, opfDir);
}

async function buildChaptersFromTocEntries(
  zip: JSZip,
  manifest: ManifestItem[],
  tocEntries: TocEntry[],
  opfDir: string
): Promise<Omit<Chapter, 'id' | 'bookId'>[]> {
  const chapters: Omit<Chapter, 'id' | 'bookId'>[] = [];
  const entriesByFile = new Map<string, Array<{ entry: TocEntry; fragment: string | null }>>();
  
  for (const entry of tocEntries) {
    const [hrefWithoutFragment, fragment] = entry.href.split('#');
    
    const manifestItem = manifest.find(m => {
      const itemPath = resolvePath(opfDir, m.href);
      const entryPath = resolvePath(opfDir, hrefWithoutFragment);
      return itemPath === entryPath || m.href === hrefWithoutFragment;
    });

    if (!manifestItem || manifestItem.mediaType !== 'application/xhtml+xml') {
      continue;
    }

    const chapterPath = resolvePath(opfDir, manifestItem.href);
    
    if (!entriesByFile.has(chapterPath)) {
      entriesByFile.set(chapterPath, []);
    }
    
    entriesByFile.get(chapterPath)!.push({ entry, fragment: fragment || null });
  }

  for (const [chapterPath, fileEntries] of entriesByFile) {
    const chapterContent = await zip.file(chapterPath)?.async('text');
    if (!chapterContent) continue;

    if (fileEntries.length === 1 && !fileEntries[0].fragment) {
      const bodyHtml = extractBody(chapterContent);
      const textContent = stripHtml(bodyHtml).trim();
      
      if (textContent.length < 30) continue;

      const sanitizedHtml = sanitizeHtml(bodyHtml);
      const htmlWithImages = await resolveImages(sanitizedHtml, zip, opfDir, chapterPath);

      chapters.push({
        index: chapters.length,
        title: fileEntries[0].entry.title.trim(),
        htmlContent: htmlWithImages,
        href: chapterPath,
      });
      continue;
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(chapterContent, 'application/xhtml+xml');
    const body = doc.querySelector('body');
    
    if (!body) continue;

    const fragmentPositions: Array<{
      element: Element;
      entry: TocEntry;
      position: number;
    }> = [];

    for (const { entry, fragment } of fileEntries) {
      if (!fragment) {
        fragmentPositions.push({
          element: body,
          entry,
          position: 0,
        });
        continue;
      }

      let element = doc.getElementById(fragment);
      
      if (!element) {
        element = doc.querySelector(`[name="${fragment}"]`);
      }

      if (element) {
        const position = calculateElementPosition(element, body);
        fragmentPositions.push({ element, entry, position });
      }
    }

    fragmentPositions.sort((a, b) => a.position - b.position);

    for (let i = 0; i < fragmentPositions.length; i++) {
      const current = fragmentPositions[i];
      const next = fragmentPositions[i + 1];
      
      let contentHtml: string;
      
      if (next) {
        contentHtml = extractContentBetween(current.element, next.element, body);
      } else {
        contentHtml = extractContentToEnd(current.element, body);
      }

      const textContent = stripHtml(contentHtml).trim();
      
      if (textContent.length < 30) continue;

      const sanitizedHtml = sanitizeHtml(contentHtml);
      const htmlWithImages = await resolveImages(sanitizedHtml, zip, opfDir, chapterPath);

      chapters.push({
        index: chapters.length,
        title: current.entry.title.trim(),
        htmlContent: htmlWithImages,
        href: chapterPath,
      });
    }
  }

  return chapters;
}

function calculateElementPosition(element: Element, parent: Element): number {
  let position = 0;
  const walker = document.createTreeWalker(parent, NodeFilter.SHOW_ELEMENT);
  
  let node = walker.nextNode() as Element | null;
  while (node) {
    if (node === element) {
      return position;
    }
    position++;
    node = walker.nextNode() as Element | null;
  }
  
  return position;
}

function extractContentBetween(startElement: Element, endElement: Element, parent: Element): string {
  const parts: string[] = [];
  let collecting = false;
  
  const walker = document.createTreeWalker(parent, NodeFilter.SHOW_ELEMENT);
  let node = walker.nextNode() as Element | null;
  
  while (node) {
    if (node === startElement) {
      collecting = true;
      parts.push(node.outerHTML);
    } else if (node === endElement) {
      break;
    } else if (collecting) {
      if (!startElement.contains(node)) {
        parts.push(node.outerHTML);
      }
    }
    node = walker.nextNode() as Element | null;
  }
  
  return parts.join('\n');
}

function extractContentToEnd(startElement: Element, parent: Element): string {
  const parts: string[] = [];
  let collecting = false;
  
  const walker = document.createTreeWalker(parent, NodeFilter.SHOW_ELEMENT);
  let node = walker.nextNode() as Element | null;
  
  while (node) {
    if (node === startElement) {
      collecting = true;
      parts.push(node.outerHTML);
    } else if (collecting) {
      if (!startElement.contains(node)) {
        parts.push(node.outerHTML);
      }
    }
    node = walker.nextNode() as Element | null;
  }
  
  return parts.join('\n');
}

async function tryExtractFromSpineWithModerateFiltering(
  zip: JSZip,
  manifest: ManifestItem[],
  spine: string[],
  opfDir: string
): Promise<Omit<Chapter, 'id' | 'bookId'>[]> {
  const chapters: Omit<Chapter, 'id' | 'bookId'>[] = [];
  let chapterIndex = 0;

  for (const spineItem of spine) {
    const manifestItem = manifest.find(m => m.id === spineItem);
    if (!manifestItem) continue;
    if (manifestItem.mediaType !== 'application/xhtml+xml') continue;

    const hrefLower = manifestItem.href.toLowerCase();
    if (hrefLower.includes('cover') && hrefLower.includes('image')) continue;
    if (hrefLower === 'titlepage.xhtml' || hrefLower === 'title.xhtml') continue;

    const chapterPath = resolvePath(opfDir, manifestItem.href);
    const chapterContent = await zip.file(chapterPath)?.async('text');
    if (!chapterContent) continue;

    const bodyHtml = extractBody(chapterContent);
    const textContent = stripHtml(bodyHtml).trim();

    if (textContent.length < 50) continue;

    const title = extractTitleFromHtml(chapterContent) || `Capítulo ${chapterIndex + 1}`;
    const sanitizedHtml = sanitizeHtml(bodyHtml);
    const htmlWithImages = await resolveImages(sanitizedHtml, zip, opfDir, chapterPath);

    chapters.push({
      index: chapterIndex,
      title: title.trim(),
      htmlContent: htmlWithImages,
      href: manifestItem.href,
    });

    chapterIndex++;
  }

  return chapters;
}

async function extractChaptersFromSpine(
  zip: JSZip,
  manifest: ManifestItem[],
  spine: string[],
  opfDir: string
): Promise<Omit<Chapter, 'id' | 'bookId'>[]> {
  const chapters: Omit<Chapter, 'id' | 'bookId'>[] = [];
  let chapterIndex = 0;

  for (const spineItem of spine) {
    const manifestItem = manifest.find(m => m.id === spineItem);
    if (!manifestItem) continue;
    if (manifestItem.mediaType !== 'application/xhtml+xml') continue;

    const chapterPath = resolvePath(opfDir, manifestItem.href);
    const chapterContent = await zip.file(chapterPath)?.async('text');
    if (!chapterContent) continue;

    const bodyHtml = extractBody(chapterContent);
    const textContent = stripHtml(bodyHtml).trim();

    if (textContent.length < 10) continue;

    const title = extractTitleFromHtml(chapterContent) || `Seção ${chapterIndex + 1}`;
    const sanitizedHtml = sanitizeHtml(bodyHtml);
    const htmlWithImages = await resolveImages(sanitizedHtml, zip, opfDir, chapterPath);

    chapters.push({
      index: chapterIndex,
      title: title.trim(),
      htmlContent: htmlWithImages,
      href: manifestItem.href,
    });

    chapterIndex++;
  }

  return chapters;
}

function extractOpfPath(containerXml: string): string | null {
  const parser = new DOMParser();
  const doc = parser.parseFromString(containerXml, 'application/xml');
  
  let rootfile = doc.querySelector('rootfile');
  
  if (!rootfile) {
    const allElements = doc.getElementsByTagName('*');
    for (const el of Array.from(allElements)) {
      if (el.localName === 'rootfile') {
        rootfile = el;
        break;
      }
    }
  }
  
  return rootfile?.getAttribute('full-path') || null;
}

interface EpubMetadata {
  title: string;
  creator: string;
  language: string;
  description: string;
}

function parseOpf(opfContent: string): {
  metadata: EpubMetadata;
  manifest: ManifestItem[];
  spine: string[];
  tocId: string | null;
} {
  const parser = new DOMParser();
  const doc = parser.parseFromString(opfContent, 'application/xml');

  const metadata: EpubMetadata = {
    title: getTextContent(doc, 'title') || '',
    creator: getTextContent(doc, 'creator') || '',
    language: getTextContent(doc, 'language') || '',
    description: getTextContent(doc, 'description') || '',
  };

  const manifest: ManifestItem[] = [];
  const allElements = doc.getElementsByTagName('*');
  
  let inManifest = false;
  let inSpine = false;
  const spine: string[] = [];
  let tocId: string | null = null;
  
  for (const el of Array.from(allElements)) {
    const localName = el.localName;
    
    if (localName === 'manifest') {
      inManifest = true;
      inSpine = false;
      continue;
    }
    if (localName === 'spine') {
      inSpine = true;
      inManifest = false;
      tocId = el.getAttribute('toc') || null;
      continue;
    }
    if (localName === 'metadata' || localName === 'guide') {
      inManifest = false;
      inSpine = false;
      continue;
    }
    
    if (inManifest && localName === 'item') {
      manifest.push({
        id: el.getAttribute('id') || '',
        href: el.getAttribute('href') || '',
        mediaType: el.getAttribute('media-type') || '',
        properties: el.getAttribute('properties') || undefined,
      });
    }
    
    if (inSpine && localName === 'itemref') {
      const idref = el.getAttribute('idref');
      if (idref) spine.push(idref);
    }
  }

  return { metadata, manifest, spine, tocId };
}

function getTextContent(doc: Document, tagName: string): string {
  const nsElements = doc.getElementsByTagNameNS('http://purl.org/dc/elements/1.1/', tagName);
  if (nsElements.length > 0) {
    return nsElements[0].textContent || '';
  }
  return '';
}

function parseNcx(ncxContent: string): TocEntry[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(ncxContent, 'application/xml');
  const entries: TocEntry[] = [];

  const navPoints = doc.querySelectorAll('navPoint');
  navPoints.forEach((np, index) => {
    const label = np.querySelector('navLabel > text')?.textContent || '';
    const src = np.querySelector('content')?.getAttribute('src') || '';
    if (label && src) {
      entries.push({ title: label, href: src, order: index });
    }
  });

  return entries;
}

function parseNav(navContent: string): TocEntry[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(navContent, 'application/xhtml+xml');
  const entries: TocEntry[] = [];

  const navEls = doc.querySelectorAll('nav');
  let tocNav: Element | null = null;
  
  for (const nav of navEls) {
    const type = nav.getAttribute('epub:type') || nav.getAttributeNS('http://www.idpf.org/2007/ops', 'type');
    if (type?.includes('toc')) {
      tocNav = nav;
      break;
    }
  }

  if (!tocNav) {
    tocNav = doc.querySelector('nav');
  }

  if (!tocNav) return entries;

  const links = tocNav.querySelectorAll('a');
  links.forEach((link, index) => {
    const title = link.textContent || '';
    const href = link.getAttribute('href') || '';
    if (title && href) {
      entries.push({ title: title.trim(), href, order: index });
    }
  });

  return entries;
}

function extractTitleFromHtml(html: string): string | null {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'application/xhtml+xml');
  
  const h1 = doc.querySelector('h1');
  if (h1?.textContent?.trim()) return h1.textContent.trim();
  
  const h2 = doc.querySelector('h2');
  if (h2?.textContent?.trim()) return h2.textContent.trim();
  
  const title = doc.querySelector('title');
  if (title?.textContent?.trim()) return title.textContent.trim();
  
  return null;
}

function extractBody(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'application/xhtml+xml');
  const body = doc.querySelector('body');
  return body?.innerHTML || html;
}

function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p', 'br', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'em', 'strong', 'i', 'b', 'u', 's', 'sup', 'sub',
      'a', 'span', 'div', 'blockquote', 'pre', 'code',
      'ul', 'ol', 'li', 'dl', 'dt', 'dd',
      'img', 'figure', 'figcaption',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
      'hr', 'section', 'article', 'aside',
    ],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'class', 'id', 'colspan', 'rowspan'],
    FORBID_TAGS: ['script', 'style', 'iframe', 'form', 'input', 'button'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
  });
}

async function resolveImages(
  html: string,
  zip: JSZip,
  opfDir: string,
  chapterPath: string
): Promise<string> {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  
  const images = doc.querySelectorAll('img');
  
  for (const img of Array.from(images)) {
    const src = img.getAttribute('src');
    if (!src) continue;
    
    try {
      const imagePath = resolvePath(getDir(chapterPath), src);
      const imageFile = zip.file(imagePath);
      
      if (imageFile) {
        const blob = await imageFile.async('blob');
        const dataUrl = await blobToDataUrl(blob);
        img.setAttribute('src', dataUrl);
      }
    } catch (e) {
      console.warn('Failed to resolve image:', src, e);
    }
  }
  
  return doc.querySelector('div')?.innerHTML || html;
}

async function extractCover(
  zip: JSZip,
  manifest: ManifestItem[],
  opfContent: string,
  opfDir: string,
  spine?: string[]
): Promise<string | null> {
  const parser = new DOMParser();
  const doc = parser.parseFromString(opfContent, 'application/xml');

  // Método 1: Meta tag cover (EPUB 2)
  const metaCover = doc.querySelector('meta[name="cover"]');
  if (metaCover) {
    const coverId = metaCover.getAttribute('content');
    const coverItem = manifest.find(m => m.id === coverId);
    if (coverItem) {
      return await getImageDataUrl(zip, opfDir, coverItem.href);
    }
  }

  // Método 2: Propriedade cover-image (EPUB 3)
  const coverItem = manifest.find(m => m.properties?.includes('cover-image'));
  if (coverItem) {
    return await getImageDataUrl(zip, opfDir, coverItem.href);
  }

  // Método 3: Fallback - procurar primeira imagem nos documentos XHTML
  if (spine && spine.length > 0) {
    const coverFromContent = await extractCoverFromContent(zip, manifest, spine, opfDir);
    if (coverFromContent) {
      return coverFromContent;
    }
  }

  return null;
}

async function extractCoverFromContent(
  zip: JSZip,
  manifest: ManifestItem[],
  spine: string[],
  opfDir: string
): Promise<string | null> {
  const parser = new DOMParser();

  console.log('[extractCoverFromContent] Iniciando fallback de extração de capa');
  console.log('[extractCoverFromContent] Spine tem', spine.length, 'itens');

  // Percorrer os primeiros documentos do spine (geralmente a capa está no início)
  for (let i = 0; i < Math.min(spine.length, 3); i++) {
    const spineItem = spine[i];
    console.log(`[extractCoverFromContent] Processando spine item ${i}: ${spineItem}`);
    
    const manifestItem = manifest.find(m => m.id === spineItem);
    
    if (!manifestItem) {
      console.log(`[extractCoverFromContent] Item não encontrado no manifesto`);
      continue;
    }
    
    if (manifestItem.mediaType !== 'application/xhtml+xml') {
      console.log(`[extractCoverFromContent] Item não é XHTML: ${manifestItem.mediaType}`);
      continue;
    }

    const chapterPath = resolvePath(opfDir, manifestItem.href);
    console.log(`[extractCoverFromContent] Caminho do documento: ${chapterPath}`);
    
    const chapterContent = await zip.file(chapterPath)?.async('text');
    
    if (!chapterContent) {
      console.log(`[extractCoverFromContent] Documento não encontrado no ZIP`);
      continue;
    }

    console.log(`[extractCoverFromContent] Documento carregado, tamanho: ${chapterContent.length} bytes`);

    try {
      const doc = parser.parseFromString(chapterContent, 'application/xhtml+xml');
      const body = doc.querySelector('body');
      
      if (!body) {
        console.log(`[extractCoverFromContent] Body não encontrado no documento`);
        continue;
      }

      console.log(`[extractCoverFromContent] Body encontrado, procurando primeira imagem...`);

      // Procurar a primeira imagem no documento
      const firstImage = body.querySelector('img');
      
      if (!firstImage) {
        console.log(`[extractCoverFromContent] Nenhuma imagem encontrada no documento`);
        continue;
      }

      const imgSrc = firstImage.getAttribute('src');
      console.log(`[extractCoverFromContent] Imagem encontrada com src: ${imgSrc}`);
      
      if (!imgSrc) {
        console.log(`[extractCoverFromContent] Imagem não tem atributo src`);
        continue;
      }

      // Resolver o caminho relativo da imagem
      const imageDir = getDir(chapterPath);
      console.log(`[extractCoverFromContent] Diretório do documento: "${imageDir}"`);
      
      const imagePath = resolvePath(imageDir, imgSrc);
      console.log(`[extractCoverFromContent] Caminho da imagem resolvido: ${imagePath}`);
      
      // Tentar carregar a imagem
      const imageFile = zip.file(imagePath);
      
      if (!imageFile) {
        console.log(`[extractCoverFromContent] Arquivo da imagem não encontrado no ZIP`);
        continue;
      }

      console.log(`[extractCoverFromContent] Arquivo da imagem encontrado, convertendo para blob...`);
      const blob = await imageFile.async('blob');
      
      console.log(`[extractCoverFromContent] Blob criado, tipo: "${blob.type}", tamanho: ${blob.size} bytes`);
      
      // Validar se é uma imagem válida (verificar tipo ou extensão)
      const isImage = blob.type.startsWith('image/') || 
                      imagePath.toLowerCase().endsWith('.jpg') ||
                      imagePath.toLowerCase().endsWith('.jpeg') ||
                      imagePath.toLowerCase().endsWith('.png') ||
                      imagePath.toLowerCase().endsWith('.gif');
      
      if (isImage) {
        console.log(`[extractCoverFromContent] Imagem válida, convertendo para data URL...`);
        const dataUrl = await blobToDataUrl(blob);
        console.log(`[extractCoverFromContent] Data URL criado, tamanho: ${dataUrl.length} caracteres`);
        return dataUrl;
      } else {
        console.log(`[extractCoverFromContent] Arquivo não é uma imagem válida`);
      }
    } catch (error) {
      console.error(`[extractCoverFromContent] Erro ao processar documento:`, error);
      // Continuar para o próximo documento se houver erro
      continue;
    }
  }

  console.log(`[extractCoverFromContent] Fallback falhou, nenhuma capa encontrada`);
  return null;
}

async function getImageDataUrl(zip: JSZip, opfDir: string, href: string): Promise<string | null> {
  try {
    const path = resolvePath(opfDir, href);
    const file = zip.file(path);
    if (!file) return null;
    const blob = await file.async('blob');
    return await blobToDataUrl(blob);
  } catch {
    return null;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function resolvePath(base: string, relative: string): string {
  if (relative.startsWith('/')) return relative.substring(1);
  
  const baseParts = base.split('/').filter(Boolean);
  baseParts.pop();
  
  const relParts = relative.split('/');
  
  for (const part of relParts) {
    if (part === '..') {
      baseParts.pop();
    } else if (part !== '.' && part !== '') {
      baseParts.push(part);
    }
  }
  
  return baseParts.join('/');
}

function getDir(filePath: string): string {
  const lastSlash = filePath.lastIndexOf('/');
  return lastSlash >= 0 ? filePath.substring(0, lastSlash + 1) : '';
}

function stripHtml(html: string): string {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
}
