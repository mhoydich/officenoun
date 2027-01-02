#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
import SwiftUI

extension LookUp {
    /// Who you are on the television. It's filled in already.
    struct Mirror: View {
        let usher: Usher
        /// You've said that's you, and now you're looking up.
        let up: Bool
        let spot: Spot
        let still: Bool
        @State private var way = 1
        @State private var pull: CGFloat = 0
        @GestureState private var pulling = false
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
            .gesture(DragGesture(minimumDistance: 14).updating($pulling) { _, on, _ in on = true }.onChanged { if !up { pull = $0.translation.width } }.onEnded { swiped($0) }, including: up ? .none : .all)
            .onChange(of: pulling) { if !pulling, pull != 0 { withAnimation(.spring(response: 0.35, dampingFraction: 0.8)) { pull = 0 } } }
            .animation(.easeInOut(duration: 0.35), value: up)
            .animation(.easeOut(duration: 0.2), value: keyboard)
            .onAppear { name = usher.badge.typed ?? "" }
        }

        /// Whoever it is, as big as they go, with their feet on the label.
        private var somebody: some View {
            let off = spot.glass.width * CGFloat(way), slide = AnyTransition.asymmetric(insertion: .offset(x: off), removal: .offset(x: -off))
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
#endif
