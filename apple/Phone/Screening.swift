import AVFoundation
import AVKit
import SwiftUI

/// The screening room. Short films from El Segundo, one poster at a time.
/// Flick through the bill, touch a poster to watch it as big as the phone, and swipe down to leave.
struct Screening: View {
    let folder: URL?
    let sounding: Bool
    let onSound: () -> Void
    /// One's on, here or in the small window, and it's got sound of its own.
    var onFilm: (Bool) -> Void = { _ in }
    let onClose: () -> Void

    private let store: FilmStore
    @State private var bill: FilmBill?
    @State private var loading = false
    @State private var trouble = false
    @State private var activeProgram = "all"
    @State private var activeFilmID: String?
    @State private var posters: [String: CGImage] = [:]
    @State private var watching: Film?
    @State private var floating = false
    @State private var dismissDrag: CGFloat = 0
    /// The films whose page you've read some way down. Pulling on one of those is for the page. At its top it's for the room.
    @State private var down: Set<String> = []
    @State private var from: CGPoint?
    @State private var pulls = true
    /// When you last let go of a pull. Letting go of a poster isn't touching it.
    @State private var slid = Date.distantPast
    @GestureState private var touching = false
    @State private var touch = Touch()

    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.dynamicTypeSize) private var typeSize

    /// Opens the screening room, reading any cached bill from `folder` first and refreshing in the background.
    init(folder: URL?, sounding: Bool, onSound: @escaping () -> Void = {}, onFilm: @escaping (Bool) -> Void = { _ in }, onClose: @escaping () -> Void) {
        self.folder = folder
        self.sounding = sounding
        self.onSound = onSound
        self.onFilm = onFilm
        self.onClose = onClose
        self.store = FilmStore(folder: folder)
    }

    /// Internal convenience for deterministic renders in previews and tests.
    init(store: FilmStore, preloaded: FilmBill?, preloadedPosters: [String: CGImage] = [:], sounding: Bool, onSound: @escaping () -> Void = {}, onClose: @escaping () -> Void) {
        self.folder = nil
        self.sounding = sounding
        self.onSound = onSound
        self.onClose = onClose
        self.store = store
        _bill = State(initialValue: preloaded)
        _activeFilmID = State(initialValue: preloaded?.films.first?.id)
        _posters = State(initialValue: preloadedPosters)
    }

    private static let dark = Color(rgb: 0x07070f)
    private static let cardWell = Color(rgb: 0x12131f)
    private static let flickTick = [Touch.Bump(strength: 0.25, sharpness: 0.78)]

    private var shownFilms: [Film] {
        bill?.films(in: activeProgram) ?? []
    }

    private var activeIndex: Int {
        guard let id = activeFilmID, let idx = shownFilms.firstIndex(where: { $0.id == id }) else { return 0 }
        return idx
    }

    var body: some View {
        ZStack {
            Indoors(door: .films)

            if let film = watching {
                FilmTheater(
                    film: film,
                    sounding: sounding,
                    onSound: onSound,
                    floating: $floating
                ) {
                    closeTheater()
                }
                .transition(still ? .identity : .opacity)
            } else {
                // Read out here, where nothing moves. Once the room's off the top of the phone it's told there's no camera.
                GeometryReader { phone in
                    lobby(under: phone.safeAreaInsets.top, page: phone.margin(phone.size.width < 350 ? 18 : 22), roomy: phone.glass.roomy)
                        .offset(y: still ? 0 : max(0, dismissDrag))
                        .opacity(still ? 1 : max(0.35, 1 - Double(max(0, dismissDrag)) / 420.0))
                }
                .transition(still ? .identity : .opacity)
            }
        }
        .wayOut(watching == nil, act: onClose)
        .animation(still ? nil : .easeInOut(duration: 0.28), value: watching?.id)
        .foregroundStyle(Look.cream)
        .accessibilityAction(.escape) { if watching == nil { onClose() } else { closeTheater() } }
        .preferredColorScheme(.dark)
        .task {
            await loadBill()
        }
        .onChange(of: touching) { if !touching, dismissDrag != 0 { withAnimation(still ? nil : .spring(response: 0.34, dampingFraction: 0.85)) { dismissDrag = 0 } } }
        .onChange(of: watching != nil || floating) { _, on in onFilm(on) }
        .onChange(of: activeProgram) { _, _ in
            activeFilmID = shownFilms.first?.id
        }
        .onChange(of: activeFilmID) { before, now in
            guard before != nil, now != nil, before != now else { return }
            touch.feel(Self.flickTick)
            if let film = shownFilms.first(where: { $0.id == now }) {
                Task { await fetchPoster(for: film) }
            }
        }
    }

    // MARK: Lobby (Poster Deck)

    private func lobby(under top: CGFloat, page: CGFloat, roomy: Bool) -> some View {
        GeometryReader { space in
            let inset: CGFloat = space.size.width < 350 ? 18 : 22
            let compact = space.size.height < 640

            VStack(spacing: 0) {
                masthead(inset: inset, compact: compact, level: WayOut.level(under: top))
                    .dynamicTypeSize(...(space.size.height < 700 ? DynamicTypeSize.accessibility1 : .accessibility5))
                if let programs = bill?.programs, programs.count > 1 {
                    programStrip(programs: programs, inset: page)
                }

                if !shownFilms.isEmpty {
                    posterDeck(space: space.size, roomy: roomy, inset: page, compact: compact)
                    footerRail(inset: page, compact: compact)
                } else if loading {
                    waitingRoom(message: "setting up the projector.", showRetry: false)
                } else if trouble {
                    waitingRoom(message: "no signal in the screening room.", showRetry: true)
                } else {
                    waitingRoom(message: "nothing on the bill tonight.", showRetry: true)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .simultaneousGesture(
            DragGesture(minimumDistance: 24, coordinateSpace: .global) // the room moves, and the phone doesn’t
                .updating($touching) { _, on, _ in on = true }
                .onChanged { move in
                    if from != move.startLocation { (from, pulls) = (move.startLocation, activeFilmID.map { !down.contains($0) } ?? true) }
                    guard pulls, move.translation.height > 0,
                          move.translation.height > abs(move.translation.width) * 1.4 else { return }
                    dismissDrag = max(0, move.translation.height - 24) * 0.65
                }
                .onEnded { move in
                    slid = .now
                    let pulled = move.translation.height > 110 || move.predictedEndTranslation.height > 240
                    if pulls, move.translation.height > abs(move.translation.width) * 1.4, pulled {
                        touch.feel(Touch.off)
                        onClose()
                    } else {
                        withAnimation(still ? nil : .spring(response: 0.34, dampingFraction: 0.85)) {
                            dismissDrag = 0
                        }
                    }
                }
        )
    }

    private func masthead(inset: CGFloat, compact: Bool, level: CGFloat) -> some View {
        VStack(spacing: compact ? 8 : 10) {
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .center, spacing: 8) {
                    headingBlock
                    Spacer(minLength: 8)
                    soundButton.padding(.trailing, WayOut.wide)
                }
                VStack(alignment: .leading, spacing: 6) {
                    headingBlock.padding(.trailing, WayOut.wide)
                    soundButton.padding(.leading, -11)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            Rectangle().fill(Look.cream.opacity(0.16)).frame(height: 1)
        }
        .padding(.horizontal, inset)
        .padding(.top, level)
    }

    private var headingBlock: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text("screening room")
                .font(Look.bold(24, .title2))
                .foregroundStyle(Look.cream)
                .lineLimit(1)
                .minimumScaleFactor(0.5)
                .accessibilityAddTraits(.isHeader)
            Text(shownFilms.isEmpty ? "short films from el segundo" : "\(activeIndex + 1) of \(shownFilms.count)")
                .font(Look.medium(13, .caption))
                .monospacedDigit()
                .foregroundStyle(Look.cream.opacity(0.74))
                .fixedSize(horizontal: false, vertical: true)
        }
    }

    private var soundButton: some View {
        Button(action: onSound) {
            Image(systemName: sounding ? "speaker.wave.2.fill" : "speaker.slash.fill")
                .contentTransition(.symbolEffect(.replace))
                .font(.system(size: 16, weight: .semibold))
                .foregroundStyle(Look.cream.opacity(0.78))
                .frame(width: 44, height: 44)
                .contentShape(Rectangle())
        }
        .buttonStyle(Pressed())
        .accessibilityLabel(sounding ? "sound off" : "sound on")
    }

    private func programStrip(programs: [FilmProgram], inset: CGFloat) -> some View {
        VStack(spacing: 0) {
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 16) {
                    ForEach(programs) { program in
                        let selected = activeProgram == program.id
                        Button {
                            if still {
                                activeProgram = program.id
                            } else {
                                withAnimation(.spring(response: 0.32, dampingFraction: 0.86)) {
                                    activeProgram = program.id
                                }
                            }
                        } label: {
                            VStack(spacing: 4) {
                                Text(program.label.lowercased())
                                    .font(selected ? Look.bold(14, .subheadline) : Look.medium(14, .subheadline))
                                    .foregroundStyle(selected ? Look.cream : Look.cream.opacity(0.74))
                                Rectangle()
                                    .fill(selected ? Look.gilt : .clear)
                                    .frame(height: 2)
                            }
                            .frame(minHeight: 44)
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        .accessibilityAddTraits(selected ? [.isSelected] : [])
                    }
                }
                .padding(.horizontal, inset)
                .padding(.vertical, 3)
            }
            Rectangle().fill(Look.cream.opacity(0.16)).frame(height: 1)
        }
    }

    private func posterDeck(space: CGSize, roomy: Bool, inset: CGFloat, compact: Bool) -> some View {
        ScrollView(.horizontal) {
            LazyHStack(spacing: 0) {
                ForEach(shownFilms) { film in
                    posterPage(film: film, space: space, roomy: roomy, inset: inset, compact: compact)
                        .id(film.id)
                        .containerRelativeFrame(.horizontal)
                        .task {
                            await fetchPoster(for: film)
                        }
                }
            }
            .scrollTargetLayout()
        }
        .scrollIndicators(.hidden)
        .scrollTargetBehavior(.viewAligned(limitBehavior: .always))
        .scrollPosition(id: $activeFilmID)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .clipped() // a folded phone’s clock and camera are beside this, and the next film isn’t
    }

    private func posterPage(film: Film, space: CGSize, roomy: Bool, inset: CGFloat, compact: Bool) -> some View {
        let maxPosterHeight = typeSize.isAccessibilitySize
            ? min(200, space.height * 0.28)
            : compact ? min(210, space.height * 0.34) : min(roomy ? 560 : 340, space.height * 0.42)
        // With an iPad on its side it's the height that runs out first, so the poster's narrower and nothing's cut off it.
        let cardWidth = max(200, min(space.width - inset * 2, roomy && !film.isVertical ? maxPosterHeight * film.aspect : .infinity))
        let posterHeight = film.isVertical
            ? maxPosterHeight
            : min(maxPosterHeight, cardWidth / max(0.5, film.aspect))

        // Its parts are all on the timeline when you play it, so if there isn't the room for the list of them here there isn't a list.
        return ViewThatFits(in: .vertical) {
            notice(film: film, width: cardWidth, height: posterHeight, inset: inset, compact: compact, parts: true)
            notice(film: film, width: cardWidth, height: posterHeight, inset: inset, compact: compact, parts: false)
            ScrollView(.vertical) {
                notice(film: film, width: cardWidth, height: posterHeight, inset: inset, compact: compact, parts: true)
                    .padding(.bottom, Indoors.hem - 12)
                    .background {
                        GeometryReader { page in
                            Color.clear.onChange(of: page.frame(in: .scrollView(axis: .vertical)).minY < -1, initial: true) { _, read in
                                if read { down.insert(film.id) } else { down.remove(film.id) }
                            }
                        }
                    }
            }
            .scrollIndicators(.hidden)
            .hemmed()
        }
        .frame(maxHeight: .infinity, alignment: .top)
    }

    /// One film's poster, and what's written under it.
    private func notice(film: Film, width cardWidth: CGFloat, height posterHeight: CGFloat, inset: CGFloat, compact: Bool, parts: Bool) -> some View {
        VStack(alignment: .leading, spacing: compact ? 12 : 16) {
            Button {
                guard dismissDrag == 0, Date.now.timeIntervalSince(slid) > 0.3 else { return }
                openTheater(film)
            } label: {
                ZStack {
                    Self.cardWell
                    if let image = posters[film.id] {
                        Image(decorative: image, scale: 1)
                            .resizable()
                            .aspectRatio(contentMode: film.isVertical ? .fit : .fill)
                            .frame(maxWidth: cardWidth, maxHeight: posterHeight)
                            .clipped()
                    } else {
                        posterPlaceholder(film: film)
                    }

                    Circle()
                        .fill(Self.dark.opacity(0.72))
                        .frame(width: 58, height: 58)
                        .overlay(Circle().strokeBorder(Look.cream.opacity(0.65), lineWidth: 1.2))
                        .overlay {
                            Image(systemName: "play.fill")
                                .font(.system(size: 21, weight: .semibold))
                                .foregroundStyle(Look.cream)
                                .offset(x: 2)
                        }
                        .accessibilityHidden(true)
                }
                .frame(width: cardWidth, height: posterHeight)
                .clipped()
                .overlay(Rectangle().strokeBorder(Look.edge.opacity(0.85), lineWidth: 1))
                .shadow(color: Look.bulb.opacity(0.3), radius: 12)
            }
            .buttonStyle(Pressed())
            .accessibilityLabel("play \(film.title), \(film.duration)")
            .accessibilityHint(film.alt.isEmpty ? "plays full screen" : film.alt)

            VStack(alignment: .leading, spacing: 6) {
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    if !film.programLabel.isEmpty {
                        Text(film.programLabel.lowercased())
                            .font(Look.medium(13, .caption))
                            .foregroundStyle(Look.gilt)
                            .lineLimit(2)
                            .minimumScaleFactor(0.5)
                    }
                    Spacer(minLength: 6)
                    if !film.duration.isEmpty {
                        Text(film.duration)
                            .font(Look.bold(13, .caption))
                            .monospacedDigit()
                            .foregroundStyle(Look.cream.opacity(0.72))
                    }
                }

                Text(film.title)
                    .font(Look.bold(inset < 20 ? 24 : 28, .title2))
                    .foregroundStyle(Look.cream)
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityAddTraits(.isHeader)

                if !film.subtitle.isEmpty {
                    Text(film.subtitle)
                        .font(Look.medium(16, .subheadline))
                        .foregroundStyle(Look.cream.opacity(0.82))
                        .lineSpacing(2)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }

            if parts, !film.chapters.isEmpty {
                Rectangle().fill(Look.cream.opacity(0.16)).frame(height: 1)
                VStack(alignment: .leading, spacing: 4) {
                    Text("\(film.chapters.count) parts")
                        .font(Look.medium(12, .caption2))
                        .monospacedDigit()
                        .foregroundStyle(Look.cream.opacity(0.74))
                    Text(film.chapters.map(\.label).joined(separator: " · "))
                        .font(Look.medium(13, .caption))
                        .foregroundStyle(Look.cream.opacity(0.74))
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
        }
        .padding(.horizontal, inset)
        .padding(.top, compact ? 14 : 20)
        .padding(.bottom, 12)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func posterPlaceholder(film: Film) -> some View {
        ZStack {
            LinearGradient(
                colors: [Color(rgb: 0x161829), Color(rgb: 0x0b0c16)],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            VStack(spacing: 8) {
                Text(film.title.lowercased())
                    .font(Look.bold(20, .headline))
                    .foregroundStyle(Look.cream.opacity(0.32))
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 24)
            }
        }
    }

    private func footerRail(inset: CGFloat, compact: Bool) -> some View {
        VStack(spacing: compact ? 6 : 8) {
            Rectangle().fill(Look.cream.opacity(0.16)).frame(height: 1)
            HStack(spacing: 10) {
                HStack(spacing: 6) {
                    ForEach(Array(shownFilms.enumerated()), id: \.element.id) { index, film in
                        let current = index == activeIndex
                        Button {
                            if still {
                                activeFilmID = film.id
                            } else {
                                withAnimation(.spring(response: 0.34, dampingFraction: 0.86)) {
                                    activeFilmID = film.id
                                }
                            }
                        } label: {
                            Capsule()
                                .fill(current ? Look.gilt : Look.cream.opacity(0.28))
                                .frame(width: current ? 18 : 6, height: 6)
                                .padding(.vertical, 12)
                                .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel("film \(index + 1), \(film.title)")
                        .accessibilityAddTraits(current ? [.isSelected] : [])
                    }
                }
            }
            .frame(maxWidth: .infinity)
            .padding(.horizontal, inset)
            .padding(.bottom, compact ? 10 : 14)
        }
    }

    private func waitingRoom(message: String, showRetry: Bool) -> some View {
        VStack(spacing: 16) {
            Spacer()
            Text(message)
                .font(Look.medium(18, .body))
                .foregroundStyle(Look.cream.opacity(0.75))
                .multilineTextAlignment(.center)
            if showRetry {
                Button {
                    Task { await loadBill(force: true) }
                } label: {
                    Text("try again")
                        .font(Look.bold(15, .subheadline))
                        .foregroundStyle(Look.ink)
                        .padding(.horizontal, 22)
                        .frame(minHeight: 44)
                        .background(Look.cream, in: Capsule())
                }
                .buttonStyle(Pressed())
            }
            Spacer()
        }
        .padding(28)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    // MARK: Loading & Playback

    private func loadBill(force: Bool = false) async {
        if bill == nil, let cached = await store.kept() {
            bill = cached
            if activeFilmID == nil { activeFilmID = cached.films.first?.id }
        }
        if bill != nil && !force {
            // Still refresh quietly in the background to pick up new films.
            if let fresh = try? await store.refresh() {
                bill = fresh
                if activeFilmID == nil || !shownFilms.contains(where: { $0.id == activeFilmID }) {
                    activeFilmID = shownFilms.first?.id
                }
            }
            return
        }
        loading = bill == nil
        trouble = false
        defer { loading = false }
        do {
            let fresh = try await store.refresh()
            bill = fresh
            if activeFilmID == nil || !shownFilms.contains(where: { $0.id == activeFilmID }) {
                activeFilmID = shownFilms.first?.id
            }
        } catch {
            trouble = bill == nil
        }
    }

    private func fetchPoster(for film: Film) async {
        guard posters[film.id] == nil else { return }
        guard let file = try? await store.poster(for: film) else { return }
        if let decoded = await Look.opened(file, most: 1200) {
            posters[film.id] = decoded
        }
    }

    private func openTheater(_ film: Film) {
        touch.feel(Touch.lamp)
        watching = film
    }

    private func closeTheater() {
        touch.feel(Touch.off)
        watching = nil
    }
}

// MARK: Full-bleed Film Player

private struct FilmTheater: View {
    let film: Film
    let sounding: Bool
    let onSound: () -> Void
    @Binding var floating: Bool
    let onLeave: () -> Void

    @State private var player = AVPlayer()
    @State private var playing = true
    @State private var controls = true
    @State private var elapsed: Double = 0
    @State private var duration: Double = 0
    @State private var dragDown: CGFloat = 0
    @GestureState private var touching = false
    /// There's a finger on the timeline, so that's where the knob is, whatever the film's up to.
    @GestureState private var scrubbing = false
    /// It couldn't be fetched, and somebody ought to say so.
    @State private var trouble = false
    @State private var hiding: Task<Void, Never>?

    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        // Read out here, where nothing moves: the picture goes to the edges, and what you touch stays where the camera and the clock aren’t.
        GeometryReader { phone in
            ZStack {
                Color.black.ignoresSafeArea()

                #if os(iOS)
                // Upright ones are about the shape of a phone, so they fill one. An iPad isn't that shape, and you get all of the film.
                ScreeningStage(player: player, fills: film.isVertical && !Doorman.big, floating: $floating)
                    .ignoresSafeArea()
                #endif

                if trouble {
                    Text("no picture. try it again in a bit.")
                        .font(Look.medium(20)).foregroundStyle(Look.cream).multilineTextAlignment(.center)
                        .padding(24)
                        .background(.black)
                }
                if controls {
                    overlay(clear: phone.safeAreaInsets)
                        .transition(still ? .identity : .opacity)
                }
            }
            .offset(y: still ? 0 : max(0, dragDown))
            .scaleEffect(still ? 1 : max(0.92, 1 - Double(max(0, dragDown)) / 1800.0))
            .ignoresSafeArea()
            .contentShape(Rectangle())
            .onTapGesture {
                showControls(!controls)
            }
            .gesture(
                DragGesture(minimumDistance: 20)
                    .updating($touching) { _, on, _ in on = true }
                    .onChanged { move in
                        guard move.translation.height > 0,
                              move.translation.height > abs(move.translation.width) else { return }
                        // It isn't told until it's clear you aren't only touching it, and by then your finger's well ahead.
                        withAnimation(still ? nil : .interactiveSpring(response: 0.2, dampingFraction: 0.9)) { dragDown = move.translation.height * 0.72 }
                    }
                    .onEnded { move in
                        if move.translation.height > 110 || move.predictedEndTranslation.height > 230 {
                            onLeave()
                        } else {
                            withAnimation(still ? nil : .spring(response: 0.34, dampingFraction: 0.85)) {
                                dragDown = 0
                            }
                        }
                    }
            )
        }
        .onChange(of: touching) { if !touching, dragDown != 0 { withAnimation(still ? nil : .spring(response: 0.34, dampingFraction: 0.85)) { dragDown = 0 } } }
        #if os(iOS)
        .statusBarHidden()
        #endif
        .persistentSystemOverlays(controls ? .automatic : .hidden)
        .task(id: film.id) {
            duration = Double(max(1, film.seconds))
            configureAudio(sounding: sounding)
            player.isMuted = !sounding
            player.allowsExternalPlayback = true
            let item = AVPlayerItem(url: film.video)
            player.replaceCurrentItem(with: item)
            player.play()
            playing = true
            showControls(true)
            await trackProgress()
        }
        .onChange(of: sounding) { _, on in
            player.isMuted = !on
            configureAudio(sounding: on)
            showControls(true)
        }
        .onReceive(NotificationCenter.default.publisher(for: .AVPlayerItemDidPlayToEndTime)) { note in
            guard (note.object as? AVPlayerItem) === player.currentItem else { return }
            playing = false
            showControls(true)
        }
        .onDisappear {
            hiding?.cancel()
            if !floating {
                player.pause()
                player.replaceCurrentItem(with: nil)
            }
        }
    }

    private func overlay(clear edge: EdgeInsets) -> some View {
        VStack(spacing: 0) {
            HStack(spacing: 8) {
                Button(action: onLeave) {
                    Image(systemName: "xmark")
                        .font(.system(size: 18, weight: .semibold))
                        .frame(width: 48, height: 48)
                        .contentShape(Rectangle())
                }
                .accessibilityLabel("leave the film")

                VStack(alignment: .leading, spacing: 1) {
                    Text(film.title)
                        .font(Look.bold(16, .subheadline))
                        .foregroundStyle(Look.cream)
                        .lineLimit(1)
                    if !film.programLabel.isEmpty {
                        Text(film.programLabel.lowercased())
                            .font(Look.medium(12, .caption2))
                            .foregroundStyle(Look.cream.opacity(0.68))
                            .lineLimit(1)
                    }
                }
                Spacer(minLength: 8)
                Button(action: onSound) {
                    Image(systemName: sounding ? "speaker.wave.2.fill" : "speaker.slash.fill")
                        .contentTransition(.symbolEffect(.replace))
                        .font(.system(size: 17, weight: .semibold))
                        .frame(width: 48, height: 48)
                        .contentShape(Rectangle())
                }
                .accessibilityLabel(sounding ? "sound off" : "sound on")
                #if os(iOS)
                ScreeningAirPlay()
                    .frame(width: 48, height: 48)
                    .accessibilityLabel("airplay")
                #endif
            }
            .buttonStyle(.plain)
            .foregroundStyle(Look.cream)
            .padding(EdgeInsets(top: edge.top + 8, leading: edge.leading + 16, bottom: 24, trailing: edge.trailing + 16))
            .background(
                LinearGradient(colors: [.black.opacity(0.72), .black.opacity(0.6), .clear], startPoint: .top, endPoint: .bottom)
                    .ignoresSafeArea(edges: .top)
            )

            Spacer()

            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 14) {
                    Button {
                        togglePlay()
                    } label: {
                        Image(systemName: playing ? "pause.fill" : "play.fill")
                            .font(.system(size: 20, weight: .semibold))
                            .foregroundStyle(Look.cream)
                            .frame(width: 44, height: 44)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(Pressed())
                    .accessibilityLabel(playing ? "pause film" : "play film")

                    scrubber

                    Text("\(clockText(elapsed)) / \(clockText(duration))")
                        .font(Look.medium(12, .caption2))
                        .monospacedDigit()
                        .foregroundStyle(Look.cream.opacity(0.78))
                        .fixedSize()
                }

                if !film.chapters.isEmpty {
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 10) {
                            ForEach(film.chapters) { chapter in
                                Button {
                                    seek(to: Double(chapter.t))
                                } label: {
                                    Text(chapter.label.lowercased())
                                        .font(Look.medium(12, .caption2))
                                        .foregroundStyle(Look.cream.opacity(0.84))
                                        .padding(.horizontal, 10)
                                        .padding(.vertical, 6)
                                        .background(Color.black.opacity(0.45), in: Capsule(style: .circular))
                                        .overlay(Capsule(style: .circular).strokeBorder(Look.cream.opacity(0.24), lineWidth: 1))
                                        .frame(minHeight: 44)
                                        .contentShape(Rectangle())
                                }
                                .buttonStyle(.plain)
                                .accessibilityLabel("jump to \(chapter.label)")
                            }
                        }
                    }
                }
            }
            .padding(EdgeInsets(top: 32, leading: edge.leading + 18, bottom: edge.bottom, trailing: edge.trailing + 18))
            .background(
                LinearGradient(stops: [.init(color: .clear, location: 0), .init(color: .black.opacity(0.6), location: 0.35), .init(color: .black.opacity(0.78), location: 1)], startPoint: .top, endPoint: .bottom)
                    .ignoresSafeArea(edges: .bottom)
            )
        }
    }

    private var scrubber: some View {
        let total = max(1, duration)
        let fraction = min(1, max(0, elapsed / total))
        return GeometryReader { bar in
            let width = max(1, bar.size.width)
            ZStack(alignment: .leading) {
                Capsule().fill(Look.cream.opacity(0.24)).frame(height: 3)
                Capsule().fill(Look.gilt).frame(width: width * fraction, height: 3)
                Circle()
                    .fill(Look.cream)
                    .frame(width: 12, height: 12)
                    .offset(x: max(0, min(width - 12, width * fraction - 6)))
            }
            .frame(maxWidth: .infinity, minHeight: 36)
            .contentShape(Rectangle())
            .gesture(
                DragGesture(minimumDistance: 0)
                    .updating($scrubbing) { _, on, _ in on = true }
                    .onChanged { move in
                        let ratio = min(1, max(0, move.location.x / width))
                        elapsed = ratio * total
                        showControls(true)
                    }
                    .onEnded { move in
                        let ratio = min(1, max(0, move.location.x / width))
                        seek(to: ratio * total)
                    }
            )
        }
        .frame(height: 36)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("film timeline")
        .accessibilityValue("\(clockText(elapsed)) of \(clockText(duration))")
        .accessibilityAdjustableAction { direction in
            let step: Double = direction == .increment ? 10 : -10
            seek(to: min(total, max(0, elapsed + step)))
        }
    }

    private func togglePlay() {
        if playing {
            player.pause()
            playing = false
        } else {
            if elapsed >= duration - 0.5 {
                seek(to: 0)
            }
            player.play()
            playing = true
        }
        showControls(true)
    }

    private func seek(to seconds: Double) {
        let target = CMTime(seconds: max(0, seconds), preferredTimescale: 600)
        elapsed = max(0, seconds)
        player.seek(to: target, toleranceBefore: .zero, toleranceAfter: .zero)
        showControls(true)
    }

    private func showControls(_ on: Bool) {
        withAnimation(still ? nil : .easeOut(duration: 0.22)) { controls = on }
        hiding?.cancel()
        #if os(iOS)
        guard on, playing, !UIAccessibility.isVoiceOverRunning else { return }
        #else
        guard on, playing else { return }
        #endif
        hiding = Task {
            try? await Task.sleep(for: .seconds(3.5))
            guard !Task.isCancelled else { return }
            withAnimation(still ? nil : .easeOut(duration: 0.45)) { controls = false }
        }
    }

    private func trackProgress() async {
        while !Task.isCancelled {
            let current = player.currentTime().seconds
            if !scrubbing, current.isFinite && current >= 0 {
                elapsed = current
            }
            trouble = player.currentItem?.status == .failed
            if let itemDuration = player.currentItem?.duration.seconds, itemDuration.isFinite, itemDuration > 0 {
                duration = itemDuration
            }
            try? await Task.sleep(for: .milliseconds(250))
        }
    }

    private func configureAudio(sounding: Bool) {
        #if os(iOS)
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback, options: sounding ? [] : .mixWithOthers)
        #endif
    }

    private func clockText(_ seconds: Double) -> String {
        let whole = max(0, Int(seconds.rounded(.down)))
        return "\(whole / 60):\(String(format: "%02d", whole % 60))"
    }
}

