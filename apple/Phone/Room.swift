import SwiftUI

/// The whole app, most of the time: one picture, the owl, and you.
/// Swipe to walk. Touch the picture to step up to it, the owl for his map, yourself for your pass, the lamp for trouble, and the wall for a note.
struct Room: View {
    let museum: Museum
    let senses: Senses
    var day = 1
    /// You're standing in it. From the desk it's a picture on a screen, and behind your card on the way in you can't see it yet. Either way there's nothing in it to press, or to be read out.
    var here = true
    /// The phone's on its side, and so's the room. There's a picture, there's him and there's you, and that's all there is.
    var lying = false
    var onSound: () -> Void = {}
    /// Not every copy's got one.
    var onTelevision: (() -> Void)? = {}
    var onHours: () -> Void = {}
    var onMap: () -> Void = {}
    var onYou: () -> Void = {}
    /// Pulling down takes you a step back from the picture, and that's where the desk is. How far you've pulled, and then how far you meant to.
    var onPull: (CGFloat) -> Void = { _ in }
    var onLetGo: (CGFloat) -> Void = { _ in }
    var onDesk: () -> Void = {}
    @State private var camera = Camera()
    @State private var drag: CGFloat = 0
    @State private var hand = Hand()
    /// How tall the card is, all of it, and how far you've pulled it up.
    @State private var whole: CGFloat = 0
    @State private var lift = 0.0
    /// Lying down there's nothing to press until you touch the wall, and a few seconds later there isn't again.
    @State private var stirred = 0
    @State private var stirring = false
    /// He was already saying this when you came back up. He doesn't start again.
    @State private var heard: String?
    @Environment(\.turned) private var turned
    @Environment(\.accessibilityVoiceOverEnabled) private var listening
    @GestureState private var touching = false
    @GestureState private var pinching = false
    @ScaledMetric(relativeTo: .body) private var type: CGFloat = 1

    /// What a finger's in the middle of.
    private struct Hand {
        enum Way { case walk, step, look, read }
        var way: Way?
        var from = Camera()
        var lift = 0.0
        var pinch: Camera?
        /// Two fingers have had this one already, so whichever's left on the glass doesn't go for a walk.
        var spent = false
        var tapped: (at: CGPoint, when: Date)?
    }

    static let step = Animation.spring(response: 0.46, dampingFraction: 0.9)
    private var close: Bool { camera.closer > 0.5 }

    var body: some View {
        GeometryReader { space in
            let plan = Plan(size: space.glass, top: space.safeAreaInsets.top, bottom: space.safeAreaInsets.bottom, type: min(2.2, type), clear: space.clear, lying: lying)
            ZStack(alignment: .topLeading) {
                Corridor(you: museum.you - drag / max(1, plan.size.width), owl: museum.owl, camera: camera, led: hand.way == .walk, day: day, museum: museum, senses: senses, plan: plan)
                    .accessibilityHidden(true) // `spoken` has all of it, once
                Group {
                    if !lying { speech(plan) }
                    Group {
                        back(plan)
                        buttons(plan)
                        if !lying { desk(plan) }
                    }
                    .opacity(lying && !stirring && !listening ? 0 : 1)
                    // From the desk it's only a picture on a screen, and you can't press a picture.
                    .opacity(here ? 1 : 0)
                    .animation(.easeInOut(duration: 0.3), value: here)
                }
                .modifier(Going(closer: camera.closer))
                .allowsHitTesting(!close && (!lying || stirring))
                .accessibilityHidden(close)
                if !lying { card(plan) }
            }
            .frame(width: plan.size.width, height: plan.size.height, alignment: .topLeading)
            .clipped()
            .contentShape(Rectangle())
            // Measured on the glass, because the room itself gets smaller when you step back from it.
            .gesture(DragGesture(minimumDistance: 7, coordinateSpace: .global).updating($touching) { _, on, _ in on = true }.onChanged { pull($0, plan) }.onEnded { release($0, plan) })
            .simultaneousGesture(MagnifyGesture().updating($pinching) { _, on, _ in on = true }.onChanged { pinch($0, plan) }.onEnded { unpinch($0, plan) })
            .onTapGesture { tap($0, plan) }
            .overlay(alignment: .topLeading) { spoken(plan) }
            .ignoresSafeArea()
            .onChange(of: touching) { if !touching { dropped(plan) } }
            .onChange(of: pinching) { if !pinching, hand.pinch != nil { unpinched(plan) } }
            .onChange(of: museum.asleep) { if museum.asleep { camera = Camera() } }
            // You were right up to it when you turned the phone, so you still are.
            .onAppear {
                guard turned else { return museum.rejoin() }
                heard = museum.says
                if museum.staying { camera = Camera(closer: 1) }
            }
            .task(id: stirred) {
                guard stirred > 0 else { return }
                withAnimation(.easeOut(duration: 0.25)) { stirring = true }
                try? await Task.sleep(for: .seconds(3.5))
                if !Task.isCancelled { withAnimation(.easeOut(duration: 0.5)) { stirring = false } }
            }
        }
        .background(Color.black)
    }

