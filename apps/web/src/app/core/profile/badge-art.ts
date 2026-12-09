export interface BadgeMark {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
  rule?: 'evenodd' | 'nonzero';
}

export interface BadgeArt {
  from: string;
  to: string;
  marks: BadgeMark[];
}

const white = '#fff';
const gold = '#FFE08A';

const star =
  'M16 2.4 19.5 11.2 29 11.6 21.4 17.6 24.2 27.2 16 21.8 7.8 27.2 10.6 17.6 3 11.6 12.5 11.2Z';

const sprout: BadgeMark[] = [
  { d: 'M7 25.2c0-1.8 4-3.2 9-3.2s9 1.4 9 3.2-4 3.6-9 3.6-9-1.8-9-3.6Z', fill: gold },
  { d: 'M14.7 16.4h2.6V26h-2.6z' },
  { d: 'M16 17.2C12.4 17.2 6.2 14.4 7.6 8.2 12.6 8.6 15.4 13.2 16 17.2Z' },
  { d: 'M16 16.2C19.8 16.2 26.6 12.2 25.2 7.2 20.2 8.2 16.8 12.6 16 16.2Z' },
];

const handshake: BadgeMark[] = [
  { d: 'M1.2 18.4h7.2v7.2H1.2zM23.6 18.4h7.2v7.2h-7.2z' },
  { d: 'M7.2 16.2c2.2-1.2 4.6-.4 6.2 1.6l2.6 2.2 2.6-2.2c1.6-2 4-2.8 6.2-1.6l-1.4 4.2-6.2 4.4c-.8.6-1.8.6-2.6 0L8.6 20.4 7.2 16.2Z' },
  { d: 'M10.4 12.2c0-1.8 1.6-2.6 2.8-1.4l2.2 2.4-2.4 1.6-2.6-2.6ZM21.6 12.2c0-1.8-1.6-2.6-2.8-1.4l-2.2 2.4 2.4 1.6 2.6-2.6Z' },
];

const compass: BadgeMark[] = [
  { d: 'M16 3.2a12.8 12.8 0 1 0 0 25.6 12.8 12.8 0 0 0 0-25.6Zm0 3.2a9.6 9.6 0 1 1 0 19.2 9.6 9.6 0 0 1 0-19.2Z', rule: 'evenodd' },
  { d: 'M16 7.2 20.2 18.2 16 16.2 11.8 18.2Z', fill: gold },
  { d: 'M16 24.8 13.2 17.4 16 18.6 18.8 17.4Z', fill: '#fff', },
];

const cap: BadgeMark[] = [
  { d: 'M2.2 14.2 16 8l13.8 6.2L16 20.4 2.2 14.2Z' },
  { d: 'M8.5 16.2v5.2c0 2.6 3.4 4.6 7.5 4.6s7.5-2 7.5-4.6v-5.2l-7.5 3.2-7.5-3.2Z' },
  { d: 'M26.2 14.6h1.8V22h-1.8z' },
  { d: 'M27.1 22.2a1.6 1.6 0 1 0 .1 0Z' },
];

const crown: BadgeMark[] = [
  { d: 'M4.2 22.4h23.6v4.2H4.2z' },
  { d: 'M4.6 22 9.2 9.4 16 16.8 22.8 9.4 27.4 22Z' },
  { d: 'M9.2 7.2a2.1 2.1 0 1 0 .01 0ZM16 4.8a2.1 2.1 0 1 0 .01 0ZM22.8 7.2a2.1 2.1 0 1 0 .01 0Z' },
];

