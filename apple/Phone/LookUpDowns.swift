#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
import SwiftUI

// Sunset Downs, from this side.

extension LookUp {
    /// From the paddock to the ribbon it's the same horse, with you on his back. He stays, and everything else comes and goes round him.
    /// While they're running, the whole phone's a drum. Every touch is a hoof, and the better you drum the brighter it gets.
    struct Ride: View {
        let usher: Usher
        let horse: Int
        let spot: Spot
        let still: Bool
        @ScaledMetric(relativeTo: .title) private var type: CGFloat = 1

        private var running: Bool { usher.part.busy }
        private var count: Int? { if case .gate(_, let count) = usher.part { count } else { nil } }
        private var place: Int? { if case .home(_, let place, _) = usher.part { place } else { nil } }

        /// Where his feet are, and how big he is.
        private struct Stand: Equatable { let ground: CGFloat, square: CGFloat }
        private var stand: Stand {
            if place != nil {
                let ground = Verdict.ground(spot)
                return Stand(ground: ground, square: Mount.square(spot, Verdict.room(ground, spot) / CGFloat(40 - Horse.over(usher.badge.day))))
            }
            // Big lettering wants more room under him on a small phone.
            let ground = (spot.size.height * (running || spot.size.height > 760 || type < 1.2 ? 0.64 : 0.58)).rounded()
            return Stand(ground: ground, square: Mount.square(spot, (ground - spot.way.maxY) / 44))
        }

        var body: some View {
            let stand = stand, pose: Horse.Pose = running && count == nil && usher.stride > 0 ? .running(usher.stride) : .standing
            ZStack(alignment: .topLeading) {
                if running { Dash(usher: usher, ground: stand.ground, start: -spot.glass.minX, still: still).across(spot).transition(.opacity) }
                if let place, place != 1 { Dusk(ground: stand.ground, spot: spot).transition(.opacity) }
                // They know where to look as well.
                Mount(horse: horse, rider: usher.badge.day, square: stand.square, ground: stand.ground, pose: pose, eyes: running ? (count == 2 ? .up : .ahead) : nil, spot: spot, still: still)
                switch usher.part {
                case .paddock(let stall): Card(usher: usher, stall: stall, ground: stand.ground, spot: spot).transition(.page)
                case .home(_, let place, _): Verdict(usher: usher, place: place, says: [Remark.home(place, race: usher.race), usher.rival].compactMap(\.self), ground: stand.ground, spot: spot, still: still).transition(.page)
                default: EmptyView()
                }
                if let count { word(count, stand).transition(.opacity) }
                if running { drum }
            }
            .animation(.easeOut(duration: 0.16), value: count)
            .animation(still ? .easeInOut(duration: 0.3) : .spring(response: 0.45, dampingFraction: 0.8), value: stand)
            .animation(.easeInOut(duration: 0.25), value: running)
        }

        /// What to do, one word at a time, over your head.
        private func word(_ count: Int, _ stand: Stand) -> some View {
            let words = [3: "look", 2: "up", 1: "drum"], top = max(spot.top, Look.ceiling) + 6, head = stand.ground - stand.square * CGFloat(40 - Horse.over(usher.badge.day))
            return Nameplate(text: words[count] ?? "").fill(Look.cream).frame(width: spot.size.width - 48, height: max(70, head - top - 10)).offset(x: 24, y: top)
                .shadow(color: .black.opacity(0.5), radius: 8)
                .id(count)
                .accessibilityElement()
                .accessibilityLabel(words[count] ?? "")
        }

        private var drum: some View {
            Thumbs(spot: spot, spare: usher.hands ? [] : [spot.way, spot.way.offsetBy(dx: spot.size.width - spot.way.maxX - spot.way.minX, dy: 0)]) { _, point, time in usher.drummed(at: point, time) }
                .accessibilityElement()
                .accessibilityLabel("Drum")
                .accessibilityHint("Two thumbs, anywhere. The quicker and steadier you are, the harder your horse tries.")
                .accessibilityDirectTouch(true, options: [.silentOnTouch])
                .across(spot)
        }
    }

