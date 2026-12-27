import Foundation
import CoreGraphics
import ImageIO
import AVFoundation
import CoreMedia
import CoreVideo
import VideoToolbox
import UniformTypeIdentifiers

// MARK: - JSON Data Models

struct HorseInfo: Decodable {
    let id: Int
    let stall: Int
    let body: String
    let dark: String
    let rider: Int
}

struct SpriteMap: Decodable {
    let back: [Int]
    let rows: [String]
}

struct SunInfo: Decodable {
    let az: Double
    let alt: Double
}

struct LightInfo: Decodable {
    let t: Double
    let sky: [String]
    let hill: String
    let near: String
    let palm: String
    let sea: String
    let turf: [String]
    let lawn: String
    let rail: String
    let cloud: String
    let stars: Double
    let lamp: Double
    let sun: SunInfo?
}

struct FilmInfo: Decodable {
    let film: Int
    let stall: Int
    let seed: Int
    let file: String
    let hex: String
    let order: [Int]
    let T: [Double]
    let gaps: [Double]
    let first: Double
    let last: Double
    let home: Double
    let photo: Double
    let board: Double
    let five: Double
    let far: Double
    let back: Double
    let P: [[Double]]
}

struct AtInfo: Decodable {
    let parade: Double
    let gate: Double
    let number: Double
    let off: Double
}

struct BoxInfo: Decodable {
    let x: Int
    let y: Int
    let w: Int
    let h: Int
}

struct RaceData: Decodable {
    let epoch: Double
    let at: AtInfo
    let dist: Double
    let box: BoxInfo
    let runs: [Int]
    let horses: [HorseInfo]
    let maps: [String: [SpriteMap]]
    let lights: [LightInfo]
    let films: [FilmInfo]
}

// MARK: - Color Helpers

struct RGBA {
    let r: CGFloat
    let g: CGFloat
    let b: CGFloat
    let a: CGFloat

    init(_ hex: String, alpha: CGFloat = 1.0) {
        let s = hex.hasPrefix("#") ? String(hex.dropFirst()) : hex
        let v = UInt32(s, radix: 16) ?? 0
        self.r = CGFloat((v >> 16) & 0xff) / 255.0
        self.g = CGFloat((v >> 8) & 0xff) / 255.0
        self.b = CGFloat(v & 0xff) / 255.0
        self.a = alpha
    }

    init(r: CGFloat, g: CGFloat, b: CGFloat, a: CGFloat = 1.0) {
        self.r = r; self.g = g; self.b = b; self.a = a
    }

    func mix(_ other: RGBA, _ t: CGFloat) -> RGBA {
        RGBA(
            r: r + (other.r - r) * t,
            g: g + (other.g - g) * t,
            b: b + (other.b - b) * t,
            a: a + (other.a - a) * t
        )
    }

    var luminance: CGFloat { r * 0.3 + g * 0.59 + b * 0.11 }
}

let COL_NAVY = RGBA("#13204d")
let COL_DEEP = RGBA("#0b1533")
let COL_CREAM = RGBA("#ffeecb")
let COL_SUN = RGBA("#ffb81f")
let COL_CORAL = RGBA("#ff5f3f")
let COL_MINT = RGBA("#79d3bd")
let COL_BLUE = RGBA("#33488f")
let COL_PINK = RGBA("#ff9fb0")
let COL_RED = RGBA("#c92c12")
let COL_PAPER = RGBA("#fbf8f0")
let COL_GOLD = RGBA("#d9940f")
let COL_WOOD = RGBA("#5b3519")
let COL_GATE = RGBA("#cfd6e8")

func inkFor(_ bg: RGBA) -> RGBA {
    bg.luminance > 0.5 ? COL_NAVY : COL_CREAM
}

// MARK: - Deterministic Math (matching track.js)

let W: Double = 1280
let H: Double = 720
let FPS: Int = 30
let TOTAL_FRAMES: Int = 300 * FPS // 9000 = 5:00.000
let SPLIT_FRAME: Int = 113 * FPS  // 3390 = 1:53.000

let U: Double = 96
let LAP: Double = 400
let ROUND: Double = LAP * U
let CAM: Double = -313
let TOP: Double = 420
let LOW: Double = 704
let LANE: Double = 36
let FLOOR: Double = 720
let Z: Double = 2
let TAU: Double = Double.pi * 2.0

func ease(_ x: Double) -> Double {
    x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
}

func bump(_ x: Double) -> Double {
    x <= -1 || x >= 1 ? 0 : (1 - x * x) * (1 - x * x)
}

func clamp(_ x: Double, _ a: Double, _ b: Double) -> Double {
    max(a, min(b, x))
}

func smax(_ a: Double, _ b: Double, _ k: Double) -> Double {
    let h = max(k - abs(a - b), 0) / k
    return max(a, b) + h * h * k / 4
}

func smin(_ a: Double, _ b: Double, _ k: Double) -> Double {
    -smax(-a, -b, k)
}

func laneY(_ i: Int) -> Double {
    LOW - Double(i) * LANE
}

func X(_ s: Double) -> Double {
    s * U
}

// sfc32 for deterministic scenery (palms, stars, trees)
final class SFC32 {
    var a: UInt32, b: UInt32, c: UInt32, d: UInt32
    init(_ a: UInt32, _ b: UInt32, _ c: UInt32, _ d: UInt32) {
        self.a = a; self.b = b; self.c = c; self.d = d
        for _ in 0..<16 { _ = next() }
    }
    func next() -> Double {
        let t = a &+ b &+ d
        d = d &+ 1
        a = b ^ (b >> 9)
        b = c &+ (c << 3)
        c = (c << 21) | (c >> 11)
        c = c &+ t
        return Double(t) / 4294967296.0
    }
}

// MARK: - Crisp Bold 7x9 Block Digits (1..8) for Phone Legibility

let DIGITS_7x9: [Int: [String]] = [
    1: [
        "..111..",
        ".1111..",
        "11.11..",
        "...11..",
        "...11..",
        "...11..",
        "...11..",
        "1111111",
        "1111111",
    ],
    2: [
        ".11111.",
        "1111111",
        "11...11",
        "....111",
        "..1111.",
        ".111...",
        "11.....",
        "1111111",
        "1111111",
    ],
    3: [
        ".11111.",
        "1111111",
        "11...11",
        "...111.",
        "...1111",
        ".....11",
        "11...11",
        "1111111",
        ".11111.",
    ],
    4: [
        "....111",
        "...1111",
        "..11.11",
        ".11..11",
        "11...11",
        "1111111",
        "1111111",
        ".....11",
        ".....11",
    ],
    5: [
        "1111111",
        "1111111",
        "11.....",
        "111111.",
        "1111111",
        ".....11",
        "11...11",
        "1111111",
        ".11111.",
    ],
    6: [
        ".11111.",
        "1111111",
        "11.....",
        "111111.",
        "1111111",
        "11...11",
        "11...11",
        "1111111",
        ".11111.",
    ],
    7: [
        "1111111",
        "1111111",
        ".....11",
        "....11.",
        "...11..",
        "..11...",
        "..11...",
        "..11...",
        "..11...",
    ],
    8: [
        ".11111.",
        "1111111",
        "11...11",
        ".11111.",
        "1111111",
        "11...11",
        "11...11",
        "1111111",
        ".11111.",
    ],
]

// MARK: - CoreGraphics Drawing Helpers

@inline(__always)
func setFill(_ c: CGContext, _ col: RGBA) {
    c.setFillColor(red: col.r, green: col.g, blue: col.b, alpha: col.a)
}

@inline(__always)
func fillRect(_ c: CGContext, _ x: Double, _ y: Double, _ w: Double, _ h: Double, _ col: RGBA) {
    setFill(c, col)
    c.fill(CGRect(x: x, y: y, width: w, height: h))
}

@inline(__always)
func fillDisc(_ c: CGContext, _ x: Double, _ y: Double, _ r: Double, _ col: RGBA) {
    setFill(c, col)
    c.fillEllipse(in: CGRect(x: x - r, y: y - r, width: r * 2, height: r * 2))
}

@inline(__always)
func fillOval(_ c: CGContext, _ x: Double, _ y: Double, _ rx: Double, _ ry: Double, _ col: RGBA) {
    setFill(c, col)
    c.fillEllipse(in: CGRect(x: x - rx, y: y - ry, width: rx * 2, height: ry * 2))
}

func fillPoly(_ c: CGContext, _ col: RGBA, _ pts: [(Double, Double)]) {
    guard let first = pts.first else { return }
    setFill(c, col)
    c.beginPath()
    c.move(to: CGPoint(x: first.0, y: first.1))
    for p in pts.dropFirst() {
        c.addLine(to: CGPoint(x: p.0, y: p.1))
    }
    c.closePath()
    c.fillPath()
}

func drawDigit(_ c: CGContext, _ digit: Int, cx: Double, cy: Double, height: Double, col: RGBA) {
    guard let grid = DIGITS_7x9[digit] else { return }
    let cell = max(1.0, floor(height / 9.0))
    let w = cell * 7.0
    let h = cell * 9.0
    let x0 = (cx - w / 2.0).rounded()
    let y0 = (cy - h / 2.0).rounded()
    setFill(c, col)
    for (row, line) in grid.enumerated() {
        for (colIdx, ch) in line.enumerated() {
            if ch == "1" {
                let rx = x0 + Double(colIdx) * cell
                let ry = y0 + Double(row) * cell
                c.fill(CGRect(x: rx, y: ry, width: cell, height: cell))
            }
        }
    }
}

func drawStallBadge(_ c: CGContext, _ stall: Int, x: Double, y: Double, size: Double, bg: RGBA, border: RGBA, digitCol: RGBA) {
    let b = max(2.0, (size * 0.08).rounded())
    fillRect(c, x, y, size, size, border)
    fillRect(c, x + b, y + b, size - b * 2, size - b * 2, bg)
    drawDigit(c, stall, cx: x + size / 2.0, cy: y + size / 2.0, height: size * 0.66, col: digitCol)
}

// MARK: - Renderer

final class RaceRenderer {
    let data: RaceData
    let colorSpace: CGColorSpace
    let nounTiles: [CGImage?]
    var horseCache: [Int: (img: CGImage, backX: Int, backY: Int)] = [:]
    let palms: [(Double, Double, Double)]
    let around: [(Double, Double, Double, Double)]
    let span: Double
    let pxPerDeg: Double = 5120.0 / 360.0