    // MARK: Hands

    private func shape() -> Double? { museum.picture.map { museum.art.shape($0) } }

    private func pull(_ move: DragGesture.Value, _ plan: Plan) {
        senses.breeze.finger = (move.location, move.velocity)
        // With no signal there's nowhere to walk to, but there's always somebody's desk.
        guard hand.pinch == nil, !hand.spent, !museum.asleep || museum.dark else { return }
        if hand.way == nil {
            (hand.from, hand.lift) = (camera, lift)
            let up = move.translation.height < 0, card = close ? hung(plan)?.isLong(whole) == true : false
            hand.way = museum.asleep ? .step : camera.zoom > 1.01 ? .look : abs(move.translation.width) >= abs(move.translation.height) ? .walk : card && up == (lift < 0.5) ? .read : .step
        }
        var live = Transaction()
        live.tracksVelocity = true
        withTransaction(live) {
            switch hand.way {
            case .walk: drag = move.translation.width / (close ? 1.25 : 1)
            case .look: camera.pan = CGSize(width: hand.from.pan.width + move.translation.width, height: hand.from.pan.height + move.translation.height)
            case .read: lift = min(1, max(0, hand.lift - move.translation.height / max(1, hung(plan)?.travel(whole) ?? 1)))
            case .step where hand.from.closer < 0.5 && (move.translation.height > 0 || museum.asleep):
                camera.closer = 0
                onPull(max(0, move.translation.height))
            case .step where museum.picture != nil:
                onPull(0)
                let by = move.translation.height / 420
                camera.closer = hand.from.closer > 0.5 ? 1 - give(by) : -give(by)
            default: break
            }
        }
    }

    /// Easy one way, stiff the other.
    private func give(_ by: Double) -> Double { hand.from.closer > 0.5 ? (by > 0 ? by : by * 0.12) : max(-1.08, by) }

    private func release(_ move: DragGesture.Value, _ plan: Plan) {
        if hand.way == nil { pull(move, plan) } // over before the phone had time to say it had begun
        let way = hand.way, thrown = move.predictedEndTranslation
        (hand.way, hand.spent) = (nil, false)
        senses.breeze.finger = nil
        if way == .step, hand.from.closer < 0.5 {
            onLetGo(max(0, thrown.height))
            if move.translation.height > 0 || museum.asleep { return }
        }
        switch way {
        case .walk: walk(thrown.width < -plan.size.width * 0.3 ? 1 : thrown.width > plan.size.width * 0.3 ? -1 : 0)
        case .read: read(abs(thrown.height) > 60 ? thrown.height < 0 : hand.lift > 0.5, was: hand.lift > 0.5)
        case .step where hand.from.closer > 0.5: thrown.height > 130 ? stepBack() : stepUp(again: true)
        case .step: thrown.height < -170 ? stepUp() : stepBack()
        case .look:
            guard let shape = shape() else { return }
            var end = camera
            end.pan = CGSize(width: hand.from.pan.width + move.translation.width + (thrown.width - move.translation.width) * 0.55,
                             height: hand.from.pan.height + move.translation.height + (thrown.height - move.translation.height) * 0.55)
            end.settle(plan.close(shape), in: plan.clear)
            withAnimation(.spring(response: 0.5, dampingFraction: 0.95)) { camera = end }
        case nil: break
        }
    }

