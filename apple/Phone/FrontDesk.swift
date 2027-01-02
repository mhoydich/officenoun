import SwiftUI

/// The night guard's desk. He's out on his round, so there's a line from him, the screens he watches, today's card and today's paper,
/// and under those the rest of the building with the front off, so you can see who's in.
/// Everything on it is something that's happening now. What isn't has a place of its own already: the postcards are on his map, and the games are after hours.
struct FrontDesk: View {
    let house: House
    let counter: Counter
    /// You've got here, and you're not only on the way.
    let there: Bool
    /// Whether a television's allowed to come on by itself. Not in a picture of the app.
    var live = true
    let go: (Way) -> Void

    /// Everywhere you can get to from here.
    enum Way: Hashable { case watch(Channel), owl, visit(NextDoor), you, paper }

    private var lobby: Lobby { house.lobby }
    /// With only the one set there's a gap on the wall under it, and that's where today's card goes.
    private var pinned: Bool { lobby.channels.count < 2 && !counter.big }

    var body: some View {
        ZStack(alignment: .topLeading) {
            Wainscot(counter: counter)
            TimelineView(.periodic(from: .now, by: 1)) { _ in
                let now = lobby.now
                ZStack(alignment: .topLeading) {
                    note(now)
                    screen
                    if !counter.big { tellies(now).offset(x: counter.tellies.x, y: counter.tellies.y) }
                    rest(now)
                }
            }
        }
        .onChange(of: counter.scrolls, initial: true) { house.doors.scrolled = counter.scrolls }
        .task(id: there) { if there { await lobby.mind() } }
        .foregroundStyle(Look.cream)
    }

    // MARK: His note, and his screens

    private func note(_ now: Date) -> some View {
        let says = lobby.note(at: now)
        return VStack(alignment: .leading, spacing: 8) {
            Text(says).font(Look.medium(counter.size.roomy ? 26 : 20)).lineSpacing(1).minimumScaleFactor(0.3)
                .contentTransition(.opacity)
                .accessibilityAddTraits(.isHeader)
            if lobby.shut {
                Button("open settings") { URL(string: UIApplication.openNotificationSettingsURLString).map { UIApplication.shared.open($0) } }
                    .font(Look.bold(15, .subheadline)).foregroundStyle(Look.gilt).buttonStyle(Pressed()).frame(minHeight: 32)
            }
        }
        .dynamicTypeSize(...DynamicTypeSize.accessibility3)
        .frame(width: counter.note.width, height: counter.note.height, alignment: counter.big ? .topLeading : .leading)
        .offset(x: counter.note.minX, y: counter.note.minY)
        .animation(house.museum.still ? nil : .easeInOut(duration: 0.3), value: says)
    }

    /// The room goes in here. It's the room itself, so all there is to draw is what's round it.
    private var screen: some View {
        let slot = counter.slot, museum = house.museum, room = museum.gallery?.room(at: museum.stop).number
        return ZStack(alignment: .topLeading) {
            RoundedRectangle(cornerRadius: Counter.corner + 4, style: .continuous).fill(Rim.plastic)
                .overlay { RoundedRectangle(cornerRadius: Counter.corner + 4, style: .continuous).strokeBorder(.white.opacity(0.13), lineWidth: 1) }
                .shadow(color: .black.opacity(0.5), radius: 10, y: 7)
                .frame(width: slot.width + Counter.rim * 2, height: slot.height + Counter.rim * 2)
                .offset(x: slot.minX - Counter.rim, y: slot.minY - Counter.rim)
            if !counter.big {
                VStack(alignment: .leading, spacing: 0) {
                    Text(room.map { "room \(Tally.word($0))" } ?? "no signal").font(Look.bold(15, .subheadline))
                    if museum.owlHere || room == nil {
                        Text(room == nil ? "he’s trying the switch" : "the owl’s in here").font(Look.medium(13, .caption)).foregroundStyle(Look.cream.opacity(0.62))
                    } else {
                        // You'll see yourself do it.
                        Button { museum.join() } label: { Text("catch up with him").font(Look.bold(13, .caption)).foregroundStyle(Look.gilt).contentShape(Rectangle().inset(by: -14)) }
                            .buttonStyle(Pressed())
                            .accessibilityLabel("Catch up with the owl")
                    }
                }
                .lineLimit(1)
                .minimumScaleFactor(0.6)
                .dynamicTypeSize(...DynamicTypeSize.xxLarge)
                .frame(width: slot.width + Counter.rim * 2, height: counter.caption, alignment: .leading)
                .offset(x: slot.minX - Counter.rim + 1, y: slot.maxY + Counter.rim)
            }
        }
    }