    init(data: RaceData, nounsPath: String) throws {
        self.data = data
        self.colorSpace = CGColorSpace(name: CGColorSpace.sRGB) ?? CGColorSpaceCreateDeviceRGB()

        // Load nouns.png and slice into 32x32 tiles (16 columns x N rows)
        guard let provider = CGDataProvider(filename: nounsPath),
              let sheet = CGImage(pngDataProviderSource: provider, decode: nil, shouldInterpolate: false, intent: .defaultIntent) else {
            throw NSError(domain: "RaceRenderer", code: 1, userInfo: [NSLocalizedDescriptionKey: "Failed to load \(nounsPath)"])
        }
        let cols = sheet.width / 32
        let rows = sheet.height / 32
        var tiles: [CGImage?] = []
        for r in 0..<rows {
            for col in 0..<cols {
                let rect = CGRect(x: col * 32, y: r * 32, width: 32, height: 32)
                tiles.append(sheet.cropping(to: rect))
            }
        }
        self.nounTiles = tiles

        // Precompute deterministic scenery (exact same SFC32 stream as track.js)
        let dice = SFC32(12, 24, 20, 26)
        // consume stars stream (170 * 4) so palms & around match track.js
        for _ in 0..<(170 * 4) { _ = dice.next() }
        self.span = 5120.0 + ROUND * 0.12
        var pList: [(Double, Double, Double)] = []
        var px: Double = 20
        while px < span - 60 {
            let h = 84 + dice.next() * 74
            let lean = (dice.next() - 0.5) * 34
            _ = dice.next()
            pList.append((px, h, lean))
            let d = dice.next()
            px += 46 + d * d * 330
        }
        self.palms = pList

        var aList: [(Double, Double, Double, Double)] = []
        for _ in 0..<150 {
            let ax = 24 + dice.next() * 1232
            let ay = 150 + dice.next() * 540
            let ah = 36 + dice.next() * 28
            let al = (dice.next() - 0.5) * 12
            // keep trees outside the lower oval (centered at 640, 528), the mini stand, and the navy box
            let dx = max(0.0, abs(ax - 640.0) / 5.6 - 50.0)
            let dy = min(abs(ay - 528.0), abs(ay - ah - 528.0)) / 2.9
            let inMiniStand = (ax > 90 && ax < 550 && ay > 220 && ay < 370)
            if hypot(dx, dy) > 50.0 && !inMiniStand && !(ax > 590 && ay < 360) {
                aList.append((ax, ay, ah, al))
            }
        }
        aList.sort { $0.1 < $1.1 }
        self.around = aList

        prebakeHorses()
    }

    private func prebakeHorses() {
        let kinds = ["run", "walk", "stand"]
        for stallIdx in 0..<8 {
            let h = data.horses[stallIdx]
            let body = RGBA(h.body)
            let dark = RGBA(h.dark)
            let legS = body.mix(dark, 0.5)
            let muzzle = body.mix(dark, 0.35)
            let hoof = RGBA("#241c1a")
            let eye = RGBA("#14141a")

            for (kindIdx, kind) in kinds.enumerated() {
                guard let frames = data.maps[kind] else { continue }
                for (fIdx, spr) in frames.enumerated() {
                    let w = 58, hh = 36
                    guard let ctx = CGContext(
                        data: nil, width: w, height: hh,
                        bitsPerComponent: 8, bytesPerRow: w * 4,
                        space: colorSpace,
                        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
                    ) else { continue }
                    // flip to top-down
                    ctx.translateBy(x: 0, y: CGFloat(hh))
                    ctx.scaleBy(x: 1, y: -1)
                    ctx.clear(CGRect(x: 0, y: 0, width: w, height: hh))

                    for (y, row) in spr.rows.enumerated() {
                        for (x, ch) in row.enumerated() {
                            if ch == "." { continue }
                            let col: RGBA
                            switch ch {
                            case "b": col = body
                            case "d": col = dark
                            case "s": col = legS
                            case "m": col = muzzle
                            case "h": col = hoof
                            case "e": col = eye
                            default: continue
                            }
                            setFill(ctx, col)
                            ctx.fill(CGRect(x: x + 1, y: y + 1, width: 1, height: 1))
                        }
                    }
                    if let img = ctx.makeImage() {
                        let key = stallIdx * 1000 + kindIdx * 100 + fIdx
                        horseCache[key] = (img, spr.back[0], spr.back[1])
                    }
                }
            }
        }
    }

    func drawNoun(_ c: CGContext, index: Int, x: Double, y: Double, z: Double) {
        guard index >= 0 && index < nounTiles.count, let tile = nounTiles[index] else { return }
        let sz = 32.0 * z
        c.saveGState()
        c.interpolationQuality = .none
        // Because main context is flipped (y down), flip locally for CGImage draw
        c.translateBy(x: x, y: y + sz)
        c.scaleBy(x: 1, y: -1)
        c.draw(tile, in: CGRect(x: 0, y: 0, width: sz, height: sz))
        c.restoreGState()
    }

    func drawHorse(_ c: CGContext, stallIdx: Int, kind: String, gait: Double, x: Double, y: Double, z: Double, hop: Double = 0, showNumber: Bool = true) {
        let kindIdx = kind == "run" ? 0 : kind == "walk" ? 1 : 2
        let count = data.maps[kind]?.count ?? 1
        let frac = ((gait.truncatingRemainder(dividingBy: 1.0)) + 1.0).truncatingRemainder(dividingBy: 1.0)
        let f = Int(floor(frac * Double(count))) % count
        let key = stallIdx * 1000 + kindIdx * 100 + f
        guard let cached = horseCache[key] else { return }

        let nose: Double = kind == "run" ? 55 : 52
        let L = ((x - nose * z) / z).rounded() * z
        let T = y - 34.0 * z

        c.saveGState()
        c.interpolationQuality = .none
        c.translateBy(x: L - z, y: T - z + 36.0 * z)
        c.scaleBy(x: 1, y: -1)
        c.draw(cached.img, in: CGRect(x: 0, y: 0, width: 58.0 * z, height: 36.0 * z))
        c.restoreGState()

        // Whole Noun rider standing on the horse's back
        let riderIdx = data.horses[stallIdx].rider
        let rx = L + Double(cached.backX - 16) * z
        let ry = T + Double(cached.backY - 32) * z - hop
        drawNoun(c, index: riderIdx, x: rx, y: ry, z: z)

        // Large, phone-legible saddlecloth stall number directly below the Noun rider
        if showNumber {
            let badgeSize = max(30.0, 15.0 * z)
            let bx = (L + Double(cached.backX) * z - badgeSize * 0.5).rounded()
            let by = (T + Double(cached.backY) * z + 1.0).rounded()
            drawStallBadge(c, stallIdx + 1, x: bx, y: by, size: badgeSize, bg: COL_PAPER, border: COL_NAVY, digitCol: COL_NAVY)
        }
    }

    func drawShade(_ c: CGContext, x: Double, y: Double, z: Double = Z) {
        fillOval(c, x - 27.0 * z, y - 1.0, 23.0 * z, 2.6 * z, RGBA(r: 8/255, g: 20/255, b: 30/255, a: 0.24))
    }

    func lightAt(_ t: Double) -> LightInfo {
        let idx = max(0, min(data.lights.count - 1, Int(t / 5.0)))
        return data.lights[idx]
    }

    func pos(_ film: FilmInfo, _ stallIdx: Int, _ u: Double) -> Double {
        if u <= 0 { return 0 }
        let row = film.P[stallIdx]
        let step = 0.1
        let k = min(row.count - 2, Int(floor(u / step)))
        let f = min(1.0, u / step - Double(k))
        return row[k] + (row[k + 1] - row[k]) * f
    }

    func away(_ az: Double, _ turn: Double) -> Double {
        let diff = (((az - turn + 540.0).truncatingRemainder(dividingBy: 360.0) + 360.0).truncatingRemainder(dividingBy: 360.0)) - 180.0
        return 640.0 + diff * pxPerDeg
    }

    func drawPalm(_ c: CGContext, _ x: Double, _ y: Double, _ h: Double, _ lean: Double, _ col: RGBA) {
        let tx = x + lean
        let ty = y - h
        let k = h / 120.0
        c.setStrokeColor(red: col.r, green: col.g, blue: col.b, alpha: col.a)
        c.setLineWidth(CGFloat(5.0 * k + 1.0))
        c.setLineCap(.round)
        c.beginPath()
        c.move(to: CGPoint(x: x, y: y))
        c.addQuadCurve(to: CGPoint(x: tx, y: ty), control: CGPoint(x: x + lean * 0.1, y: y - h * 0.5))
        c.strokePath()

        setFill(c, col)
        let fronds: [(Double, Double)] = [(-172, 40), (-146, 42), (-112, 34), (-68, 34), (-34, 42), (-8, 40), (168, 34), (14, 34)]
        for (a, r) in fronds {
            let q = a / 360.0 * TAU
            let dx = cos(q) * r * k
            let dy = sin(q) * r * k * 0.72
            c.beginPath()
            c.move(to: CGPoint(x: tx, y: ty))
            c.addQuadCurve(to: CGPoint(x: tx + dx, y: ty + dy + 15 * k), control: CGPoint(x: tx + dx * 0.6, y: ty + dy * 1.1 - 7 * k))
            c.addQuadCurve(to: CGPoint(x: tx, y: ty), control: CGPoint(x: tx + dx * 0.5, y: ty + dy * 0.5 + 5 * k))
            c.fillPath()
        }
    }

