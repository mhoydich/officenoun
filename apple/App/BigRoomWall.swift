import CoreImage.CIFilterBuiltins
import SwiftUI

private typealias Dots = BigRoomDots

/// The end of the near wall, and the way in: a square for a phone to look at, and a number for anybody whose phone would rather be told.
/// It's nearer than the wall with the pictures on, so people come in from behind it.
struct BigRoomNear: View {
    let evening: Evening
    /// How many of the lamps have come on so far.
    let up: Int
    /// The remote's on the cloth.
    let aimed: Bool
    /// There's no room for anybody else.
    let full: Bool
    /// What the owl's saying.
    let line: String?
    let told: () -> Void
    @State private var cloth: Cloth

    private enum Cloth: Equatable { case up, falling(Date), off }

    static let edge: CGFloat = 690
    /// The paper the square's on, and that's including the quiet all round it.
    static let paper = CGRect(x: 56, y: 138, width: 594, height: 594)

    init(evening: Evening, up: Int, aimed: Bool, full: Bool, line: String?, told: @escaping () -> Void) {
        (self.evening, self.up, self.aimed, self.full, self.line, self.told) = (evening, up, aimed, full, line, told)
        _cloth = State(initialValue: evening.door == nil ? .up : .off)
    }

    private var open: Bool { evening.door != nil }
    private var lit: Bool { up > 0 && (open ? !full : aimed) }
    /// He doesn't talk while it's coming down.
    private var words: String { open && cloth != .off ? "" : line ?? "" }

    var body: some View {
        let paper = Self.paper
        ZStack {
            wall
            // Its light stops at the corner.
            ZStack { BigRoomGlow(kind: .wall, color: 0xe08a5a, size: CGSize(width: 1500, height: 1300), lit: lit).offset(x: paper.midX - (Self.edge - Big.spill) / 2) }
                .frame(width: Self.edge + Big.spill, height: 1300).clipped().position(x: (Self.edge - Big.spill) / 2, y: 490)
            hung
            if open {
                number
            } else {
                BigButton(name: "room.open", says: evening.stuck ? "Try the door again" : "Let people in with their phones", act: { evening.turn(.open) }) {
                    BigRoomDoor(plate: evening.stuck ? "try again" : "let people in", told: told)
                }
                .opacity(up > 1 ? 1 : 0)
                .animation(.easeOut(duration: 0.3), value: up > 1)
                .position(x: paper.midX, y: 502)
            }
            VStack(alignment: .trailing, spacing: 0) {
                ForEach(words.split(separator: "\n"), id: \.self) { row in Text(row).font(Big.medium(44)).foregroundStyle(Look.cream).lineLimit(1).minimumScaleFactor(0.8).frame(height: 50) }
            }
            .accessibilityElement(children: .combine)
            .frame(width: paper.maxX - Big.side, height: 100, alignment: .trailing)
            .id(words)
            .transition(.opacity.animation(.easeInOut(duration: 0.18)))
            .position(x: (paper.maxX + Big.side) / 2, y: 963)
            .animation(.default, value: words)
            if cloth != .off { hiding.transition(.asymmetric(insertion: .opacity.animation(.easeOut(duration: 0.3)), removal: .opacity.animation(evening.still ? .easeInOut(duration: 0.4) : nil))) }
            BigLamp(width: 330, lit: lit).opacity(lit ? 1 : 0.4).animation(.lamp(lit), value: lit).position(x: paper.midX, y: 87)
        }
        .frame(width: Big.size.width, height: Big.size.height)
        .task(id: open && lit) {
            guard open else { return cloth = .up }
            guard lit, cloth == .up else { return }
            // If nobody had to ask, there's a lamp to wait for.
            if up < 2 { try? await Task.sleep(for: .seconds(0.4)) }
            if !evening.still {
                cloth = .falling(.now)
                try? await Task.sleep(for: .seconds(BigRoomCloth.takes))
            }
            if !Task.isCancelled { cloth = .off }
        }
    }

    private var hiding: some View {
        let since: Date? = if case .falling(let date) = cloth { date } else { nil }
        return BigRoomCloth(lit: lit, since: since).position(x: Self.paper.midX, y: Self.paper.midY - 6)
    }