    /// The phone can take a finger away without telling anybody.
    private func dropped(_ plan: Plan) {
        senses.breeze.finger = nil
        hand.spent = false
        guard let way = hand.way else { return }
        hand.way = nil
        withAnimation(Self.step) {
            drag = 0
            if way == .step { onLetGo(0) }
            if way == .read { lift = hand.lift }
            if way == .look, let shape = shape() { camera.settle(plan.close(shape), in: plan.clear) }
            if camera.zoom <= 1.01 { camera = Camera(closer: camera.closer > 0.5 ? 1 : 0) }
        }
        if way == .step, !close { rejoin() }
    }

    /// Two fingers walk you up to the picture, and on into it. The other way takes you back to the wall, and the next one back to the desk, with the whole room getting smaller between your fingers.
    private func pinch(_ move: MagnifyGesture.Value, _ plan: Plan) {
        guard !museum.asleep || museum.dark else { return }
        let start = hand.pinch ?? camera
        if hand.pinch == nil {
            hand.pinch = camera
            hand.way = nil
            withAnimation(Self.step) { (drag, lift) = (0, 0) }
        }
        // The room's about a third of its size by the time it's on his screen, and half the glass is all the way there.
        if start.closer < 0.5 { onPull(max(0, 1 - move.magnification) / 0.66 * plan.size.height / 2) }
        guard !museum.asleep, let shape = shape() else { return }
        let to = plan.close(shape), from = plan.box(shape)
        let reach = max(1.3, to.width / from.width), size = pow(reach, max(0, start.closer)) * start.zoom * move.magnification
        var now = Camera()
        now.closer = size >= 1 ? min(1, log(size) / log(reach)) : start.closer < 0.5 ? 0 : max(-0.5, log(size) / log(reach) * 0.35)
        now.zoom = max(1, size / reach)
        // What was under your fingers stays under your fingers.
        let was = start.middle(from: from, to: to), base = now.middle(from: from, to: to), grown = now.zoom / start.zoom
        if now.zoom > 1 {
            now.pan = CGSize(width: move.startLocation.x + (was.x - move.startLocation.x) * grown - base.x, height: move.startLocation.y + (was.y - move.startLocation.y) * grown - base.y)
        }
        camera = now
    }

    private func unpinch(_ move: MagnifyGesture.Value, _ plan: Plan) {
        if hand.pinch == nil { pinch(move, plan) }
        guard let start = hand.pinch else { return }
        (hand.pinch, hand.spent) = (nil, touching)
        if start.closer < 0.5, move.magnification < 1 {
            withAnimation(Self.step) { camera = Camera() }
            return onLetGo(move.magnification < 0.84 ? 1000 : 0)
        }
        guard !museum.asleep, let shape = shape() else { return }
        guard camera.closer > (start.closer > 0.5 ? 0.75 : 0.3) else { return stepBack() }
        var end = camera
        end.closer = 1
        // Nearly out is out: the card comes back, and it's got the way home on it.
        if end.zoom < (move.magnification < 1 ? 1.5 : 1.12) { end = Camera(closer: 1) }
        end.settle(plan.close(shape), in: plan.clear)
        if start.closer < 0.5 { arrive() }
        withAnimation(Self.step) { camera = end }
    }