    func drawOutside(_ c: CGContext, L: LightInfo, t: Double, turn: Double, gone: Double?, base: Double = 376) {
        let bandH = base / 8.0
        for i in 0..<8 {
            fillRect(c, 0, floor(Double(i) * bandH), W, ceil(bandH) + 1, RGBA(L.sky[i]))
        }
        if let sun = L.sun {
            let sx = away(sun.az, turn)
            let sy = base - 8 - sun.alt * base * 0.68
            let f = CGFloat(clamp((sun.alt - 0.05) / 0.4, 0, 1))
            fillDisc(c, sx, sy, 38, RGBA("#ffe08a").mix(RGBA("#fff7da"), f))
        }
        let cloudCol = RGBA(L.cloud, alpha: 0.9)
        let ms = data.epoch + t * 1000.0
        for i in 0..<9 {
            let cx = away((Double(i) * 41.0 + ms / 24000.0 * (1.0 + Double(i % 3) * 0.3)).truncatingRemainder(dividingBy: 360.0), turn)
            let cy = (40.0 + Double((i * 53) % 96)) * base / 264.0
            let q = 0.7 + Double(i % 4) * 0.22
            if cx > -170 && cx < W + 170 {
                fillOval(c, cx, cy, 74 * q, 11 * q, cloudCol)
                fillOval(c, cx - 16 * q, cy - 10 * q, 34 * q, 13 * q, cloudCol)
                fillOval(c, cx + 22 * q, cy - 6 * q, 26 * q, 10 * q, cloudCol)
            }
        }
        // Ocean + cargo ship
        let seaCol = RGBA(L.sea)
        let sky7 = RGBA(L.sky[7])
        let nearCol = RGBA(L.near)
        let ocx = away(90, turn)
        if ocx > -840 && ocx < W + 840 {
            fillRect(c, ocx - 810, base - 30, 1620, 34, seaCol)
            fillRect(c, ocx - 810, base - 30, 1620, 3, seaCol.mix(sky7, 0.5))
            let glint = seaCol.mix(sky7, 0.55)
            for i in 0..<26 {
                let gx = (ocx - 640 + Double((i * 173) % 1280) + 5 * sin(t * 0.7 + Double(i))).rounded()
                fillRect(c, gx, base - 24 + Double((i * 7) % 18), Double(16 + (i * 11) % 30), 2, glint)
            }
            let b = ocx + 150
            let d = nearCol.mix(seaCol, 0.2)
            fillPoly(c, d, [(b - 70, base - 30), (b - 64, base - 41), (b + 58, base - 41), (b + 66, base - 30)])
            fillRect(c, b + 32, base - 62, 16, 22, d.mix(sky7, 0.5))
            fillRect(c, b - 48, base - 48, 70, 7, d.mix(COL_RED, 0.5))
        }
        // Hills
        let layers: [(Double, Double, Double, Double, RGBA)] = [
            (1.0, 30, 15, 8, RGBA(L.hill)),
            (0.62, 22, 12, 7, nearCol)
        ]
        for (f, a1, a2, a3, col) in layers {
            setFill(c, col)
            c.beginPath()
            c.move(to: CGPoint(x: 0, y: base + 2))
            var x: Double = 0
            while x <= W {
                let a = (turn + (x - 640) / pxPerDeg) / 360.0 * TAU
                let off = abs(atan2(sin(a - TAU / 4.0), cos(a - TAU / 4.0)))
                let e = ease((off - 0.66) / 0.5)
                let point = 27.0 * bump((off - 0.99) / 0.36) * (f == 1.0 ? 1.0 : 0.55)
                let hVal = point + e * max(2.0, a1 + a2 * sin(3 * a + f * 5) + a3 * sin(8 * a + 1 + f) + 4 * sin(17 * a + f * 9))
                c.addLine(to: CGPoint(x: x, y: base + 2 - hVal * base / 264.0))
                x += 16
            }
            c.addLine(to: CGPoint(x: W, y: base + 2))
            c.closePath()
            c.fillPath()
        }
        if let g = gone {
            let o = turn * pxPerDeg + g * 0.12
            let pCol = RGBA(L.palm)
            for (px, ph, lean) in palms {
                var sx = ((px - o).truncatingRemainder(dividingBy: span) + span).truncatingRemainder(dividingBy: span)
                if sx > span - 80 { sx -= span }
                if sx < W + 80 {
                    drawPalm(c, sx, base + 6, ph, lean, pCol)
                }
            }
        }
    }

    func turnAt(_ px: Double) -> Double {
        let s = px / U
        return 180.0 * clamp((s - 25) / 100, 0, 1) + 180.0 * clamp((s - 225) / 100, 0, 1)
    }

    func drawLamp(_ c: CGContext, L: LightInfo, x: Double, y0: Double, h: Double, big: Double = 1.0) {
        let col = RGBA("#7f8bab").mix(RGBA("#4a5680"), CGFloat(L.lamp))
        fillRect(c, x - 4 * big, y0 - h, 8 * big, h, col)
        fillRect(c, x - 44 * big, y0 - h - 16 * big, 88 * big, 34 * big, col)
        let bulb = L.lamp > 0.5 ? RGBA("#fff6d8") : RGBA("#c3cbe0")
        for i in 0..<8 {
            fillDisc(c, x + (-31.5 + Double(i % 4) * 21.0) * big, y0 - h + (-7.0 + Double(i / 4) * 16.0) * big, 6.5 * big, bulb)
        }
    }

    // Grandstand without ANY words, skipping any spectator Noun that would touch the (640,0,640,336) box
    let standSeats = 17
    let standGap: Double = 62
    var standWide: Double { Double(standSeats) * standGap + 34 }

    func drawStand(_ c: CGContext, L: LightInfo, t: Double, u: Double, fuss: Double, x0: Double, yShift: Double = 114, maxBottomY: Double = 720) {
        let wide = standWide
        if x0 > W + 80 || x0 < -wide - 80 { return }

        // Flags
        for (fx, col) in [(40.0, COL_SUN), (250.0, COL_MINT), (wide - 250.0, COL_PINK), (wide - 40.0, COL_SUN)] {
            fillRect(c, x0 + fx - 2, yShift + 26, 4, 46, RGBA("#d9e4f7"))
            let wv = 5 * sin(t * 3 + fx)
            fillPoly(c, col, [(x0 + fx + 2, yShift + 27), (x0 + fx + 40, yShift + 35 + wv), (x0 + fx + 2, yShift + 45)])
        }

        // Back wall & tier rails
        fillRect(c, x0, yShift + 100, wide, 142, RGBA("#1b2860"))
        fillRect(c, x0, yShift + 174, wide, 5, RGBA("#4a62b4"))
        fillRect(c, x0, yShift + 179, wide, 5, COL_BLUE)

        // Whole Noun spectators — strictly never cropped by the navy box (640..1280, 0..336), bottom frame, or screen edges
        for i in 0..<(standSeats * 2) {
            let row = i < standSeats ? 0 : 1
            let k = i % standSeats
            let q = (i * 7) % 36
            let up = max(0.0, sin(t * (2.2 + Double(q % 5) * 0.35 + fuss * 7.0) + Double(q) * 1.7)) * (2.0 + fuss * 9.0)
            let nx = (x0 + 17.0 + Double(k) * standGap - 1.0 + Double((q % 3) - 1) * 2.0).rounded()
            let ny = yShift + (row == 1 ? 176.0 : 111.0) - (up / 2.0).rounded() * 2.0
            let touchesBox = (nx + 64.0 > Double(data.box.x)) && (ny < Double(data.box.y + data.box.h))
            if !touchesBox && nx >= 0 && nx + 64.0 <= W && ny >= 0 && ny + 64.0 <= maxBottomY {
                drawNoun(c, index: 12 + q, x: nx, y: ny, z: 2.0)
            }
            if i == standSeats - 1 {
                fillRect(c, x0, yShift + 175, wide, 4, RGBA("#4a62b4"))
            }
        }

        // Striped awning
        let n = 32
        let aw = wide / Double(n)
        for i in 0..<n {
            let col = i % 2 == 1 ? COL_CREAM : COL_CORAL
            fillRect(c, x0 + Double(i) * aw, yShift + 70, aw + 0.6, 25, col)
            fillDisc(c, x0 + (Double(i) + 0.5) * aw, yShift + 94, aw / 2.0, col)
        }
        fillRect(c, x0 - 10, yShift + 64, wide + 20, 9, COL_RED)

        // Front apron + wordless race-light bar
        fillRect(c, x0 - 10, yShift + 240, wide + 20, 66, COL_BLUE)
        fillRect(c, x0 - 10, yShift + 238, wide + 20, 7, COL_CREAM)
        // Decorative lamp strip (no words, no hex!)
        let barX = x0 + 246
        fillRect(c, barX, yShift + 252, 836, 40, COL_DEEP)
        for j in 0..<24 {
            let lx = barX + 26 + Double(j) * 34.0
            let ly = yShift + 272
            let lit = u >= 0 || ((Int(t * 4) + j) % 4 == 0)
            let col: RGBA = u >= 0 ? COL_MINT : (lit ? COL_SUN : COL_NAVY)
            fillDisc(c, lx, ly, 6, col)
        }
    }

    func drawGrass(_ c: CGContext, L: LightInfo, cam: Double) {
        let lawn = RGBA(L.lawn)
        let palm = RGBA(L.palm)
        let turf0 = RGBA(L.turf[0])
        let turf1 = RGBA(L.turf[1])
        fillRect(c, 0, 374, W, 48, lawn)
        let o = cam * 0.8
        let hedge = lawn.mix(palm, 0.42)
        setFill(c, hedge)
        var k = Int(floor((o - 60) / 74.0))
        while Double(k) * 74.0 - o < W + 60 {
            let hx = Double(k) * 74.0 - o
            let r = 46.0 - Double((k * k % 5 + 5) % 5) * 2.0
            c.fillEllipse(in: CGRect(x: hx - r, y: 400 - r, width: r * 2, height: r * 2))
            k += 1
        }
        fillRect(c, 0, 398, W, 24, hedge)
        fillRect(c, 0, TOP, W, FLOOR - TOP, turf0)
        var mk = Int(floor(cam / 192.0))
        while Double(mk) * 192.0 - cam < W {
            if (mk & 1) != 0 {
                fillRect(c, Double(mk) * 192.0 - cam, TOP, 192, FLOOR - TOP, turf1)
            }
            mk += 1
        }
        let tuft = turf1.mix(palm, 0.35)
        var tk = Int(floor(cam / 37.0)) - 1
        while Double(tk) * 37.0 - cam < W {
            let q = ((tk * 7919) % 280 + 280) % 280
            let tx = (Double(tk) * 37.0 - cam).rounded()
            fillRect(c, tx, TOP + 12 + Double(q), 3, 7, tuft)
            fillRect(c, tx + 4, TOP + 15 + Double(q), 3, 4, tuft)
            tk += 1
        }
    }

    func drawRail(_ c: CGContext, L: LightInfo, cam: Double, y: Double, h: Double, gap: Double, f: Double) {
        let railCol = RGBA(L.rail)
        let postCol = railCol.mix(RGBA("#7a8ab0"), 0.25)
        let o = cam * f
        var k = Int(floor(o / gap))
        while Double(k) * gap - o < W {
            fillRect(c, (Double(k) * gap - o).rounded(), y, 6, h, postCol)
            k += 1
        }
        fillRect(c, 0, y, W, 6, railCol)
    }

    // MARK: - Scenes

