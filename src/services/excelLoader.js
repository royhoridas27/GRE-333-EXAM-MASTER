import * as XLSX from 'xlsx';
export async function parseSpreadsheet(file){
  const buffer = file instanceof ArrayBuffer ? file : await file.arrayBuffer();
  const book=XLSX.read(buffer,{type:'array',cellDates:false});
  const sheet=book.Sheets[book.SheetNames[0]];
  if(!sheet) throw new Error('The workbook has no worksheets.');
  const rows=XLSX.utils.sheet_to_json(sheet,{header:1,defval:'',raw:false});
  if(rows.length<1) throw new Error('The selected sheet is empty.');
  const headers=(rows[0]||[]).map((h,i)=>String(h??'').trim()||`Column ${i+1}`);
  return {headers, rows:rows.slice(1).map((cells,index)=>({cells,originalRow:index+2})), sheetName:book.SheetNames[0]};
}
export function repairTextEncoding(value){const text=String(value??'');if(!/[àÃÂ](?:¦|§|©|¨|\w)/.test(text))return text;try{const points=[...text].map(ch=>ch.codePointAt(0));if(points.some(code=>code>255))return text;const decoded=new TextDecoder('utf-8',{fatal:false}).decode(new Uint8Array(points));const bn=(decoded.match(/[\u0980-\u09FF]/g)||[]).length;return bn?decoded:text;}catch{return text;}}
export function splitTerms(value){return repairTextEncoding(value).split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean);}