    private var wall: some View {
        let tall = Big.size.height + Big.spill * 2
        return ZStack {
            Rectangle().fill(Color(rgb: 0x2b1c22)).frame(width: Self.edge + Big.spill, height: tall).position(x: (Self.edge - Big.spill) / 2, y: 540)
            Rectangle().fill(Color(rgb: 0x4a3238)).frame(width: 6, height: tall).position(x: Self.edge - 3, y: 540)
            LinearGradient(colors: [.black.opacity(0.6), .clear], startPoint: .leading, endPoint: .trailing).frame(width: 38, height: tall).position(x: Self.edge + 19, y: 540)
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private var hung: some View {
        let paper = Self.paper
        return ZStack {
            Look.wood.frame(width: paper.width + 26, height: paper.height + 26)
            Look.brass.frame(width: paper.width + 6, height: paper.height + 6)
            // It isn't white. In a dark room a white square's all anybody would see, and that goes for a camera too.
            Color(rgb: 0xbfb08f).frame(width: paper.width, height: paper.height)
            LinearGradient(colors: [Color(rgb: 0xfff0d6).opacity(0.62), .clear], startPoint: .top, endPoint: UnitPoint(x: 0.5, y: 0.7)).frame(width: paper.width, height: paper.height)
            if let code = evening.door.flatMap({ Self.code($0.link) }) { BigRoomHung(image: code) }
        }
        .overlay { Color(rgb: 0x0c090d).opacity(lit ? 0 : 0.8).animation(.lamp(lit), value: lit) }
        .position(x: paper.midX, y: paper.midY)
        .accessibilityElement()
        .accessibilityLabel("A code for a phone’s camera")
        .accessibilityHidden(!open)
    }

    @ViewBuilder private var number: some View {
        if let door = evening.door {
            ZStack {
                Text(door.code.lowercased()).font(Big.bold(36)).foregroundStyle(Look.ink).padding(.horizontal, 16).frame(height: 40).background(Look.brass).fixedSize().position(x: Self.paper.midX, y: 748)
                BigWords(text: Big.number(door.number), size: CGSize(width: (Self.paper.midX - Big.side) * 2, height: 108), color: Look.gilt).position(x: Self.paper.midX, y: 842)
            }
            .opacity(lit && cloth == .off ? 1 : 0)
            .animation(.lamp(cloth == .off), value: lit && cloth == .off)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("The number to come in with is \(door.number.map(String.init).joined(separator: " ")). This room is \(door.code)")
        }
    }

    private static var last: (link: String, code: CGImage)?
    /// Every square a dot, dark on nothing.
    private static func code(_ link: String) -> CGImage? {
        if let last, last.link == link { return last.code }
        let maker = CIFilter.qrCodeGenerator()
        maker.message = Data(link.utf8)
        // The biggest squares there are. Nobody's going to spill anything on it.
        maker.correctionLevel = "L"
        guard let made = maker.outputImage, let small = CIContext(options: [.useSoftwareRenderer: true]).createCGImage(made, from: made.extent) else { return nil }
        let wide = small.width
        var bytes = [UInt8](repeating: 255, count: wide * wide)
        bytes.withUnsafeMutableBytes { CGContext(data: $0.baseAddress, width: wide, height: wide, bitsPerComponent: 8, bytesPerRow: wide, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)?.draw(small, in: CGRect(x: 0, y: 0, width: wide, height: wide)) }
        // It comes with a little quiet of its own round it. The paper has plenty.
        guard let first = bytes.firstIndex(where: { $0 < 128 }) else { return nil }
        let quiet = first / wide, side = wide - quiet * 2
        var page = Dots(side, side)
        for y in 0..<side { for x in 0..<side where bytes[(y + quiet) * wide + x + quiet] < 128 { page[x, y] = 0x1b1e2e } }
        // As big as they'll go with four of them left clear all the way round.
        guard let code = page.image(Int(paper.width) / (side + 8)) else { return nil }
        last = (link, code)
        return code
    }
}

/// While the door's shut there's a cloth over the frame, and a way to have it off.
private struct BigRoomDoor: View {
    let plate: String
    let told: () -> Void
    @Environment(\.aimed) private var aimed

    var body: some View {
        ZStack(alignment: .bottom) {
            Color.clear
            BigPlate(text: plate)
        }
        .frame(width: 620, height: 770)
        .onChange(of: aimed, initial: true) { if aimed { told() } }
    }
}

/// The cloth. When the door opens, one corner comes off its nail, and then the other.
private struct BigRoomCloth: View {
    let lit: Bool
    let since: Date?
    static let takes = 0.7
    private static let wide = 104, tall = 160, frames = 16

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 24, paused: since == nil)) { time in
            let frame = since.map { Int(min(1, max(0, time.date.timeIntervalSince($0) / Self.takes)) * Double(Self.frames)) } ?? 0
            ZStack(alignment: .top) {
                if frame == 0 { BigRoomHung(image: Self.image(-1)) }
                BigRoomHung(image: Self.image(frame), dot: frame > 0 ? 6 : 1).opacity(lit ? 1 : 0).animation(.lamp(lit), value: lit)
            }
        }
        .frame(width: CGFloat(Self.wide) * 6, height: CGFloat(Self.tall) * 6, alignment: .top)
        .offset(y: CGFloat(Self.tall - Self.wide) * 3)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
        .onDisappear { Self.kept = [:] }
    }

    private static var kept: [Int: CGImage] = [:]
    /// Before the first one it's in the dark. It's a big cloth, so it's only painted properly for when it's hanging still.
    private static func image(_ frame: Int) -> CGImage? {
        if let known = kept[frame] { return known }
        let cloth = paint(Double(max(0, frame)) / Double(frames))
        kept[frame] = frame < 0 ? cloth.changed { Horse.mix(0x17131c, $0, 0.16) }.image(6) : cloth.image(frame == 0 ? 6 : 1)
        return kept[frame]
    }

    private static func paint(_ t: Double) -> Dots {
        var page = Dots(wide, tall)
        // How far down each top corner's got.
        let left = 260 * pow(max(0, t - 0.02), 1.9), right = 420 * pow(max(0, t - 0.3), 1.9)
        for x in 0..<wide {
            let along = Double(x) / Double(wide - 1), sag = sin(along * .pi) * (2.5 + 10 * t)
            let top = Int(left + (right - left) * along + sag), fold = sin(along * 23 + 0.6) + 0.5 * sin(along * 41 + 2)
            let hem = 107 + Int(left * 0.92 + (right - left) * 0.92 * along + 1.6 * sin(along * 23 + 0.6))
            for y in max(0, top)..<max(0, top, min(tall, hem)) {
                // The lamp's over the top of it.
                let edge = y < top + 2 || y >= hem - 2 ? 0.16 : 0, light = exp(-Double(y * y) / 5200)
                page[x, y] = Horse.mix(Horse.mix(0x3a3036, 0x6b5a56, light), Horse.mix(0x8f8078, 0xf0dcc0, light), min(1, max(0, 0.5 + 0.28 * fold / 1.5 - edge)))
            }
        }
        return page
    }
}