    // Scene 1: Paddock / lineup (0:00..1:10) — zero words, 8 horses in 2x4 lower paddock, sky/stand top-left
    func drawPaddock(_ c: CGContext, L: LightInfo, t: Double) {
        drawOutside(c, L: L, t: t, turn: 78, gone: 7000, base: 344)
        fillRect(c, 0, 336, W, H - 336, RGBA(L.turf[0]))
        for k in 0..<7 where k % 2 == 1 {
            fillRect(c, Double(k) * 192, 336, 192, H - 336, RGBA(L.turf[1]))
        }
        // Scenic grandstand visible in top-left clear area (shifted so all whole Nouns stay above y=340)
        drawStand(c, L: L, t: t, u: -100, fuss: 0.15, x0: -200, yShift: 92, maxBottomY: 340)

        // Wooden frame holding the 8 paddock stalls across the lower half (y = 342..714)
        fillRect(c, 16, 342, 1248, 372, COL_WOOD)
        fillRect(c, 22, 348, 1236, 360, COL_NAVY)

        // Highlight each stall in turn during 5.6 + i * 6.9 (matching calls.js cadence, identical across all 8 films)
        var active = -1
        if t >= 5.6 && t < 5.6 + 8.0 * 6.9 {
            active = Int((t - 5.6) / 6.9)
        }

        let plotW = 296.0
        let plotH = 168.0
        let gapX = 12.0
        let gapY = 12.0
        let turfA = RGBA(L.turf[0]).mix(RGBA("#5cad64"), 0.55)
        let turfB = RGBA(L.turf[1]).mix(RGBA("#52a25b"), 0.55)

        for i in 0..<8 {
            let col = i % 4
            let row = i / 4
            let px = 30.0 + Double(col) * (plotW + gapX)
            let py = 356.0 + Double(row) * (plotH + gapY)
            let on = i == active

            if on {
                fillRect(c, px - 4, py - 4, plotW + 8, plotH + 8, COL_SUN)
            }
            fillRect(c, px, py, plotW, plotH, turfA)
            var sx = 0.0
            while sx < plotW {
                fillRect(c, px + sx, py, min(46.0, plotW - sx), plotH, turfB)
                sx += 92.0
            }
            // Horse + whole Noun rider standing/walking nicely inside plot
            let hz = 2.2
            let hx = px + 242.0
            let hy = py + 152.0
            drawShade(c, x: hx, y: hy, z: hz)
            drawHorse(c, stallIdx: i, kind: on ? "walk" : "stand", gait: on ? t * 0.85 : 0, x: hx, y: hy, z: hz, hop: 0, showNumber: true)

            // Big stall number badge in top-left of paddock plot (colored with horse coat)
            let hCol = RGBA(data.horses[i].body)
            let hDark = RGBA(data.horses[i].dark)
            drawStallBadge(c, i + 1, x: px + 8, y: py + 8, size: 46, bg: on ? COL_SUN : hCol, border: on ? COL_NAVY : hDark, digitCol: on ? COL_NAVY : inkFor(hCol))
        }
    }

    // Scene 2: Ground (parade 1:10..1:40, gate 1:40..1:55, race 1:55..far & back..photo)
    func drawGround(_ c: CGContext, L: LightInfo, film: FilmInfo, t: Double, parade: Bool) {
        let u = t - data.at.off
        var S = [Double](repeating: 0, count: 8)
        if u > 0 {
            for i in 0..<8 { S[i] = pos(film, i, u) }
        }
        let lead = S.max() ?? 0
        let tail = S.min() ?? 0
        let room = clamp(640.0 - (film.last - film.first) * 5.6 * U / 2.0 - 130.0, 0, 230)
        let mid = X((lead + tail) / 2.0) - 655.0 + room * ease((u - film.first + 7.0) / 5.0)
        let cam = (parade || u <= 0) ? CAM : smin(smax(CAM, mid, 320), CAM + ROUND, 340)
        let turn = turnAt(cam - CAM)
        let fuss = clamp(parade ? 0.35 : (u > -1 && u < 5) ? 0.8 : (lead > 325 ? 0.3 + 0.7 * ease((lead - 325) / 70) : 0.12), 0, 1)

        drawOutside(c, L: L, t: t, turn: turn, gone: cam, base: 376)
        drawGrass(c, L: L, cam: cam)

        for k in [0.0, 1.0] {
            let x0 = (W - standWide) / 2.0 - (cam - CAM - k * ROUND) * 0.8
            for lx in [x0 - 46, x0 + standWide + 46] where lx > -120 && lx < W + 120 {
                drawLamp(c, L: L, x: lx, y0: 414, h: 214)
            }
            drawStand(c, L: L, t: t, u: u, fuss: fuss, x0: x0)
        }
        for k in 0..<27 {
            let lx = X(17.0 + 14.0 * Double(k)) - cam
            if lx > -120 && lx < W + 120 {
                drawLamp(c, L: L, x: lx, y0: 414, h: 196)
            }
        }
        drawRail(c, L: L, cam: cam, y: TOP - 12, h: 24, gap: 96, f: 1.0)

        // Furlong poles (wordless/digitless red-and-white markers so only stall numbers 1-8 appear)
        let furlong = LAP / 6.0
        for k in 1...5 {
            let px = X(data.dist - Double(k) * furlong) - cam
            if px > -60 && px < W + 60 {
                for q in 0..<6 {
                    fillRect(c, px - 5, 330 + Double(q) * 14, 10, 14, q % 2 == 1 ? COL_RED : COL_PAPER)
                }
                fillDisc(c, px, 316, 18, COL_RED)
                fillDisc(c, px, 316, 11, COL_PAPER)
                fillDisc(c, px, 316, 5, COL_RED)
            }
        }

        // Start post (5) and finish post (DIST = 405) + checkered finish line across full turf
        for atPos in [5.0, data.dist] {
            let px = X(atPos) - cam
            if px < -60 || px > W + 60 { continue }
            for q in 0..<14 {
                fillRect(c, px - 4, 210 + Double(q) * 15, 8, 15, q % 2 == 1 ? COL_PAPER : COL_RED)
            }
            fillDisc(c, px, 198, 22, COL_RED)
            fillDisc(c, px, 198, 13, COL_PAPER)
            fillDisc(c, px, 198, 6, COL_RED)
            fillRect(c, px - 6, TOP, 12, FLOOR - TOP, COL_PAPER)
            for q in 0..<15 {
                fillRect(c, px - 6 + Double(q % 2) * 6, TOP + Double(q) * 20, 6, 20, COL_NAVY)
            }
        }

        // Starting gate & runners
        let gate = X(0) - cam + (t < data.at.gate + 3 ? -420.0 * (1.0 - ease((t - data.at.gate - 0.5) / 2.2)) : 0.0)
        let shut = 1.0 - ease(u / 0.22)

        if parade {
            // Two rows of large horses walking past cleanly below y = 336
            for odd in 0...1 {
                for i in 0..<8 where i % 2 == odd {
                    let px = CAM + 640.0 - 390.0 * Double(i >> 1) - Double(i % 2) * 34.0 + 52.0 * (t - data.at.parade)
                    let py = i % 2 == 1 ? 682.0 : 548.0
                    let sx = px - cam
                    if sx > -260 && sx < W + 420 {
                        drawShade(c, x: sx, y: py, z: 2.8)
                        drawHorse(c, stallIdx: i, kind: "walk", gait: px / 78.0 + Double(i) * 0.37, x: sx, y: py, z: 2.8, hop: 0, showNumber: true)
                    }
                }
            }
        } else {
            for i in stride(from: 7, through: 0, by: -1) {
                let y = laneY(i)
                if gate > -240 && u < 12 {
                    fillRect(c, gate - 158, y + 6, 164, 5, COL_PAPER)
                    fillRect(c, gate - 158, y - 26, 6, 36, COL_GATE)
                    drawStallBadge(c, i + 1, x: gate - 200, y: y - 28, size: 34, bg: COL_NAVY, border: COL_PAPER, digitCol: COL_CREAM)
                    fillRect(c, gate + 1, y - 28, 6, 39, COL_GATE)
                    if shut > 0.02 { fillRect(c, gate + 7, y - 27, 7, 34 * shut, COL_CORAL) }
                    if shut < 1.0 { fillRect(c, gate + 7, y + 4, 34 * (1.0 - shut), 5, COL_CORAL) }
                }

                let hx: Double
                let kind: String
                let gait: Double
                if u <= 0 {
                    let there = 104.0 + Double((i * 5 + 1) % 8) * 0.8
                    let px = -max(0.0, there - t) * 92.0
                    hx = px - 5.0
                    kind = px < 0 ? "walk" : "stand"
                    gait = px / 52.0 + Double(i) * 0.37
                } else {
                    hx = X(S[i]) - 5.0 * (1.0 - ease(u / 1.5))
                    kind = "run"
                    gait = S[i] / 2.55 + Double(i) * 0.29
                }

                let sx = hx - cam
                if sx > -260 && sx < W + 420 {
                    let hop: Double
                    if kind == "run" {
                        let hops = [0.0, 2.0, 4.0, 2.0, 0.0, 2.0, 4.0, 2.0]
                        let gf = (((gait + 0.3).truncatingRemainder(dividingBy: 1.0)) + 1.0).truncatingRemainder(dividingBy: 1.0)
                        hop = hops[Int(floor(gf * 8.0)) % 8]
                    } else if kind == "stand" {
                        hop = Int(floor(t * 2.0 + Double(i) * 1.7)) % 7 == 0 ? 2.0 : 0.0
                    } else {
                        hop = 0
                    }
                    drawShade(c, x: sx, y: y, z: Z)
                    if kind == "run" && u > 0.4 {
                        let dirt1 = RGBA(L.turf[1]).mix(RGBA("#3a2a1c"), 0.5)
                        let dirt2 = RGBA(L.turf[0]).mix(RGBA("#ffffff"), 0.22)
                        for k in 0..<4 {
                            let e = Int(floor(S[i] / 1.27)) - k
                            let from = Double(e) * 1.27
                            let a = (S[i] - from) / 2.9
                            if a < 1.0 && from > 0 {
                                let q = ((e * 37 + i * 11) % 7 + 7) % 7
                                let px = X(from) - cam - 86 - Double(q) * 3
                                fillRect(c, px.rounded(), (y - 5 - (16 + Double(q) * 2.5) * 4 * a * (1 - a)).rounded(), q % 2 == 1 ? 4 : 6, q % 2 == 1 ? 4 : 5, k % 2 == 1 ? dirt1 : dirt2)
                            }
                        }
                    }
                    drawHorse(c, stallIdx: i, kind: kind, gait: gait, x: sx, y: y, z: Z, hop: hop, showNumber: true)
                }
            }
        }
        drawRail(c, L: L, cam: cam, y: 710, h: 10, gap: 118, f: 1.14)
    }

