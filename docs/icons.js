const paths={
 gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8C2 8 5 0 9 4l3 4c10 0 7-8 3-4l-3 4Z"/>',
 dog:'<path d="M5 12 13 4a5 5 0 0 1 7 7l-9 9a5 5 0 0 1-7-7L5 12ZM4 17 17 4m-9 16L20 8M7 14l4 1-1-5 5 1-1-4"/>',
 platter:'<path d="M2 18h20M4 15a8 8 0 0 1 16 0H4ZM12 7V4m-2 0h4"/>',
 home:'<path d="m3 10 9-7 9 7v10H15v-6H9v6H3Z"/>',
 pause:'<path d="M8 6v12m8-12v12" stroke-width="3"/>',
 play:'<path d="M7 4v16l12-8Z" fill="currentColor"/>',
 flame:'<path d="M13 2c1 4-1 6-2 8 0-3-2-4-2-4-1 4-5 6-5 10a8 8 0 0 0 16 0c0-5-4-8-4-8s1 4-1 5c1-5-1-9-2-11Z"/><path d="M12 20c-3 0-4-3-2-5l2-3c0 2 1 3 2 4 2 2 0 4-2 4Z"/>',
 burger:'<path d="M3 10c0-4 4-7 9-7s9 3 9 7H3Zm0 7h18c0 3-2 4-4 4H7c-2 0-4-1-4-4Z"/><path d="m2 14 4-1 4 2 4-2 4 1 4-1"/>',
 menu:'<path d="M4 5h2m4 0h10M4 12h2m4 0h10M4 19h2m4 0h10"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.7"/><rect x="14" y="3" width="7" height="7" rx="1.7"/><rect x="3" y="14" width="7" height="7" rx="1.7"/><rect x="14" y="14" width="7" height="7" rx="1.7"/>',
 bag:'<path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>',
 receipt:'<path d="m5 3 2 1.5L9 3l3 1.5L15 3l2 1.5L19 3v18l-3-1.5-4 1.5-4-1.5L5 21V3Z"/><path d="M9 9h6M9 13h6"/>',
 heart:'<path d="M20.3 5.5a5 5 0 0 0-7 .1L12 7l-1.3-1.4a5 5 0 0 0-7.1 7L12 21l8.4-8.4a5 5 0 0 0-.1-7.1Z"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',
 check:'<path d="m4 12 5 5L20 6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 fries:'<path d="m4 10 2 11h12l2-11c-5 3-11 3-16 0Z"/><path d="M6 11V5h3v7m0-1V3h3v9m0-1V5h3v7m0-1V4h3v7"/>',
 cup:'<path d="m5 8 2 13h10l2-13H5Zm-1 0h16M12 8l2-6h4"/>',
 combo:'<path d="M2 14c0-3 3-5 7-5s7 2 7 5H2Zm0 3h14c0 2-2 4-4 4H6c-2 0-4-2-4-4Z"/><path d="m14 7 1 2m3 12h2l2-14h-9m4 0 2-5h3"/>',
 shop:'<path d="m3 9 2-5h14l2 5M4 12v8h16v-8M3 9c0 4 5 4 6 1 1 3 5 3 6 0 1 3 6 3 6-1Z"/>',
 truck:'<path d="M2 6h12v11H2V6Zm12 4h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
 back:'<path d="m14 5-7 7 7 7"/>',bin:'<path d="M3 6h18m-15 0 1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7"/>',
 pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>'
};
export function icon(name,size=20){return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||'')+'</svg>'}
export function mark(){return '<svg class="mark" width="41" height="45" viewBox="0 0 44 48" aria-hidden="true" fill="currentColor"><path d="M25 1c2 9 0 11-2 15 5-2 7-7 7-7 7 7 9 13 8 18-4-4-10-7-17-7S8 22 4 26c0-8 5-13 9-18-1 4 0 7 2 8 1-5 7-9 10-15Z"/><path d="M4 30c4-5 10-7 17-7s14 2 18 7H4Zm-1 4 8-2 8 3 8-3 13 1-1 4-12-1-8 3-8-3-7 2-1-4Zm2 7h33c-1 4-5 6-9 6H15c-5 0-8-2-10-6Z"/></svg>'}