const stars: BadgeMark[] = [
  { d: 'M16 2.2 18.7 9.4 26.4 9.6 20.4 14.2 22.6 21.6 16 17.4 9.4 21.6 11.6 14.2 5.6 9.6 13.3 9.4Z' },
  { d: 'M6.2 23.2 7.3 26.2 10.5 26.3 7.9 28.1 8.8 31.2 6.2 29.5 3.6 31.2 4.5 28.1 1.9 26.3 5.1 26.2Z' },
  { d: 'M16 23.6 17.1 26.6 20.3 26.7 17.7 28.5 18.6 31.6 16 29.9 13.4 31.6 14.3 28.5 11.7 26.7 14.9 26.6Z' },
  { d: 'M25.8 23.2 26.9 26.2 30.1 26.3 27.5 28.1 28.4 31.2 25.8 29.5 23.2 31.2 24.1 28.1 21.5 26.3 24.7 26.2Z' },
];

const heart: BadgeMark[] = [
  { d: 'M16 28.4C16 28.4 4.2 19.6 4.2 12.4 4.2 8.2 7.4 5.6 11 7.2c1.8.8 3.2 2.4 5 4.4 1.8-2 3.2-3.6 5-4.4 3.6-1.6 6.8 1 6.8 5.2 0 7.2-11.8 16-11.8 16Z' },
];

const calendar: BadgeMark[] = [
  { d: 'M7 8.5h18a2 2 0 0 1 2 2V26a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V10.5a2 2 0 0 1 2-2Zm1.5 6.2h15V25h-15V14.7Z', rule: 'evenodd' },
  { d: 'M11 5.2h2.2V11H11zM18.8 5.2H21V11h-2.2z' },
  { d: 'M23.2 18.2c0 2.8-2.2 4.6-2.2 4.6s-2.2-1.8-2.2-4.6c0-1.6 1-2.6 2.2-2.6s2.2 1 2.2 2.6Z', fill: gold },
];

const book: BadgeMark[] = [
  { d: 'M16 7.2c0 0-6.2-2.2-11-1.2v18.2c4.2-1.4 8.6-.4 11 1.2V7.2Z' },
  { d: 'M16 7.2c0 0 6.2-2.2 11-1.2v18.2c-4.2-1.4-8.6-.4-11 1.2V7.2Z' },
  { d: 'M15.1 8.2h1.8v16.4h-1.8z' },
];

const booksCrown: BadgeMark[] = [
  { d: 'M6 22.2h20v3.2H6zM7.5 17.6h17v3.4h-17zM6.4 13.2h19.2v3.4H6.4Z' },
  { d: 'M10 12.4 12.2 7.2 16 10.6 19.8 7.2 22 12.4Z', fill: gold },
];

const mic: BadgeMark[] = [
  { d: 'M12 4.2h8v10.2a4 4 0 0 1-8 0V4.2Z' },
  { d: 'M9.2 13.2h2v1.2c0 2.6 1.6 4.4 4.8 4.4s4.8-1.8 4.8-4.4v-1.2h2v1.2c0 3.6-2.4 6.2-6.2 6.6V26h3.2v2H11.4v-2H14.6v-4.8c-3.8-.4-6.2-3-6.2-6.6v-1.4h.8Z' },
];

const peoplePlus: BadgeMark[] = [
  { d: 'M11.2 8.2a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2ZM20.2 9.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2Z' },
  { d: 'M4.2 25.8c.4-4.2 3.2-6.6 7-6.6s6.6 2.4 7 6.6H4.2Zm12.2 0c.2-3.2 2-5.2 4.6-5.6 1.6 1.4 2.4 3.2 2.6 5.6h-7.2Z' },
  { d: 'M24.2 12.2h2.1v2.4h2.4v2.1h-2.4v2.4h-2.1v-2.4H21.8v-2.1h2.4V12.2Z' },
];

const chatBolt: BadgeMark[] = [
  { d: 'M3.2 6.2h16.2v10.2H12l-3.6 3.2v-3.2H3.2V6.2Z' },
  { d: 'M17.2 11.2h8.4v7.2h-2.2v2.4l-2.6-2.4h-3.6v-7.2Z' },
  { d: 'M22.6 15.2 19.2 20.2h2.4l-1.2 4.2 4.2-6.2h-2.4l.4-3Z', fill: gold },
];