    /// Both fingers gone, and nobody said where they'd got to.
    private func unpinched(_ plan: Plan) {
        hand.pinch = nil
        onLetGo(0)
        guard camera.zoom <= 1.01 else {
            if let shape = shape() { withAnimation(Self.step) { camera.settle(plan.close(shape), in: plan.clear) } }
            return
        }
        withAnimation(Self.step) { camera = Camera(closer: camera.closer > 0.5 ? 1 : 0) }
        if !close { rejoin() }
    }

    private func tap(_ spot: CGPoint, _ plan: Plan) {
        // No signal. Your pass, the postcards and the help are on the phone already.
        if museum.dark, museum.asleep {
            if plan.owl.contains(spot) { onMap() } else if plan.visitor.contains(spot) { onYou() }
            return
        }
        guard !museum.asleep else { return }
        if close, let shape = shape() {
            if lift > 0.5 { return read(false, was: true) }
            // With your nose against it there's only the picture. Touch it and you've got the card back.
            if camera.zoom > 1.01 {
                hand.tapped = nil
                return withAnimation(Self.step) { camera = Camera(closer: 1) }
            }
            let to = plan.close(shape)
            guard !lying, to.contains(spot) else { return stepBack() }
            // Twice for a closer look.
            if let last = hand.tapped, last.when.timeIntervalSinceNow > -0.34, hypot(last.at.x - spot.x, last.at.y - spot.y) < 44 {
                hand.tapped = nil
                var end = Camera(closer: 1, zoom: 2.6)
                end.pan = CGSize(width: (to.midX - spot.x) * (end.zoom - 1), height: (to.midY - spot.y) * (end.zoom - 1))
                end.settle(to, in: plan.clear)
                withAnimation(Self.step) { camera = end }
            } else {
                hand.tapped = (spot, .now)
            }
            return
        }
        if !lying, museum.owlHere, plan.owl.insetBy(dx: 0, dy: -8).contains(spot) {
            senses.hoot()
            return onMap()
        }
        if !lying, plan.visitor.insetBy(dx: 0, dy: -8).contains(spot) { return onYou() }
        // He's asked you to get the light. Anywhere near it will do.
        if museum.asking { return museum.flick() }
        if museum.atDoor {
            if spot.y > plan.lintel, spot.y < plan.floor, !(lying || plan.size.roomy) || plan.doorway.contains(spot) { walk(1) } else { touch(spot, plan) }
            return
        }
        guard let shape = shape() else { return }
        let box = plan.box(shape), bulb = Plan.bulb(box)
        if abs(spot.x - bulb.x) < plan.lamp(box) / 2 + 14, abs(spot.y - bulb.y + 6) < 22 { return museum.flick() }
        let label = lying ? .null : CGRect(x: box.minX - Plan.frame, y: box.maxY, width: min(250, box.width), height: 96)
        if box.insetBy(dx: -Plan.frame, dy: -Plan.frame).contains(spot) || label.contains(spot) { return stepUp() }
        touch(spot, plan)
    }

    /// Only the wall.
    private func touch(_ spot: CGPoint, _ plan: Plan) {
        stirred += 1
        senses.ring(at: spot, in: plan.size)
    }

    // MARK: Feet

    private func walk(_ steps: Int) {
        guard steps != 0 else { return withAnimation(.spring(response: 0.4, dampingFraction: 0.84)) { drag = 0 } }
        stirred += 1
        let near = close, door = Round.isDoor(museum.stop + steps)
        museum.walk(by: steps) {
            (drag, lift) = (0, 0)
            if door { camera = Camera() }
        }
        // Up close, he doesn't get to walk you off.
        if near, !door { museum.stay() }
    }

    private func stepUp(again: Bool = false) {
        guard museum.picture != nil else { return }
        if !again { arrive() }
        withAnimation(Self.step) { camera = Camera(closer: 1) }
    }