    // Scene 3: Overhead wide oval shot (clear of the top-right 640x336 navy box!)
    func round400(_ s: Double, _ off: Double) -> (Double, Double) {
        let r = 31.8 + off
        let d = (((s + 75.0).truncatingRemainder(dividingBy: 400.0)) + 400.0).truncatingRemainder(dividingBy: 400.0)
        let x: Double
        let y: Double
        if d < 100 { x = d - 50; y = -r }
        else if d < 200 { let a = (d - 100) / 100 * Double.pi; x = 50 + sin(a) * r; y = -cos(a) * r }
        else if d < 300 { x = 250 - d; y = r }
        else { let a = (d - 300) / 100 * Double.pi; x = -50 - sin(a) * r; y = cos(a) * r }
        return (640.0 + x * 5.6, 528.0 + y * 2.9)
    }

    func traceRing(_ c: CGContext, _ off: Double) {
        c.beginPath()
        for k in 0...100 {
            let (x, y) = round400(Double(k) * 4.0, off)
            if k == 0 { c.move(to: CGPoint(x: x, y: y)) } else { c.addLine(to: CGPoint(x: x, y: y)) }
        }
        c.closePath()
    }

    func drawWide(_ c: CGContext, L: LightInfo, film: FilmInfo, t: Double) {
        let u = t - data.at.off
        var S = [Double](repeating: 0, count: 8)
        for i in 0..<8 { S[i] = u > 0 ? pos(film, i, u) : 0 }
        let mean = S.reduce(0, +) / 8.0

        let lawnBase = RGBA(L.lawn)
        let turf0 = RGBA(L.turf[0])
        let turf1 = RGBA(L.turf[1])
        let lawn = lawnBase.mix(turf1, 0.45)

        drawOutside(c, L: L, t: t, turn: 0, gone: nil, base: 140)
        fillRect(c, 0, 138, W, H - 138, lawn)
        let lawnStripe = lawn.mix(lawnBase, 0.35)
        for k in 0..<10 where k % 2 == 1 {
            fillRect(c, 0, 138 + Double(k) * 60, W, 60, lawnStripe)
        }

        // Small stand positioned in the top-left grass above the oval (completely clear of box)
        let spx = 320.0
        let spy = 336.0
        fillRect(c, spx - 190, spy - 66, 380, 62, RGBA("#1b2860"))
        let crowdCols = [COL_CORAL, COL_SUN, COL_MINT, COL_PINK, RGBA("#8fb4ff"), COL_CREAM]
        for i in 0..<78 {
            let bounce = Int(floor(t * 3 + Double(i) * 1.7)) % 5 == 0 ? 3.0 : 0.0
            fillRect(c, spx - 180 + Double(i % 26) * 14.0, spy - 50 + Double(i / 26) * 16.0 - bounce, 8, 10, crowdCols[(i * 7) % 6])
        }
        for i in 0..<19 {
            fillRect(c, spx - 198 + Double(i) * 21.0, spy - 78, 21, 18, i % 2 == 1 ? COL_CREAM : COL_CORAL)
        }
        fillRect(c, spx - 202, spy - 83, 405, 6, COL_RED)
        fillRect(c, spx - 194, spy - 8, 388, 10, COL_BLUE)

        // Oval turf track (y = 392..664, 100% below y = 336!)
        setFill(c, turf0)
        traceRing(c, 15)
        c.fillPath()
        for k in stride(from: 0, to: 40, by: 2) {
            setFill(c, turf1)
            c.beginPath()
            for q in 0...5 {
                let (x, y) = round400(Double(k) * 10 + Double(q) * 2, 15)
                if q == 0 { c.move(to: CGPoint(x: x, y: y)) } else { c.addLine(to: CGPoint(x: x, y: y)) }
            }
            for q in stride(from: 5, through: 0, by: -1) {
                let (x, y) = round400(Double(k) * 10 + Double(q) * 2, -15)
                c.addLine(to: CGPoint(x: x, y: y))
            }
            c.closePath()
            c.fillPath()
        }
        // Infield
        c.saveGState()
        traceRing(c, -15)
        setFill(c, lawn.mix(turf0, 0.3))
        c.fillPath()
        traceRing(c, -15)
        c.clip()
        let inStripe = lawn.mix(turf0, 0.55)
        for k in stride(from: 0, to: 14, by: 2) {
            fillRect(c, 160 + Double(k) * 70, 380, 70, 290, inStripe)
        }
        c.restoreGState()

        // Rails & finish line
        let railCol = RGBA(L.rail)
        c.setLineWidth(5)
        c.setStrokeColor(red: railCol.r, green: railCol.g, blue: railCol.b, alpha: 1)
        traceRing(c, 15); c.strokePath()
        traceRing(c, -15); c.strokePath()
        let (ax, ay) = round400(5, 15)
        let (_, by) = round400(5, -15)
        fillRect(c, ax - 4, min(ay, by), 8, abs(by - ay), COL_PAPER)

        // Surrounding palms
        let pCol = RGBA(L.palm)
        for (px, py, ph, pl) in around {
            fillOval(c, px, py, 12, 4, RGBA(r: 8/255, g: 20/255, b: 30/255, a: 0.2))
            drawPalm(c, px, py, ph, pl, pCol)
        }

        // Big, phone-legible horse tokens around the oval (diameter 42px with 24px bold digits 1..8)
        var dots: [(Int, Double, Double, Double)] = []
        for i in 0..<8 {
            let p = round400(mean + (S[i] - mean) * 4.6, (Double(i) - 3.5) * 3.75)
            let gait = S[i] / 2.55 + Double(i) * 0.29
            dots.append((i, p.0, p.1, gait))
        }
        dots.sort { $0.2 < $1.2 }
        for (_, px, py, _) in dots {
            fillOval(c, px, py + 12, 16, 6, RGBA(r: 8/255, g: 20/255, b: 30/255, a: 0.28))
        }
        for (i, px, py, gait) in dots {
            let hCol = RGBA(data.horses[i].body)
            let by = py - 2 - 2 * abs(sin(gait * Double.pi))
            fillDisc(c, px, by, 21, COL_NAVY)
            fillDisc(c, px, by, 18, hCol)
            drawDigit(c, i + 1, cx: px, cy: by, height: 24, col: inkFor(hCol))
        }
    }

    // Scene 4: Photo finish (also used for the 8 finish PNGs!)
    // Top-left (0..640, 0..336): winning horse + whole Noun + big stall badge
    // Lower half (24..1256, 344..708): full slit-camera photo finish across all 8 lanes against the red finish line
    func drawPhoto(_ c: CGContext, L: LightInfo, film: FilmInfo, t: Double) {
        drawOutside(c, L: L, t: t, turn: 78, gone: 7000, base: 344)
        fillRect(c, 0, 336, W, H - 336, RGBA(L.turf[0]))
        for k in 0..<7 where k % 2 == 1 {
            fillRect(c, Double(k) * 192, 336, 192, H - 336, RGBA(L.turf[1]))
        }

        // Top-left winner spotlight frame (x = 24..616, y = 18..324)
        let wx = 24.0, wy = 18.0, ww = 592.0, wh = 306.0
        fillRect(c, wx, wy, ww, wh, COL_WOOD)
        fillRect(c, wx + 8, wy + 8, ww - 16, wh - 16, COL_NAVY)
        let px = wx + 16, py = wy + 16, pw = ww - 32, ph = wh - 32
        let turfA = RGBA(L.turf[0]).mix(RGBA("#5cad64"), 0.55)
        let turfB = RGBA(L.turf[1]).mix(RGBA("#52a25b"), 0.55)
        fillRect(c, px, py, pw, ph, turfA)
        var sx = 0.0
        while sx < pw {
            fillRect(c, px + sx, py, min(56.0, pw - sx), ph, turfB)
            sx += 112.0
        }
        // Checkered finish ribbon along the bottom of winner box
        for k in 0..<28 {
            fillRect(c, px + Double(k) * 20, py + ph - 14, 10, 7, k % 2 == 0 ? COL_PAPER : COL_NAVY)
            fillRect(c, px + Double(k) * 20 + 10, py + ph - 14, 10, 7, k % 2 == 0 ? COL_NAVY : COL_PAPER)
            fillRect(c, px + Double(k) * 20, py + ph - 7, 10, 7, k % 2 == 0 ? COL_NAVY : COL_PAPER)
            fillRect(c, px + Double(k) * 20 + 10, py + ph - 7, 10, 7, k % 2 == 0 ? COL_PAPER : COL_NAVY)
        }
        let winStall = film.order[0]
        let winBody = RGBA(data.horses[winStall].body)
        // Big gold-rimmed winner stall badge on left of spotlight
        fillRect(c, px + 18, py + 18, 92, 92, COL_SUN)
        drawStallBadge(c, winStall + 1, x: px + 24, y: py + 24, size: 80, bg: winBody, border: COL_NAVY, digitCol: inkFor(winBody))
        // Big winning horse + whole Noun rider (z = 4.0 -> horse 224x136, rider 128x128, top = py + 248 - 136 - 80 = py + 32 -> 100% inside box!)
        let bounce = Int(floor(t * 2.4)) % 2 == 1 ? 6.0 : 0.0
        drawShade(c, x: px + 465, y: py + 244, z: 4.0)
        drawHorse(c, stallIdx: winStall, kind: "walk", gait: t * 0.7, x: px + 460, y: py + 244, z: 4.0, hop: bounce, showNumber: true)

        // Lower half: full-width slit-camera photo finish (x = 24..1256, y = 342..710)
        fillRect(c, 16, 338, 1248, 374, COL_WOOD)
        let fx = 24.0, fy = 344.0, fw = 1232.0, fh = 362.0
        c.saveGState()
        c.clip(to: CGRect(x: fx, y: fy, width: fw, height: fh))
        let stripes: [(Double, Double, RGBA)] = [
            (0, 12, COL_CORAL), (12, 8, COL_CREAM), (20, 30, RGBA("#1b2860")),
            (50, 7, RGBA("#4a62b4")), (57, 22, RGBA("#24336f")), (79, 13, COL_BLUE),
            (92, 6, COL_PAPER), (98, 264, RGBA("#58a561"))
        ]
        for (sy, sh, col) in stripes {
            fillRect(c, fx, fy + sy, fw, sh, col)
        }
        for i in 0..<10 {
            fillRect(c, fx, fy + 114 + Double(i) * 24, fw, Double(4 + (i % 3) * 3), i % 2 == 1 ? RGBA("#4f9a58") : RGBA("#62b06a"))
        }

        let maxGap = max(0.1, film.gaps[7])
        let kScale = min(U, 900.0 / maxGap)
        let nose = 1170.0
        for q in stride(from: 7, through: 0, by: -1) {
            let pRank = film.order.firstIndex(of: q) ?? 0
            let hx = nose - film.gaps[pRank] * kScale
            let hy = fy + 354.0 - Double(q) * 32.0
            drawShade(c, x: hx, y: hy, z: Z)
            drawHorse(c, stallIdx: q, kind: "run", gait: 0.44 + Double(q) * 0.06, x: hx, y: hy, z: Z, hop: 0, showNumber: true)
        }
        // White second-place line and bold red finish line
        fillRect(c, nose - film.gaps[1] * kScale - 1, fy, 2, fh, COL_PAPER)
        fillRect(c, nose - 1.5, fy, 3, fh, COL_RED)
        c.restoreGState()
    }