const target: BadgeMark[] = [
  {
    d: 'M16 3.2a12.8 12.8 0 1 0 0 25.6 12.8 12.8 0 0 0 0-25.6Zm0 4.2a8.6 8.6 0 1 1 0 17.2 8.6 8.6 0 0 1 0-17.2Zm0 3.6a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z',
    rule: 'evenodd',
  },
  { d: 'M16 13.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Z' },
  { d: 'M19.2 12.6 30.2 3.2l-1.2 7.2-5.2 1.4-4.6.8Z', fill: gold },
];

const mountain: BadgeMark[] = [
  { d: 'M1.5 28.2 12.2 12.4 17.2 19.2 23.4 9.2 31.2 28.2Z' },
  { d: 'M22.2 6.2 23.6 9.6 27.2 9.8 24.4 12 25.4 15.4 22.2 13.4 19 15.4 20 12 17.2 9.8 20.8 9.6Z', fill: gold },
];

const flame: BadgeMark[] = [
  { d: 'M16.2 2.4c.6 5.2-2.4 7.6-2.4 7.6 2.8 1.2 4.6 4 4.6 7.2 0 5.4-3.4 9.4-7.6 9.4S3.2 22.6 3.2 17.2c0-3.2 1.8-5.6 4.2-7.4 0 2.6 1.8 4 1.8 4S9.6 8.8 16.2 2.4Z' },
  { d: 'M15.2 16.2c0 2.8-1.6 4.6-1.6 4.6S12 19 12 16.8c0-1.6 1.6-2.8 3.2-.6Z', fill: gold },
];

const burst: BadgeMark[] = [
  { d: star },
  { d: 'M16 0h1.4v4.2H16zM16 27.8h1.4V32H16zM0 15.2h4.2v1.6H0zM27.8 15.2H32v1.6h-4.2zM4.2 4.6l3 3-1.1 1.1-3-3 1.1-1.1Zm21.7 21.7 3 3-1.1 1.1-3-3 1.1-1.1ZM27.8 5.7l-3 3-1.1-1.1 3-3 1.1 1.1ZM6.1 26.3l-3 3-1.1-1.1 3-3 1.1 1.1Z', fill: gold },
];

const trophy: BadgeMark[] = [
  { d: 'M10 4.2h12v8.2c0 3.8-2.4 6.6-6 6.6s-6-2.8-6-6.6V4.2Z' },
  { d: 'M10 6.2H6.4c0 3.6 1.6 5.2 3.6 5.2V6.2Zm12 0h3.6c0 3.6-1.6 5.2-3.6 5.2V6.2Z' },
  { d: 'M14.2 19h3.6v3.2h-3.6zM11 22.6h10v2.8H11z' },
  { d: 'M16 7.2 17.1 9.8 19.8 10 17.6 11.6 18.4 14.2 16 12.8 13.6 14.2 14.4 11.6 12.2 10 14.9 9.8Z', fill: gold },
];

const certificate: BadgeMark[] = [
  { d: 'M5.2 4.2h18.2v20.2H5.2V4.2Z' },
  { d: 'M8.2 8.2h9.2v1.6H8.2zM8.2 11.6h8v1.6h-8zM8.2 15h6.2v1.6H8.2z' },
  { d: 'M26.4 21.4a4.6 4.6 0 1 0-9.2 0 4.6 4.6 0 0 0 9.2 0Z', fill: gold },
  { d: 'M21.8 21.4 22.7 23.6 25 23.8 23.2 25.2 23.8 27.4 21.8 26.2 19.8 27.4 20.4 25.2 18.6 23.8 20.9 23.6Z' },
];

const books: BadgeMark[] = [
  { d: 'M5.2 21.4h21.6v4.2H5.2zM6.6 15.6h18.8v4.4H6.6zM5.6 9.6h20.8v4.6H5.6Z' },
  { d: 'M8.2 11.2h2.2v2.2H8.2zM8.6 17.2h2.2v2.2H8.6z', fill: gold },
];

