import React, { useId } from 'react';
import { EyeColor, PlayerCustomization } from '../types/game';

interface PlayerAvatarPortraitProps {
  customization: PlayerCustomization;
  size?: number;
  className?: string;
}

const IRIS_COLORS: Record<EyeColor, { core: string; mid: string; outer: string }> = {
  hazel: { core: '#261b0e', mid: '#594624', outer: '#7a6438' },
  dark_brown: { core: '#1d1109', mid: '#4d2e17', outer: '#6e4526' },
  amber: { core: '#351b08', mid: '#8e5415', outer: '#c7852b' },
  emerald: { core: '#152f20', mid: '#2e6b46', outer: '#5aa16c' },
  sapphire: { core: '#122945', mid: '#2b6199', outer: '#599cd6' },
  charcoal: { core: '#252d36', mid: '#586777', outer: '#8c9cad' },
  violet: { core: '#2b1544', mid: '#63349b', outer: '#9b6ee0' },
};

/**
 * Lightweight, high-clarity stylized avatar portrait mirroring the exact 3D player character,
 * facial hair, eye color, hairstyle, eyewear, and tailored gentleman outfit across every UI surface.
 */
export const PlayerAvatarPortrait: React.FC<PlayerAvatarPortraitProps> = ({
  customization,
  size = 48,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const skin = customization.skinTone || '#dfab88';
  const hair = customization.hairColor || '#141418';
  const jacket = customization.jacketColor || '#15171d';
  const shirt = customization.shirtColor || '#f8fafc';
  const tie = customization.tieColor || '#7f1d1d';
  const vest = customization.pantsColor || jacket;
  const outfit = customization.outfitStyle || 'classic_suit';
  const facialHair = customization.facialHair ?? 'groomed_beard';
  const gender = customization.genderPresentation || 'masculine';
  const ageGroup = customization.ageGroup || 'adult';
  const faceShape = customization.faceShape || 'oval';
  const eyeColor: EyeColor = customization.eyeColor || 'hazel';
  const glasses = customization.glassesStyle || (customization.accessory === 'shades' ? 'sunglasses' : 'none');
  const isLikeness = customization.facePreset !== 'classic';
  const isJacky =
    !customization.characterId ||
    customization.characterId === 'jacky_gentleman' ||
    customization.characterId === 'jacky_explorer';

  const iris = IRIS_COLORS[eyeColor] || IRIS_COLORS.hazel;
  const isFormalSuit =
    outfit === 'classic_suit' ||
    outfit === 'navy_suit' ||
    outfit === 'three_piece' ||
    outfit === 'double_breasted_exec' ||
    outfit === 'smart_blazer' ||
    outfit === 'turtleneck_blazer' ||
    outfit === 'luxury_evening' ||
    outfit === 'winter_coat' ||
    outfit === 'trench_coat';
  const isShirtOnly = outfit === 'shirt_trousers' || outfit === 'linen_resort' || outfit === 'polo_chinos';
  const isBandhgalaOrSherwani = outfit === 'indian_formal' || outfit === 'sherwani_wedding';
  const isStreetOrOuter =
    outfit === 'casual_jacket' ||
    outfit === 'streetwear_bomber' ||
    outfit === 'varsity_jacket' ||
    outfit === 'leather_biker';

  // Face silhouette tuned to faceShape + gender
  const facePath = !isLikeness
    ? 'M34 54 A26 26 0 1 1 86 54 A26 26 0 1 1 34 54 Z'
    : faceShape === 'square' || faceShape === 'angular'
      ? 'M33 48 C33 29 44 21 60 21 C76 21 87 29 87 48 L86 67 C85 77 75 84 60 85 C45 84 35 77 34 67 Z'
      : faceShape === 'heart'
        ? 'M33 47 C33 29 44 21 60 21 C76 21 87 29 87 47 C86 66 74 83 60 85 C46 83 34 66 33 47 Z'
        : faceShape === 'round'
          ? 'M31.5 52 C31.5 31 44 22 60 22 C76 22 88.5 31 88.5 52 C88.5 71 76 84 60 84.5 C44 84 31.5 71 31.5 52 Z'
          : gender === 'feminine'
            ? 'M34 50 C34 30 45 21 60 21 C75 21 86 30 86 50 C85.5 68 75 83.5 60 84.5 C45 83.5 34.5 68 34 50 Z'
            : 'M33 50 C33 30 44 21 60 21 C76 21 87 30 87 50 C87 69 77 84 60 85 C43 84 33 69 33 50 Z';

  return (
    <div
      className={`relative rounded-xl overflow-hidden shrink-0 border border-white/15 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 shadow-md ${className}`}
      style={{ width: size, height: size }}
      aria-label="Player Avatar Portrait"
    >
      <svg viewBox="0 0 120 120" className="w-full h-full block" role="img" aria-hidden="true">
        <defs>
          <radialGradient id={`bg_${uid}`} cx="50%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="65%" stopColor="#d4af37" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.06" />
          </radialGradient>
          <linearGradient id={`shade_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.1" />
            <stop offset="65%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#4a2818" stopOpacity="0.18" />
          </linearGradient>
          <radialGradient id={`iris_${uid}`} cx="46%" cy="46%" r="54%">
            <stop offset="0%" stopColor={iris.core} />
            <stop offset="55%" stopColor={iris.mid} />
            <stop offset="85%" stopColor={iris.outer} />
            <stop offset="100%" stopColor="#141110" />
          </radialGradient>
        </defs>

        <rect width="120" height="120" fill={`url(#bg_${uid})`} />

        {/* Back Cape */}
        {customization.accessory === 'cape' && (
          <path d="M22 92 L98 92 L106 122 L14 122 Z" fill={tie || '#7c3aed'} />
        )}

        {/* Back Hair Layer */}
        {customization.hairStyle === 'long_waves' ? (
          <path d="M23 44 C19 72 20 98 27 116 L93 116 C100 98 101 72 97 44 Z" fill={hair} />
        ) : customization.hairStyle === 'bob' ? (
          <path d="M26 48 C23 70 27 86 34 90 L86 90 C93 86 97 70 94 48 Z" fill={hair} />
        ) : customization.hairStyle === 'elegant_bun' ? (
          <g>
            <circle cx="60" cy="18" r="12" fill={hair} />
            <ellipse cx="60" cy="54" rx="30" ry="29" fill={hair} />
          </g>
        ) : customization.hairStyle === 'ponytail' ? (
          <g>
            <path d="M84 40 C98 42 103 60 96 80 C90 71 86 60 83 50 Z" fill={hair} />
            <ellipse cx="60" cy="54" rx="30" ry="29" fill={hair} />
          </g>
        ) : (
          <ellipse cx="60" cy="54" rx="31" ry="30" fill={hair} />
        )}

        {/* Torso / Outfit Shoulders */}
        <path
          d="M18 122 C20 95 34 86 60 86 C86 86 100 95 102 122 Z"
          fill={isShirtOnly ? shirt : jacket}
        />

        {/* Bespoke Outfit Collar, Lapels, Tie, Sherwani, Gown or Vest */}
        {isFormalSuit && (
          <g>
            {/* Shirt or Turtleneck V-Front */}
            {outfit === 'turtleneck_blazer' ? (
              <path d="M47 83 L73 83 L69 122 L51 122 Z" fill={shirt} />
            ) : (
              <path d="M46 87 L60 116 L74 87 Z" fill={outfit === 'winter_coat' ? vest : shirt} />
            )}
            {/* Waistcoat */}
            {outfit === 'three_piece' && (
              <path d="M49 97 L60 118 L71 97 L74 122 L46 122 Z" fill={vest} />
            )}
            {/* Silk Tie or Tuxedo Bow Tie */}
            {(outfit === 'classic_suit' ||
              outfit === 'navy_suit' ||
              outfit === 'three_piece' ||
              outfit === 'double_breasted_exec') && (
              <g>
                <polygon points="56.5,93 63.5,93 61.8,99 58.2,99" fill={tie} />
                <polygon points="58.2,99 61.8,99 63.2,122 56.8,122" fill={tie} />
              </g>
            )}
            {outfit === 'luxury_evening' && (
              <g>
                <polygon points="51,92 60,96 51,100" fill={tie} />
                <polygon points="69,92 60,96 69,100" fill={tie} />
                <rect x="58" y="94" width="4" height="4" rx="1" fill={tie} />
              </g>
            )}
            {/* Suit / Trench Lapels */}
            <path
              d={outfit === 'trench_coat' ? 'M43 87 L56 114 L38 107 L35 92 Z' : 'M46 87 L56 112 L42 106 L39 92 Z'}
              fill={outfit === 'luxury_evening' ? '#09090b' : jacket}
              stroke="#ffffff"
              strokeOpacity="0.16"
              strokeWidth="0.9"
            />
            <path
              d={outfit === 'trench_coat' ? 'M77 87 L64 114 L82 107 L85 92 Z' : 'M74 87 L64 112 L78 106 L81 92 Z'}
              fill={outfit === 'luxury_evening' ? '#09090b' : jacket}
              stroke="#ffffff"
              strokeOpacity="0.16"
              strokeWidth="0.9"
            />
            {/* Double-breasted gold/pearl buttons */}
            {outfit === 'double_breasted_exec' && (
              <g fill="#d4af37" opacity="0.9">
                <circle cx="53" cy="112" r="1.5" />
                <circle cx="67" cy="112" r="1.5" />
                <circle cx="53" cy="118" r="1.5" />
                <circle cx="67" cy="118" r="1.5" />
              </g>
            )}
            {/* Trench shoulder epaulettes */}
            {outfit === 'trench_coat' && (
              <g fill={jacket} stroke="#ffffff" strokeOpacity="0.22" strokeWidth="0.8">
                <rect x="25" y="88" width="14" height="4.5" rx="2" />
                <rect x="81" y="88" width="14" height="4.5" rx="2" />
              </g>
            )}
            {/* Pocket Square */}
            {customization.accessory === 'pocket_square' && (
              <polygon points="75,112 84,112 80,106" fill={shirt === '#0f172a' ? '#f8fafc' : tie} />
            )}
          </g>
        )}

        {isBandhgalaOrSherwani && (
          <g>
            {/* Bandhgala / Sherwani Mandarin Collar & Gold Placket */}
            <rect x="48" y="83" width="24" height="9" rx="3" fill={jacket} stroke="#d4af37" strokeWidth="1.2" />
            <rect x="58" y="92" width="4" height="30" fill="#d4af37" opacity="0.85" />
            <circle cx="60" cy="99" r="1.7" fill="#fef08a" />
            <circle cx="60" cy="108" r="1.7" fill="#fef08a" />
            <circle cx="60" cy="117" r="1.7" fill="#fef08a" />
            {outfit === 'sherwani_wedding' && (
              <path d="M35 89 L78 122 L66 122 L28 93 Z" fill={tie} opacity="0.85" stroke="#d4af37" strokeWidth="0.9" />
            )}
          </g>
        )}

        {outfit === 'kurta_pajama' && (
          <g>
            <rect x="49" y="84" width="22" height="7" rx="2.5" fill={jacket} stroke={tie} strokeWidth="1.1" />
            <rect x="58.5" y="91" width="3" height="22" fill={tie} opacity="0.9" />
            <circle cx="60" cy="98" r="1.3" fill="#fef08a" />
            <circle cx="60" cy="106" r="1.3" fill="#fef08a" />
          </g>
        )}

        {outfit === 'saree_drape' && (
          <g>
            <path d="M44 87 Q60 100 76 87 L74 96 Q60 106 46 96 Z" fill={skin} opacity="0.82" />
            <path d="M30 88 L88 122 L72 122 L24 96 Z" fill={tie} opacity="0.92" stroke="#eab308" strokeWidth="1.2" />
          </g>
        )}

        {outfit === 'evening_gown' && (
          <g>
            <path d="M41 87 Q60 104 79 87 L76 99 Q60 110 44 99 Z" fill={skin} opacity="0.92" />
            <path d="M44 98 Q60 108 76 98" stroke="#facc15" strokeWidth="1.2" fill="none" opacity="0.85" />
          </g>
        )}

        {isShirtOnly && (
          <g>
            <path d="M47 87 L56 97 L50 98 Z" fill={shirt} stroke="#cbd5e1" strokeWidth="0.8" />
            <path d="M73 87 L64 97 L70 98 Z" fill={shirt} stroke="#cbd5e1" strokeWidth="0.8" />
            {outfit === 'linen_resort' ? (
              <path d="M55 91 L60 103 L65 91 Z" fill={skin} opacity="0.72" />
            ) : (
              <line x1="60" y1="95" x2="60" y2="122" stroke="#cbd5e1" strokeWidth="1.2" />
            )}
          </g>
        )}

        {outfit === 'minimalist' && (
          <rect x="49" y="82" width="22" height="40" rx="4" fill={vest} />
        )}

        {isStreetOrOuter && (
          <g>
            {outfit === 'varsity_jacket' && (
              <>
                <path d="M18 122 C20 98 28 90 36 89 L34 122 Z" fill={shirt} />
                <path d="M102 122 C100 98 92 90 84 89 L86 122 Z" fill={shirt} />
              </>
            )}
            <path d="M48 87 L72 87 L70 122 L50 122 Z" fill={shirt} />
            {outfit === 'leather_biker' ? (
              <>
                <path d="M46 87 L56 108 L40 102 Z" fill="#18181b" stroke="#94a3b8" strokeWidth="0.9" />
                <path d="M74 87 L64 108 L80 102 Z" fill="#18181b" stroke="#94a3b8" strokeWidth="0.9" />
              </>
            ) : (
              <>
                <line x1="48" y1="88" x2="50" y2="122" stroke="#cbd5e1" strokeWidth="1.3" />
                <line x1="72" y1="88" x2="70" y2="122" stroke="#cbd5e1" strokeWidth="1.3" />
              </>
            )}
            {outfit === 'streetwear_bomber' && (
              <rect x="45" y="85" width="30" height="5" rx="2.5" fill={tie} opacity="0.9" />
            )}
          </g>
        )}

        {outfit === 'athletic' && (
          <rect x="24" y="104" width="72" height="7" fill={tie} opacity="0.92" />
        )}

        {outfit === 'fantasy_regal' && (
          <g>
            <rect x="24" y="88" width="16" height="6" rx="2.5" fill="#d4af37" />
            <rect x="80" y="88" width="16" height="6" rx="2.5" fill="#d4af37" />
            <path d="M44 87 L76 122 L66 122 L37 91 Z" fill={tie} />
            <circle cx="60" cy="104" r="4" fill="#d4af37" />
          </g>
        )}

        {/* Backpack Straps */}
        {customization.accessory === 'backpack' && (
          <>
            <path d="M35 90 L38 122" stroke="#f59e0b" strokeWidth="5.2" strokeLinecap="round" />
            <path d="M85 90 L82 122" stroke="#f59e0b" strokeWidth="5.2" strokeLinecap="round" />
          </>
        )}

        {/* Neck */}
        <rect x="50" y="74" width="20" height="17" rx="7" fill={skin} />
        <path d="M50 79 Q60 87 70 79 L70 84 Q60 91 50 84 Z" fill="#6b3e26" opacity="0.22" />

        {/* Scarf */}
        {customization.accessory === 'scarf' && (
          <g>
            <rect x="42" y="83" width="36" height="10" rx="5" fill={tie || '#7f1d1d'} />
            <path d="M68 90 L75 114 L64 116 L60 92 Z" fill={tie || '#7f1d1d'} opacity="0.9" />
          </g>
        )}

        {/* Sculpted Ears + Optional Gold Earrings */}
        {isLikeness && (
          <g>
            <ellipse cx="31.5" cy="58" rx="5" ry="8.2" fill={skin} />
            <ellipse cx="32.2" cy="58.5" rx="2.4" ry="4.6" fill="#be7d60" opacity="0.5" />
            <ellipse cx="88.5" cy="58" rx="5" ry="8.2" fill={skin} />
            <ellipse cx="87.8" cy="58.5" rx="2.4" ry="4.6" fill="#be7d60" opacity="0.5" />
            {customization.accessory === 'earrings' && (
              <>
                <circle cx="31.5" cy="67" r="2.6" fill="none" stroke="#eab308" strokeWidth="1.4" />
                <circle cx="88.5" cy="67" r="2.6" fill="none" stroke="#eab308" strokeWidth="1.4" />
              </>
            )}
          </g>
        )}

        {/* Head Base Shape */}
        <path d={facePath} fill={skin} />
        <path d={facePath} fill={`url(#shade_${uid})`} />

        {isLikeness ? (
          <g>
            {/* Cheek Flush */}
            <ellipse cx="44" cy="61" rx="7" ry="4.5" fill="#d97b6c" opacity={gender === 'feminine' ? 0.25 : 0.16} />
            <ellipse cx="76" cy="61" rx="7" ry="4.5" fill="#d97b6c" opacity={gender === 'feminine' ? 0.25 : 0.16} />

            {/* Subtle Beauty Marks on Jacky Presets */}
            {isJacky && (
              <>
                <circle cx="77.5" cy="62" r="0.9" fill="#5e3a28" opacity="0.58" />
                <circle cx="80" cy="66" r="0.75" fill="#5e3a28" opacity="0.52" />
              </>
            )}

            {/* Mature / Senior subtle character lines */}
            {(ageGroup === 'mature' || ageGroup === 'senior') && (
              <g stroke="#6b4432" strokeWidth="0.75" fill="none" opacity={ageGroup === 'senior' ? 0.36 : 0.2}>
                <path d="M47 36 Q60 34.5 73 36" />
                <path d="M49 65 Q46 71 48 76" />
                <path d="M71 65 Q74 71 72 76" />
              </g>
            )}

            {/* Facial Hair Options */}
            {(facialHair === 'groomed_beard' || facialHair === 'full_beard') && (
              <>
                <path
                  d={
                    facialHair === 'full_beard'
                      ? 'M34 59 C36 77 46 86.5 60 87 C74 86.5 84 77 86 59 C83 69 75 76 68 78 C64 79 64 74.5 60 74.5 C56 74.5 56 79 52 78 C45 76 37 69 34 59 Z'
                      : 'M36 62 C38 76 47 85 60 85.5 C73 85 82 76 84 62 C82 71 74 77 68 78.5 C64 79.5 64 75 60 75 C56 75 56 79.5 52 78.5 C46 77 38 71 36 62 Z'
                  }
                  fill={hair}
                  opacity={facialHair === 'full_beard' ? 0.88 : 0.76}
                />
                <path
                  d="M36 58 Q39 68 45 74 M84 58 Q81 68 75 74 M48 79 Q60 83 72 79"
                  stroke={hair}
                  strokeWidth="1.3"
                  strokeDasharray="1.4 2.1"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.7"
                />
              </>
            )}
            {facialHair === 'stubble' && (
              <path
                d="M36 64 C39 76 48 84 60 84.5 C72 84 81 76 84 64 C80 73 72 79 60 79 C48 79 40 73 36 64 Z"
                fill={hair}
                opacity="0.3"
              />
            )}
            {facialHair === 'goatee' && (
              <path
                d="M49 74 C50 82 54 85.5 60 85.5 C66 85.5 70 82 71 74 C67 77 63 77 60 76 C57 77 53 77 49 74 Z"
                fill={hair}
                opacity="0.82"
              />
            )}

            {/* Eyebrows */}
            <path
              d={
                customization.eyebrowStyle === 'refined'
                  ? 'M41 47 Q48 43 55 46.5 Q48 45 41 48 Z'
                  : 'M40.5 47.5 Q47.5 42.2 55 46.2 Q48 45.8 40.5 49 Z'
              }
              fill={hair}
              opacity="0.92"
            />
            <path
              d={
                customization.eyebrowStyle === 'refined'
                  ? 'M79 47 Q72 43 65 46.5 Q72 45 79 48 Z'
                  : 'M79.5 47.5 Q72.5 42.2 65 46.2 Q72 45.8 79.5 49 Z'
              }
              fill={hair}
              opacity="0.92"
            />

            {/* Expressive Eyes with Dynamic Iris Color */}
            {[48, 72].map((ex, i) => (
              <g key={ex}>
                <path
                  d={`M${ex - 6.5} 50 Q${ex} 46.5 ${ex + 6.5} 50`}
                  stroke="#8b5d44"
                  strokeWidth="1.0"
                  fill="none"
                  opacity="0.56"
                />
                <path
                  d={`M${ex - 6.2} 53 Q${ex} 48.2 ${ex + 6.2} 53 Q${ex} 56.6 ${ex - 6.2} 53 Z`}
                  fill="#f8f5f0"
                />
                <circle cx={ex} cy="52.8" r="3.4" fill={`url(#iris_${uid})`} />
                <circle cx={ex} cy="52.8" r="1.65" fill="#0d0b0d" />
                <circle cx={ex - 1.0} cy="51.8" r="0.9" fill="#ffffff" />
                <circle cx={ex + 1.2} cy="53.6" r="0.45" fill="#ffffff" opacity="0.65" />
                <path
                  d={`M${ex - 6.6} 53.2 Q${ex} 47.8 ${ex + 6.6} 53.2`}
                  stroke="#121016"
                  strokeWidth={gender === 'feminine' ? '1.9' : '1.6'}
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={i === 0 ? `M${ex - 6.2} 52.6 L${ex - 8} 50.8` : `M${ex + 6.2} 52.6 L${ex + 8} 50.8`}
                  stroke="#121016"
                  strokeWidth={gender === 'feminine' ? '1.25' : '0.95'}
                  strokeLinecap="round"
                />
              </g>
            ))}

            {/* Nose */}
            <path d="M58.5 52 L57.5 62" stroke="#9e6b4f" strokeWidth="1.1" strokeLinecap="round" opacity="0.4" />
            <ellipse cx="60" cy="62.2" rx="4.0" ry="2.8" fill="#cf9574" opacity="0.42" />
            <path
              d="M55.5 62.6 Q60 65.3 64.5 62.6"
              stroke="#9a6448"
              strokeWidth="1.2"
              strokeLinecap="round"
              fill="none"
              opacity="0.68"
            />
            <ellipse cx="57.6" cy="63.4" rx="1.1" ry="0.6" fill="#6b3e2b" opacity="0.5" />
            <ellipse cx="62.4" cy="63.4" rx="1.1" ry="0.6" fill="#6b3e2b" opacity="0.5" />

            {/* Mustache */}
            {facialHair !== 'clean_shaven' && (
              <path
                d="M50.5 70.6 Q55.5 66.2 60 67.6 Q64.5 66.2 69.5 70.6 Q65 69.4 60 69.5 Q55 69.4 50.5 70.6 Z"
                fill={hair}
                opacity={facialHair === 'stubble' ? 0.36 : 0.86}
              />
            )}

            {/* Natural Lips */}
            <path
              d="M52.8 71.2 Q56.5 69.2 60 70.4 Q63.5 69.2 67.2 71.2 Q60 72.3 52.8 71.2 Z"
              fill={gender === 'feminine' ? '#c9656f' : '#c77f76'}
            />
            <path
              d="M53.5 71.4 Q60 72.4 66.5 71.4 Q60 75.8 53.5 71.4 Z"
              fill={gender === 'feminine' ? '#db7b84' : '#d9948b'}
            />
            <path d="M53.2 71.3 Q60 72.4 66.8 71.3" stroke="#854a42" strokeWidth="0.85" fill="none" opacity="0.68" />

            {/* Front Hairline & Temple Framing */}
            <path
              d="M32.5 47 C32.5 31 44 20 60 20 C76 20 87.5 31 87.5 47 C86 41.5 82 37 78 35.5 C71 33.5 64 32.5 60 32.5 C56 32.5 49 33.5 42 35.5 C38 37 34 41.5 32.5 47 Z"
              fill={hair}
            />
            {gender !== 'feminine' && (
              <>
                <path d="M33 45 C31.5 52 33 58 35.5 61 C36.5 55 37 50 38.5 46 Z" fill={hair} />
                <path d="M87 45 C88.5 52 87 58 84.5 61 C83.5 55 83 50 81.5 46 Z" fill={hair} />
              </>
            )}
          </g>
        ) : (
          <g>
            <circle cx="48" cy="54" r="4.5" fill="#ffffff" />
            <circle cx="48" cy="54" r="2.7" fill="#0f172a" />
            <circle cx="72" cy="54" r="4.5" fill="#ffffff" />
            <circle cx="72" cy="54" r="2.7" fill="#0f172a" />
            <ellipse cx="42" cy="61" rx="4.2" ry="2.5" fill="#fda4af" opacity="0.75" />
            <ellipse cx="78" cy="61" rx="4.2" ry="2.5" fill="#fda4af" opacity="0.75" />
            <path d="M34 46 C34 29 45 22 60 22 C75 22 86 29 86 46 C77 37 43 37 34 46 Z" fill={hair} />
          </g>
        )}

        {/* Hairstyle Silhouette Accents */}
        {customization.hairStyle === 'gentleman_wave' && (
          <path
            d="M33 40 C35 22 48 14 63 15 C76 16 86 24 88 38 C79 30 67 27 54 30 C45 32 39 36 33 40 Z"
            fill={hair}
          />
        )}
        {customization.hairStyle === 'slick_back' && (
          <path d="M34 40 C36 22 47 16 60 16 C73 16 84 22 86 40 C75 31 45 31 34 40 Z" fill={hair} />
        )}
        {customization.hairStyle === 'side_part' && (
          <path d="M33 42 C35 23 49 16 64 17 C77 18 86 25 87 40 C74 30 56 30 43 37 Z" fill={hair} />
        )}
        {customization.hairStyle === 'curly_fade' && (
          <g fill={hair}>
            <circle cx="44" cy="24" r="7.5" />
            <circle cx="54" cy="19" r="8.2" />
            <circle cx="65" cy="19" r="8.2" />
            <circle cx="75" cy="24" r="7.5" />
          </g>
        )}
        {customization.hairStyle === 'long_waves' && (
          <g fill={hair}>
            <path d="M31 44 C31 24 44 16 60 16 C76 16 89 24 89 44 C78 33 65 30 60 33 C55 30 42 33 31 44 Z" />
            <path d="M29 44 C26 64 26 84 31 100 L38 92 C35 76 35 60 37 46 Z" />
            <path d="M91 44 C94 64 94 84 89 100 L82 92 C85 76 85 60 83 46 Z" />
          </g>
        )}
        {customization.hairStyle === 'pixie' && (
          <path d="M34 42 C38 22 50 17 64 18 C77 19 85 27 86 41 C74 31 54 31 40 39 Z" fill={hair} />
        )}
        {customization.hairStyle === 'spiky' && (
          <path d="M35 38 L42 18 L51 28 L60 14 L69 28 L78 18 L85 38 C76 31 44 31 35 38 Z" fill={hair} />
        )}
        {customization.hairStyle === 'cap' && (
          <g>
            <path d="M31 44 C31 24 44 16 60 16 C76 16 89 24 89 44 Z" fill={isLikeness ? '#606674' : jacket} />
            <path
              d="M72 19 C83 22 89 31 89 44 L75 44 C76 33 75 24 72 19 Z"
              fill={isLikeness ? '#3c414d' : jacket}
              opacity="0.85"
            />
            <path d="M27 42 Q60 33 93 42 Q60 48 27 42 Z" fill={isLikeness ? '#525866' : jacket} />
          </g>
        )}
        {customization.hairStyle === 'crown' && (
          <path
            d="M43 26 L46 13 L54 20 L60 10 L66 20 L74 13 L77 26 Z"
            fill="#fbbc04"
            stroke="#ca8a04"
            strokeWidth="1.5"
          />
        )}

        {/* Eyewear */}
        {glasses === 'sunglasses' && (
          <g>
            <rect x="37" y="48" width="20" height="9.5" rx="3" fill="#0f172a" />
            <rect x="63" y="48" width="20" height="9.5" rx="3" fill="#0f172a" />
            <rect x="57" y="51" width="6" height="2.4" fill="#0f172a" />
            <path d="M40 50.5 L47 50.5" stroke="#38bdf8" strokeWidth="1.2" opacity="0.55" strokeLinecap="round" />
            <path d="M66 50.5 L73 50.5" stroke="#38bdf8" strokeWidth="1.2" opacity="0.55" strokeLinecap="round" />
          </g>
        )}
        {glasses === 'aviator' && (
          <g>
            <ellipse cx="47.5" cy="53.5" rx="9.5" ry="7.2" fill="#0f172a" fillOpacity="0.82" stroke="#d4af37" strokeWidth="1.5" />
            <ellipse cx="72.5" cy="53.5" rx="9.5" ry="7.2" fill="#0f172a" fillOpacity="0.82" stroke="#d4af37" strokeWidth="1.5" />
            <line x1="56.5" y1="51" x2="63.5" y2="51" stroke="#d4af37" strokeWidth="1.5" />
          </g>
        )}
        {glasses === 'gold_wire' && (
          <g>
            <circle cx="48" cy="53" r="8" fill="#e0f2fe" fillOpacity="0.18" stroke="#d4af37" strokeWidth="1.5" />
            <circle cx="72" cy="53" r="8" fill="#e0f2fe" fillOpacity="0.18" stroke="#d4af37" strokeWidth="1.5" />
            <line x1="56" y1="52.5" x2="64" y2="52.5" stroke="#d4af37" strokeWidth="1.4" />
          </g>
        )}
        {glasses === 'tortoise' && (
          <g>
            <rect x="38" y="48.5" width="19" height="9" rx="2.5" fill="#e0f2fe" fillOpacity="0.16" stroke="#78350f" strokeWidth="1.8" />
            <rect x="63" y="48.5" width="19" height="9" rx="2.5" fill="#e0f2fe" fillOpacity="0.16" stroke="#78350f" strokeWidth="1.8" />
            <line x1="57" y1="52" x2="63" y2="52" stroke="#78350f" strokeWidth="1.7" />
          </g>
        )}
      </svg>
    </div>
  );
};
