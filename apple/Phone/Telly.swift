import AVFoundation
import Network
import SwiftUI

/// A small set, with what's on under it. Touch it and it's the whole phone.
struct Telly<Picture: View>: View {
    let showing: Showing
    let size: CGSize
    /// How tall the words under it can be, or as tall as they like.
    let caption: CGFloat?
    @ViewBuilder let picture: Picture
    let act: () -> Void

    private var name: String { showing.channel?.name ?? "The lecture hall" }
    /// Who made it, if somebody did, and what's after it.
    private var small: String? {
        let words = [showing.by.map { "by " + $0 }, showing.next.map { "then " + $0 }].compactMap(\.self)
        return words.isEmpty ? nil : words.joined(separator: ", ")
    }

    /// With only the one there's nothing to tell it from, and a two makes you wonder where the other one went.
    private var channel: Channel? { Lobby.everything.count > 1 ? showing.channel : nil }

    private var spoken: String {
        var words = name + (channel.map { ", channel \($0 == .office ? "one" : "two")" } ?? "") + ". "
        words += showing.title.map { "On now, \($0)" } ?? "I can’t tell what’s on"
        if let by = showing.by { words += ", by \(by)" }
        if let next = showing.next { words += ". Next, \(next)" }
        return words
    }

    var body: some View {
        Button(action: act) {
            VStack(alignment: .leading, spacing: 0) {
                picture
                    .frame(width: size.width, height: size.height)
                    .overlay(alignment: .topTrailing) {
                        // The film never hangs a picture in this corner, and nothing goes over a picture.
                        if let number = channel?.number { Text(number).font(.custom("Jost-Bold", fixedSize: 13)).foregroundStyle(Look.cream).padding(.horizontal, 5).background(Color(rgb: 0x07070f).opacity(0.72)).padding(6) }
                    }
                    .overlay(alignment: .bottomLeading) {
                        if let part = showing.part {
                            Rectangle().fill(.black.opacity(0.45)).frame(height: 3).overlay(alignment: .leading) { Rectangle().fill(Look.gilt).frame(width: size.width * part) }
                        }
                    }
                    .clipShape(RoundedRectangle(cornerRadius: 3))
                    .padding(Counter.rim)
                    .background { RoundedRectangle(cornerRadius: 7).fill(Rim.plastic).overlay { RoundedRectangle(cornerRadius: 7).strokeBorder(.white.opacity(0.13), lineWidth: 1) }.shadow(color: .black.opacity(0.5), radius: 10, y: 7) }
                VStack(alignment: .leading, spacing: 0) {
                    Text(showing.title ?? name.lowercased()).font(Look.bold(15, .subheadline)).foregroundStyle(Look.cream)
                    if let small { Text(small).font(Look.medium(13, .caption)).foregroundStyle(Look.cream.opacity(0.62)) }
                }
                .lineLimit(caption == nil ? 3 : 1)
                .minimumScaleFactor(caption == nil ? 1 : 0.75)
                .multilineTextAlignment(.leading)
                .dynamicTypeSize(...(caption == nil ? DynamicTypeSize.accessibility5 : .xxLarge))
                .padding(.leading, 1)
                .padding(.vertical, caption == nil ? 6 : 0)
                .frame(width: size.width + Counter.rim * 2, height: caption, alignment: .leading)
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(Pressed())
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(spoken)
        .accessibilityHint(showing.channel == nil ? "Goes in" : "Turns the television on")
        .accessibilityAddTraits(.isButton)
        .accessibilityAction { act() }
    }
}

/// What's really on, with the sound off. It's a lot of picture to send over somebody's phone plan, so it's only ever on wifi, and only while you're sitting here.
/// The rest of the time, and until it's warmed up, there's a test card.
struct Peek: View {
    let on: Bool
    let still: Bool
    @State private var broadcast = Broadcast()
    @State private var free = false
    @Environment(\.scenePhase) private var phase

    var body: some View {
        ZStack {
            TestCard()
            if broadcast.on { Glass(player: broadcast.player).transition(.opacity) }
        }
        .animation(.easeOut(duration: 0.4), value: broadcast.on)
        .task(id: on) {
            guard on else { return free = false }
            for await path in NWPathMonitor() { free = path.status == .satisfied && !path.isExpensive && !path.isConstrained && !ProcessInfo.processInfo.isLowPowerModeEnabled }
        }
        .task(id: on && free && phase != .background) {
            guard on, free, phase != .background else { return }
            // You might only be passing.
            try? await Task.sleep(for: .seconds(0.8))
            guard !Task.isCancelled else { return }
            Self.manners()
            broadcast.player.isMuted = true
            broadcast.player.allowsExternalPlayback = false // AirPlay's for the big one
            broadcast.player.preventsDisplaySleepDuringVideoPlayback = false
            await broadcast.stayTuned(to: .office)
        }
        .accessibilityHidden(true)
    }

    /// Even with the sound off, a phone will stop somebody's music for a picture unless it's told not to.
    private static func manners() {
        let session = AVAudioSession.sharedInstance()
        if session.category != .ambient, !session.categoryOptions.contains(.mixWithOthers) { try? session.setCategory(.ambient, options: .mixWithOthers) }
    }
}

/// Only the picture. No buttons, and nothing to touch.
private struct Glass: UIViewRepresentable {
    let player: AVPlayer
    final class Pane: UIView {
        override class var layerClass: AnyClass { AVPlayerLayer.self }
    }
    func makeUIView(context: Context) -> Pane {
        let pane = Pane()
        pane.isUserInteractionEnabled = false
        (pane.layer as? AVPlayerLayer)?.player = player
        (pane.layer as? AVPlayerLayer)?.videoGravity = .resizeAspect
        return pane
    }
    func updateUIView(_ pane: Pane, context: Context) {}
    static func dismantleUIView(_ pane: Pane, coordinator: ()) { (pane.layer as? AVPlayerLayer)?.player = nil }
}

/// Seven bars and a pair of glasses, for when there's nothing else to show.
struct TestCard: View {
    private static let bars: [UInt32] = [0xe9dfc6, 0xd9b04a, 0x3f9aa3, 0x4d8f58, 0xa8527f, 0xb24426, 0x2f4a9b]
    private static let greys: [UInt32] = [0x0b0b10, 0x2a2b38, 0x14141c, 0xe9dfc6, 0x14141c, 0x2a2b38, 0x0b0b10]
    private static let glasses = Sheet(["...rrrrrr.rrrrrr", "...rwwkkr.rwwkkr", "rrrrwwkkrrrwwkkr", "r..rwwkkr.rwwkkr", "r..rwwkkr.rwwkkr", "...rrrrrr.rrrrrr"], ["r": 0xd53c5e, "w": 0xffffff, "k": 0x0b0b10]).image(scale: 12)

    var body: some View {
        GeometryReader { space in
            let square = max(1, (space.size.width / 34).rounded(.down))
            VStack(spacing: 0) {
                row(Self.bars)
                row(Self.greys).frame(height: space.size.height * 0.18)
            }
            .brightness(-0.12)
            .saturation(0.85)
            if let glasses = Self.glasses {
                Image(decorative: glasses, scale: 1).resizable().interpolation(.none).frame(width: square * 16, height: square * 6)
                    .position(x: space.size.width / 2 - square, y: space.size.height * 0.42)
            }
        }
        .background(Color(rgb: 0x14141c))
    }
    private func row(_ colors: [UInt32]) -> some View { HStack(spacing: 0) { ForEach(colors.indices, id: \.self) { Color(rgb: colors[$0]) } } }
}

/// Whoever's taking the class, on camera. There's one of them in the middle of every card, so it's only a matter of standing closer.
struct Professor: View {
    let library: StationLibrary
    let now: Date
    let still: Bool

    var body: some View {
        let lessons = library.lessons, lesson = lessons.isEmpty ? nil : lessons[LessonClock(date: now, count: lessons.count).index]
        GeometryReader { space in
            ZStack {
                if let lesson, let card = library.art("cards/" + lesson.card, maxPixels: 640) {
                    let wide = space.size.width, tall = wide * CGFloat(card.height) / CGFloat(card.width), square = wide / 45
                    TimelineView(.periodic(from: .now, by: 0.26)) { time in
                        // It's a long lecture, and they've a lot to say.
                        let beat = Int(time.date.timeIntervalSinceReferenceDate / 0.26), talking = !still && beat % 11 < 7 && beat.isMultiple(of: 2)
                        Image(decorative: card, scale: 1).resizable().interpolation(.high).frame(width: wide, height: tall)
                            .offset(y: -tall * 0.187 + (talking ? square * 0.5 : 0))
                            .frame(width: wide, height: space.size.height, alignment: .top)
                    }
                    .id(lesson.slug)
                    .transition(.opacity)
                } else {
                    TestCard()
                }
            }
            .clipped()
            .animation(.easeInOut(duration: still ? 0 : 0.35), value: lesson?.slug)
        }
        .accessibilityHidden(true)
    }
}

/// The picture everybody's looking at, hung the way the channel hangs it, with him next to it.
struct Wallpiece: View {
    let museum: Museum

    var body: some View {
        GeometryReader { space in
            let scale = space.size.width / 1280, stop = museum.owlStop, picture = museum.gallery?.picture(at: stop), wall = Look.wall((picture ?? museum.gallery?.picture(at: stop + 1))?.kind)
            ZStack(alignment: .topLeading) {
                Look.color(wall * 0.42)
                EllipticalGradient(colors: [Look.color(wall * 1.5 + 0.05), Look.color(wall * 0.9), Look.color(wall * 0.42).opacity(0)]).frame(width: 1250 * scale, height: 900 * scale).position(x: 402 * scale, y: 280 * scale)
                Rectangle().fill(Look.boards).frame(height: 136 * scale).offset(y: 584 * scale)
                if let picture { hung(picture, scale) } else { door(scale) }
                if let owl = Cast.owl?.standing { Image(decorative: owl, scale: 1).resizable().interpolation(.none).frame(width: 288 * scale, height: 288 * scale).offset(x: 880 * scale, y: (720 - 288) * scale) }
            }
            .frame(width: space.size.width, height: space.size.height, alignment: .topLeading)
            .clipped()
            .animation(.easeInOut(duration: museum.still ? 0 : 0.5), value: stop)
        }
        .accessibilityHidden(true)
    }

    /// Whole, always. What it's called and who made it are underneath the set.
    private func hung(_ picture: Picture, _ scale: CGFloat) -> some View {
        let box = Warming.box(picture)
        return ZStack(alignment: .topLeading) {
            Capsule().fill(LinearGradient(colors: [Look.gilt, Look.brass], startPoint: .top, endPoint: .bottom)).frame(width: 190 * scale, height: 11 * scale).shadow(color: Look.bulb.opacity(0.9), radius: 5, y: 2)
                .position(x: box.midX * scale, y: (box.minY - 36) * scale)
            ZStack {
                Rectangle().fill(Look.wood).shadow(color: .black.opacity(0.5), radius: 5, y: 4)
                Rectangle().strokeBorder(Look.gilt.opacity(0.85), lineWidth: 0.7).padding(8 * scale)
                if let still = museum.art.still(picture) { Image(decorative: still, scale: 1).resizable().interpolation(.high).aspectRatio(picture.shape, contentMode: .fit).padding(14 * scale) }
            }
            .frame(width: (box.width + 28) * scale, height: (box.height + 28) * scale)
            .offset(x: (box.minX - 14) * scale, y: (box.minY - 14) * scale)
        }
    }

    /// He's on the doorstep.
    private func door(_ scale: CGFloat) -> some View {
        ZStack {
            Rectangle().fill(Look.wood)
            Rectangle().strokeBorder(Look.gilt, lineWidth: 0.8).padding(4)
            Rectangle().fill(.black.opacity(0.35)).padding(7)
            Text((museum.gallery?.room(at: museum.owlStop).number).map(String.init) ?? "").font(.custom("Jost-Bold", fixedSize: 250 * scale)).foregroundStyle(Look.gilt)
        }
        .frame(width: 380 * scale, height: 500 * scale)
        .offset(x: 212 * scale, y: 96 * scale)
    }
}