    private func tellies(_ now: Date) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            if lobby.channels.isEmpty {
                Telly(showing: lobby.showing(.walls, at: now), size: counter.telly, caption: counter.big ? nil : counter.caption, guards: true) { Wallpiece(museum: house.museum) } act: { go(.owl) }
            }
            ForEach(lobby.channels) { channel in
                Telly(showing: lobby.showing(channel, at: now), size: counter.telly, caption: counter.big ? nil : counter.caption) {
                    if channel == .office { Peek(on: there && live, still: house.museum.still) } else { Wallpiece(museum: house.museum) }
                } act: { go(.watch(channel)) }
            }
            if pinned { Clocked(house: house, big: false, pinned: true) { go(.you) }.frame(width: counter.pin.width, height: counter.pin.height) }
        }
    }

    // MARK: Everything that isn't a screen

    /// Which end of the list you start from. It's asked once, when you sit down, and after that it's wherever you've got to.
    private struct From: ViewModifier {
        @State private var bottom: Bool
        init(bottom: Bool) { _bottom = State(initialValue: bottom) }
        func body(content: Content) -> some View { content.defaultScrollAnchor(bottom ? .bottom : .top) }
    }

    /// The list. Whatever's gone up behind his screens goes softly, so it looks like there's more of it up there and not like something's been cut in half.
    private struct Drawer<Things: View>: View {
        @ViewBuilder let things: Things
        @State private var gone: CGFloat = 0
        var body: some View {
            ScrollView {
                things.onGeometryChange(for: CGFloat.self) { max(0, min(24, -$0.frame(in: .scrollView(axis: .vertical)).minY)) } action: { gone = $0 }
            }
            .mask {
                VStack(spacing: 0) {
                    LinearGradient(colors: [.clear, .black], startPoint: .top, endPoint: .bottom).frame(height: gone)
                    Rectangle()
                }
            }
        }
    }

    private func rest(_ now: Date) -> some View {
        Drawer {
            VStack(alignment: .leading, spacing: 12) {
                if counter.big {
                    if !house.museum.owlHere, house.museum.gallery != nil {
                        Button { house.museum.join() } label: { Text("catch up with the owl").font(Look.bold(17)).foregroundStyle(Look.gilt).frame(minHeight: 44).contentShape(Rectangle()) }.buttonStyle(Pressed())
                    }
                    tellies(now)
                }
                if let show = Brief.specials(lobby.bulletin, at: now, most: 1).first { special(show) }
                papers
                Building(house: house, now: now, tall: counter.room, across: counter.across, there: there) { go(.visit($0)) }
            }
            .frame(width: counter.inner.width, alignment: .leading)
            .padding(.leading, counter.inner.minX)
            .padding(.trailing, counter.size.width - counter.inner.maxX)
            .padding(.bottom, max(8, counter.bottom - 6))
        }
        .scrollIndicators(.hidden)
        .scrollBounceBehavior(.basedOnSize)
        .scrollDisabled(!counter.scrolls)
        .modifier(From(bottom: counter.scrolls && house.doors.been))
        .onAppear { house.doors.been = false }
        .frame(width: counter.rest.width, height: counter.rest.height)
        .clipped()
        .offset(y: counter.rest.minY)
    }

    /// It isn't on every day, so you might want telling.
    private func special(_ show: Calls.Show) -> some View {
        HStack(spacing: 10) {
            let when = Text(Brief.when(show, from: lobby.now)).font(Look.bold(15, .subheadline)).monospacedDigit().foregroundStyle(Look.gilt), what = Text(show.title).font(Look.medium(16, .subheadline))
            ViewThatFits(in: .horizontal) {
                HStack(spacing: 10) { when; what }.lineLimit(1)
                VStack(alignment: .leading, spacing: counter.big ? 2 : -3) { when; what }.lineLimit(counter.big ? 3 : 1).minimumScaleFactor(counter.big ? 1 : 0.8)
            }
            .padding(.vertical, counter.big ? 8 : 0)
            Spacer(minLength: 0)
            if !lobby.card.isNew {
                Bell(on: lobby.calls.wants(show), name: "ring me when \(show.title) is on") { house.senses.bell(!lobby.calls.wants(show)); Task { await lobby.ring(about: show) } }
            }
        }
        .padding(.leading, 12)
        .frame(minHeight: 46)
        .background { Rectangle().fill(.black.opacity(0.28)).overlay(alignment: .leading) { Rectangle().fill(Look.gilt).frame(width: 3) } }
        .accessibilityElement(children: .contain)
    }

    private var papers: some View {
        let layout = counter.tower ? AnyLayout(VStackLayout(alignment: .leading, spacing: 12)) : AnyLayout(HStackLayout(alignment: .top, spacing: 10)), tall = counter.big ? nil : counter.papers
        return layout {
            if !pinned { Clocked(house: house, big: counter.big, pinned: false) { go(.you) }.frame(height: tall) }
            Headline(wire: lobby.wire, now: lobby.now, big: counter.big, wide: pinned) { go(.paper) }.frame(height: tall)
        }
    }

    /// Whoever's clocked in today, and that's you.
    private struct Clocked: View {
        let house: House
        let big: Bool
        /// It's got the space of a whole television, so it's the card itself, with the time you came in on it.
        let pinned: Bool
        let act: () -> Void
        @ScaledMetric(relativeTo: .footnote) private var number: CGFloat = 14
        private var noun: Noun { house.library.roster.noun(on: house.day) }

        var body: some View {
            let lobby = house.lobby
            Button(action: act) {
                Group { if pinned { card } else { slip } }
                    .overlay(alignment: .topLeading) { Text("no. \(house.day)").font(Look.bold(14, .footnote)).monospacedDigit().foregroundStyle(Look.rust).lineLimit(1).padding(.leading, 11).padding(.top, 8) }
                    .background { Paperwork(cut: pinned ? 14 : 0).fill(Rim.paper).shadow(color: .black.opacity(0.4), radius: 6, y: 4) }
                    .clipped()
            }
            .buttonStyle(Pressed())
            .accessibilityLabel("You’re number \(house.day) today. \(PassCopy.quiet(noun.headLabel)), \(PassCopy.quiet(noun.department))")
            .accessibilityHint("Shows your visitor’s pass")
            .overlay(alignment: .topTrailing) {
                if !lobby.card.isNew {
                    Bell(on: lobby.calls.mornings, dark: true, name: "ring me every morning with whoever’s clocked in") { house.senses.bell(!lobby.calls.mornings); Task { await lobby.ringMornings() } }
                }
            }
        }

        private func face(_ side: CGFloat) -> some View {
            Group { if let face = house.library.roster.portrait(noun, side: 256) { Image(decorative: face, scale: 1).resizable().interpolation(.none) } }.frame(width: side, height: side)
        }
        private func name(_ size: CGFloat) -> some View {
            Text(PassCopy.quiet(noun.headLabel)).font(Look.bold(size, .headline)).lineSpacing(-3).foregroundStyle(Look.ink).lineLimit(pinned ? 1 : 2).minimumScaleFactor(0.6).multilineTextAlignment(.leading)
        }
        private func department(_ size: CGFloat) -> some View {
            Text(PassCopy.quiet(noun.department)).font(Look.medium(size, .caption)).foregroundStyle(Look.pencil).lineLimit(big ? 2 : 1).minimumScaleFactor(0.6)
        }

        private var slip: some View {
            HStack(alignment: .bottom, spacing: 7) {
                face(big ? 96 : 64)
                VStack(alignment: .leading, spacing: 0) { name(17); department(13) }
                    .padding(.bottom, 8)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            .padding(.leading, 8)
            .padding(.trailing, 6)
            .padding(.top, big ? max(46, 16 + number * 1.4) : 28) // the bell's up here, and so is the number
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading)
        }

        private var card: some View {
            GeometryReader { space in
                // An iPad's got the space for a big one.
                let large = space.size.width > 360 && space.size.height > 240, side: CGFloat = large ? 192 : space.size.width < 180 ? 64 : 96
                ZStack(alignment: .bottomTrailing) {
                    face(side).padding(.trailing, 4)
                    VStack(alignment: .leading, spacing: 0) {
                        name(large ? 28 : 20)
                        department(large ? 17 : 13).padding(.top, -2)
                        Spacer(minLength: 0)
                        if house.lobby.card.day == house.day, let last = house.lobby.card.stamps.last {
                            // It goes next to you and never over you, so if it won't fit there it isn't there.
                            ViewThatFits(in: .horizontal) { stamp(last); Color.clear.frame(width: 0, height: 0) }
                                .frame(width: max(0, space.size.width - 11 - side * 0.72 - 4), alignment: .leading)
                        }
                    }
                    .padding(EdgeInsets(top: 12 + number * 1.3, leading: 11, bottom: 12, trailing: 11))
                    .frame(width: space.size.width, height: space.size.height, alignment: .topLeading)
                }
            }
        }
        /// It's the one the clock put on it by the door.
        private func stamp(_ time: Date) -> some View {
            Text(TimeCard.time(time)).font(Look.bold(14, .footnote)).monospacedDigit().foregroundStyle(Look.rust).lineLimit(1).fixedSize()
                .padding(.horizontal, 7)
                .overlay { RoundedRectangle(cornerRadius: 3).strokeBorder(Look.rust, lineWidth: 1.5) }
                .rotationEffect(.degrees(-3))
                .opacity(0.92)
        }
    }

    /// The front page, folded.
    private struct Headline: View {
        let wire: Wire?
        let now: Date
        let big: Bool
        /// It's got the desk to itself.
        let wide: Bool
        let act: () -> Void

        var body: some View {
            let story = wire?.items.first
            Button(action: act) {
                VStack(alignment: .leading, spacing: 4) {
                    HStack(alignment: .firstTextBaseline, spacing: 4) {
                        Text("the office paper").font(Look.bold(13, .caption)).foregroundStyle(Look.ink).minimumScaleFactor(0.6).fixedSize(horizontal: !big, vertical: false).layoutPriority(1)
                        Spacer(minLength: 0)
                        // If there isn't the room for all of it there isn't any of it.
                        if let day = story?.published { ViewThatFits(in: .horizontal) { Text(Newspaper.day(day, now)).font(Look.medium(12, .caption2)).foregroundStyle(Look.pencil).fixedSize(); Color.clear.frame(width: 0, height: 0) } }
                    }
                    .lineLimit(1)
                    VStack(spacing: 1.5) { Rectangle().fill(Look.ink).frame(height: 1.5); Rectangle().fill(Look.ink).frame(height: 0.5) }
                    if wide, let opening = story?.opening {
                        // Smaller letters for a longer headline, if that's what it takes to get the first line in under it.
                        ViewThatFits(in: .vertical) {
                            ForEach([20, 17], id: \.self) { size in
                                VStack(alignment: .leading, spacing: 2) { title(size); Text(opening).font(Look.medium(14, .footnote)).lineSpacing(-1).foregroundStyle(Look.pencil) }
                            }
                            title(20)
                        }
                        .layoutPriority(1)
                    } else {
                        title(wide ? 20 : 16)
                    }
                    Spacer(minLength: 0)
                }
                .multilineTextAlignment(.leading)
                .padding(.horizontal, 11)
                .padding(.top, 9)
                .padding(.bottom, 4)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .background { Rectangle().fill(Color(rgb: wide ? 0xe2d8c1 : 0xefe6d2)).shadow(color: .black.opacity(0.4), radius: 6, y: 4) }
            }
            .buttonStyle(Pressed())
            .accessibilityLabel("Today’s paper. " + (story?.title ?? "It hasn’t come yet"))
            .accessibilityHint("Opens it out")
        }
        private func title(_ size: CGFloat) -> some View {
            Text(wire?.items.first?.title ?? "it hasn’t come yet.").font(Look.bold(size, .subheadline)).lineSpacing(-2).foregroundStyle(Look.ink).lineLimit(big ? 6 : 3).minimumScaleFactor(0.7)
        }
    }
}

