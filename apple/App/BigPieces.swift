import SwiftUI

// What all five pictures are made of. Focus is light: wherever the remote's pointing, that's where the lamp's on.

private struct AimedKey: EnvironmentKey { static let defaultValue = false }
private struct PushedKey: EnvironmentKey { static let defaultValue = false }
private struct BigRoomKey: EnvironmentKey { static let defaultValue: Namespace.ID? = nil }
extension EnvironmentValues {
    /// The remote's pointing at this, or the mouse is.
    var aimed: Bool { get { self[AimedKey.self] } set { self[AimedKey.self] = newValue } }
    /// And somebody's pressing it.
    var pushed: Bool { get { self[PushedKey.self] } set { self[PushedKey.self] = newValue } }
    var bigRoom: Namespace.ID? { get { self[BigRoomKey.self] } set { self[BigRoomKey.self] = newValue } }
}

/// Something to press. It doesn't draw anything of its own: it tells what's in it that it's being pointed at, and what's in it puts its light on.
/// `name` is what the tests and the films call it, `says` is what's read out, and `first` is where the remote starts.
struct BigButton<Inside: View>: View {
    let name: String
    var says: String?
    var first = false
    let act: () -> Void
    @ViewBuilder let inside: Inside
    @Environment(\.bigRoom) private var room

    var body: some View {
        let button = Button(action: act) { inside }.buttonStyle(Light(name: name)).focusEffectDisabled().accessibilityLabel(says ?? name).accessibilityIdentifier(name)
        #if os(tvOS)
        if let room { button.prefersDefaultFocus(first, in: room) } else { button }
        #else
        button
        #endif
    }

    private struct Light: ButtonStyle {
        let name: String
        func makeBody(configuration: Configuration) -> some View { Told(name: name, configuration: configuration) }
    }

    private struct Told: View {
        let name: String
        let configuration: ButtonStyleConfiguration
        @Environment(\.isFocused) private var focused
        @Environment(\.isEnabled) private var enabled
        @State private var over = false
        #if STATION_RENDER
        @ObservedObject private var pretend = Pretend.shared
        #endif

        private var aimed: Bool {
            #if STATION_RENDER
            if pretend.at == name { return true }
            #endif
            return focused || over
        }
        private var pushed: Bool {
            #if STATION_RENDER
            if pretend.at == name, pretend.pushed { return true }
            #endif
            return configuration.isPressed
        }

        var body: some View {
            configuration.label
                .environment(\.aimed, enabled && aimed)
                .environment(\.pushed, enabled && pushed)
                .contentShape(Rectangle())
                #if os(macOS)
                .onHover { over = $0 }
                #endif
        }
    }
}

#if STATION_RENDER
/// Films haven't got a remote, so they say what it would be pointing at.
@MainActor
final class Pretend: ObservableObject {
    static let shared = Pretend()
    @Published var at: String?
    @Published var pushed = false
    /// As if somebody had asked for less moving about.
    var still = false
}
#endif

/// The brass lamp that hangs over things. Put it where its bulb should be: it's drawn upwards from there.
struct BigLamp: View {
    var width: CGFloat = 240
    let lit: Bool
    var tint = Look.bulb

    var body: some View {
        VStack(spacing: 0) {
            Rectangle().fill(Look.brass.opacity(0.75)).frame(width: 6, height: 26)
            RoundedRectangle(cornerRadius: 3).fill(LinearGradient(colors: [Look.gilt, Look.brass, Color(rgb: 0x8a6a34)], startPoint: .top, endPoint: .bottom)).frame(width: width, height: 16)
            Rectangle().fill(tint).frame(width: width - 20, height: 4).opacity(lit ? 1 : 0).shadow(color: tint.opacity(0.9), radius: 14, y: 6)
        }
        .brightness(lit ? 0 : -0.28)
        .animation(.lamp(lit), value: lit)
        .accessibilityHidden(true)
    }
}

/// Some light on something dark, from a lamp or a phone. It's only laid over what's there: adding light up looks the same in here, and an old television can't do much of it.
struct BigGlow: View {
    let size: CGSize
    var color: UInt32 = 0xffc98a
    /// How much of it there is.
    let much: Double

    var body: some View {
        ZStack { if let fall = BigSoft.fall { Image(decorative: fall, scale: 1).renderingMode(.template).resizable().interpolation(.medium).foregroundStyle(Color(rgb: color)) } }
            .frame(width: size.width, height: size.height)
            .opacity(much)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}

/// Something in squares, with only so much light on it. Its shadow's always there, and it comes up out of that, which is less work for an old television than changing its colours.
struct BigShaded: View {
    let image: CGImage?
    let size: CGSize
    let light: Double
    var shade: UInt32 = 0x08080c