    // Scene 5: Winner's circle / finish order podium (wordless!)
    func drawResult(_ c: CGContext, L: LightInfo, film: FilmInfo, t: Double) {
        drawOutside(c, L: L, t: t, turn: 78, gone: 7000, base: 344)
        fillRect(c, 0, 336, W, H - 336, RGBA(L.turf[0]))
        for k in 0..<7 where k % 2 == 1 {
            fillRect(c, Double(k) * 192, 336, 192, H - 336, RGBA(L.turf[1]))
        }

        // Top-left winner spotlight (same clean framing as photo)
        let wx = 24.0, wy = 18.0, ww = 592.0, wh = 306.0
        fillRect(c, wx, wy, ww, wh, COL_SUN)
        fillRect(c, wx + 6, wy + 6, ww - 12, wh - 12, COL_WOOD)
        let px = wx + 14, py = wy + 14, pw = ww - 28, ph = wh - 28
        let turfA = RGBA(L.turf[0]).mix(RGBA("#5cad64"), 0.55)
        let turfB = RGBA(L.turf[1]).mix(RGBA("#52a25b"), 0.55)
        fillRect(c, px, py, pw, ph, turfA)
        var sx = 0.0
        while sx < pw {
            fillRect(c, px + sx, py, min(56.0, pw - sx), ph, turfB)
            sx += 112.0
        }
        let winStall = film.order[0]
        let winBody = RGBA(data.horses[winStall].body)
        fillRect(c, px + 18, py + 18, 96, 96, COL_SUN)
        drawStallBadge(c, winStall + 1, x: px + 24, y: py + 24, size: 84, bg: winBody, border: COL_NAVY, digitCol: inkFor(winBody))
        let bounce = Int(floor(t * 2.4)) % 2 == 1 ? 7.0 : 0.0
        drawShade(c, x: px + 468, y: py + 248, z: 4.0)
        drawHorse(c, stallIdx: winStall, kind: "walk", gait: t * 0.75, x: px + 462, y: py + 248, z: 4.0, hop: bounce, showNumber: true)

        // Lower half: all 8 horses arranged in exact finish order (1st..8th) in 2 rows of 4
        fillRect(c, 16, 342, 1248, 372, COL_WOOD)
        fillRect(c, 22, 348, 1236, 360, COL_NAVY)

        let plotW = 296.0, plotH = 168.0, gapX = 12.0, gapY = 12.0
        for rank in 0..<8 {
            let stallIdx = film.order[rank]
            let col = rank % 4
            let row = rank / 4
            let rx = 30.0 + Double(col) * (plotW + gapX)
            let ry = 356.0 + Double(row) * (plotH + gapY)
            if rank == 0 {
                fillRect(c, rx - 4, ry - 4, plotW + 8, plotH + 8, COL_SUN)
            }
            fillRect(c, rx, ry, plotW, plotH, turfA)
            var gx = 0.0
            while gx < plotW {
                fillRect(c, rx + gx, ry, min(46.0, plotW - gx), plotH, turfB)
                gx += 92.0
            }
            let hCol = RGBA(data.horses[stallIdx].body)
            let hDark = RGBA(data.horses[stallIdx].dark)
            drawStallBadge(c, stallIdx + 1, x: rx + 8, y: ry + 8, size: 46, bg: rank == 0 ? COL_SUN : hCol, border: rank == 0 ? COL_NAVY : hDark, digitCol: rank == 0 ? COL_NAVY : inkFor(hCol))

            let hz = 2.2
            let hx = rx + 242.0
            let hy = ry + 152.0
            drawShade(c, x: hx, y: hy, z: hz)
            drawHorse(c, stallIdx: stallIdx, kind: rank == 0 ? "walk" : "stand", gait: rank == 0 ? t * 0.8 : 0, x: hx, y: hy, z: hz, hop: rank == 0 ? bounce * 0.5 : 0, showNumber: true)
        }
    }

    // Scene 6: Victory cooldown stroll (from film.five to 5:00.000) — winner leads a calm walk past the stand
    func drawCooldown(_ c: CGContext, L: LightInfo, film: FilmInfo, t: Double) {
        let elapsed = max(0.0, t - film.five)
        let cam = CAM + elapsed * 38.0
        let turn = turnAt(cam - CAM)
        drawOutside(c, L: L, t: t, turn: turn, gone: cam, base: 376)
        drawGrass(c, L: L, cam: cam)
        for k in [0.0, 1.0] {
            let x0 = (W - standWide) / 2.0 - (cam - CAM - k * ROUND) * 0.8
            for lx in [x0 - 46, x0 + standWide + 46] where lx > -120 && lx < W + 120 {
                drawLamp(c, L: L, x: lx, y0: 414, h: 214)
            }
            drawStand(c, L: L, t: t, u: 120, fuss: 0.25, x0: x0)
        }
        drawRail(c, L: L, cam: cam, y: TOP - 12, h: 24, gap: 96, f: 1.0)

        // All 8 horses strolling calmly in finish order, winner out front
        for rank in stride(from: 7, through: 0, by: -1) {
            let stallIdx = film.order[rank]
            let y = laneY(stallIdx)
            let worldX = 760.0 - Double(rank) * 95.0 + elapsed * 58.0
            let sx = worldX - cam
            if sx > -260 && sx < W + 420 {
                drawShade(c, x: sx, y: y, z: Z)
                drawHorse(c, stallIdx: stallIdx, kind: "walk", gait: worldX / 66.0 + Double(stallIdx) * 0.23, x: sx, y: y, z: Z, hop: 0, showNumber: true)
            }
        }
        drawRail(c, L: L, cam: cam, y: 710, h: 10, gap: 118, f: 1.14)
    }

    // Scene selector & master frame draw
    func sceneFor(_ film: FilmInfo, t: Double) -> (scene: String, from: String?, since: Double) {
        let plan: [(Double, String)] = [
            (-1e9, "paddock"),
            (data.at.parade, "parade"),
            (data.at.gate, "ground"),
            (data.at.off + film.far, "wide"),
            (data.at.off + film.back, "ground"),
            (film.photo, "photo"),
            (film.board, "result"),
            (film.five, "cooldown"),
        ]
        var k = 0
        while k + 1 < plan.count && plan[k + 1].0 <= t { k += 1 }
        let since = t - plan[k].0
        let from = (k > 0 && since < 0.62) ? plan[k - 1].1 : nil
        return (plan[k].1, from, since)
    }

    func drawScene(_ c: CGContext, name: String, L: LightInfo, film: FilmInfo, t: Double) {
        switch name {
        case "paddock": drawPaddock(c, L: L, t: t)
        case "parade": drawGround(c, L: L, film: film, t: t, parade: true)
        case "ground": drawGround(c, L: L, film: film, t: t, parade: false)
        case "wide": drawWide(c, L: L, film: film, t: t)
        case "photo": drawPhoto(c, L: L, film: film, t: t)
        case "result": drawResult(c, L: L, film: film, t: t)
        case "cooldown": drawCooldown(c, L: L, film: film, t: t)
        default: drawGround(c, L: L, film: film, t: t, parade: false)
        }
    }

    func renderFrame(into c: CGContext, film: FilmInfo, frameIndex: Int) {
        let t = Double(frameIndex) / Double(FPS)
        let L = lightAt(t)
        let st = sceneFor(film, t: t)

        c.saveGState()
        c.clip(to: CGRect(x: 0, y: 0, width: W, height: H))

        if let prev = st.from, prev != st.scene {
            drawScene(c, name: prev, L: L, film: film, t: t)
            let cx = 640.0
            let cy = 520.0
            let r = 30.0 + 1250.0 * pow(ease(st.since / 0.62), 1.4)
            fillDisc(c, cx, cy, r + 9, COL_CREAM)
            c.saveGState()
            c.addEllipse(in: CGRect(x: cx - r, y: cy - r, width: r * 2, height: r * 2))
            c.clip()
            drawScene(c, name: st.scene, L: L, film: film, t: t)
            c.restoreGState()
        } else {
            drawScene(c, name: st.scene, L: L, film: film, t: t)
        }

        // Always draw the flat navy 640x336 overlay box LAST at exact 16-aligned coordinates (640, 0)
        fillRect(c, Double(data.box.x), Double(data.box.y), Double(data.box.w), Double(data.box.h), COL_NAVY)

        c.restoreGState()
    }

    func savePng(film: FilmInfo, frameIndex: Int, to path: String) throws {
        guard let ctx = CGContext(
            data: nil, width: Int(W), height: Int(H),
            bitsPerComponent: 8, bytesPerRow: Int(W) * 4,
            space: colorSpace,
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        ) else {
            throw NSError(domain: "RaceRenderer", code: 2, userInfo: [NSLocalizedDescriptionKey: "CGContext init failed"])
        }
        ctx.translateBy(x: 0, y: CGFloat(H))
        ctx.scaleBy(x: 1, y: -1)
        renderFrame(into: ctx, film: film, frameIndex: frameIndex)
        guard let img = ctx.makeImage(),
              let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: path) as CFURL, UTType.png.identifier as CFString, 1, nil) else {
            throw NSError(domain: "RaceRenderer", code: 3, userInfo: [NSLocalizedDescriptionKey: "PNG destination failed"])
        }
        CGImageDestinationAddImage(dest, img, nil)
        if !CGImageDestinationFinalize(dest) {
            throw NSError(domain: "RaceRenderer", code: 4, userInfo: [NSLocalizedDescriptionKey: "PNG write failed"])
        }
    }
}

