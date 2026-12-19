import type { EvtCardId } from '../../engine/types';

export interface EvtDoodleIconProps {
  readonly id: EvtCardId;
  readonly size?: number;
}

/**
 * 16 hand-drawn monochrome ink SVG illustrations for Stage C (EVT).
 * Strictly stroke-only in currentColor (#1B1B1F) to avoid visual color bias.
 */
export function EvtDoodleIcon({ id, size = 64 }: EvtDoodleIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {renderMotif(id)}
    </svg>
  );
}

function renderMotif(id: EvtCardId) {
  switch (id) {
    case 'pomegranate':
      return (
        <>
          {/* Crown calyx */}
          <path d="M33 22 L31 14 L37 18 L40 12 L43 18 L49 14 L47 22" />
          {/* Organic fruit body */}
          <path d="M40 22 C56 22 65 34 63 49 C61 62 51 68 40 68 C28 68 18 61 17 48 C16 34 25 22 40 22 Z" />
          {/* Split section revealing tiny sketched seeds */}
          <path d="M42 36 C50 38 56 44 55 54 C48 56 43 52 40 46 C40 42 41 38 42 36 Z" />
          <circle cx="46" cy="43" r="1.4" fill="currentColor" />
          <circle cx="51" cy="46" r="1.4" fill="currentColor" />
          <circle cx="46" cy="49" r="1.4" fill="currentColor" />
          <circle cx="50" cy="51" r="1.3" fill="currentColor" />
          <path d="M25 41 C24 47 26 53 30 58" strokeWidth="1.5" />
        </>
      );

    case 'campfire':
      return (
        <>
          {/* Outer & inner dancing flame */}
          <path d="M40 14 C48 25 56 33 54 46 C53 53 47 57 40 57 C32 57 26 52 26 44 C26 36 31 32 32 26 C35 29 36 22 40 14 Z" />
          <path d="M40 31 C44 37 47 42 46 48 C45 52 43 54 40 54 C36 54 34 51 34 47 C34 42 37 37 40 31 Z" />
          {/* Crossed logs */}
          <path d="M18 63 L62 55" strokeWidth="3" />
          <path d="M20 55 L61 65" strokeWidth="3" />
          {/* Rising sparks */}
          <path d="M27 24 L27 27 M55 21 L55 24 M49 14 L50 16" />
        </>
      );

    case 'terracotta':
      return (
        <>
          {/* Rim & neck */}
          <ellipse cx="40" cy="18" rx="11" ry="3.5" />
          <path d="M31 19 C32 25 32 28 29 32 C21 39 20 53 26 63 C31 67 49 67 54 63 C60 53 59 39 51 32 C48 28 48 25 49 19" />
          {/* Side handle */}
          <path d="M51 31 C61 31 62 43 55 46" />
          {/* Hand-carved pottery zigzag motif */}
          <path d="M24 45 L29 41 L34 46 L40 41 L46 46 L51 41 L56 45" strokeWidth="1.6" />
          <path d="M24 52 Q40 55 56 52" strokeWidth="1.5" />
        </>
      );

    case 'driftwood':
      return (
        <>
          {/* Weathered wood branch */}
          <path d="M14 48 C25 42 38 41 52 44 C59 45 64 43 67 40 C65 48 59 53 50 53 C36 53 25 55 15 57 Z" />
          <path d="M36 43 C41 37 46 31 52 27" />
          {/* Wood grain lines */}
          <path d="M24 49 Q37 47 49 49" strokeWidth="1.4" />
          {/* Two roasted coffee beans tucked below */}
          <ellipse cx="32" cy="64" rx="7" ry="4.5" transform="rotate(-14 32 64)" />
          <path d="M26 65 Q32 62 38 63" strokeWidth="1.4" />
          <ellipse cx="51" cy="63" rx="6.5" ry="4.2" transform="rotate(18 51 63)" />
          <path d="M45 61 Q51 64 56 65" strokeWidth="1.4" />
        </>
      );

    case 'sunflower':
      return (
        <>
          {/* Seed disk with crosshatch */}
          <circle cx="40" cy="34" r="11" />
          <path d="M34 30 L45 39 M34 38 L45 29 M40 24 L40 44" strokeWidth="1.3" />
          {/* Expressive petals around disk */}
          <path d="M40 22 C37 14 43 14 40 22 M49 26 C55 19 59 24 51 29 M51 35 C60 34 60 40 50 39" />
          <path d="M48 43 C54 50 49 54 44 45 M39 46 C40 55 34 55 36 45 M31 42 C24 48 21 43 29 38" />
          <path d="M29 33 C20 33 20 27 30 29 M32 25 C27 18 32 15 36 23" />
          {/* Stem & leaf */}
          <path d="M40 48 C40 57 39 64 40 70" />
          <path d="M40 60 C48 56 54 58 56 62 C50 65 44 65 40 62" />
        </>
      );

    case 'wheat':
      return (
        <>
          {/* Two swaying stalks */}
          <path d="M28 69 C28 52 32 36 42 18" />
          <path d="M46 69 C46 55 51 42 60 28" />
          {/* Grains along main stalk */}
          <path d="M38 24 C32 21 31 16 36 15 C40 16 40 20 38 24 Z" />
          <path d="M35 32 C28 29 27 24 32 23 C36 24 37 28 35 32 Z" />
          <path d="M33 41 C26 39 25 34 30 32 C34 33 35 37 33 41 Z" />
          <path d="M40 29 C46 27 49 23 46 20 C42 20 40 24 40 29 Z" />
          <path d="M37 38 C44 36 47 32 43 29 C39 29 37 33 37 38 Z" />
          {/* Grains on second stalk */}
          <path d="M55 35 C50 31 50 26 55 26 C58 28 58 31 55 35 Z" />
          <path d="M52 44 C47 41 47 36 52 35 C55 37 55 41 52 44 Z" />
          <path d="M57 41 C63 40 65 36 62 33 C58 34 57 37 57 41 Z" />
        </>
      );

    case 'sprout':
      return (
        <>
          {/* Earth mound */}
          <path d="M18 63 Q40 55 62 63" />
          {/* Tender stem */}
          <path d="M40 59 C40 48 40 42 40 33" />
          {/* Left & right fresh leaves */}
          <path d="M40 42 C29 41 21 33 23 24 C32 23 40 31 40 42 Z" />
          <path d="M40 38 C50 37 58 29 56 20 C47 19 40 28 40 38 Z" />
          <path d="M27 28 L37 38 M52 24 L42 35" strokeWidth="1.4" />
          {/* Raindrops */}
          <path d="M23 14 C23 14 20 18 23 19 C26 18 23 14 23 14 Z" strokeWidth="1.5" />
          <path d="M57 12 C57 12 55 15 57 16 C59 15 57 12 57 12 Z" strokeWidth="1.5" />
        </>
      );

    case 'forest':
      return (
        <>
          {/* Center tall pine */}
          <path d="M40 14 L27 34 L34 34 L24 50 L33 50 L23 63 L57 63 L47 50 L56 50 L46 34 L53 34 Z" />
          <path d="M40 63 L40 69" />
          {/* Smaller side pines */}
          <path d="M20 34 L12 49 L17 49 L11 61 L24 61" strokeWidth="1.7" />
          <path d="M60 36 L68 50 L63 50 L69 61 L56 61" strokeWidth="1.7" />
          {/* Horizon sketch */}
          <path d="M10 68 Q40 65 70 68" strokeWidth="1.5" />
        </>
      );

    case 'tea_leaf':
      return (
        <>
          {/* Smooth mossy stone base */}
          <path d="M18 61 C18 52 29 48 42 49 C55 49 64 54 63 61 C54 65 27 65 18 61 Z" />
          {/* Twin curled fresh tea leaves rising above */}
          <path d="M39 49 C37 36 30 25 22 20 C33 19 42 27 42 42" />
          <path d="M41 49 C45 34 53 23 62 19 C61 31 53 41 41 47" />
          {/* Center bud */}
          <path d="M40 45 C39 34 40 24 43 15 C46 23 45 34 41 45" />
          <path d="M28 24 L37 35 M56 24 L46 37" strokeWidth="1.3" />
        </>
      );

    case 'shallow_lagoon':
      return (
        <>
          {/* Winding clear stream banks */}
          <path d="M26 14 C36 22 20 32 30 42 C40 52 24 60 32 68" />
          <path d="M46 14 C56 22 40 32 50 42 C60 52 44 60 54 68" />
          {/* Gentle water ripples inside */}
          <path d="M35 23 Q40 21 44 23" strokeWidth="1.5" />
          <path d="M31 37 Q38 35 44 37" strokeWidth="1.5" />
          <path d="M39 51 Q45 49 51 51" strokeWidth="1.5" />
          <path d="M36 62 Q43 60 48 62" strokeWidth="1.5" />
          {/* Tiny creek reeds */}
          <path d="M16 44 L19 35 M19 44 L22 38" strokeWidth="1.5" />
          <path d="M64 31 L61 23 M66 32 L65 26" strokeWidth="1.5" />
        </>
      );

    case 'pebble':
      return (
        <>
          {/* Zen cairn of 3 smooth stacked river stones */}
          <path d="M17 61 C16 53 28 49 41 49 C54 49 65 54 64 61 C62 67 51 68 40 68 C27 68 18 66 17 61 Z" />
          <path d="M24 44 C24 38 32 35 41 35 C50 35 57 39 56 44 C55 49 48 50 40 50 C31 50 24 48 24 44 Z" />
          <path d="M31 29 C31 24 36 21 42 22 C48 22 51 25 50 29 C49 33 45 35 40 35 C34 35 31 32 31 29 Z" />
          {/* Subtle pencil shading arcs */}
          <path d="M25 60 Q32 63 40 63" strokeWidth="1.3" />
          <path d="M30 44 Q36 46 42 46" strokeWidth="1.3" />
        </>
      );

    case 'clear_sky':
      return (
        <>
          {/* Fluffy hand-drawn cumulus cloud */}
          <path d="M22 54 C14 54 11 46 16 40 C19 37 23 36 26 37 C28 27 39 23 48 28 C53 31 55 35 56 38 C63 38 68 43 66 49 C65 53 60 54 55 54 Z" />
          {/* Gentle breeze curls */}
          <path d="M14 63 Q28 60 40 63 T64 62" strokeWidth="1.6" />
          <path d="M49 20 C54 17 61 18 63 23" strokeWidth="1.5" />
        </>
      );

    case 'deep_ocean':
      return (
        <>
          {/* Layered curling swells */}
          <path d="M12 36 C21 26 32 26 40 35 C48 44 59 44 68 34" />
          <path d="M12 49 C22 40 31 41 40 49 C49 57 59 56 68 48" />
          <path d="M15 62 C25 55 34 56 42 62 C50 67 59 66 66 61" />
          {/* Crest curl & rising bubbles */}
          <path d="M24 29 C27 23 33 22 36 26" strokeWidth="1.6" />
          <circle cx="54" cy="23" r="3" strokeWidth="1.6" />
          <circle cx="46" cy="18" r="1.8" strokeWidth="1.5" />
          <circle cx="60" cy="29" r="1.6" strokeWidth="1.5" />
        </>
      );

    case 'night_stars':
      return (
        <>
          {/* Hand-drawn crescent moon */}
          <path d="M46 18 C34 20 26 31 28 44 C30 56 41 64 53 61 C44 58 38 49 38 39 C38 30 41 23 46 18 Z" />
          {/* 4-point hand-sketched stars */}
          <path d="M57 22 L57 34 M51 28 L63 28" />
          <path d="M21 22 L21 30 M17 26 L25 26" strokeWidth="1.7" />
          <path d="M60 46 L60 52 M57 49 L63 49" strokeWidth="1.6" />
          {/* Tiny constellation dots */}
          <circle cx="20" cy="54" r="1.5" fill="currentColor" />
          <circle cx="52" cy="16" r="1.3" fill="currentColor" />
          <circle cx="65" cy="38" r="1.3" fill="currentColor" />
        </>
      );

    case 'lavender':
      return (
        <>
          {/* Slender arching botanical stem */}
          <path d="M36 69 C38 52 41 36 45 16" />
          {/* Narrow leaves at base */}
          <path d="M37 61 C28 57 24 52 23 48" />
          <path d="M38 58 C46 54 51 50 54 46" />
          {/* Clustered little teardrop florets */}
          <ellipse cx="45" cy="17" rx="2.5" ry="3.8" />
          <ellipse cx="39" cy="24" rx="2.6" ry="3.8" transform="rotate(-24 39 24)" />
          <ellipse cx="48" cy="25" rx="2.6" ry="3.8" transform="rotate(24 48 25)" />
          <ellipse cx="37" cy="33" rx="2.7" ry="4" transform="rotate(-28 37 33)" />
          <ellipse cx="47" cy="34" rx="2.7" ry="4" transform="rotate(26 47 34)" />
          <ellipse cx="36" cy="43" rx="2.6" ry="3.8" transform="rotate(-25 36 43)" />
          <ellipse cx="45" cy="44" rx="2.6" ry="3.8" transform="rotate(24 45 44)" />
        </>
      );

    case 'plum_blossom':
      return (
        <>
          {/* 5-petal blossom */}
          <path d="M40 31 C35 21 45 21 40 31 Z" />
          <path d="M44 35 C54 28 57 38 46 39 Z" />
          <path d="M43 40 C51 49 43 55 39 44 Z" />
          <path d="M37 40 C30 51 22 45 33 38 Z" />
          <path d="M36 35 C25 31 28 21 38 31 Z" />
          <circle cx="40" cy="37" r="2.2" fill="currentColor" />
          {/* Twig & drifting petal */}
          <path d="M16 58 C27 54 34 50 40 46 M46 42 C54 38 61 33 66 27" strokeWidth="1.8" />
          <path d="M57 54 C62 52 65 55 62 59 C58 60 55 57 57 54 Z" strokeWidth="1.6" />
        </>
      );
  }
}
