const marks={
 arrow:'M4 12h16m-7-7 7 7-7 7',close:'M5 5l14 14M19 5 5 19',back:'M19 12H5m7-7-7 7 7 7',
 check:'m4 12 5 5L20 6',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 6v6l4 2',
 pin:'M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 0 1 14 0ZM14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
 sliders:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
 share:'M12 15V3m-5 5 5-5 5 5M4 12v7q0 2 2 2h12q2 0 2-2v-7',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1Zm0 0v14',
 swap:'M3 7h17l-4-4M21 17H4l4 4',reset:'M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6',
 receipt:'M5 3l2 2 2-2 3 2 3-2 2 2 2-2v18l-2-2-2 2-3-2-3 2-2-2-2 2ZM9 10h6m-6 4h4',
 download:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',
 lock:'M6 10h12q1 0 1 1v9H5v-9q0-1 1-1ZM8 10V7a4 4 0 0 1 8 0v3M12 14v2',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',dot:'M12 8v5m0 3v.1M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2',
 leaf:'M4 16c0-7 4-10 17-13 0 12-3 18-12 17M3 21l12-12',
 external:'M14 4h6v6m0-6L9 15M9 5H4v15h15v-5',copy:'M5 16H3V3h13v2M8 8h13v13H8Z'
}
export function icon(name){
  return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+marks[name]+'"/></svg>'
}
// Draw the actual piece type, so the crate strip remains legible in grayscale.
export function dishes(type,kind){
  const plate=kind==='sets'&&type==='a'
  const disc='<path d="M4 0q1 8 8 9 20 4 40 0 6-1 8-9z" fill="currentColor"/><path d="M12 6q19 5 40 0M18 7l5 2" stroke="white" fill="none" stroke-width="1.6"/><ellipse cx="32" cy="0" rx="28" ry="6" fill="white" stroke="currentColor" stroke-width="2.3"/>'
  const stack=[32,26,20,14].map(y=>'<g transform="translate(0 '+y+')">'+disc+'</g>').join('')+'<ellipse cx="32" cy="14" rx="20" ry="3" stroke="currentColor" fill="none" stroke-width="1.15"/>'
  const cup='<path d="M1 3h24l-3.5 29q-9 5-17 0z" fill="currentColor"/><path d="M5 5l3 26 3 1L10 6zm12 26 3-26h1l-2 25" fill="white"/><ellipse cx="13" cy="4" rx="12.3" ry="3.5" stroke="currentColor" stroke-width="2" fill="white"/>'
  const group='<g transform="translate(6 6)">'+cup+'</g><g transform="translate(31 11)">'+cup+'</g>'
  return '<svg aria-hidden="true" class="dishes" viewBox="0 0 64 48">'+(plate?stack:kind==='cups'&&type==='a'?'<g transform="translate(5 12) scale(.83 .68)">'+group+'</g>':group)+'</svg>'
}