    /// His name, who else is behind him, and the two things there are to do about it.
    private struct Card: View {
        let usher: Usher
        let stall: Part.Stall
        let ground: CGFloat
        let spot: Spot

        var body: some View {
            VStack(alignment: .leading, spacing: 3) {
                HStack(spacing: 9) {
                    Text(Remark.name(stall.horse)).font(Look.bold(37, .largeTitle)).lineLimit(1).minimumScaleFactor(0.5).shadow(color: .black.opacity(0.55), radius: 6)
                    Lights(colors: stall.others)
                }
                Text(Remark.card(stall.horse)).font(Look.medium(18)).opacity(0.78).fixedSize(horizontal: false, vertical: true).shadow(color: .black.opacity(0.55), radius: 6)
                Spacer(minLength: 6)
                HStack(alignment: .center) {
                    Button { usher.choosing = true } label: { Text("another one").font(Look.medium(18)).underline().foregroundStyle(Look.cream.opacity(0.7)).lineLimit(2).minimumScaleFactor(0.6).frame(minHeight: 54).contentShape(Rectangle()) }
                        .buttonStyle(Pressed())
                        .accessibilityHint("Back to all six")
                    Spacer(minLength: 10)
                    Button(action: usher.press) { Capsuled(text: "they’re off").fixedSize() }.buttonStyle(Pressed())
                        .accessibilityHint("Starts the race for everybody")
                }
            }
            .foregroundStyle(Look.cream)
            .dynamicTypeSize(...DynamicTypeSize.accessibility1)
            .frame(width: spot.size.width - spot.margin * 2, height: spot.size.height - ground - 22 - max(spot.bottom, 16) - 15, alignment: .topLeading)
            .offset(x: spot.margin, y: ground + 22)
        }
    }

    /// One for everybody else who's behind him, in their own colour.
    struct Lights: View {
        let colors: [UInt32]
        var body: some View {
            HStack(spacing: 6) {
                ForEach(Array(colors.enumerated()), id: \.offset) { _, color in Circle().fill(Color(rgb: color)).frame(width: 11, height: 11).shadow(color: Color(rgb: color), radius: 6).transition(.scale) }
            }
            .animation(.spring(response: 0.35, dampingFraction: 0.6), value: colors)
        }
    }

    /// The two of them. When there's nothing going on one of them blinks now and then, and now and then they both look up.
    struct Mount: View {
        let horse: Int
        let rider: Int?
        let square: CGFloat, ground: CGFloat
        var pose = Horse.Pose.standing
        /// Where to look, when there's something to look at.
        var eyes: Horse.Eyes?
        let spot: Spot
        let still: Bool
        @State private var idle = Horse.Eyes.ahead
        @State private var dip = false

        /// Whole dots, and never wider than the phone.
        static func square(_ spot: Spot, _ most: CGFloat) -> CGFloat { spot.whole(min((spot.size.width - 10) / 42, most) * 32) / 32 }

