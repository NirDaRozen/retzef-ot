// Small paired illustrations for the four referral stages.
const drawings = [
  `<g transform="rotate(-11 54 45)">
<path fill="var(--wash)" d="M25 42V14q0-4 4-4h46q4 0 4 4v28Z"/>
<path d="m26 13 23 17q3 2 6 0l23-17M26 40l17-14m18 0 17 14"/>
</g>
<path fill="var(--accent)" d="M11 52l13-19h6v11h44V33h6l13 19v20q0 5-5 5H16q-5 0-5-5Z"/>
<path fill="var(--wash)" d="M13 52h25c3 14 25 14 28 0h25v19q0 5-5 5H18q-5 0-5-5Z"/>
<path stroke="white" stroke-width="3" d="M20 69h13"/>`,
  `<g transform="rotate(12 52 42)">
<path fill="#fff" d="M26 11h52c0 21-10 22-20 31 10 9 20 10 20 31H26c0-21 10-22 20-31-10-9-20-10-20-31Z"/>
<path fill="var(--accent)" stroke="none" d="M34 24h36c-3 7-12 9-18 17-6-8-15-10-18-17M31 70q5-11 21-15 16 4 21 15Z"/>
<path d="M52 41v10" stroke-dasharray="1 4"/>
<rect x="21" y="6" width="62" height="9" rx="4.5" fill="var(--wash)"/>
<rect x="21" y="69" width="62" height="9" rx="4.5" fill="var(--wash)"/>
</g>`,
  `<g transform="rotate(-10 48 42)">
<rect x="19" y="12" width="53" height="65" rx="6" fill="var(--accent)"/>
<rect x="25" y="17" width="41" height="54" rx="3" fill="#fff"/>
<rect x="33" y="8" width="25" height="12" rx="4" fill="var(--wash)"/>
<path d="M34 32h21M34 41h14M34 50h10"/>
</g>
<g transform="rotate(37 70 48)"><path d="M64 22q0-5 5-5h3q5 0 5 5v43l-6 11-7-11Z" fill="var(--wash)"/><path d="M64 27h13v36H64z" fill="var(--accent)"/><path d="M69 32v25" stroke="white"/></g>`,
  `<g transform="rotate(-8 51 42)">
<path fill="var(--accent)" d="M44 8q7-7 14 0l7 5 10 2q8 1 8 10l1 7 5 7q5 6-1 13l-6 7-2 8q-1 7-10 7l-9 1-6 4q-6 4-12-1l-6-5-9-2q-8-1-8-10l-1-7-5-7q-4-6 1-12l6-7 2-9q1-6 9-7Z"/>
<circle cx="52" cy="43" r="26" fill="var(--wash)"/>
<path d="m39 43 9 9 17-18" stroke-width="5"/>
</g>`,
];
export function art(i) {
  return `<svg class="illustration" aria-hidden="true" viewBox="0 0 114 92" fill="none" stroke="var(--ink)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
<ellipse cx="53" cy="81" rx="39" ry="5" fill="var(--accent)" opacity=".3" stroke="none"/>
<path d="M95 10v10m-5-5h10M7 28v6m-3-3h6" stroke="var(--ink)" opacity=".74"/>
<circle cx="100" cy="66" r="2" fill="var(--accent)" stroke="none"/>${drawings[i]}</svg>`;
}