// MARK: - VideoToolbox H.264 Encoding & Passthrough Concatenation

func makePixelBufferPool() -> [String: Any] {
    [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
        kCVPixelBufferWidthKey as String: Int(W),
        kCVPixelBufferHeightKey as String: Int(H),
        kCVPixelBufferCGImageCompatibilityKey as String: true,
        kCVPixelBufferCGBitmapContextCompatibilityKey as String: true,
    ]
}

func makeVideoSettings() -> [String: Any] {
    [
        AVVideoCodecKey: AVVideoCodecType.h264,
        AVVideoWidthKey: Int(W),
        AVVideoHeightKey: Int(H),
        AVVideoColorPropertiesKey: [
            AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
            AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2,
            AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
        ],
        AVVideoCompressionPropertiesKey: [
            AVVideoAverageBitRateKey: 4_500_000,
            AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
            AVVideoMaxKeyFrameIntervalKey: FPS, // IDR keyframe every 1.0s (30 frames)
            AVVideoAllowFrameReorderingKey: false, // NO B-frames -> strict frame independence at 1:53
            AVVideoExpectedSourceFrameRateKey: FPS,
        ],
    ]
}

func encodeSegment(renderer: RaceRenderer, film: FilmInfo, startFrame: Int, endFrame: Int, outPath: String) throws {
    let url = URL(fileURLWithPath: outPath)
    try? FileManager.default.removeItem(at: url)

    let writer = try AVAssetWriter(outputURL: url, fileType: .mp4)
    let input = AVAssetWriterInput(mediaType: .video, outputSettings: makeVideoSettings())
    input.expectsMediaDataInRealTime = false
    let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: makePixelBufferPool())
    writer.add(input)

    guard writer.startWriting() else {
        throw writer.error ?? NSError(domain: "Encode", code: 10, userInfo: [NSLocalizedDescriptionKey: "startWriting failed"])
    }
    writer.startSession(atSourceTime: .zero)

    guard let pool = adaptor.pixelBufferPool else {
        throw NSError(domain: "Encode", code: 11, userInfo: [NSLocalizedDescriptionKey: "pixelBufferPool nil"])
    }

    let bgraInfo = CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.premultipliedFirst.rawValue
    let cs = renderer.colorSpace

    for f in startFrame..<endFrame {
        while !input.isReadyForMoreMediaData {
            Thread.sleep(forTimeInterval: 0.001)
        }
        var pbOpt: CVPixelBuffer?
        let status = CVPixelBufferPoolCreatePixelBuffer(kCFAllocatorDefault, pool, &pbOpt)
        guard status == kCVReturnSuccess, let pb = pbOpt else {
            throw NSError(domain: "Encode", code: 12, userInfo: [NSLocalizedDescriptionKey: "CVPixelBufferPoolCreatePixelBuffer failed \(status)"])
        }
        // Attach BT.709 tags so VideoToolbox maps RGB -> BT.709 limited-range YUV cleanly
        CVBufferSetAttachment(pb, kCVImageBufferColorPrimariesKey, kCVImageBufferColorPrimaries_ITU_R_709_2, .shouldPropagate)
        CVBufferSetAttachment(pb, kCVImageBufferTransferFunctionKey, kCVImageBufferTransferFunction_ITU_R_709_2, .shouldPropagate)
        CVBufferSetAttachment(pb, kCVImageBufferYCbCrMatrixKey, kCVImageBufferYCbCrMatrix_ITU_R_709_2, .shouldPropagate)

        CVPixelBufferLockBaseAddress(pb, [])
        if let base = CVPixelBufferGetBaseAddress(pb),
           let ctx = CGContext(
               data: base,
               width: Int(W),
               height: Int(H),
               bitsPerComponent: 8,
               bytesPerRow: CVPixelBufferGetBytesPerRow(pb),
               space: cs,
               bitmapInfo: bgraInfo
           ) {
            ctx.translateBy(x: 0, y: CGFloat(H))
            ctx.scaleBy(x: 1, y: -1)
            renderer.renderFrame(into: ctx, film: film, frameIndex: f)
        }
        CVPixelBufferUnlockBaseAddress(pb, [])

        let pts = CMTime(value: CMTimeValue(f - startFrame), timescale: CMTimeScale(FPS))
        if !adaptor.append(pb, withPresentationTime: pts) {
            throw writer.error ?? NSError(domain: "Encode", code: 13, userInfo: [NSLocalizedDescriptionKey: "append failed at frame \(f)"])
        }
    }

    input.markAsFinished()
    writer.endSession(atSourceTime: CMTime(value: CMTimeValue(endFrame - startFrame), timescale: CMTimeScale(FPS)))
    let sem = DispatchSemaphore(value: 0)
    writer.finishWriting { sem.signal() }
    sem.wait()
    if writer.status != .completed {
        throw writer.error ?? NSError(domain: "Encode", code: 14, userInfo: [NSLocalizedDescriptionKey: "finishWriting status \(writer.status.rawValue)"])
    }
}

func offsetSampleBuffer(_ sb: CMSampleBuffer, by frameOffset: Int) throws -> CMSampleBuffer {
    var count: CMItemCount = 0
    CMSampleBufferGetSampleTimingInfoArray(sb, entryCount: 0, arrayToFill: nil, entriesNeededOut: &count)
    var timings = [CMSampleTimingInfo](repeating: CMSampleTimingInfo(), count: Int(count))
    CMSampleBufferGetSampleTimingInfoArray(sb, entryCount: count, arrayToFill: &timings, entriesNeededOut: &count)
    let shift = CMTime(value: CMTimeValue(frameOffset), timescale: CMTimeScale(FPS))
    for i in 0..<timings.count {
        if timings[i].presentationTimeStamp.isValid {
            timings[i].presentationTimeStamp = CMTimeAdd(timings[i].presentationTimeStamp, shift)
        }
        if timings[i].decodeTimeStamp.isValid {
            timings[i].decodeTimeStamp = CMTimeAdd(timings[i].decodeTimeStamp, shift)
        }
    }
    var out: CMSampleBuffer?
    let err = CMSampleBufferCreateCopyWithNewTiming(
        allocator: kCFAllocatorDefault,
        sampleBuffer: sb,
        sampleTimingEntryCount: count,
        sampleTimingArray: &timings,
        sampleBufferOut: &out
    )
    guard err == noErr, let res = out else {
        throw NSError(domain: "Mux", code: 20, userInfo: [NSLocalizedDescriptionKey: "timing shift failed \(err)"])
    }
    return res
}

// Lossless passthrough mux of shared pre-1:53 MP4 + film-specific post-1:53 MP4 into one plain H.264 MP4
func concatSegmentsPassthrough(prePath: String, postPath: String, outPath: String) throws {
    let outUrl = URL(fileURLWithPath: outPath)
    try? FileManager.default.removeItem(at: outUrl)

    let preAsset = AVURLAsset(url: URL(fileURLWithPath: prePath))
    let postAsset = AVURLAsset(url: URL(fileURLWithPath: postPath))
    guard let preTrack = preAsset.tracks(withMediaType: .video).first,
          let postTrack = postAsset.tracks(withMediaType: .video).first else {
        throw NSError(domain: "Mux", code: 21, userInfo: [NSLocalizedDescriptionKey: "Missing video track"])
    }

    let formatHint = (preTrack.formatDescriptions.first as! CMFormatDescription)
    let writer = try AVAssetWriter(outputURL: outUrl, fileType: .mp4)
    writer.shouldOptimizeForNetworkUse = true
    let input = AVAssetWriterInput(mediaType: .video, outputSettings: nil, sourceFormatHint: formatHint)
    input.expectsMediaDataInRealTime = false
    writer.add(input)

    guard writer.startWriting() else {
        throw writer.error ?? NSError(domain: "Mux", code: 22, userInfo: [NSLocalizedDescriptionKey: "mux startWriting failed"])
    }
    writer.startSession(atSourceTime: .zero)

    func pipe(asset: AVAsset, track: AVAssetTrack, frameOffset: Int) throws -> Int {
        let reader = try AVAssetReader(asset: asset)
        let output = AVAssetReaderTrackOutput(track: track, outputSettings: nil)
        output.alwaysCopiesSampleData = false
        reader.add(output)
        guard reader.startReading() else {
            throw reader.error ?? NSError(domain: "Mux", code: 23, userInfo: [NSLocalizedDescriptionKey: "reader failed"])
        }
        var n = 0
        while let sb = output.copyNextSampleBuffer() {
            let num = CMSampleBufferGetNumSamples(sb)
            guard num > 0, CMSampleBufferGetDataBuffer(sb) != nil else { continue }
            let shifted = frameOffset == 0 ? sb : try offsetSampleBuffer(sb, by: frameOffset)
            while !input.isReadyForMoreMediaData {
                Thread.sleep(forTimeInterval: 0.001)
            }
            if !input.append(shifted) {
                throw writer.error ?? NSError(domain: "Mux", code: 24, userInfo: [NSLocalizedDescriptionKey: "mux append failed at \(n + frameOffset)"])
            }
            n += num
        }
        if reader.status != .completed {
            throw reader.error ?? NSError(domain: "Mux", code: 25, userInfo: [NSLocalizedDescriptionKey: "reader incomplete"])
        }
        return n
    }

    let preCount = try pipe(asset: preAsset, track: preTrack, frameOffset: 0)
    let postCount = try pipe(asset: postAsset, track: postTrack, frameOffset: SPLIT_FRAME)
    guard preCount == SPLIT_FRAME && preCount + postCount == TOTAL_FRAMES else {
        throw NSError(domain: "Mux", code: 26, userInfo: [NSLocalizedDescriptionKey: "Unexpected counts \(preCount) + \(postCount)"])
    }

    input.markAsFinished()
    writer.endSession(atSourceTime: CMTime(value: CMTimeValue(TOTAL_FRAMES), timescale: CMTimeScale(FPS)))
    let sem = DispatchSemaphore(value: 0)
    writer.finishWriting { sem.signal() }
    sem.wait()
    if writer.status != .completed {
        throw writer.error ?? NSError(domain: "Mux", code: 27, userInfo: [NSLocalizedDescriptionKey: "mux finishWriting failed"])
    }
}

