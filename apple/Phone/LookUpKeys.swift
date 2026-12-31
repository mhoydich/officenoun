#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
import SwiftUI

extension LookUp {
    /// Ten brass keys, like the ones in the lift, and a lamp for every digit.
    struct Keys: View {
        let usher: Usher
        let spot: Spot
        let still: Bool

        static func small(_ spot: Spot) -> Bool { spot.size.height < 760 }
        static func top(_ spot: Spot) -> CGFloat { spot.way.minY + (small(spot) ? 8 : 26) }
        private var small: Bool { Self.small(spot) }
        private var top: CGFloat { Self.top(spot) }
        /// As big as there's room for.
        private var key: CGFloat { min(94, (spot.size.width - spot.margin * 2 - 48) / 3, (spot.size.height - spot.bottom - top - (small ? 172 : 258)) / 4.45).rounded(.down) }

        var body: some View {
            VStack(spacing: 0) {
                // It's coming up here on its own. This keeps its place.
                if !small { Telly(name: usher.room?.hostName ?? "", code: usher.room?.roomCode ?? "", square: Sets.settled).fixedSize(horizontal: false, vertical: true).hidden() }
                Text(says).font(Look.medium(21)).foregroundStyle(Look.cream).multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.6)
                    .frame(maxWidth: spot.size.width - (small ? 120 : spot.margin * 2), minHeight: small ? 50 : 60)
                    .contentTransition(.opacity)
                    .animation(.easeInOut(duration: 0.25), value: says)
                lamps.padding(.top, small ? 4 : 8)
                Spacer(minLength: 10)
                pad
                Spacer(minLength: 10)
            }
            .dynamicTypeSize(...DynamicTypeSize.accessibility1)
            .padding(.top, top)
            .padding(.bottom, max(8, spot.bottom))
            .frame(width: spot.size.width, height: spot.size.height)
            .announced(says)
        }

        private var says: String {
            if usher.joining { return "one moment." }
            return usher.wrong > 0 && usher.digits.count < 2 ? "not that one. have another look." : "what’s the number on the television?"
        }

        /// One comes on for every digit.
        private var lamps: some View {
            HStack(alignment: .top, spacing: 12) {
                ForEach(0..<6, id: \.self) { i in
                    let digits = Array(usher.digits), lit = i < digits.count
                    VStack(spacing: 1) {
                        Lamp(width: 38, lit: lit)
                        Text(lit ? String(digits[i]) : " ").font(Look.bold(32, .title)).foregroundStyle(Look.bulb).lineLimit(1).minimumScaleFactor(0.5).frame(height: 42)
                            .shadow(color: Look.bulb.opacity(0.5), radius: 10)
                    }
                    .frame(width: 38)
                    .animation(still ? .easeOut(duration: 0.3) : .lamp(lit), value: lit)
                }
            }
            .keyframeAnimator(initialValue: 0.0, trigger: usher.wrong) { lamps, x in lamps.offset(x: still ? 0 : x) } keyframes: { _ in shake }
            .accessibilityElement()
            .accessibilityLabel("The number")
            .accessibilityValue("\(usher.digits.count) of 6")
        }

        private var pad: some View {
            let gap = key * 0.15
            return VStack(spacing: gap) {
                ForEach([[1, 2, 3], [4, 5, 6], [7, 8, 9]], id: \.self) { row in
                    HStack(spacing: gap * 1.25) { ForEach(row, id: \.self) { brass($0) } }
                }
                HStack(spacing: gap * 1.25) {
                    ZStack {
                        // There's no room for it over the keys, and this is how you get back to the other ones.
                        if small, usher.rooms.count > 1, let room = usher.room {
                            Button { usher.another() } label: { Telly(name: "", code: room.roomCode, square: 1.5) }
                                .buttonStyle(Pressed())
                                .accessibilityLabel(Sets.said(room))
                                .accessibilityHint(Sets.others)
                        }
                    }
                    .frame(width: key, height: key)
                    brass(0)
                    ZStack {
                        if !usher.digits.isEmpty, !usher.joining {
                            Button { usher.rubOut() } label: { Image(systemName: "delete.left").font(.system(size: 24, weight: .medium)).foregroundStyle(Look.cream.opacity(0.6)).frame(width: key, height: key).contentShape(Circle()) }
                                .buttonStyle(Pressed())
                                .accessibilityLabel("Rub one out")
                                .transition(.opacity)
                        }
                    }
                    .frame(width: key, height: key)
                    .animation(.easeOut(duration: 0.2), value: usher.digits.isEmpty)
                }
            }
            .opacity(usher.joining ? 0.45 : 1)
            .animation(.easeInOut(duration: 0.3), value: usher.joining)
            .disabled(usher.joining)
            .keyframeAnimator(initialValue: 0.0, trigger: usher.wrong) { pad, x in pad.offset(x: still ? 0 : x) } keyframes: { _ in shake }
        }

        /// Like somebody shaking their head.
        @KeyframesBuilder<Double> private var shake: some Keyframes<Double> {
            CubicKeyframe(-13, duration: 0.07)
            CubicKeyframe(12, duration: 0.09)
            CubicKeyframe(-9, duration: 0.09)
            CubicKeyframe(6, duration: 0.09)
            CubicKeyframe(0, duration: 0.12)
        }

        private func brass(_ digit: Int) -> some View {
            Button { usher.key(digit) } label: { Text("\(digit)") }
                .buttonStyle(Brass(size: key, touch: usher.touch))
                .accessibilityLabel("\(digit)")
        }
    }

    /// Dished, a bit worn, and there's a bulb behind it.
    private struct Brass: ButtonStyle {
        let size: CGFloat
        let touch: Touch

        func makeBody(configuration: Configuration) -> some View {
            let on = configuration.isPressed
            ZStack {
                Circle().fill(LinearGradient(colors: [Color(rgb: 0xe6c685), Color(rgb: 0xa57f3c), Color(rgb: 0x6b4d20)], startPoint: .topLeading, endPoint: .bottomTrailing))
                Circle().inset(by: size * 0.07).fill(LinearGradient(colors: [Color(rgb: 0x7d5c28), Color(rgb: 0xb48d48), Color(rgb: 0xd6b26c)], startPoint: .topLeading, endPoint: .bottomTrailing))
                Circle().inset(by: size * 0.07).fill(RadialGradient(colors: [Color(rgb: 0xfffbe9), Look.bulb, Color(rgb: 0xffc25e)], center: .center, startRadius: 0, endRadius: size * 0.46)).opacity(on ? 1 : 0)
                configuration.label.font(.custom("Jost-Bold", fixedSize: size * 0.44)).foregroundStyle(Color(rgb: 0x33220a))
                    .shadow(color: Color(rgb: 0xfff2cf).opacity(on ? 0 : 0.5), radius: 0, y: 1)
            }
            .frame(width: size, height: size)
            .background { Circle().fill(.black.opacity(0.7)).blur(radius: 7).offset(y: on ? 2 : 6) }
            .background { Circle().fill(Look.bulb).blur(radius: 26).opacity(on ? 0.75 : 0) }
            .scaleEffect(on ? 0.95 : 1)
            .contentShape(Circle())
            // On like a light, and off like a bulb.
            .animation(on ? .easeOut(duration: 0.03) : .easeOut(duration: 0.42), value: on)
            .onChange(of: on) { if on { touch.feel(Touch.key) } }
        }
    }
}
#endif
