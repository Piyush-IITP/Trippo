export type LandmarkKind = 'hills' | 'hotels' | 'temples' | 'beaches';

export interface StopPoint {
  kind: LandmarkKind;
  label: string;
  x: number;
  y: number;
  arriveT: string;
  leaveT: string;
}

export interface JourneyConfig {
  prefix: 'wide' | 'medium' | 'tall';
  viewBox: string;
  wrapperClass: string;
  routePath: string;
  keyPoints: string;
  dashValues: string;
  startPos: { x: number; y: number };
  stops: StopPoint[];
}

export const CYCLE_DURATION = '34s';
// Weighted smoothly to segment arc lengths: 0 -> HILLS(7%) -> TEMPLES(47%) -> HOTELS(62%) -> BEACHES(100%)
export const KEY_TIMES = '0; 0.08; 0.15; 0.44; 0.51; 0.64; 0.71; 0.94; 1';
export const KEY_SPLINES =
  '0.4 0 0.2 1; 0 0 1 1; 0.4 0 0.2 1; 0 0 1 1; 0.4 0 0.2 1; 0 0 1 1; 0.4 0 0.2 1; 0 0 1 1';

export const JOURNEY_PRESETS: JourneyConfig[] = [
  {
    prefix: 'wide',
    viewBox: '0 0 1440 860',
    wrapperClass: 'hidden lg:flex',
    routePath:
      'M 35 430 C 75.2 433.5, 124.0 390.8, 105 350 C 81.8 300.2, 137.0 189.5, 195 205 C 257.8 221.8, 282.5 316.1, 255 375 C 221.2 447.5, 129.3 602.7, 150 680 C 166.8 742.8, 241.4 765.0, 295 720 C 356.3 668.6, 422.5 511.3, 390 455 C 345.0 377.1, 420.0 120.0, 515 120 C 625.0 120.0, 745.0 164.4, 710 225 C 682.5 272.6, 595.2 305.2, 590 365 C 585.2 419.8, 564.8 501.8, 515 525 C 456.1 552.5, 480.8 650.4, 535 660 C 589.2 669.6, 659.0 589.0, 705 635 C 758.0 688.0, 801.1 758.0, 875 745 C 943.9 732.8, 853.9 533.8, 840 455 C 824.4 366.4, 960.4 145.8, 1065 155 C 1159.6 163.3, 1243.0 262.0, 1190 315 C 1144.0 361.0, 1054.0 459.0, 1100 505 C 1146.0 551.0, 1165.0 695.0, 1235 695 C 1310.0 695.0, 1280.3 462.4, 1365 455',
    keyPoints: '0; 0.0698; 0.0698; 0.4668; 0.4668; 0.6287; 0.6287; 1; 1',
    dashValues: '1000; 930.2; 930.2; 533.2; 533.2; 371.3; 371.3; 0; 0',
    startPos: { x: 35, y: 430 },
    stops: [
      {
        kind: 'hills',
        label: 'HILLS',
        x: 195,
        y: 205,
        arriveT: '0.08',
        leaveT: '0.15',
      },
      {
        kind: 'temples',
        label: 'TEMPLES',
        x: 590,
        y: 365,
        arriveT: '0.44',
        leaveT: '0.51',
      },
      {
        kind: 'hotels',
        label: 'HOTELS',
        x: 875,
        y: 745,
        arriveT: '0.64',
        leaveT: '0.71',
      },
      {
        kind: 'beaches',
        label: 'BEACHES',
        x: 1365,
        y: 455,
        arriveT: '0.94',
        leaveT: '0.99',
      },
    ],
  },
  {
    prefix: 'medium',
    viewBox: '0 0 920 920',
    wrapperClass: 'hidden sm:flex lg:hidden',
    routePath:
      'M 30 460 C 66.4 463.2, 89.8 406.7, 75 375 C 56.0 334.2, 91.5 198.4, 135 210 C 183.3 222.9, 191.1 349.7, 170 395 C 142.5 453.9, 83.2 672.2, 100 735 C 112.9 783.3, 152.9 810.4, 195 775 C 244.8 733.2, 282.5 532.6, 255 485 C 217.5 420.0, 260.0 135.0, 335 135 C 420.0 135.0, 487.5 197.4, 460 245 C 437.5 284.0, 388.9 360.2, 385 405 C 381.1 449.8, 375.8 546.0, 335 565 C 289.7 586.1, 305.7 707.2, 350 715 C 394.3 722.8, 419.6 649.6, 455 685 C 497.4 727.4, 505.9 805.4, 565 795 C 619.2 785.4, 551.3 549.0, 540 485 C 527.0 411.1, 600.3 157.6, 685 165 C 759.7 171.5, 807.4 292.6, 765 335 C 729.6 370.4, 669.6 509.6, 705 545 C 740.4 580.4, 735.0 745.0, 790 745 C 850.0 745.0, 810.2 485.7, 875 480',
    keyPoints: '0; 0.0702; 0.0702; 0.4710; 0.4710; 0.6167; 0.6167; 1; 1',
    dashValues: '1000; 929.8; 929.8; 529.0; 529.0; 383.3; 383.3; 0; 0',
    startPos: { x: 30, y: 460 },
    stops: [
      {
        kind: 'hills',
        label: 'HILLS',
        x: 135,
        y: 210,
        arriveT: '0.08',
        leaveT: '0.15',
      },
      {
        kind: 'temples',
        label: 'TEMPLES',
        x: 385,
        y: 405,
        arriveT: '0.44',
        leaveT: '0.51',
      },
      {
        kind: 'hotels',
        label: 'HOTELS',
        x: 565,
        y: 795,
        arriveT: '0.64',
        leaveT: '0.71',
      },
      {
        kind: 'beaches',
        label: 'BEACHES',
        x: 875,
        y: 480,
        arriveT: '0.94',
        leaveT: '0.99',
      },
    ],
  },
  {
    prefix: 'tall',
    viewBox: '0 0 540 920',
    wrapperClass: 'flex sm:hidden',
    routePath:
      'M 20 460 C 54.1 463.0, 60.6 397.7, 50 375 C 36.5 346.0, 54.1 211.7, 85 220 C 118.8 229.1, 119.8 368.3, 105 400 C 86.0 440.8, 53.4 681.5, 65 725 C 74.1 758.8, 90.9 789.4, 120 765 C 154.5 736.1, 174.0 517.9, 155 485 C 129.0 440.0, 153.0 155.0, 205 155 C 265.0 155.0, 294.0 227.1, 275 260 C 259.0 287.7, 232.8 378.1, 230 410 C 227.2 441.9, 229.0 551.5, 200 565 C 168.3 579.8, 178.5 699.4, 210 705 C 241.5 710.6, 245.3 650.3, 270 675 C 299.7 704.7, 293.6 782.3, 335 775 C 372.4 768.4, 327.8 529.3, 320 485 C 311.0 433.8, 347.2 169.9, 405 175 C 456.8 179.5, 484.7 310.3, 455 340 C 430.3 364.7, 390.3 515.3, 415 540 C 439.7 564.7, 427.0 735.0, 465 735 C 507.0 735.0, 467.2 483.9, 512 480',
    keyPoints: '0; 0.0708; 0.0708; 0.4719; 0.4719; 0.6073; 0.6073; 1; 1',
    dashValues: '1000; 929.2; 929.2; 528.1; 528.1; 392.7; 392.7; 0; 0',
    startPos: { x: 20, y: 460 },
    stops: [
      {
        kind: 'hills',
        label: 'HILLS',
        x: 85,
        y: 220,
        arriveT: '0.08',
        leaveT: '0.15',
      },
      {
        kind: 'temples',
        label: 'TEMPLES',
        x: 230,
        y: 410,
        arriveT: '0.44',
        leaveT: '0.51',
      },
      {
        kind: 'hotels',
        label: 'HOTELS',
        x: 335,
        y: 775,
        arriveT: '0.64',
        leaveT: '0.71',
      },
      {
        kind: 'beaches',
        label: 'BEACHES',
        x: 512,
        y: 480,
        arriveT: '0.94',
        leaveT: '0.99',
      },
    ],
  },
];
