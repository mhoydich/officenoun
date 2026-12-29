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
                    .animation(.lamp(lit), value: lit)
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
                    Color.clear.frame(width: key, height: key)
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

    /// Who you are on the television. It's filled in already.
    struct Mirror: View {
        let usher: Usher
        /// You've said that's you, and now you're looking up.
        let up: Bool
        let spot: Spot
        let still: Bool
        @State private var way = 1
        @State private var pull: CGFloat = 0
        @State private var name = ""
        @State private var gone = false
        @FocusState private var typing: Bool
        @ScaledMetric(relativeTo: .title) private var type: CGFloat = 1

        /// The keyboard's the only thing that takes that much of the page.
        private var keyboard: Bool { typing || spot.bottom > 100 }
        private var tag: CGFloat { 74 * min(1.3, type) }
        private var ground: CGFloat { min(spot.size.height * 0.62, spot.size.height - spot.bottom - tag - (spot.bottom > 100 ? 14 : 150)) }
        private var side: CGFloat { spot.whole(min(spot.size.width - 24, (ground - spot.lamp.y - 34) * 32 / 29)) }

        var body: some View {
            ZStack(alignment: .topLeading) {
                Lamp(width: spot.tube * 0.7, lit: true).position(x: spot.lamp.x, y: spot.lamp.y - 6).opacity(up ? 0 : 1)
                somebody
                if up { words } else {
                    label.frame(width: spot.size.width - spot.margin * 2, height: tag).offset(x: spot.margin, y: ground).transition(.opacity)
                    if !keyboard { foot.transition(.opacity) }
                }
            }
            .frame(width: spot.size.width, height: spot.size.height, alignment: .topLeading)
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 14).onChanged { if !up { pull = $0.translation.width } }.onEnded { swiped($0) }, including: up ? .none : .all)
            .animation(.easeInOut(duration: 0.35), value: up)
            .animation(.easeOut(duration: 0.2), value: keyboard)
            .onAppear { name = usher.badge.typed ?? "" }
        }

        /// Whoever it is, as big as they go, with their feet on the label.
        private var somebody: some View {
            let off = spot.size.width * CGFloat(way), slide = AnyTransition.asymmetric(insertion: .offset(x: off), removal: .offset(x: -off))
            return ZStack {
                Group {
                    // When they look up, so will you.
                    if up, let looking = Horse.noun(usher.badge.day) { Image(decorative: looking, scale: 1).resizable().interpolation(.none).frame(width: side, height: side) } else {
                        Figure(poses: Cast.visitor(on: usher.badge.day), side: side, walking: pull != 0 && !still, lit: true, asleep: false, still: still, hops: false)
                    }
                }
                .id(usher.badge.day)
                .transition(still ? .opacity : slide)
            }
            .offset(x: pull)
            .frame(width: side, height: side)
            .position(x: spot.size.width / 2, y: (up ? spot.size.height : ground) - side / 2)
            .onTapGesture { change(1) }
            .accessibilityElement()
            .accessibilityLabel("You, on the television")
            .accessibilityValue(usher.badge.name)
            .accessibilityHint("Swipe up or down to be somebody else")
            .accessibilityAdjustableAction { change($0 == .increment ? 1 : -1) }
            .accessibilityHidden(up)
        }

        private func swiped(_ move: DragGesture.Value) {
            guard !up else { return }
            let far = move.predictedEndTranslation.width
            if abs(far) > spot.size.width * 0.3 { change(far < 0 ? 1 : -1) } else { withAnimation(.spring(response: 0.35, dampingFraction: 0.8)) { pull = 0 } }
        }
        private func change(_ way: Int) {
            guard !up else { return }
            self.way = way
            withAnimation(still ? .easeOut(duration: 0.2) : .spring(response: 0.42, dampingFraction: 0.86)) { usher.somebodyElse(way); pull = 0 }
        }

        /// Touch it and write your own.
        private var label: some View {
            TextField("", text: $name, prompt: Text(usher.badge.department).foregroundStyle(typing ? Look.pencil.opacity(0.5) : Look.ink))
                .font(Look.bold(name.count > 13 ? 27 : 36, .title))
                .foregroundStyle(Look.ink)
                .tint(Look.rust)
                .multilineTextAlignment(.center)
                .textInputAutocapitalization(.words)
                .autocorrectionDisabled()
                .submitLabel(.done)
                .focused($typing)
                .padding(.horizontal, 14)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background { Rectangle().fill(LinearGradient(colors: [Color(rgb: 0xfdf3dd), Color(rgb: 0xecdcbf)], startPoint: .top, endPoint: .bottom)).shadow(color: .black.opacity(0.5), radius: 8, y: 5) }
                .dynamicTypeSize(...DynamicTypeSize.accessibility1)
                .accessibilityLabel("Your name")
                .onChange(of: name) {
                    if name.count > Badge.letters { name = String(name.prefix(Badge.letters)) }
                    usher.called(name)
                }
        }

        private var foot: some View {
            HStack(alignment: .center, spacing: 14) {
                Text(usher.taken ? "there’s another \(usher.badge.name.lowercased()) in here." : "swipe to be somebody else.").font(Look.medium(18)).foregroundStyle(Look.cream.opacity(0.85))
                    .shadow(color: .black.opacity(0.6), radius: 5).lineLimit(2).minimumScaleFactor(0.5).frame(maxWidth: .infinity, maxHeight: 64, alignment: .leading)
                Button { usher.press() } label: { Capsuled(text: "that’s me").fixedSize() }.buttonStyle(Pressed())
            }
            .dynamicTypeSize(...DynamicTypeSize.accessibility1)
            .padding(.horizontal, spot.margin)
            .frame(width: spot.size.width, height: spot.size.height - max(spot.bottom, 16) - 15, alignment: .bottom)
        }

        /// As big as they'll go, and then up they go.
        private var words: some View {
            let top = max(spot.top, Look.ceiling), page = CGRect(x: 18, y: top + 6, width: spot.size.width - 36, height: spot.size.height - side - top - 18)
            return Nameplate(text: "look up").fill(Look.ink)
                .frame(width: page.width, height: page.height)
                .offset(x: page.minX, y: page.minY)
                .offset(y: gone && !still ? -page.maxY - 40 : 0)
                .opacity(gone && still ? 0 : 1)
                .transition(.scale(scale: still ? 1 : 1.12, anchor: .center).combined(with: .opacity))
                .task {
                    try? await Task.sleep(for: .seconds(1.55))
                    withAnimation(.easeIn(duration: 0.5)) { gone = true }
                }
                .accessibilityElement()
                .accessibilityLabel("Look up")
                .announced("Look up")
        }
    }
}
