// Reads the first sheet of an .xlsx file into rows of text, with no dependency. A workbook is a ZIP of XML
// parts: the central directory at the end of the file lists each part, node:zlib inflates it, and the
// sheet's cells point into the shared strings. Formulas are read as their saved value, never run.
import zlib from 'node:zlib';

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;

/** Pure: every part of a ZIP buffer, by name: { name → Buffer }. Only stored and deflated parts. */
export function unzip(buffer) {
  // The end-of-central-directory record sits in the last 22 bytes, or up to 64 KB earlier when the ZIP has a comment.
  let eocd = -1;
  for (let at = buffer.length - 22; at >= Math.max(0, buffer.length - 22 - 0xffff); at -= 1) {
    if (buffer.readUInt32LE(at) === EOCD) { eocd = at; break; }
  }
  if (eocd < 0) throw new Error('not an .xlsx file: no ZIP directory found');
  const count = buffer.readUInt16LE(eocd + 10);
  let at = buffer.readUInt32LE(eocd + 16);
  const parts = {};
  for (let index = 0; index < count; index += 1) {
    if (buffer.readUInt32LE(at) !== CENTRAL) throw new Error('not an .xlsx file: a broken ZIP directory');
    const method = buffer.readUInt16LE(at + 10);
    const size = buffer.readUInt32LE(at + 20);
    const nameLength = buffer.readUInt16LE(at + 28);
    const extraLength = buffer.readUInt16LE(at + 30);
    const commentLength = buffer.readUInt16LE(at + 32);
    const localAt = buffer.readUInt32LE(at + 42);
    const name = buffer.toString('utf8', at + 46, at + 46 + nameLength);
    if (buffer.readUInt32LE(localAt) !== LOCAL) throw new Error(`not an .xlsx file: ${name} has no local header`);
    const dataAt = localAt + 30 + buffer.readUInt16LE(localAt + 26) + buffer.readUInt16LE(localAt + 28);
    const data = buffer.subarray(dataAt, dataAt + size);
    if (method === 0) parts[name] = data;
    else if (method === 8) parts[name] = zlib.inflateRawSync(data);
    at += 46 + nameLength + extraLength + commentLength;
  }
  return parts;
}

const decode = (text) => text.replace(/&lt;/gu, '<').replace(/&gt;/gu, '>').replace(/&quot;/gu, '"').replace(/&apos;/gu, "'")
  .replace(/&#(\d+);/gu, (_, code) => String.fromCodePoint(Number(code))).replace(/&amp;/gu, '&');
// A rich-text string is split into runs, each with its own <t>: the cell's text is all of them joined.
const textOf = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/gu)].map((match) => decode(match[1])).join('');

/** Pure: a column's letters (AB) as a 0-based index. */
export function columnIndex(letters) {
  return [...letters].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;
}

/** Pure: the first sheet of a workbook buffer as rows of strings, the header row first. Empty cells are ''. */
export function readXlsx(buffer) {
  const parts = unzip(buffer);
  const text = (name) => (parts[name] ? parts[name].toString('utf8') : null);
  const shared = [...(text('xl/sharedStrings.xml') ?? '').matchAll(/<si>([\s\S]*?)<\/si>/gu)].map((match) => textOf(match[1]));
  // The first sheet is the one the workbook lists first, wherever its file is.
  const firstId = /<sheet\b[^>]*\br:id="([^"]+)"/u.exec(text('xl/workbook.xml') ?? '')?.[1];
  const target = firstId && new RegExp(`<Relationship\\b[^>]*Id="${firstId}"[^>]*Target="([^"]+)"`, 'u').exec(text('xl/_rels/workbook.xml.rels') ?? '')?.[1];
  const sheetName = target ? `xl/${target.replace(/^\/?xl\//u, '')}` : 'xl/worksheets/sheet1.xml';
  const sheet = text(sheetName);
  if (sheet == null) throw new Error(`the workbook has no first sheet (${sheetName})`);
  const rows = [];
  for (const row of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/gu)) {
    const cells = [];
    for (const cell of row[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/gu)) {
      const attributes = cell[1];
      const ref = /\br="([A-Z]+)\d+"/u.exec(attributes)?.[1];
      const type = /\bt="([^"]+)"/u.exec(attributes)?.[1] ?? 'n';
      const body = cell[2] ?? '';
      const raw = /<v>([\s\S]*?)<\/v>/u.exec(body)?.[1];
      const value = type === 's' ? shared[Number(raw)] ?? ''
        : type === 'inlineStr' ? textOf(body)
          : type === 'b' ? (raw === '1' ? 'true' : 'false')
            : raw == null ? '' : decode(raw);
      cells[ref ? columnIndex(ref) : cells.length] = value;
    }
    rows.push(Array.from(cells, (value) => value ?? ''));
  }
  return rows;
}