    private func arrive() {
        museum.stay()
        senses.closer()
    }

    private func stepBack() {
        if close || hand.from.closer > 0.5 { senses.footfall(mine: true) }
        hand.from = Camera()
        // The whole of his note goes while you still can't see it. He's only saying one line of it.
        var quietly = Transaction()
        quietly.disablesAnimations = true
        withTransaction(quietly) { rejoin() }
        withAnimation(Self.step) { (camera, lift) = (Camera(), 0) }
    }

    /// Back with him, and with whatever he's in the middle of saying. He doesn't start again from the top.
    private func rejoin() {
        museum.rejoin()
        heard = museum.says
    }

    /// Up with the card, to read all of it, and down again.
    private func read(_ on: Bool, was: Bool) {
        if on != was { senses.paper(on) }
        withAnimation(.spring(response: 0.42, dampingFraction: 0.9)) { lift = on ? 1 : 0 }
    }

    // MARK: Words

    private func speech(_ plan: Plan) -> some View {
        let at = museum.atDoor ? plan.doorway.insetBy(dx: 22, dy: 0) : plan.inner // inside the doorframe
        return ZStack(alignment: .bottomLeading) {
            if let says = museum.says {
                Spoken(text: says, size: museum.withOwl || museum.remark != nil ? plan.loud : (plan.loud * 0.86).rounded(), still: museum.still || says == heard)
                    .id(says)
                    .transition(.said(still: museum.still))
            } else if museum.dark {
                Spoken(text: "no signal in here. i’ll keep trying the switch. the games still work.", size: plan.loud, still: museum.still).transition(.opacity)
            }
        }
        .frame(width: min(at.width, plan.breath), height: plan.speech, alignment: .bottomLeading)
        .offset(x: at.minX, y: plan.speechBottom - plan.speech)
        .animation(.easeInOut(duration: 0.3), value: museum.says)
        .allowsHitTesting(false)
    }

    /// Where the card goes: under the picture, and clear of its frame.
    private func hung(_ plan: Plan) -> Card.Hung? {
        guard let shape = shape() else { return nil }
        let to = plan.close(shape)
        return .init(top: to.maxY + Plan.frame * to.width / plan.box(shape).width + 16, floor: plan.size.height - max(14, plan.bottom), roof: plan.top + 8)
    }

    /// What you can't see isn't there at all. Something that's only invisible, iOS still reads out, whatever it's been told.
    private func card(_ plan: Plan) -> some View {
        let shown = here && close && camera.zoom < 1.03 && !museum.walking, wide = plan.size.roomy ? min(plan.inner.width, 720) : plan.inner.width
        return ZStack(alignment: .topLeading) {
            if shown, let picture = museum.picture, let hung = hung(plan) {
                Card(picture: picture, note: museum.notes(picture), hung: hung, lift: lift, whole: $whole, onLift: { read(lift < 0.5, was: lift > 0.5) }, onBack: stepBack)
                    .frame(width: wide, alignment: .leading)
                    .offset(x: plan.clear.midX - wide / 2, y: hung.y(whole, lift))
                    .opacity(min(1, max(0, (camera.closer - 0.5) * 2.2)))
                    // You look at the picture first, and then at what it says underneath.
                    .transition(.asymmetric(insertion: .offset(y: 40).combined(with: .opacity).animation(Self.step.delay(0.11)), removal: .opacity.animation(.easeOut(duration: 0.12))))
                    .id(picture.id)
            }
        }
        .animation(Self.step, value: shown)
    }

