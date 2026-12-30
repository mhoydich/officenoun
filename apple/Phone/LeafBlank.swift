import SwiftUI

/// Nothing on it, and a pencil.
struct LeafBlank: View {
    let issue: Issue
    /// Goes up whenever the finger does something, so anybody waiting for it to be still knows to start again.
    @State private var stirs = 0
    @State private var before: Sketch?
    @State private var ahead: Sketch?
    @State private var grains = 0.0
    @Environment(\.leaf) private var leaf
    @Environment(\.onTop) private var onTop
    @Environment(\.displayScale) private var dots
    @Environment(\.accessibilityVoiceOverEnabled) private var listening

    /// What's on the page. Until somebody's touched it, that's whatever was left in the drawer.
    private var sketch: Sketch { issue.sketch.version == 0 ? Drawer.look() ?? issue.sketch : issue.sketch }

    var body: some View {
        let sketch = sketch
        ZStack(alignment: .topLeading) {
            VStack(alignment: .leading, spacing: 0) {
                Running(number: 13).padding(.top, 14)
                Big(words: "left blank on purpose.").padding(.top, 22)
                Text("you’ve got a finger.").story().padding(.top, Leaf.gap)
            }
            .padding(.horizontal, Leaf.margin)
            Lead(sketch: ahead ?? sketch, page: leaf)
            Peeking(issue: issue, peek: sketch.peek)
            if onTop {
                // Two taps to VoiceOver are one in the middle of the page to us, and nobody wants a dot there.
                // And a dot by the side of the page is only a dot. It isn't somebody asking for the next one.
                PencilPad(onMove: moved).onTapGesture {}.allowsHitTesting(!listening).padding(.horizontal, Leaf.margin)
                    .accessibilityElement()
                    .accessibilityLabel(sketch.isBlank ? "a blank page, for drawing on with a finger. there’s nothing on it yet." : "a blank page with a drawing on it. it’s in pencil, and only this phone has it.")
                    .accessibilityActions { if !sketch.isBlank { Button("rub it out") { clean() } } }
                    // It's underneath, but the words come first.
                    .accessibilitySortPriority(-1)
            }
        }
        .frame(width: leaf.width, height: leaf.height, alignment: .topLeading)
        .task(id: stirs) { await settle() }
        .task(id: onTop) {
            guard onTop else { return }
            // The paper's tooth takes a moment to grow, and the first touch of the pencil shouldn't have to wait for it.
            Task.detached(priority: .userInitiated) { _ = Sketch.tooth }
            await issue.warm(["lead", "rubber"])
        }
        .onDisappear { putAway() }
        .onChange(of: onTop) { if !onTop { putAway() } }
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.willResignActiveNotification)) { _ in putAway() }
    }

    /// Nobody's drawing now, and whatever they did goes in the drawer.
    private func putAway() {
        issue.held = false
        guard issue.sketch.version > 0 else { return }
        issue.sketch.leave()
        Drawer.put(issue.sketch)
    }

    // MARK: The finger

    private func moved(_ move: PencilPad.Move, _ places: [(at: CGPoint, time: Double)]) {
        // The pad starts at the margin, and the drawing's counted from the middle.
        let places = places.map { (at: CGPoint(x: $0.at.x + Leaf.margin - leaf.width / 2, y: $0.at.y), time: $0.time) }
        guard let last = places.last else { return ahead = nil }
        switch move {
        case .down:
            issue.held = true
            let now = sketch.isBlank ? Sketch(fine: Int(dots.rounded())) : sketch
            before = now
            issue.sketch = now
            issue.sketch.duck(at: CACurrentMediaTime())
            issue.sketch.press(last.at, at: last.time)
            issue.band.play("lead", 0.14, bend: .random(in: 0.9...1.1))
            stirs += 1
        case .along:
            guard issue.sketch.rub == nil else { return }
            let was = issue.sketch.length
            for place in places { issue.sketch.move(place.at, at: place.time) }
            let far = issue.sketch.length - was
            guard far > 0 else { return }
            scratch(far, over: last.time)
            if before != nil, !issue.sketch.isHeld { before = nil; stirs += 1 }
        case .soon:
            ahead = issue.sketch.finger == nil ? nil : issue.sketch.soon(places)
        case .up:
            (issue.held, ahead) = (false, nil)
            if issue.sketch.rub != nil { issue.sketch.stopRubbing(at: CACurrentMediaTime()) } else { issue.sketch.move(last.at, at: last.time); issue.sketch.lift() }
            stirs += 1
        }
    }

    /// The sound of it is a lot of little ones, closer together and louder the faster it goes.
    private func scratch(_ far: Double, over time: Double) {
        grains += far
        guard grains > 16 else { return }
        issue.band.play("lead", Float(min(0.35, 0.085 + far * 0.014)), bend: .random(in: 0.86...1.16))
        grains = 0
    }

    // MARK: Waiting

    private func settle() async {
        guard onTop, stirs > 0 else { return }
        if let finger = issue.sketch.finger {
            // Hold it still and it's a rubber. If there was nothing there before, there's nothing to rub out.
            guard let before, !before.isBlank, await wait(0.55) else { return }
            await rub(before, from: finger)
        } else {
            guard await wait(Sketch.Rub.back) else { return }
            if issue.sketch.rub != nil { issue.sketch.forget() }
            guard await wait(0.7) else { return }
            Drawer.put(issue.sketch)
            // He only ever asks once, and only about something you've put a bit of work into.
            guard await wait(1), issue.sketch.length > 120, !issue.memory.bool(forKey: "is that me") else { return }
            issue.memory.set(true, forKey: "is that me")
            issue.sketch.ask(at: CACurrentMediaTime())
            AccessibilityNotification.Announcement("is that me?").post()
        }
    }

    private func rub(_ before: Sketch, from finger: CGPoint) async {
        // Without the dot it made on the way down.
        (issue.sketch, ahead) = (before, nil)
        issue.sketch.rub(finger, at: CACurrentMediaTime())
        for turn in 0... {
            issue.band.play("rubber", 0.5, bend: turn % 2 == 0 ? 1 : 0.88)
            guard await wait(0.17), let rub = issue.sketch.rub else { return }
            if rub.clean(at: CACurrentMediaTime()) >= 1 { break }
        }
        clean()
    }

    private func clean() {
        if issue.sketch.version == 0 { issue.sketch = sketch }
        issue.sketch.rubOut()
        issue.touch.feel(Touch.paper)
        Drawer.put(issue.sketch)
    }

    private func wait(_ time: Double) async -> Bool {
        try? await Task.sleep(for: .seconds(time))
        return !Task.isCancelled
    }
}