#if os(iOS)
private struct ScreeningAirPlay: UIViewRepresentable {
    func makeUIView(context: Context) -> AVRoutePickerView {
        let view = AVRoutePickerView()
        view.tintColor = UIColor(Look.cream)
        view.activeTintColor = UIColor(Look.gilt)
        view.prioritizesVideoDevices = true
        return view
    }
    func updateUIView(_ view: AVRoutePickerView, context: Context) {}
}

/// System AVPlayerViewController with chrome hidden, bringing native Picture in Picture and AirPlay.
private struct ScreeningStage: UIViewControllerRepresentable {
    let player: AVPlayer
    let fills: Bool
    @Binding var floating: Bool

    func makeCoordinator() -> Coordinator { Coordinator(floating: $floating) }

    func makeUIViewController(context: Context) -> AVPlayerViewController {
        let controller = AVPlayerViewController()
        controller.player = player
        controller.showsPlaybackControls = false
        controller.allowsPictureInPicturePlayback = true
        controller.canStartPictureInPictureAutomaticallyFromInline = true
        controller.videoGravity = fills ? .resizeAspectFill : .resizeAspect
        controller.view.backgroundColor = .black
        controller.view.isUserInteractionEnabled = false
        controller.delegate = context.coordinator
        return controller
    }

    func updateUIViewController(_ controller: AVPlayerViewController, context: Context) {
        controller.videoGravity = fills ? .resizeAspectFill : .resizeAspect
    }

    static func dismantleUIViewController(_ controller: AVPlayerViewController, coordinator: Coordinator) {
        if !coordinator.floating {
            controller.player = nil
        }
    }

    final class Coordinator: NSObject, AVPlayerViewControllerDelegate {
        @Binding var floating: Bool
        init(floating: Binding<Bool>) { _floating = floating }
        func playerViewControllerWillStartPictureInPicture(_ controller: AVPlayerViewController) { floating = true }
        func playerViewControllerDidStopPictureInPicture(_ controller: AVPlayerViewController) { floating = false }
        func playerViewController(_ controller: AVPlayerViewController, failedToStartPictureInPictureWithError error: any Error) { floating = false }
        func playerViewController(_ controller: AVPlayerViewController, restoreUserInterfaceForPictureInPictureStopWithCompletionHandler done: @escaping (Bool) -> Void) { done(true) }
    }
}
#endif