const bulb: BadgeMark[] = [
  { d: 'M16 3.2c-4.8 0-8.2 3.8-8.2 8.4 0 3.2 1.6 5.2 3.4 6.8v2.4h9.6v-2.4c1.8-1.6 3.4-3.6 3.4-6.8 0-4.6-3.4-8.4-8.2-8.4Z' },
  { d: 'M12.2 22.2h7.6v1.8h-7.6zM13 25.2h6v1.8h-6z' },
  { d: 'M16 8.2v5.2M13.4 10.4l2.6 3M18.6 10.4 16 13.4', stroke: gold, width: 1.4 },
];

const network: BadgeMark[] = [
  { d: 'M16 4.2a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4ZM6.2 20.2a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4ZM25.8 20.2a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z' },
  { d: 'M16 10.6 8.2 20.2M16 10.6l7.8 9.6M9.4 23.4h13.2', stroke: white, width: 2 },
];

const personStar: BadgeMark[] = [
  { d: 'M12.2 5.2a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z' },
  { d: 'M4.2 27.2c.6-5.4 3.8-8.2 8-8.2 4.2 0 7.4 2.8 8 8.2H4.2Z' },
  { d: 'M22.2 14.2 23.6 17.6 27.2 17.8 24.4 20.2 25.4 23.6 22.2 21.4 19 23.6 20 20.2 17.2 17.8 20.8 17.6Z', fill: gold },
];

const people: BadgeMark[] = [
  { d: 'M16 5.2a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8ZM7.2 9.2a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2ZM24.8 9.2a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2Z' },
  { d: 'M8.2 27.4c.4-4.6 3.4-7.2 7.8-7.2s7.4 2.6 7.8 7.2H8.2Z' },
  { d: 'M2.2 27.4c.3-3.4 2.2-5.4 4.8-6 1.2 1.6 2 3.6 2.2 6H2.2Zm20.6 0c.2-2.4 1-4.4 2.2-6 2.6.6 4.5 2.6 4.8 6h-7Z' },
];

const flagMountain: BadgeMark[] = [
  { d: 'M2.4 28.4 15.2 12.2 22.2 20.4 29.6 28.4Z' },
  { d: 'M15.2 12.2V3.2h8.2L19.6 6.6l3.8 3.2h-8.2Z', fill: gold },
];

const bookStar: BadgeMark[] = [
  { d: 'M15.2 8.2c0 0-5.4-2-9.6-1.1v15.6c3.6-1.2 7.4-.4 9.6 1V8.2Z' },
  { d: 'M16.8 8.2c0 0 5.4-2 9.6-1.1v15.6c-3.6-1.2-7.4-.4-9.6 1V8.2Z' },
  { d: 'M22.4 3.2 23.6 6.2 26.8 6.4 24.4 8.4 25.2 11.4 22.4 9.6 19.6 11.4 20.4 8.4 18 6.4 21.2 6.2Z', fill: gold },
];

const medal: BadgeMark[] = [
  { d: 'M10.2 3.2 16 13.2 12.4 3.2zM21.8 3.2 16 13.2 19.6 3.2Z', fill: gold },
  { d: 'M16 12.2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 2.4 1.4 3.2 3.4.3-2.6 2.2.8 3.4L16 21.8l-3 1.9.8-3.4-2.6-2.2 3.4-.3 1.4-3.2Z' },
];