/// The drawing, a patch at a time.
private struct Lead: View {
    let sketch: Sketch
    let page: CGSize

    var body: some View {
        let side = CGFloat(Sketch.side), patches = sketch.patches.sorted { $0.key < $1.key }
        TimelineView(.animation(paused: sketch.rub == nil)) { _ in
            let clean = sketch.rub?.clean(at: CACurrentMediaTime()) ?? 0
            let drawn = ZStack(alignment: .topLeading) {
                Color.clear
                ForEach(patches, id: \.key) { spot, patch in
                    Marks(patch: patch, dots: sketch.dots).equatable()
                        .frame(width: side, height: side)
                        .offset(x: page.width / 2 + CGFloat(spot.x) * side, y: CGFloat(spot.y) * side)
                }
                if clean > 0, let rub = sketch.rub, let hole = Marks.hole {
                    let at = CGPoint(x: rub.at.x + page.width / 2, y: rub.at.y)
                    let far = hypot(max(at.x, page.width - at.x), max(at.y, page.height - at.y)) * clean * 1.16
                    Image(decorative: hole, scale: 1).resizable().frame(width: far * 2, height: far * 2).offset(x: at.x - far, y: at.y - far).blendMode(.destinationOut)
                }
            }
            // The words are printed. It's only the pencil that comes off.
            if clean > 0 { drawn.compositingGroup() } else { drawn }
        }
        .frame(width: page.width, height: page.height)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// One patch of it, made again only when it's been drawn on.
private struct Marks: View, Equatable {
    let patch: Sketch.Patch
    let dots: Int
    nonisolated static func == (a: Marks, b: Marks) -> Bool { a.patch.version == b.patch.version && a.dots == b.dots }

    var body: some View {
        if let image = Self.image(patch.lead.map { Self.shades[Int($0)] }, dots) { Image(decorative: image, scale: 1).resizable() }
    }

    /// Every amount of pencil there is, from none.
    private static let shades: [UInt32] = (0...255).map { (much: UInt32) in much << 24 | (51 * much / 255) << 16 | (41 * much / 255) << 8 | (38 * much / 255) }

    /// What the rubber's got to: clean in the middle, and round the edge there's some left in the tooth of the paper.
    static let hole: CGImage? = {
        let side = 512
        return image((0..<side * side).map { i in
            let x = Double(i % side) - 255.5, y = Double(i / side) - 255.5, tooth = Double(Sketch.tooth[((i / side) & 255) << 8 | (i % side) & 255]) / 255
            return UInt32(max(0, min(1, (0.93 - hypot(x, y) / 256 + (tooth - 0.5) * 0.12) * 14)) * 255) << 24
        }, side)
    }()

    private static func image(_ dots: [UInt32], _ side: Int) -> CGImage? {
        guard let provider = CGDataProvider(data: dots.withUnsafeBytes { Data($0) } as CFData) else { return nil }
        return CGImage(width: side, height: side, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: side * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                       bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue), provider: provider, decode: nil, shouldInterpolate: false, intent: .defaultIntent)
    }
}

/// The owl, over the bottom edge of the page. He's only going to ask once.
private struct Peeking: View {
    let issue: Issue
    let peek: Sketch.Peek?
    @State private var about = false
    @Environment(\.leaf) private var leaf
    @Environment(\.displayScale) private var dots
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        if let peek, let owl = Cutouts.of("owl", issue) {
            TimelineView(.animation(paused: !about)) { _ in
                let up = still ? peek.up(at: CACurrentMediaTime()).rounded() : peek.up(at: CACurrentMediaTime())
                // His beak's on the edge.
                let square = (leaf.width / 74 * dots).rounded(.down) / dots, shows = 21
                let rows = Int((Double(shows) * up).rounded())
                HStack(alignment: .center, spacing: 14) {
                    Text("is that me?").small().opacity(up == 1 ? 1 : 0)
                    picture(owl, rows, shows, square)
                }
                .padding(.trailing, 44)
                .frame(width: leaf.width, height: leaf.height, alignment: .bottomTrailing)
            }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
            .task(id: peek) {
                about = true
                try? await Task.sleep(for: .seconds(max(0, peek.until - CACurrentMediaTime()) + 0.1))
                if !Task.isCancelled { about = false }
            }
        }
    }

    @ViewBuilder private func picture(_ owl: Cutout, _ rows: Int, _ shows: Int, _ square: CGFloat) -> some View {
        let paper = { var paper = SquaredPaper(32, shows); paper.stick(owl.up, 0, shows - rows); return paper }()
        if let image = paper.image { Image(decorative: image, scale: 1).resizable().interpolation(.none).frame(width: 32 * square, height: CGFloat(shows) * square) }
    }
}