    /// Where the owl was standing, once you've gone off on your own.
    private func back(_ plan: Plan) -> some View {
        let away = museum.toOwl, lost = !museum.owlHere && !museum.walking && !museum.asleep && !close
        // A phone with everything set larger is as narrow as they come, and there's a button for the sound next to this. On its side there's only the bit of floor between the two of you.
        let tight = lying || plan.clear.width < 350
        return ZStack(alignment: .leading) {
            if lost {
                // What's inside has its own way of coming and going, so it's this that fades.
                HStack(spacing: 0) {
                    InReach(here, "Go back to the owl") { museum.join() } label: {
                        HStack(spacing: tight ? 3 : 6) {
                            if away < 0 { Image(systemName: "arrow.left") }
                            if let owl = Cast.owl?.standing {
                                // From the top of his head to the bottom of his glasses.
                                Image(decorative: owl, scale: 1).resizable().interpolation(.none).frame(width: 64, height: 64).offset(x: -14, y: -4).frame(width: 40, height: 32, alignment: .topLeading).clipped()
                            }
                            if away > 0 { Image(systemName: "arrow.right") }
                        }
                        .font(.system(size: 17, weight: .bold))
                        .foregroundStyle(Look.ink)
                        .padding(.horizontal, tight ? 6 : 11)
                        .frame(height: 44)
                        .background(Look.cream, in: Capsule())
                    }
                    .buttonStyle(Pressed())
                    .fixedSize()
                }
                .transition(.opacity)
            }
        }
        .frame(width: plan.inner.width, height: 48, alignment: .leading)
        .offset(x: plan.owl.minX + 14 - (tight && !lying ? 8 : 0), y: plan.size.height - max(plan.bottom, 14) - 54)
        .animation(.easeOut(duration: 0.25), value: lost)
    }

    private func buttons(_ plan: Plan) -> some View {
        // With no signal there's nothing on the walls and nothing on the television. The games are on the phone already.
        let shut = museum.asleep && museum.dark
        return ZStack {
            if !close, !museum.asleep || shut {
                HStack(spacing: 2) {
                    if !shut {
                        InReach(here, senses.sounding ? "Turn the sound off" : "Turn the sound on", act: onSound) { Sign("sound") { Image(systemName: senses.sounding ? "speaker.wave.2.fill" : "speaker.slash.fill").contentTransition(.symbolEffect(.replace)) } }
                        if !lying, let onTelevision { InReach(here, "Watch it on television", act: onTelevision) { Sign("tv") { Image(systemName: "tv") } } }
                    }
                    if !lying { InReach(here, "After hours. Games for a real room", act: onHours) { Sign("games", winks: museum.winks, still: museum.still) { Image(systemName: "moon.fill") } } }
                }
                .transition(.opacity)
            }
        }
        .buttonStyle(Pressed())
        .foregroundStyle(Look.cream.opacity(0.78))
        .position(x: (plan.owl.midX + plan.visitor.midX) / 2, y: plan.size.height - max(plan.bottom, 14) - 26)
        .animation(.easeOut(duration: 0.6).delay(0.5), value: museum.asleep)
        .animation(.easeOut(duration: 0.6), value: shut)
    }

    /// For anybody who doesn't know about pulling down, or can't.
    private func desk(_ plan: Plan) -> some View {
        ZStack {
            if !close, !museum.asleep || museum.dark {
                HStack(spacing: 0) { InReach(here, "The front desk", hint: "Everything the office is doing right now. Pulling down takes you there too", act: onDesk) { Sign("desk") { Image(systemName: "lamp.desk.fill") } } }
                    .transition(.opacity)
            }
        }
        .buttonStyle(Pressed())
        .foregroundStyle(Look.cream.opacity(0.78))
        .position(x: plan.inner.maxX - 14, y: max(plan.top, Look.ceiling) + 24)
        .animation(.easeOut(duration: 0.6).delay(0.5), value: museum.asleep)
    }

    // MARK: For VoiceOver, which has no use for a picture of a room