    var body: some View {
        if let image {
            let one = Image(decorative: image, scale: 1).resizable().interpolation(.none)
            ZStack {
                // Always, even in full light, or for a moment on the way up to it you could see the wall through them.
                one.renderingMode(.template).foregroundStyle(Color(rgb: shade)).contentTransition(.identity)
                one.contentTransition(.identity).opacity(min(1, max(0, light)))
            }
            .frame(width: size.width, height: size.height)
        }
    }
}

/// The museum's own wall and floor, with nothing on it yet.
struct BigWall: View {
    var paint: UInt32 = 0x17131a
    /// Where the wall stops and the boards start.
    var floor: CGFloat = 936

    var body: some View {
        let wide = Big.size.width + Big.spill * 2, tall = Big.size.height + Big.spill * 2
        ZStack(alignment: .top) {
            Color(rgb: paint)
            Look.boards.frame(height: tall - floor - Big.spill).overlay(alignment: .top) { Look.edge.opacity(0.5).frame(height: 5) }.offset(y: floor + Big.spill)
            // Plaster. Without it, light falling off a dark wall shows up in rings on a good screen.
            if let plaster = Look.plaster { Image(decorative: plaster, scale: 1).resizable(resizingMode: .tile).blendMode(.overlay).opacity(0.1) }
        }
        .frame(width: wide, height: tall)
        .frame(width: Big.size.width, height: Big.size.height)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// Words as big as they'll go in the room there is, measured by their ink.
struct BigWords: View {
    let text: String
    let size: CGSize
    var color = Look.cream

    var body: some View {
        Nameplate(text: text).fill(color).frame(width: size.width, height: size.height)
            .accessibilityElement()
            .accessibilityLabel(text)
    }
}

/// The number to get in with, for anybody who's only just come. It goes wherever there's a moment to use it, in the same corner every time.
struct BigNumber: View {
    let evening: Evening
    /// It's on something bright, so it's dark.
    var ink = false
    /// How much of the corner it wants to itself.
    static let room: CGFloat = 330

    var body: some View {
        if let door = evening.door {
            VStack(alignment: .trailing, spacing: 0) {
                Text(Big.number(door.number)).font(Big.bold(54)).monospacedDigit().foregroundStyle(ink ? Look.ink : Look.gilt)
                Text("to come in").font(Big.medium(36)).foregroundStyle(ink ? Look.ink.opacity(0.75) : Look.cream.opacity(0.6))
            }
            .fixedSize()
            .frame(width: Big.size.width - Big.side * 2, height: Big.size.height - Big.edge * 2, alignment: .topTrailing)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("The number to come in with is \(door.number.map(String.init).joined(separator: " "))")
        }
    }
}

/// The only kind of button with words on it. It's cream when the remote's on it, and only words when it isn't.
struct BigPlate: View {
    let text: String
    var size: CGFloat = 44
    @Environment(\.aimed) private var aimed
    @Environment(\.pushed) private var pushed

    var body: some View {
        Text(text).font(Big.bold(size)).lineLimit(1).fixedSize()
            .foregroundStyle(aimed ? Look.ink : Look.cream)
            .padding(.horizontal, size * 0.8).frame(height: size * 1.75)
            // It comes on all at once, like a lamp. Halfway between the two, nobody could read the words.
            .background { Capsule(style: .circular).fill(aimed ? Look.cream : .clear).shadow(color: aimed ? Look.bulb.opacity(0.5) : .clear, radius: 30) }
            .overlay { Capsule(style: .circular).strokeBorder(Look.cream.opacity(aimed ? 0 : 0.35), lineWidth: 2) }
            .transaction { $0.animation = nil }
            .scaleEffect(pushed ? 0.96 : 1)
            .animation(.easeOut(duration: 0.08), value: pushed)
    }
}

/// Whatever's next. There's only ever one, and it's always in the same corner, so nobody has to go looking for it.
struct BigNext: View {
    let name: String, words: String
    var says: String?
    var first = true
    /// Set it and the remote goes there by itself.
    var going: FocusState<Bool>.Binding?
    let act: () -> Void

    var body: some View {
        let button = BigButton(name: name, says: says ?? words, first: first, act: act) { BigPlate(text: words) }
        ZStack { if let going { button.focused(going) } else { button } }
            .frame(width: Big.size.width - Big.side * 2, height: 84, alignment: .trailing)
            // Down gets you there from anywhere along the way.
            .focusSection()
            .position(x: Big.size.width / 2, y: Big.foot)
            .frame(width: Big.size.width, height: Big.size.height)
    }
}

extension View {
    /// Read out when it changes, if this television reads things out.
    func saidAloud(_ words: String) -> some View { modifier(SaidAloud(words: words)) }
}

private struct SaidAloud: ViewModifier {
    let words: String
    @Environment(\.accessibilityVoiceOverEnabled) private var spoken

    func body(content: Content) -> some View {
        content.task(id: words) {
            guard spoken, !words.isEmpty else { return }
            try? await Task.sleep(for: .seconds(0.6))
            if !Task.isCancelled { AccessibilityNotification.Announcement(words).post() }
        }
    }
}
