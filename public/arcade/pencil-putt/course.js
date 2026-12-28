import {random} from '../records.js';

// Positions are in desk units. A pencil runs between the two rounded ends of its painted body.
const pencil = (ax, ay, bx, by) => ({
  kind:'pencil', x:(ax+bx)/2, y:(ay+by)/2, angle:Math.atan2(by-ay,bx-ax),
  width:Math.hypot(bx-ax,by-ay)+16, height:16, round:7, bounce:.85
});
const eraser = (x, y, degrees = 0) => ({
  kind:'eraser', x, y, angle:degrees * Math.PI / 180, width:76, height:36, round:8, bounce:.64
});
const pin = (x, y) => ({kind:'pin', x, y, angle:0, width:33, height:33, round:16.5, bounce:1});
const hole = (name, par, start, cup, items, ports = []) => ({name, par, start, cup, items, ports});

export const holes = [
  hole('Straight A', 2, [180,350], [180,82], [
    pencil(44,235,105,179), pencil(255,179,316,235), pin(69,93), pin(291,93)
  ]),
  hole('Corner office', 2, [76,350], [273,85], [
    pencil(50,100,162,215), eraser(258,288,36), pin(300,334)
  ]),
  hole('Pink slip', 2, [180,360], [180,72], [
    eraser(180,218), pencil(38,275,105,342), pencil(255,342,322,275)
  ]),
  hole('Slant desk', 2, [80,354], [266,89], [
    pencil(45,170,158,232), pencil(202,200,315,262), pin(66,111), pin(293,334)
  ]),
  hole('First draft', 2, [276,347], [81,77], [
    pencil(124,106,252,296), eraser(259,136,-35), pin(91,290)
  ]),
  hole('Three dots', 2, [176,359], [176,79], [
    pin(176,225), pin(100,179), pin(252,179), pencil(41,68,74,35), pencil(278,35,311,68)
  ]),
  hole('Middle management', 3, [70,352], [294,83], [
    pencil(107,138,270,138), pencil(90,288,253,288), eraser(180,213,20)
  ]),
  hole('The in-tray', 3, [176,369], [181,107], [
    pencil(103,62,103,174), pencil(103,174,257,174), pencil(257,174,257,62),
    pin(121,277), pin(239,277)
  ]),
  hole('Fine point', 3, [58,362], [294,78], [
    pencil(37,149,181,239), pencil(179,190,323,280),
    eraser(98,76,-18), eraser(262,356,-18)
  ]),
  hole('Push pins', 3, [180,363], [180,70], [
    pin(119,119),pin(241,119),pin(65,215),pin(180,215),pin(295,215),pin(119,311),pin(241,311)
  ]),
  hole('In the margins', 3, [59,82], [303,338], [
    pencil(121,28,121,266), pencil(236,164,236,402), pin(60,335),pin(302,90)
  ]),
  hole('Coffee break', 3, [178,366], [174,210], [
    pencil(90,155,143,289), pencil(143,289,259,244), pencil(259,244,228,152),
    eraser(139,78,-15), pin(291,343)
  ]),
  hole('Through the post', 2, [83,344], [268,80], [
    pencil(18,216,342,216), eraser(242,327,25), eraser(93,96,25)
  ], [[83,261],[268,171]]),
  hole('Carbon copy', 3, [80,354], [280,74], [
    pencil(174,18,174,414), pin(83,211), pin(278,217)
  ], [[83,82],[278,350]]),
  hole('Paper route', 3, [281,352], [75,79], [
    pencil(88,27,325,264), pencil(35,168,272,405), pin(184,216)
  ], [[66,350],[283,78]]),
  hole('Round robin', 3, [57,350], [295,348], [
    pencil(174,173,174,413), eraser(89,246,-23), eraser(265,246,23), pin(174,99)
  ], [[93,82],[263,82]]),
  hole('Overtime', 3, [183,372], [174,85], [
    pencil(30,140,195,207), pencil(165,238,330,305), pin(75,318),pin(287,123)
  ], [[277,374],[60,78]]),
  hole('Clock out', 3, [184,354], [180,89], [
    pencil(92,18,92,163), pencil(92,163,268,163), pencil(268,163,268,18),
    eraser(167,256,13), pin(68,317),pin(288,306)
  ], [[293,220],[180,124]])
];

export function dailyCourse(day) {
  const rng = random(+day + 18637);
  return [0, 6, 12].map(first => first + Math.floor(rng() * 6));
}
