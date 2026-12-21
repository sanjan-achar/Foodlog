import React from 'react';
import { RecipeIllustrationKey } from '../types';

export const RecipeIllustration: React.FC<{
  kind: RecipeIllustrationKey;
  className?: string;
}> = ({ kind, className = 'w-full h-32' }) => {
  switch (kind) {
    case 'biryani-handi':
      return (
        <svg viewBox="0 0 240 130" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="bh-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3B2560" />
              <stop offset="100%" stopColor="#2C2B2B" />
            </linearGradient>
            <linearGradient id="bh-pot" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D97742" />
              <stop offset="100%" stopColor="#8C3B1A" />
            </linearGradient>
          </defs>
          <rect width="240" height="130" rx="16" fill="url(#bh-bg)" />
          {/* Steam */}
          <path d="M98 30c-4-7 4-11 0-18M120 26c-4-7 4-11 0-18M142 30c-4-7 4-11 0-18" stroke="#F8E7C9" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.65" />
          {/* Fluffy saffron rice mound */}
          <ellipse cx="120" cy="58" rx="46" ry="18" fill="#FCE7B2" />
          <path d="M84 56c8-14 26-20 36-20s28 6 36 20" fill="#F5B041" opacity="0.45" />
          <circle cx="105" cy="52" r="4" fill="#28C76F" />
          <circle cx="132" cy="50" r="3.5" fill="#28C76F" />
          <rect x="112" y="47" width="8" height="7" rx="2" fill="#FFF8EE" />
          <rect x="125" y="53" width="8" height="6" rx="2" fill="#FFF8EE" />
          <circle cx="118" cy="43" r="2.5" fill="#EA5455" />
          {/* Clay handi pot */}
          <path d="M68 62c-10 34 12 52 52 52s62-18 52-52H68z" fill="url(#bh-pot)" />
          <ellipse cx="120" cy="62" rx="52" ry="9" fill="#E8935B" />
          <ellipse cx="120" cy="62" rx="46" ry="6" fill="#7A3114" opacity="0.4" />
          {/* Decorative pattern */}
          <path d="M82 86q10 6 20 0t20 0 20 0 20 0" stroke="#FDE2B8" strokeWidth="2" fill="none" opacity="0.6" />
          {/* Raita side cup */}
          <ellipse cx="195" cy="96" rx="18" ry="6" fill="#E8F9FD" />
          <path d="M177 96c2 14 34 14 36 0" fill="#00CFE8" opacity="0.7" />
          <circle cx="191" cy="95" r="2" fill="#28C76F" />
          <circle cx="199" cy="97" r="1.8" fill="#28C76F" />
        </svg>
      );

    case 'paneer-skillet':
      return (
        <svg viewBox="0 0 240 130" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ps-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4A2029" />
              <stop offset="100%" stopColor="#2C2B2B" />
            </linearGradient>
          </defs>
          <rect width="240" height="130" rx="16" fill="url(#ps-bg)" />
          {/* Skillet handle */}
          <rect x="164" y="62" width="54" height="10" rx="5" fill="#2D3148" transform="rotate(-12 164 62)" />
          {/* Kadai bowl */}
          <ellipse cx="115" cy="70" rx="64" ry="38" fill="#2A2D40" stroke="#525777" strokeWidth="3" />
          <ellipse cx="115" cy="70" rx="54" ry="31" fill="#D95333" />
          {/* Paneer cubes */}
          <rect x="82" y="56" width="16" height="13" rx="3" fill="#FFF7E8" transform="rotate(-10 82 56)" />
          <rect x="112" y="50" width="17" height="13" rx="3" fill="#FFF7E8" transform="rotate(8 112 50)" />
          <rect x="132" y="70" width="16" height="13" rx="3" fill="#FFF7E8" transform="rotate(-15 132 70)" />
          <rect x="94" y="78" width="16" height="12" rx="3" fill="#FFF7E8" transform="rotate(14 94 78)" />
          {/* Green & yellow peppers */}
          <path d="M100 66c6-4 12 2 14 6" stroke="#28C76F" strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M126 60c6-2 10 4 12 8" stroke="#FF9F43" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <path d="M80 78c4-5 8-2 10 2" stroke="#28C76F" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          {/* Cilantro garnish */}
          <circle cx="118" cy="72" r="3" fill="#28C76F" />
          <circle cx="145" cy="60" r="2.5" fill="#28C76F" />
        </svg>
      );

    case 'south-indian-thali':
      return (
        <svg viewBox="0 0 240 130" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="st-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1B3E36" />
              <stop offset="100%" stopColor="#2C2B2B" />
            </linearGradient>
          </defs>
          <rect width="240" height="130" rx="16" fill="url(#st-bg)" />
          {/* Banana leaf / steel plate */}
          <ellipse cx="120" cy="68" rx="86" ry="44" fill="#28C76F" opacity="0.22" stroke="#28C76F" strokeWidth="2" />
          <ellipse cx="120" cy="68" rx="74" ry="37" fill="#2B3144" stroke="#8592AD" strokeWidth="2" />
          {/* Folded dosa / idli */}
          <path d="M68 78c18-32 48-34 58-22-12 20-38 30-58 22z" fill="#E8B968" />
          <path d="M74 75c14-20 34-22 44-15" stroke="#C18732" strokeWidth="2" fill="none" opacity="0.7" />
          {/* 2 Idlis */}
          <ellipse cx="96" cy="86" rx="14" ry="9" fill="#F6F9FC" />
          <ellipse cx="122" cy="84" rx="13" ry="8.5" fill="#F1F3F9" />
          {/* Sambar katori */}
          <circle cx="152" cy="56" r="16" fill="#3B425B" stroke="#9AA5BD" strokeWidth="1.5" />
          <circle cx="152" cy="56" r="12.5" fill="#E67E22" />
          <circle cx="149" cy="54" r="2.2" fill="#28C76F" />
          {/* Chutney katori */}
          <circle cx="158" cy="84" r="12" fill="#3B425B" stroke="#9AA5BD" strokeWidth="1.5" />
          <circle cx="158" cy="84" r="9" fill="#A3E635" />
        </svg>
      );

    case 'egg-platter':
      return (
        <svg viewBox="0 0 240 130" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ep-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4A3519" />
              <stop offset="100%" stopColor="#2C2B2B" />
            </linearGradient>
          </defs>
          <rect width="240" height="130" rx="16" fill="url(#ep-bg)" />
          {/* Plate */}
          <ellipse cx="120" cy="70" rx="76" ry="40" fill="#272A3D" stroke="#6E7494" strokeWidth="2" />
          {/* Toast slice */}
          <rect x="64" y="50" width="38" height="38" rx="6" fill="#D49A5A" transform="rotate(-14 64 50)" />
          <rect x="69" y="55" width="28" height="28" rx="4" fill="#F1C78C" transform="rotate(-14 69 55)" />
          {/* Two eggs */}
          <ellipse cx="132" cy="58" rx="22" ry="16" fill="#FFFFFF" />
          <circle cx="130" cy="58" r="8.5" fill="#FF9F43" />
          <circle cx="127" cy="55" r="2.5" fill="#FFE2B8" />
          <ellipse cx="150" cy="82" rx="20" ry="15" fill="#FFFFFF" />
          <circle cx="152" cy="82" r="8" fill="#FF9F43" />
          <circle cx="149" cy="79" r="2.2" fill="#FFE2B8" />
          {/* Pepper & herbs */}
          <circle cx="120" cy="74" r="2" fill="#28C76F" />
          <circle cx="140" cy="68" r="2" fill="#28C76F" />
          <circle cx="162" cy="66" r="2" fill="#EA5455" />
        </svg>
      );

    case 'soya-chaat':
      return (
        <svg viewBox="0 0 240 130" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="sc-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1D3D35" />
              <stop offset="100%" stopColor="#262038" />
            </linearGradient>
          </defs>
          <rect width="240" height="130" rx="16" fill="url(#sc-bg)" />
          {/* Bowl */}
          <path d="M62 66c4 38 112 38 116 0z" fill="#393838" stroke="#F5531B" strokeWidth="2" />
          <ellipse cx="120" cy="66" rx="58" ry="16" fill="#1E2030" />
          {/* Crispy soya chunks */}
          <circle cx="92" cy="60" r="10" fill="#C98A4B" />
          <circle cx="114" cy="55" r="11" fill="#B57435" />
          <circle cx="136" cy="58" r="10.5" fill="#D59657" />
          <circle cx="150" cy="65" r="8.5" fill="#B57435" />
          <circle cx="106" cy="67" r="9" fill="#D59657" />
          {/* Veggies & pomegranate */}
          <rect x="122" y="61" width="9" height="9" rx="2" fill="#EA5455" />
          <circle cx="124" cy="48" r="3" fill="#28C76F" />
          <circle cx="98" cy="52" r="2.5" fill="#28C76F" />
          <circle cx="144" cy="51" r="2.5" fill="#FF9F43" />
          {/* Lime wedge */}
          <path d="M168 48a14 14 0 0 1 16 16h-16z" fill="#A3E635" stroke="#28C76F" strokeWidth="2" />
        </svg>
      );

    case 'whey-coffee':
      return (
        <svg viewBox="0 0 240 130" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="wc-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#262850" />
              <stop offset="100%" stopColor="#2C2B2B" />
            </linearGradient>
            <linearGradient id="wc-drink" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D6A87C" />
              <stop offset="65%" stopColor="#7C4F2B" />
              <stop offset="100%" stopColor="#4A2C16" />
            </linearGradient>
          </defs>
          <rect width="240" height="130" rx="16" fill="url(#wc-bg)" />
          {/* Straw */}
          <rect x="130" y="14" width="6" height="44" rx="3" fill="#00CFE8" transform="rotate(14 130 14)" />
          {/* Glass */}
          <path d="M92 34h56l-8 76H100z" fill="url(#wc-drink)" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" />
          {/* Foam top */}
          <ellipse cx="120" cy="36" rx="28" ry="8" fill="#F8EEE2" />
          {/* Ice cubes */}
          <rect x="104" y="48" width="12" height="12" rx="3" fill="#FFFFFF" opacity="0.35" transform="rotate(-10 104 48)" />
          <rect x="122" y="54" width="12" height="12" rx="3" fill="#FFFFFF" opacity="0.28" transform="rotate(15 122 54)" />
          {/* Coffee beans */}
          <ellipse cx="72" cy="96" rx="7" ry="4.5" fill="#6D4428" transform="rotate(-30 72 96)" />
          <ellipse cx="168" cy="92" rx="7" ry="4.5" fill="#6D4428" transform="rotate(24 168 92)" />
        </svg>
      );

    case 'palak-bowl':
      return (
        <svg viewBox="0 0 240 130" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="pb-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#143D2C" />
              <stop offset="100%" stopColor="#2C2B2B" />
            </linearGradient>
          </defs>
          <rect width="240" height="130" rx="16" fill="url(#pb-bg)" />
          {/* Bowl */}
          <path d="M62 64c6 42 110 42 116 0z" fill="#2A2F44" stroke="#6E7899" strokeWidth="2" />
          <ellipse cx="120" cy="64" rx="58" ry="18" fill="#1F8A4C" />
          <ellipse cx="120" cy="64" rx="48" ry="13" fill="#28C76F" opacity="0.65" />
          {/* Paneer cubes */}
          <rect x="94" y="56" width="14" height="11" rx="2.5" fill="#FFFDF5" transform="rotate(-8 94 56)" />
          <rect x="118" y="52" width="14" height="11" rx="2.5" fill="#FFFDF5" transform="rotate(10 118 52)" />
          <rect x="134" y="61" width="13" height="10" rx="2.5" fill="#FFFDF5" transform="rotate(-14 134 61)" />
          {/* Cream swirl */}
          <path d="M98 68c16-4 32 4 46-2" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.7" />
        </svg>
      );

    case 'moong-chilla':
    default:
      return (
        <svg viewBox="0 0 240 130" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="mc-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3C3B1E" />
              <stop offset="100%" stopColor="#2C2B2B" />
            </linearGradient>
          </defs>
          <rect width="240" height="130" rx="16" fill="url(#mc-bg)" />
          {/* Plate */}
          <ellipse cx="120" cy="72" rx="78" ry="38" fill="#272A3D" stroke="#6E7494" strokeWidth="2" />
          {/* Folded golden chilla */}
          <path d="M68 82c12-34 74-40 100-14-18 24-72 34-100 14z" fill="#E3B34C" />
          <path d="M76 76c16-18 52-24 76-10" stroke="#A6741D" strokeWidth="2.5" fill="none" opacity="0.65" />
          {/* Paneer filling peeking out */}
          <circle cx="102" cy="76" r="3.5" fill="#FFF8EC" />
          <circle cx="116" cy="78" r="3" fill="#FFF8EC" />
          <circle cx="130" cy="75" r="3.5" fill="#FFF8EC" />
          <circle cx="110" cy="73" r="2" fill="#28C76F" />
          {/* Mint chutney */}
          <circle cx="164" cy="48" r="13" fill="#28C76F" opacity="0.85" />
          <circle cx="162" cy="45" r="3" fill="#A7F3D0" opacity="0.6" />
        </svg>
      );
  }
};
