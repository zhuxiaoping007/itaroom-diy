import type { OutdoorSceneId, RoomStyleId } from '../../types/room';
import wood from '../../assets/rooms/wood.webp?inline';
import minimal from '../../assets/rooms/minimal.webp?inline';
import cute from '../../assets/rooms/cute.webp?inline';
import cozy from '../../assets/rooms/cozy.webp?inline';
import modern from '../../assets/rooms/modern.webp?inline';
import cyber from '../../assets/rooms/cyber.webp?inline';

const rooms: Record<RoomStyleId, string> = { wood, minimal, cute, cozy, modern, cyber };
export function RoomThumbnail({ id }: { id: RoomStyleId }) {
  return <img alt="" draggable={false} src={rooms[id]} width="256" height="192" />;
}

const skies = {
  forest: ['#a4d7d2', '#6eb29a', '#43836f', '#2b625a'],
  city: ['#b4d8ef', '#94b6d0', '#7395b1', '#556989'],
  ocean: ['#ace1f0', '#6ec8d5', '#3997b4', '#236e96'],
  plains: ['#add9ec', '#c4d980', '#9bbb64', '#609862'],
  snow: ['#afcee7', '#b6ccdc', '#739bbd', '#476d98'],
  desert: ['#ffdea6', '#edb377', '#dc9358', '#b56343'],
};
export function Landscape({ id }: { id: OutdoorSceneId }) {
  const [sky, far, mid, near] = skies[id];
  return (
    <svg
      className="landscape"
      aria-hidden="true"
      viewBox="0 0 108 46"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="108" height="46" fill={sky} />
      <circle cx={id === 'desert' ? 68 : 82} cy="13" r={id === 'desert' ? 10 : 7} fill="#fff3c8" />
      <path d="M6 14q2-5 9-4q5-9 14 0q7-1 9 4M55 9q4-2 6-1q3-6 8 0l6 1" fill="#fff" opacity=".8" />
      {id === 'city' ? (
        <>
          <path fill={far} d="M0 46V12h11v9h6V8h10v17h11v-8h14v8h20v-7h12v7h6V13h11v11h7v22" />
          <path fill={mid} d="M0 46V26h31V12h11v21h15V20h13v10h11v-8h17v9h10v15" />
          <path d="M0 46V32l12-8 12 8v4h22l6-21 2-13 2 13 7 21h13v-6l10-7 10 7v8h12v8" fill={near} />
          <path
            d="M5 35h14m-14 5h14M80 34h13M33 17h8m-8 5h8m-8 5h8M59 24h10m-8 5h9"
            stroke="#ffefc0"
            strokeWidth="2.5"
            strokeDasharray="3 2"
          />
        </>
      ) : id === 'ocean' ? (
        <>
          <path d="M0 28V15L20 20 39 28H70L98 18 108 19V46H0" fill={mid} />
          <path d="M0 26H108V46H0" fill={far} />
          <path d="M0 33Q26 29 53 34T108 31V46H0" fill={mid} />
          <path d="M0 40Q30 34 60 40T108 36V46H0M41 30H70L65 35H46" fill={near} />
          <path d="M54 8V28H41ZM57 15L67 28H57Z" fill="#fff9ed" />
          <path
            d="M6 29h20m48 2h19M24 36h12m30 3h14"
            stroke="#f6ffff"
            strokeLinecap="round"
            strokeWidth="1.6"
          />
        </>
      ) : id === 'snow' ? (
        <>
          <path d="M0 38L23 12 39 28 57 5 78 30 91 15 108 36V47H0" fill={mid} />
          <path
            d="M11 25L23 12 32 21 25 20 21 24 19 20ZM38 30L57 5 80 33 64 24 61 28 54 19 48 25 46 22ZM80 28L91 15 103 30 92 24 88 27 86 24Z"
            fill="#fff"
          />
          <path d="M0 30Q33 42 59 33T108 31V46H0" fill="#edf6fa" />
          <path fill={near} d="M0 46V34L7 22 14 38 19 29 27 46M74 46L83 31 88 41 99 22 108 39V46" />
        </>
      ) : (
        <>
          <path d="M0 28Q20 10 50 24T108 19V46H0" fill={far} />
          <path d="M0 32Q17 42 48 27T108 30V46H0" fill={mid} />
          <path d="M0 32Q22 23 56 38T108 30V46H0" fill={near} />
          {id === 'forest' &&
            [0, 13, 30, 54, 67, 85, 101].map((x, i) => (
              <path
                key={x}
                d="M-13 31L-7 20H-10L0 0 10 20H7L13 31"
                transform={'translate(' + x + ' ' + [13, 4, 13, 19, 10, 15, 6][i] + ')'}
                fill={i % 2 ? near : mid}
              />
            ))}
          {id === 'plains' && (
            <>
              <path d="M59 35L62 15H68L71 35" fill="#fff3d9" />
              <path d="M58 18L65 10 72 18M63 35V29H67V35" fill="#b45f41" />
              <path d="M54 8L76 30M54 30L76 8" stroke="#fffbef" strokeWidth="3" />
              <path d="M4 41H45M77 35H104" stroke="#ffe288" strokeWidth="3" strokeDasharray="2 5" />
            </>
          )}
          {id === 'desert' && (
            <path
              d="M23 35V15m-7 6v6h7m7-10v7h-7"
              fill="none"
              stroke="#678564"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </>
      )}
    </svg>
  );
}
