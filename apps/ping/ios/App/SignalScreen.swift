import SwiftUI
import PingCore

/// Plate 01. Press the circle and a ring goes out, it sounds, and the desk says a line. Hold it for a long one.
struct SignalScreen: View {
    @EnvironmentObject private var desk: Desk
    @Environment(\.accessibilityReduceMotion) private var calm

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 10) {
                if let got = desk.arrived { ArrivedCard(got: got) }
                poster
                Text("Press the circle. Hold it for a long one.")
                    .font(Face.small)
                    .foregroundStyle(Ink.soft)
                    .padding(.horizontal, 16)
            }
            .padding(.bottom, 16)
            .frame(maxWidth: 560)
            .frame(maxWidth: .infinity)
        }
    }

    /// How far out the ring is, from 0 to 1, or -1 when nothing's moving.
    private func pulse(at now: Date) -> Double {
        guard let pulse = desk.pulse else { return -1 }
        if calm { return 0.01 }
        let turns = now.timeIntervalSince(pulse.start) / 0.72
        return turns < 0 || turns >= Double(pulse.times) ? -1 : turns.truncatingRemainder(dividingBy: 1)
    }

    private var poster: some View {
        ZStack {
            PosterPaper()
            TimelineView(.animation(minimumInterval: nil, paused: desk.pulse == nil)) { timeline in
                PosterInk(pulse: pulse(at: timeline.date), lit: desk.lit, count: desk.today)
            }
            GeometryReader { sheet in
                let scale = sheet.size.width / Poster.wide
                Circle()
                    .fill(Color.clear)
                    .contentShape(Circle())
                    .frame(width: 1020 * scale, height: 1020 * scale)
                    .position(x: Poster.midX * scale, y: Poster.midY * scale)
                    .onTapGesture { desk.ping(long: false) }
                    .onLongPressGesture(minimumDuration: 0.52) { desk.ping(long: true) }
                    .accessibilityElement()
                    .accessibilityLabel("Send a ping")
                    .accessibilityValue(desk.today == 0 ? "None yet today" : "\(desk.today) today. \(desk.said)")
                    .accessibilityAddTraits(.isButton)
                    .accessibilityAction { desk.ping(long: false) }
                    .accessibilityAction(named: "Send a long one") { desk.ping(long: true) }

                Text(desk.said)
                    .font(.system(size: max(15, 46 * scale), weight: .bold))
                    .lineLimit(1)
                    .minimumScaleFactor(0.5)
                    .frame(width: (Poster.wide - 192) * scale, alignment: .leading)
                    .position(x: Poster.midX * scale, y: 1288 * scale)
                    .accessibilityHidden(true)
            }
        }
        .aspectRatio(Poster.wide / Poster.tall, contentMode: .fit)
    }
}

/// A ping somebody sent in a link. Anybody can type a name, and the card says so.
struct ArrivedCard: View {
    @EnvironmentObject private var desk: Desk
    let got: Ping.Arrived

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(got.from.isEmpty ? "Somebody pinged you" : "A ping from \(got.from)")
                .font(Face.title)
                .accessibilityAddTraits(.isHeader)
            Text(got.say.isEmpty ? "No words. Only the ping." : "They say: \(got.say)")
            Button("Hear it") { desk.hear() }
                .buttonStyle(BoxButton(filled: true))
            Text("Anybody can type a name, so take it as a name and not as proof.")
                .font(Face.small)
                .foregroundStyle(Ink.soft)
            Button("Put it away") { desk.arrived = nil }
                .buttonStyle(PlainButton())
        }
        .font(Face.body)
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Ink.card)
        .overlay(Rectangle().strokeBorder(Ink.black, lineWidth: 2))
        .padding(.horizontal, 16)
        .padding(.top, 6)
    }
}