        var body: some View {
            let quiet = eyes == nil
            ZStack(alignment: .topLeading) {
                Shadow(square: square, x: spot.size.width / 2, ground: ground)
                if let drawn = Horse.picture(horse, rider: rider, pose, eyes: eyes ?? idle) {
                    // He moves all in one piece. He doesn't melt from one picture into the next.
                    Image(decorative: drawn, scale: 1).resizable().interpolation(.none).contentTransition(.identity).frame(width: square * 42, height: square * 48)
                        .position(x: spot.size.width / 2 + square * 0.5, y: ground - square * 21 + (quiet && dip ? square / 2 : 0))
                }
            }
            .accessibilityHidden(true)
            .task(id: quiet) {
                (idle, dip) = (.ahead, false)
                while quiet, !still, !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(.random(in: 1.4...3.4)))
                    let up = Int.random(in: 0..<3) == 0
                    idle = up ? .up : .shut
                    try? await Task.sleep(for: .milliseconds(up ? 1100 : 130))
                    idle = .ahead
                    if Bool.random() { dip = true; try? await Task.sleep(for: .milliseconds(300)); dip = false }
                }
            }
        }
    }

    struct Shadow: View {
        let square: CGFloat, x: CGFloat, ground: CGFloat
        var body: some View {
            Ellipse().fill(.black.opacity(0.5)).frame(width: square * 30, height: square * 3.4).blur(radius: 6).position(x: x - square, y: ground + square * 0.3)
        }
    }

    /// The ground going by, and where your thumbs came down.
    private struct Dash: View {
        let usher: Usher
        let ground: CGFloat
        /// Your thumbs are counted from the page, and this goes right across the glass.
        let start: CGFloat
        let still: Bool
        @State private var pace = Pace()

        /// How far he's come.
        private final class Pace {
            private var far = 0.0, clock = 0.0
            func run(_ speed: Double, _ now: TimeInterval) -> Double {
                far += min(0.1, now - clock) * speed
                clock = now
                return far
            }
        }

        var body: some View {
            GeometryReader { space in
                TimelineView(.animation(minimumInterval: 1 / 60)) { _ in
                    let now = CACurrentMediaTime(), loud = usher.drum.loud, far = pace.run(loud * 1500, now), tint = Color(rgb: Horse.mix(usher.me.colorHex, 0xffffff, 0.9))
                    ZStack(alignment: .topLeading) {
                        if loud > 0.02, !still {
                            ForEach(0..<18, id: \.self) { streak($0, space.size.width, far, loud, tint) }
                            ForEach(0..<7, id: \.self) { mark($0, space.size.width, far, loud) }
                        }
                        ForEach(usher.rings.filter { now - $0.when < 0.42 }) { splash(CGPoint(x: $0.at.x + start, y: $0.at.y), max(0, now - $0.when) / 0.42) }
                    }
                }
            }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }

        /// The same eighteen streaks of light, over and over. The near ones are longer, and quicker.
        private func streak(_ i: Int, _ wide: Double, _ far: Double, _ loud: Double, _ tint: Color) -> some View {
            let seed = Double(i) * 0.618034, high = seed.truncatingRemainder(dividingBy: 1), near = 0.45 + 0.55 * (seed * 7.13).truncatingRemainder(dividingBy: 1)
            let long = 60 + 170 * near * loud, lap = wide + 460, along = (seed * 977 + far * near).truncatingRemainder(dividingBy: lap)
            return Capsule().fill(LinearGradient(colors: [tint, .clear], startPoint: .leading, endPoint: .trailing)).frame(width: long, height: 2 + 3 * near)
                .position(x: wide + long / 2 - along, y: ground * (0.1 + 0.86 * high)).opacity(loud * near)
        }

        /// Something on the ground to go past.
        private func mark(_ i: Int, _ wide: Double, _ far: Double, _ loud: Double) -> some View {
            let lap = wide + 160, along = (Double(i) * lap / 7 + far).truncatingRemainder(dividingBy: lap)
            return Capsule().fill(LookUp.night).frame(width: 46, height: 5).position(x: wide + 83 - along, y: ground + 11.5).opacity(0.4 * min(1, loud * 2))
        }

        private func splash(_ at: CGPoint, _ age: Double) -> some View {
            let wide = 60 + 124 * (1 - pow(1 - age, 2))
            return Circle().fill(RadialGradient(colors: [.white.opacity(0.5), .white.opacity(0.1)], center: .center, startRadius: 0, endRadius: wide / 2))
                .overlay { Circle().strokeBorder(.white.opacity(0.75), lineWidth: 2.5) }
                .frame(width: wide, height: wide).position(at).opacity(1 - age)
        }
    }
}
#endif
