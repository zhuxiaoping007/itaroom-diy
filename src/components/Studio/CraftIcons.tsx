import type { StudioTool } from '../Sidebar/SidebarContainer';

export function HouseCat() {
  return (
    <svg
      aria-hidden="true"
      className="house-cat"
      viewBox="0 0 56 52"
      stroke="#663f30"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path fill="#fff3ce" d="M8 21L27 7 46 21V42Q46 46 42 46H12Q8 46 8 42Z" />
      <path
        fill="#ce7650"
        d="M37 12V5H44V19M3 21L24 4Q27 2 30 4L51 21Q53 25 48 27L27 11 6 27Q1 26 3 21Z"
      />
      <path fill="#ffce87" d="M14 32L15 21 23 26Q28 25 31 26L39 21 40 32C45 46 10 46 14 32Z" />
      <path d="M22 32v1m10-1v1M25 36q2 3 4 0" fill="none" strokeWidth="2.3" />
      <path d="M18 36h2m14 0h2" stroke="#ea8666" />
      <rect x="5" y="41" width="44" height="6" rx="3" fill="#81b4a0" />
      <path d="M46 26q1 7 7 7-6 1-7 8-1-7-7-8 6 0 7-7Z" fill="#ffdb64" strokeWidth="1.8" />
    </svg>
  );
}

export function CraftIcon({ tool }: { tool: StudioTool }) {
  return (
    <svg
      className="craft-icon"
      aria-hidden="true"
      viewBox="0 0 36 36"
      fill="none"
      stroke="#614838"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.85"
    >
      {tool === 'decor' && (
        <>
          <path fill="#fae6bb" d="M6 14h22v16H6z" />
          <path d="M3 15L15 5q2-2 4 0l12 10-3 3L17 9 6 18Z" fill="#ed9773" />
          <path fill="#a2c7b0" d="M12 30v-7q0-5 5-5t5 5v7" />
          <path d="M19 25v.6M28 2q0 5 5 5-5 0-5 5 0-5-5-5 5 0 5-5Z" fill="#ffdb66" strokeWidth="1.5" />
        </>
      )}
      {tool === 'furniture' && (
        <>
          <rect x="7" y="6" width="22" height="21" rx="7" fill="#9bcbba" />
          <path d="M9 26v5h3l1-5m10 0 1 5h3v-5" fill="#d29a6f" />
          <path fill="#c1e2ca" d="M3 18a4 4 0 0 1 8 0v2h14v-2a4 4 0 0 1 8 0v6q0 4-4 4H7q-4 0-4-4Z" />
          <path d="M15 12v1m6-1v1M11 20v3h14v-3" />
        </>
      )}
      {tool === 'workshop' && (
        <>
          <path d="M6 26L24 8l5 5-18 18q-6 2-5-5Z" fill="#a894d0" />
          <path d="M11 21l5 5M24 3l3 5 6 1-4 5 1 6-6-3-5 3 1-6-4-5 6-1Z" fill="#ffda74" />
          <path d="M8 5q1 5 5 5-4 0-5 5-1-5-5-5 4 0 5-5Zm19 18v7m-3-3h6" fill="#ffefbf" />
        </>
      )}
      {tool === 'box' && (
        <>
          <path d="M6 14L4 7l22-3 2 9" fill="#e9a1ac" />
          <path fill="#aaccdf" d="M14 14L18 6l13 5-3 7" />
          <path fill="#e9aa66" d="M5 14h26v14q0 3-3 3H8q-3 0-3-3Z" />
          <rect fill="#ffdc9c" x="3" y="13" width="30" height="7" rx="2" />
          <path d="M13 19h10v6H13Z" fill="#fff6d9" />
          <path d="M16 22h4" />
        </>
      )}
      {tool === 'display' && (
        <>
          <rect x="5" y="4" width="26" height="27" rx="3" fill="#cc9877" />
          <path d="M8 7h20v10H8ZM8 20h20v8H8Z" fill="#ffe9c5" strokeWidth="1.3" />
          <path fill="#9ac3c8" d="M11 10h4v7h-4zM17 9l3-1 3 8-3 1Z" />
          <path fill="#e5988b" d="M18 27C8 22 16 19 18 22c3-3 10 0 0 5Z" strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
}
