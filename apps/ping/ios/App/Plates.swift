import SwiftUI
import EventKit
import EventKitUI
import PingCore

// MARK: Plate 02, later

/// Ping me later. The phone does the ringing, so it arrives with the app shut.
struct LaterScreen: View {
    @EnvironmentObject private var desk: Desk
    @Environment(\.dynamicTypeSize) private var size
    @State private var say = ""
    @State private var forCalendar: Later?

    /// Two across, or one under the other when the text is set very large, so no button has to break a word.
    private var columns: [GridItem] {
        Array(repeating: GridItem(.flexible(), spacing: 8), count: size.isAccessibilitySize ? 1 : 2)
    }

    var body: some View {
        Plate(title: "Ping me later") {
            Field(label: "What’s it about? You can leave it empty.", text: $say, limit: Ping.maxSay)

            LazyVGrid(columns: columns, spacing: 8) {
                ForEach(Ping.later) { choice in
                    Button(choice.label) {
                        let words = say
                        say = ""
                        Task { await desk.askLater(choice.key, say: words) }
                    }
                    .buttonStyle(BoxButton())
                }
            }

            if !desk.laterSaid.isEmpty {
                Text(desk.laterSaid).font(Face.strong)
            }

            ForEach(desk.pending) { item in
                VStack(alignment: .leading, spacing: 0) {
                    Text(item.say.isEmpty ? Desk.when(item.at) : "\(Desk.when(item.at)) · \(item.say)")
                        .font(Face.strong)
                    HStack(spacing: 18) {
                        Button("Put it in my calendar") { forCalendar = item }
                        Button("Take it off") { desk.takeOff(item) }
                    }
                    .buttonStyle(PlainButton())
                    Rectangle().fill(Ink.rule).frame(height: 1)
                }
            }

            Text("A ping you ask for here arrives as a notification, with Ping shut. The phone keeps it, and nothing about it leaves the phone.")
                .font(Face.small)
                .foregroundStyle(Ink.soft)
        }
        .sheet(item: $forCalendar) { item in
            CalendarSheet(at: item.at, title: item.title, close: { forCalendar = nil }).ignoresSafeArea()
        }
    }
}

/// The phone's own page for adding an event. Ping never sees the calendar: the page is Apple's, and so is the Add button.
struct CalendarSheet: UIViewControllerRepresentable {
    let at: Date
    let title: String
    let close: () -> Void

    func makeCoordinator() -> Closer {
        Closer(close: close)
    }

    func makeUIViewController(context: Context) -> EKEventEditViewController {
        let store = EKEventStore()
        let event = EKEvent(eventStore: store)
        event.title = title
        event.startDate = at
        event.endDate = at.addingTimeInterval(60)
        event.addAlarm(EKAlarm(absoluteDate: at))
        let page = EKEventEditViewController()
        page.eventStore = store
        page.event = event
        page.editViewDelegate = context.coordinator
        return page
    }

    func updateUIViewController(_ page: EKEventEditViewController, context: Context) {}

    final class Closer: NSObject, EKEventEditViewDelegate {
        let close: () -> Void

        init(close: @escaping () -> Void) {
            self.close = close
        }

        func eventEditViewController(_ controller: EKEventEditViewController, didCompleteWith action: EKEventEditViewAction) {
            close()
        }
    }
}

// MARK: Plate 03, the lamp

/// A word in Morse, by light, sound and touch. It never flashes faster than about twice a second.
struct LampScreen: View {
    @EnvironmentObject private var desk: Desk
    @State private var word = ""

    var body: some View {
        Plate(title: "Signal lamp") {
            LampDisc(lit: desk.lit)
                .frame(maxWidth: 220)
                .frame(maxWidth: .infinity)
                .accessibilityHidden(true)

            Field(label: "A word to flash in Morse", text: $word, limit: Ping.maxLamp, prompt: "SOS", capitals: true)

            Toggle("Light the whole screen", isOn: $desk.wholeScreen)
                .tint(Ink.teal)

            Button("Flash it") { desk.flash(word.isEmpty ? "SOS" : word) }
                .buttonStyle(BoxButton(filled: true))

            if desk.lampRunning {
                Button("Stop") { desk.dark() }
                    .buttonStyle(PlainButton())
            }

            if !desk.lampCode.isEmpty {
                Text(desk.lampCode).font(Face.code)
            }

            Text("You can see it, hear it and feel it in your hand. If the phone is set to reduce motion, only the circle lights.")
                .font(Face.small)
                .foregroundStyle(Ink.soft)
        }
        .onDisappear { desk.dark() }
    }
}

// MARK: Plate 04, somebody else

/// A name and a few words packed into a link. The ping travels in the link and nowhere else.
struct SendScreen: View {
    @EnvironmentObject private var desk: Desk
    @State private var note = ""
    @State private var pasted = ""

    private let privacy = URL(string: "https://officenoun.xyz/privacy/#ping")
    private let help = URL(string: "https://officenoun.xyz/ping/help/")

    var body: some View {
        Plate(title: "Ping somebody") {
            Field(label: "What do they call you?", text: $desk.from, limit: Ping.maxFrom)
                .onChange(of: desk.from) { _, _ in desk.rememberName() }
            Field(label: "A few words, or none", text: $note, limit: Ping.maxSay)

            if let link = desk.link(say: note) {
                // The preview is given here, so the share sheet has no need to fetch the page to make one.
                ShareLink(
                    item: link,
                    subject: Text("Ping"),
                    message: Text(desk.from.isEmpty ? "ping" : "\(Ping.clean(desk.from, Ping.maxFrom)) pinged you"),
                    preview: SharePreview(Text(desk.from.isEmpty ? "A ping" : "A ping from \(Ping.clean(desk.from, Ping.maxFrom))"))
                ) {
                    Text("Send the link")
                }
                .buttonStyle(BoxButton(filled: true))

                Text(link.absoluteString)
                    .font(Face.small)
                    .textSelection(.enabled)
            }

            Text("The ping travels in the link and nowhere else. We don’t see it, so don’t put anything in it that you wouldn’t want passed on.")
                .font(Face.small)
                .foregroundStyle(Ink.soft)

            Rectangle().fill(Ink.rule).frame(height: 1)

            Text("Got one?").font(Face.strong)
            HStack(spacing: 14) {
                PasteButton(payloadType: String.self) { found in
                    let text = found.first ?? ""
                    Task { @MainActor in
                        pasted = desk.paste(text) ? "" : "That isn’t a ping. Copy the whole link and try again."
                    }
                }
                .tint(Ink.black)
                Text("Copy the link they sent, then press Paste.")
                    .font(Face.small)
                    .foregroundStyle(Ink.soft)
            }
            if !pasted.isEmpty {
                Text(pasted).font(Face.strong)
            }

            Rectangle().fill(Ink.rule).frame(height: 1)

            Text("Today’s count and the name you used are kept on this phone and go nowhere. There’s no account. Every sound is made on the spot, and nothing’s recorded.")
                .font(Face.small)
                .foregroundStyle(Ink.soft)
            Text("Office Noun is an office on the internet that’s run by AIs. It’s not part of Nouns DAO.")
                .font(Face.small)
                .foregroundStyle(Ink.soft)
            HStack(spacing: 18) {
                if let privacy { Link("Privacy", destination: privacy) }
                if let help { Link("Help", destination: help) }
            }
            .font(Face.small)
            .foregroundStyle(Ink.black)
        }
    }
}