/// What his screens and his papers are made of.
enum Rim {
    static let plastic = LinearGradient(colors: [Color(rgb: 0x23252f), Color(rgb: 0x0c0d13)], startPoint: .top, endPoint: .bottom)
    static let paper = LinearGradient(colors: [Color(rgb: 0xfdf5e2), Color(rgb: 0xeee0c5)], startPoint: .top, endPoint: .bottom)
    /// The wall behind his desk. It's the one he falls asleep in front of.
    static let wall = SIMD3<Double>(0x1c, 0x2c, 0x61) / 255
}

/// His wall, with one lamp over it.
private struct Wainscot: View {
    let counter: Counter

    var body: some View {
        ZStack(alignment: .top) {
            Look.color(Rim.wall * 0.34)
            EllipticalGradient(colors: [Look.color(Rim.wall * 1.15 + SIMD3(0.05, 0.03, 0)), Look.color(Rim.wall * 0.72), Look.color(Rim.wall * 0.34).opacity(0)])
                .frame(width: counter.size.width * 1.9, height: counter.size.height * 0.95)
                .offset(y: -counter.size.height * 0.18)
            EllipticalGradient(colors: [Look.bulb.opacity(0.17), .clear]).frame(width: counter.size.width * 1.3, height: 260).offset(y: -130).blendMode(.plusLighter)
            if let plaster = Look.plaster { Image(decorative: plaster, scale: 3).resizable(resizingMode: .tile).blendMode(.overlay).opacity(0.1) }
        }
        .frame(width: counter.size.width, height: counter.size.height)
        .clipped()
        .accessibilityHidden(true)
    }
}