const ART: Record<string, BadgeArt> = {
  MENTOR_FIRST_GUIDANCE: { from: '#F6C445', to: '#F08A24', marks: sprout },
  MENTOR_HELPING_HAND: { from: '#5B9BFF', to: '#2F6FE4', marks: handshake },
  MENTOR_TRUSTED_GUIDE: { from: '#3DDC97', to: '#12A36A', marks: compass },
  MENTOR_MENTORSHIP_PRO: { from: '#C084FC', to: '#7C3AED', marks: cap },
  MENTOR_CENTURY_MENTOR: { from: '#FFD15C', to: '#F5A524', marks: crown },
  MENTOR_FIVE_STAR_MENTOR: { from: '#4C8DFF', to: '#2563EB', marks: stars },
  MENTOR_MENTEE_FAVORITE: { from: '#FF8FA8', to: '#F43F5E', marks: heart },
  MENTOR_ON_A_ROLL: { from: '#FFB020', to: '#F97316', marks: calendar },
  MENTOR_KNOWLEDGE_SHARER: { from: '#2DD4BF', to: '#0D9488', marks: book },
  MENTOR_MASTER_EDUCATOR: { from: '#A78BFA', to: '#6D28D9', marks: booksCrown },
  MENTOR_COMMUNITY_SPEAKER: { from: '#60A5FA', to: '#2563EB', marks: mic },
  MENTOR_COMMUNITY_BUILDER: { from: '#4ADE80', to: '#16A34A', marks: peoplePlus },
  MENTOR_QUICK_RESPONDER: { from: '#60A5FA', to: '#3B82F6', marks: chatBolt },
  MENTOR_IMPACT_MAKER: { from: '#FB7185', to: '#E11D48', marks: target },
  MENTOR_GURO_LEGEND: { from: '#334E7A', to: '#152238', marks: mountain },
  MENTEE_FIRST_STEP: { from: '#F6C445', to: '#F08A24', marks: sprout },
  MENTEE_EXPLORER: { from: '#67E8F9', to: '#0284C7', marks: compass },
  MENTEE_DEDICATED_LEARNER: { from: '#34D399', to: '#059669', marks: cap },
  MENTEE_LEARNING_STREAK: { from: '#FB923C', to: '#EA580C', marks: flame },
  MENTEE_UNSTOPPABLE: { from: '#FDE047', to: '#F59E0B', marks: burst },
  MENTEE_GOAL_GETTER: { from: '#60A5FA', to: '#2563EB', marks: target },
  MENTEE_GOAL_CRUSHER: { from: '#FB923C', to: '#F97316', marks: trophy },
  MENTEE_COURSE_GRADUATE: { from: '#C4B5FD', to: '#7C3AED', marks: certificate },
  MENTEE_KNOWLEDGE_COLLECTOR: { from: '#5EEAD4', to: '#0F766E', marks: books },
  MENTEE_CURIOUS_MIND: { from: '#D8B4FE', to: '#7C3AED', marks: bulb },
  MENTEE_CONNECTED_LEARNER: { from: '#4ADE80', to: '#16A34A', marks: network },
  MENTEE_GREAT_MENTEE: { from: '#FDA4AF', to: '#E11D48', marks: personStar },
  MENTEE_COMMUNITY_LEARNER: { from: '#7DD3FC', to: '#2563EB', marks: people },
  MENTEE_COMMUNITY_EXPLORER: { from: '#FDBA74', to: '#EA580C', marks: flagMountain },
  MENTEE_KONEKT_SCHOLAR: { from: '#334E7A', to: '#152238', marks: bookStar },
  SPECIAL_FOUNDING_MENTOR: { from: '#F6C445', to: '#B45309', marks: crown },
  SPECIAL_FOUNDING_MENTEE: { from: '#F6C445', to: '#B45309', marks: bookStar },
  SPECIAL_COMMUNITY_LEADER: { from: '#FBBF24', to: '#C2410C', marks: people },
  SPECIAL_VOLUNTEER: { from: '#FDBA74', to: '#EA580C', marks: heart },
  SPECIAL_OFFICIAL_SPEAKER: { from: '#FBBF24', to: '#B45309', marks: mic },
  SPECIAL_GUROKONEKT_CONTRIBUTOR: { from: '#FDE047', to: '#D97706', marks: medal },
};

const fallback: BadgeArt = { from: '#F6C445', to: '#F08A24', marks: [{ d: star }] };

export function badgeArtFor(code: string): BadgeArt {
  return ART[code] ?? fallback;
}