// MARK: - Verification Mode

func verifyMp4s(mp4Dir: String) throws {
    let fm = FileManager.default
    var assets: [AVURLAsset] = []
    var tracks: [AVAssetTrack] = []

    print("Verifying 8 MP4s in \(mp4Dir)...")
    for f in 1...8 {
        let p = (mp4Dir as NSString).appendingPathComponent("race-\(f).mp4")
        let attrs = try fm.attributesOfItem(atPath: p)
        let bytes = (attrs[.size] as? NSNumber)?.int64Value ?? 0
        let asset = AVURLAsset(url: URL(fileURLWithPath: p))
        let vTracks = asset.tracks(withMediaType: .video)
        let aTracks = asset.tracks(withMediaType: .audio)
        guard vTracks.count == 1 && aTracks.isEmpty else {
            throw NSError(domain: "Verify", code: 30, userInfo: [NSLocalizedDescriptionKey: "race-\(f).mp4 tracks v=\(vTracks.count) a=\(aTracks.count)"])
        }
        let tr = vTracks[0]
        let dur = CMTimeGetSeconds(asset.duration)
        let sz = tr.naturalSize
        let fd = tr.formatDescriptions.first as! CMFormatDescription
        let subType = CMFormatDescriptionGetMediaSubType(fd)
        let fourcc = String(format: "%c%c%c%c", (subType >> 24) & 0xff, (subType >> 16) & 0xff, (subType >> 8) & 0xff, subType & 0xff)
        print(String(format: "  race-%d.mp4: %.3fs, %.0fx%.0f, %.2f fps, codec=%@, audio=0, size=%lld bytes (%.2f MB)",
                     f, dur, sz.width, sz.height, tr.nominalFrameRate, fourcc, bytes, Double(bytes) / 1_048_576.0))
        guard Int(sz.width) == 1280 && Int(sz.height) == 720 && abs(dur - 300.0) < 0.05 && fourcc == "avc1" else {
            throw NSError(domain: "Verify", code: 31, userInfo: [NSLocalizedDescriptionKey: "race-\(f).mp4 spec mismatch"])
        }
        assets.append(asset)
        tracks.append(tr)
    }

    // Decode all 3390 pre-1:53 frames across all 8 MP4s simultaneously and compare byte-for-byte!
    // Also check frame 3600 (t=120s, post-1:53) differs and check the navy box YUV values on frame 100.
    let yuvSettings: [String: Any] = [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange
    ]
    var readers: [AVAssetReader] = []
    var outputs: [AVAssetReaderTrackOutput] = []
    for i in 0..<8 {
        let r = try AVAssetReader(asset: assets[i])
        let o = AVAssetReaderTrackOutput(track: tracks[i], outputSettings: yuvSettings)
        r.add(o)
        guard r.startReading() else {
            throw r.error ?? NSError(domain: "Verify", code: 32, userInfo: [NSLocalizedDescriptionKey: "reader \(i+1) failed"])
        }
        readers.append(r)
        outputs.append(o)
    }

    var preMatched = 0
    var postDiffFound = false
    var boxChecked = false
    var frameCount = 0

    func frameBytes(_ sb: CMSampleBuffer) -> (y: Data, uv: Data, w: Int, h: Int, yStride: Int, uvStride: Int) {
        let pb = CMSampleBufferGetImageBuffer(sb)!
        CVPixelBufferLockBaseAddress(pb, .readOnly)
        defer { CVPixelBufferUnlockBaseAddress(pb, .readOnly) }
        let w = CVPixelBufferGetWidth(pb)
        let h = CVPixelBufferGetHeight(pb)
        let yBase = CVPixelBufferGetBaseAddressOfPlane(pb, 0)!
        let yStride = CVPixelBufferGetBytesPerRowOfPlane(pb, 0)
        let uvBase = CVPixelBufferGetBaseAddressOfPlane(pb, 1)!
        let uvStride = CVPixelBufferGetBytesPerRowOfPlane(pb, 1)
        let yData = Data(bytes: yBase, count: yStride * h)
        let uvData = Data(bytes: uvBase, count: uvStride * (h / 2))
        return (yData, uvData, w, h, yStride, uvStride)
    }

    while true {
        let sbs = outputs.map { $0.copyNextSampleBuffer() }
        if sbs.allSatisfy({ $0 == nil }) { break }
        guard sbs.allSatisfy({ $0 != nil }) else {
            throw NSError(domain: "Verify", code: 33, userInfo: [NSLocalizedDescriptionKey: "Frame count mismatch at frame \(frameCount)"])
        }

        if frameCount < SPLIT_FRAME {
            let ref = frameBytes(sbs[0]!)
            for i in 1..<8 {
                let cur = frameBytes(sbs[i]!)
                if cur.y != ref.y || cur.uv != ref.uv {
                    throw NSError(domain: "Verify", code: 34, userInfo: [NSLocalizedDescriptionKey: "Pre-1:53 pixel mismatch at frame \(frameCount) between race-1 and race-\(i+1)"])
                }
            }
            preMatched += 1

            if frameCount == 100 && !boxChecked {
                // Sample interior of the (640,0,640,336) box at (960, 168)
                let yVal = ref.y[168 * ref.yStride + 960]
                let uvOff = (168 / 2) * ref.uvStride + (960 / 2) * 2
                let uVal = ref.uv[uvOff]
                let vVal = ref.uv[uvOff + 1]
                print("  Navy box decoded YUV sample at (960,168): [Y=\(yVal), U=\(uVal), V=\(vVal)] (target BT.709 navy [44, 149, 120])")
                boxChecked = true
            }
        } else if frameCount == 3900 {
            let ref = frameBytes(sbs[0]!)
            var diffs = 0
            for i in 1..<8 {
                let cur = frameBytes(sbs[i]!)
                if cur.y != ref.y { diffs += 1 }
            }
            postDiffFound = (diffs == 7)
            print("  Post-1:53 check at frame 3900 (2:10): \(diffs)/7 films differ from race-1")
        }
        frameCount += 1
    }

    print("  Total decoded frames per film: \(frameCount) (expected \(TOTAL_FRAMES))")
    print("  Pre-1:53 byte-for-byte identical decoded frames across all 8 MP4s: \(preMatched)/\(SPLIT_FRAME)")
    guard frameCount == TOTAL_FRAMES && preMatched == SPLIT_FRAME && postDiffFound else {
        throw NSError(domain: "Verify", code: 35, userInfo: [NSLocalizedDescriptionKey: "Verification assertion failed"])
    }
    print("VERIFICATION PASSED!")
}

// MARK: - Main Entrypoint

do {
    let args = CommandLine.arguments
    guard args.count >= 2 else {
        fputs("Usage: open-race-render <preview|encode|verify> ...\n", stderr)
        exit(1)
    }
    let cmd = args[1]
    if cmd == "verify" {
        try verifyMp4s(mp4Dir: args[2])
        exit(0)
    }

    let dataUrl = URL(fileURLWithPath: args[2])
    let jsonData = try Data(contentsOf: dataUrl)
    let raceData = try JSONDecoder().decode(RaceData.self, from: jsonData)
    let renderer = try RaceRenderer(data: raceData, nounsPath: args[3])

    if cmd == "preview" {
        let outDir = args[4]
        let f1 = raceData.films[0]
        let samples: [(String, FilmInfo, Int)] = [
            ("scene-paddock.png", f1, 12 * FPS),
            ("scene-parade.png", f1, 82 * FPS),
            ("scene-gate.png", f1, 110 * FPS),
            ("scene-race.png", f1, 126 * FPS),
            ("scene-wide.png", f1, 146 * FPS),
            ("scene-stretch.png", f1, Int((f1.home - 1.5) * Double(FPS))),
            ("scene-result-1.png", f1, Int((f1.board + 3.0) * Double(FPS))),
            ("scene-cooldown-1.png", f1, Int((f1.five + 5.0) * Double(FPS))),
        ]
        for (name, film, frame) in samples {
            try renderer.savePng(film: film, frameIndex: frame, to: (outDir as NSString).appendingPathComponent(name))
        }
        for f in raceData.films {
            let photoFrame = Int((f.photo + 2.0) * Double(FPS))
            try renderer.savePng(film: f, frameIndex: photoFrame, to: (outDir as NSString).appendingPathComponent("finish-\(f.film).png"))
        }
        print("Rendered preview scenes + 8 finish PNGs into \(outDir)")
    } else if cmd == "encode" {
        let mp4Dir = args[4]
        let pngDir = args[5]
        let t0 = Date()
        let prePath = (mp4Dir as NSString).appendingPathComponent(".tmp_pre.mp4")

        print("Encoding shared pre-1:53 segment (frames 0..<\(SPLIT_FRAME), 113.000s)...")
        try encodeSegment(renderer: renderer, film: raceData.films[0], startFrame: 0, endFrame: SPLIT_FRAME, outPath: prePath)
        print(String(format: "  shared pre-1:53 done in %.2fs", Date().timeIntervalSince(t0)))

        for f in raceData.films {
            let ft0 = Date()
            let postPath = (mp4Dir as NSString).appendingPathComponent(".tmp_post_\(f.film).mp4")
            let finalPath = (mp4Dir as NSString).appendingPathComponent(f.file)
            print("Encoding film \(f.film)/8 (stall \(f.stall) wins, seed \(f.seed))...")
            try encodeSegment(renderer: renderer, film: f, startFrame: SPLIT_FRAME, endFrame: TOTAL_FRAMES, outPath: postPath)
            try concatSegmentsPassthrough(prePath: prePath, postPath: postPath, outPath: finalPath)
            try? FileManager.default.removeItem(atPath: postPath)

            // Save finish PNG from the exact photo-finish frame of this film
            let photoFrame = Int((f.photo + 2.0) * Double(FPS))
            let pngPath = (pngDir as NSString).appendingPathComponent("finish-\(f.film).png")
            try renderer.savePng(film: f, frameIndex: photoFrame, to: pngPath)

            print(String(format: "  race-%d.mp4 + finish-%d.png done in %.2fs", f.film, f.film, Date().timeIntervalSince(ft0)))
        }
        try? FileManager.default.removeItem(atPath: prePath)
        print(String(format: "All 8 films encoded in %.2fs total!", Date().timeIntervalSince(t0)))
    } else {
        fputs("Unknown command: \(cmd)\n", stderr)
        exit(1)
    }
} catch {
    fputs("ERROR: \(error)\n", stderr)
    exit(1)
}