    private func spoken(_ plan: Plan) -> some View {
        ZStack(alignment: .topLeading) {
            if !here {
                EmptyView()
            } else if lying, close, let picture = museum.picture {
                place(CGRect(origin: .zero, size: plan.size), [picture.by.isEmpty ? picture.name : "\(picture.name), by \(picture.by)", museum.notes(picture)].compactMap(\.self).joined(separator: ". "), "Steps back") { stepBack() }
            } else if !close, !museum.asleep {
                if let picture = museum.picture {
                    let box = plan.box(museum.art.shape(picture))
                    place(box, (picture.made.isEmpty ? picture.name : "\(picture.name), by \(picture.made)") + (picture.alt.map { ". " + $0 } ?? ""), "Steps up to it") { stepUp() }
                        .accessibilityAdjustableAction { walk($0 == .increment ? 1 : -1) }
                        .accessibilitySortPriority(3)
                } else {
                    place(plan.doorway, "The door to room \(museum.gallery?.room(at: museum.stop).number ?? 1)" + (museum.sign(at: museum.stop).map { ". " + $0.spoken } ?? ""), "Goes in") { walk(1) }
                        .accessibilityAdjustableAction { walk($0 == .increment ? 1 : -1) }
                        .accessibilitySortPriority(3)
                }
                if let lying = plan.lying {
                    if let says = museum.says { Color.clear.frame(width: lying.beside.width, height: lying.beside.height).accessibilityElement().accessibilityLabel("The owl says: \(says)").accessibilitySortPriority(2).offset(x: lying.beside.minX, y: lying.beside.minY) }
                } else {
                    if museum.owlHere { place(plan.owl, "The owl", "Gives you his map", onMap) }
                    place(plan.visitor, "You", "Shows your visitor’s pass", onYou)
                }
            } else if close, camera.zoom > 1.03, let picture = museum.picture {
                place(CGRect(origin: .zero, size: plan.size), "\(picture.name), very close", "Brings the card back") { withAnimation(Self.step) { camera = Camera(closer: 1) } }
            } else if museum.dark, museum.asleep {
                place(plan.owl, "The owl", "Gives you his map", onMap)
                place(plan.visitor, "You", "Shows your visitor’s pass", onYou)
            }
        }
        .allowsHitTesting(false)
    }

    private func place(_ at: CGRect, _ name: String, _ hint: String, _ act: @escaping () -> Void) -> some View {
        Color.clear.frame(width: at.width, height: at.height)
            .accessibilityElement()
            .accessibilityLabel(name)
            .accessibilityHint(hint)
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { act() }
            .offset(x: at.minX, y: at.minY)
    }
}

/// Something to press, as long as you're here to press it. From further off it's only part of the picture.
/// Hiding it isn't enough. iOS lists a button however well it's hidden, so there isn't one.
private struct InReach<Label: View>: View {
    let here: Bool
    let name: String
    let hint: String
    let act: () -> Void
    let label: Label

    init(_ here: Bool, _ name: String, hint: String = "", act: @escaping () -> Void, @ViewBuilder label: () -> Label) {
        (self.here, self.name, self.hint, self.act, self.label) = (here, name, hint, act, label())
    }

    var body: some View {
        if here {
            Button(action: act) { label }.accessibilityLabel(name).accessibilityHint(hint).transition(.identity)
        } else {
            label.accessibilityHidden(true).transition(.identity)
        }
    }
}

/// One of the three things by the skirting board, or the lamp in the corner, with its name under it.
struct Sign<Picture: View>: View {
    let name: String
    let winks: Int
    let still: Bool
    let picture: Picture
    @State private var bright = false

    init(_ name: String, winks: Int = 0, still: Bool = false, @ViewBuilder picture: () -> Picture) {
        (self.name, self.winks, self.still, self.picture) = (name, winks, still, picture())
    }

