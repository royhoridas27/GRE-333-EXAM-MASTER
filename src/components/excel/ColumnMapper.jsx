import React from 'react';
const fields=['word','mnemonic','meaning','synonym','antonym'];
export default function ColumnMapper({headers,mapping,onChange}){return <div className="mapper-grid">{fields.map(f=><label key={f} className="map-field"><span>{f}<small>{f==='word'?'required':'optional'}</small></span><select value={mapping[f]} onChange={e=>onChange({...mapping,[f]:Number(e.target.value)})}><option value={-1}>— Not mapped —</option>{headers.map((h,i)=><option value={i} key={i}>{h}</option>)}</select></label>)}</div>}