    var body: some View {
        VStack(spacing: 3) {
            picture.font(.system(size: 18, weight: .semibold)).frame(height: 22)
                .shadow(color: Look.bulb.opacity(bright ? 0.95 : 0), radius: 11)
                .scaleEffect(bright && !still ? 1.22 : 1)
            Text(name).font(Look.medium(12, .caption2)).lineLimit(1).fixedSize()
        }
        .foregroundStyle(bright ? AnyShapeStyle(Look.bulb) : AnyShapeStyle(.foreground))
        .frame(width: 50, height: 54)
        .contentShape(Rectangle())
        .dynamicTypeSize(...DynamicTypeSize.xLarge) // there's an owl on one side and you on the other
        .task(id: winks) {
            // The light catches it, twice.
            guard winks > 0 else { return }
            for _ in 0..<2 {
                withAnimation(.easeOut(duration: 0.28)) { bright = true }
                try? await Task.sleep(for: .seconds(0.6))
                withAnimation(.easeIn(duration: 0.5)) { bright = false }
                try? await Task.sleep(for: .seconds(0.55))
            }
            bright = false
        }
    }
}

/// Things give a little when they're pressed.
struct Pressed: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.9 : 1)
            .opacity(configuration.isPressed ? 0.75 : 1)
            .animation(.spring(response: 0.24, dampingFraction: 0.6), value: configuration.isPressed)
    }
}

extension AnyTransition {
    /// What he said last goes, and then there's what he's saying now. One on top of the other, you can't read either.
    @MainActor static func said(still: Bool) -> AnyTransition {
        .asymmetric(insertion: .opacity.animation(.easeOut(duration: still ? 0.3 : 0.12).delay(0.15)), removal: .opacity.animation(.easeIn(duration: 0.15)))
    }
}

/// What he's saying and the things on the floor are gone before you've got halfway to the picture, so the card has the place to itself. Left to itself, SwiftUI would fade them evenly all the way there.
private struct Going: ViewModifier, Animatable {
    var closer: Double
    nonisolated var animatableData: Double { get { closer } set { closer = newValue } }

    func body(content: Content) -> some View { content.opacity(1 - min(1, max(0, closer) * 2.4)) }
}

/// He says it a word at a time.
struct Spoken: View {
    let text: String
    let size: CGFloat
    let still: Bool
    var color = Look.cream
    @State private var started = Date.now
    @State private var said = false
    @Environment(\.dynamicTypeSize) private var type
    private static let word = 0.105

    /// The way he'd break it up himself. The last word doesn't get a row all to itself, and one letter stays with whatever comes after it.
    static func gap(before i: Int, in words: [Substring], big: Bool) -> String {
        guard i > 0 else { return "" }
        let last = i == words.count - 1 && i > 2 && words[i].count + words[i - 1].count < 14
        return !big && (last || (words[i - 1].count == 1 && words[i].count < 10)) ? "\u{a0}" : " "
    }
    static func set(_ text: String, big: Bool) -> String {
        let words = text.split(separator: " ")
        return words.indices.map { gap(before: $0, in: words, big: big) + words[$0] }.joined()
    }

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 30, paused: said || still)) { time in
            Text(line(after: said || still ? .infinity : time.date.timeIntervalSince(started)))
                .font(Look.medium(size))
                .lineSpacing(1)
                .minimumScaleFactor(0.3)
                .dynamicTypeSize(...DynamicTypeSize.accessibility2) // any bigger and the long ones don't fit
                .shadow(color: .black.opacity(color == Look.cream ? 0.45 : 0), radius: 5, y: 1)
        }
        .accessibilityLabel(text)
        .task {
            started = .now
            try? await Task.sleep(for: .seconds(Double(text.count(where: { $0 == " " }) + 1) * Self.word + 0.4))
            said = true
        }
    }

    private func line(after age: TimeInterval) -> AttributedString {
        var line = AttributedString()
        let words = text.split(separator: " ")
        for (i, word) in words.enumerated() {
            var next = AttributedString(Self.gap(before: i, in: words, big: type.isAccessibilitySize) + word)
            next.foregroundColor = color.opacity(min(1, max(0, (age - Double(i) * Self.word) / 0.24)))
            line += next
        }
        return line
    }
}
