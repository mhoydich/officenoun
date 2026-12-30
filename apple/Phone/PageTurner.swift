import SwiftUI
import UIKit

/// Sits beside you and turns the pages.
/// The one you touch is always the real one. The moment you take hold of the paper a picture of it goes up on the glass in the same place, and the real one comes back when it's landed.
final class PageTurner: UIViewController {
    private let issue: Issue, breeze: Breeze
    private var table = Tabletop(size: .zero, top: 0, bottom: 0)
    private(set) var turning: Turning
    private let real: RealPages, cloth = Cloth(), night = UIView()
    private var glass: PaperView?
    private(set) var press: Press?
    private var still = false
    private var onGone: () -> Void = {}

    /// Where it's got to: still on the rack, on its way up the table, lying there, on its way back, or gone.
    private enum Place { case rack, coming(since: Double), here, going(since: Double), gone }
    private var place = Place.rack
    /// When you first got to the table, and whether the room's been told you're coming back.
    private var arrived = 0.0, told = false
    private var hand = Hand.off
    private enum Hand {
        case off
        /// It's the paper's finger, but it hasn't said which way.
        case waiting(CGPoint, since: Double)
        /// On the very edge, which has come up to meet it.
        case edge(CGPoint, since: Double)
        /// It's been there a while, so it's only somebody's thumb, holding the magazine. If it goes anywhere after all, so does the page.
        case resting(CGPoint)
        case pulling
        /// Whether the paper's still got anything to wait for.
        var isFree: Bool { switch self { case .off, .resting: true; default: false } }
    }

    private var link: CADisplayLink?
    private var last = 0.0, now = 0.0
    /// How far the hole in the glass is open. All the way, and it's the real page you can see.
    private var hole = 0.0
    /// How many more frames until it starts to open. The page needs to have been on the screen behind the glass first.
    private var wait = 0
    /// Something's changed that the glass hasn't shown yet.
    private var owed = true
    private var painted = SIMD2<Double>.zero
    /// When the last page landed, when somebody last put a finger down, and when it'll be all right to do something slow.
    private var landed = 0.0, touched = -9.0, quiet = 0.0
    private var stirred = false
    /// Pages that have changed since their picture was taken, and what had been done to them all the last time anybody said.
    private var stale: Set<Int> = [], done: Doings
    /// What was on the blank page when this finger came down. If there's more on it now, it's a pencil.
    private var drawn: Sketch?

    init(issue: Issue, breeze: Breeze) {
        (self.issue, self.breeze, done) = (issue, breeze, Doings(issue))
        turning = Turning(size: SIMD2(1, 1), page: issue.page, count: Issue.count)
        real = RealPages(issue: issue)
        super.init(nibName: nil, bundle: nil)
    }
    @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }

    override func loadView() { view = Desk(turner: self) }

    override func viewDidLoad() {
        super.viewDidLoad()
        real.tapped = { [weak self] in self?.tapped($0) }
        real.asked = { [weak self] in self?.asked($0) }
        night.backgroundColor = .black
        for one in [cloth, real, night] { view.addSubview(one) }
        view.addGestureRecognizer(Grip(hands: self))
        listen()
        Task { [weak self] in
            let kit = await PaperPainter.kit.value
            self?.lamp(kit)
        }
    }

    /// The painter's here. On a phone without one the pages just lie there and fade over, which is still a magazine.
    private func lamp(_ kit: PaperPainter.Kit?) {
        guard let kit else { return lie() }
        let papers = (1...Issue.count).map { page in
            let ink = Stock.of(page).paper.resolve(in: EnvironmentValues())
            return SIMD3(ink.red, ink.green, ink.blue)
        }
        let glass = PaperView(painter: PaperPainter(kit: kit, papers: papers))
        (press, self.glass) = (Press(kit: kit), glass)
        view.insertSubview(glass, belowSubview: night)
        view.setNeedsLayout()
    }

    func set(_ pages: Pages, _ values: EnvironmentValues) {
        (still, onGone) = (pages.still, pages.onGone)
        let different = real.set(values)
        if different || pages.table != table {
            table = pages.table
            // A different shape of phone, or bigger lettering, is a different piece of paper.
            putDown()
            turning = Turning(size: SIMD2(table.page.width, table.page.height), page: turning.top, count: Issue.count)
            press?.forget()
            owed = true
            view.setNeedsLayout()
        }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        guard table.page.width > 0 else { return }
        real.frame = table.page
        for one in [cloth, glass, night].compactMap(\.self) where one.frame != view.bounds { one.frame = view.bounds }
        if real.pages.isEmpty { bring(turning.top) }
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard link == nil else { return }
        arrived = CACurrentMediaTime()
        let link = CADisplayLink(target: Weakly(self), selector: #selector(Weakly.tick))
        link.add(to: .main, forMode: .common)
        self.link = link
        NotificationCenter.default.addObserver(self, selector: #selector(putDown), name: UIApplication.willResignActiveNotification, object: nil)
    }

    /// If anything ever covers it up, or it's taken away in a hurry, it's lying flat first, and there's nobody turning pages in the dark.
    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        putDown()
    }
    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        stop()
    }

    func stop() {
        link?.invalidate()
        link = nil
        NotificationCenter.default.removeObserver(self)
    }

    // MARK: Pages and pictures of them

    private func bring(_ page: Int) {
        real.slip(page, self)
        real.bring(page)
    }

    /// Everything's flat, and this is the page you're looking at now.
    private func rest(on page: Int) {
        bring(page)
        // If it came down with only a small picture on it, this is the time for a proper one. Nothing's moving.
        if flies, press?.has(page, sharp: true) != true { print(page) }
        press?.tidy(around: page)
        (landed, wait, owed) = (now, 2, true)
        guard page != issue.page else { return }
        // The last one stops whatever it was doing, and the picture of it is from when it was still at it.
        real.wake(nil)
        stale.insert(issue.page)
        issue.page = page
        UIAccessibility.post(notification: .pageScrolled, argument: "page \(page) of \(Issue.count)")
    }

    /// The page in your hand, exactly as it was. Then the glass shuts.
    private func shut() {
        guard hole > 0, let view = real[issue.page] else { return }
        // All but the first plate on page 4. By the time this is down again, somebody else might have the phone.
        let secret = issue.page == 4 && issue.choosing.step == .plate
        if secret { issue.choosing.next() }
        if press?.print(issue.page, from: view, fresh: secret) != false { stale.remove(issue.page) }
        (hole, owed) = (0, true)
    }

    private func print(_ page: Int, sharp: Bool = true) {
        guard let view = real[page], press?.print(page, from: view, fresh: true, sharp: sharp) != false else { return }
        stale.remove(page)
    }

    /// Nobody gets shown a page with nothing on it. If they're quicker than the printer, it's done now.
    private func have(_ page: Int, sharp: Bool, fresh: Bool = false) {
        guard let press, (1...Issue.count).contains(page), !press.has(page, sharp: sharp) || (fresh && stale.contains(page)) else { return }
        real.slip(page, self)
        print(page)
    }

    /// Which of these to see to next. One that's been fetched already gets finished, or it'd have been fetched for nothing.
    private func next(_ pages: [Int]) -> Int? { pages.first { real[$0] != nil } ?? pages.first }

    /// The nearest page there's something to do about. The ones either side have to be here themselves, and all of them need a picture.
    private var due: Int? {
        let top = issue.page
        func far(_ page: Int) -> Int { abs(page - top) * 2 - (page > top ? 1 : 0) }
        return next((1...Issue.count).sorted { far($0) < far($1) }.filter { page in
            if abs(page - top) == 1, real[page] == nil { return true }
            return page != top && flies && (stale.contains(page) || press?.has(page, sharp: abs(page - top) <= Press.near) != true)
        })
    }

    /// One thing at a time, and nobody notices: the page itself, and next time a picture of it. Then there's a frame for everybody else.
    private func prepare(_ page: Int) {
        let began = CACurrentMediaTime()
        if real[page] != nil { print(page, sharp: abs(page - turning.top) <= Press.near) } else {
            real.clear(around: issue.page, turning.top)
            real.slip(page, self)
        }
        quiet = now + CACurrentMediaTime() - began + 0.008
    }

    /// Anything on a page can change while you're looking at it, and somebody on one can ask for another.
    private func listen() {
        withObservationTracking {
            _ = (issue.wanted, issue.putBack, Doings(issue))
        } onChange: { [weak self] in
            Task { @MainActor in
                self?.heard()
                self?.listen()
            }
        }
    }

    private func heard() {
        let doings = Doings(issue)
        if doings != done {
            stale.formUnion(doings.pages(since: done))
            done = doings
            quiet = max(quiet, now + 0.4)
        }
        if issue.putBack { return putBack() }
        guard isHere, let page = issue.wanted else { return }
        issue.wanted = nil
        go(to: page)
    }

    // MARK: Turning

    private var isHere: Bool { if case .here = place { true } else { false } }
    /// Whether the paper goes over, or one page fades into the next.
    private var flies: Bool { !still && glass != nil && !UIAccessibility.isVoiceOverRunning }

    /// A touch by the side of the page, on nothing in particular.
    private func tapped(_ spot: CGPoint) {
        // The arrow in the corner says there's more of this page, so that's what it gets you.
        if let page = real[issue.page]?.scroller, spot.x > table.page.width - 68, spot.y > table.page.height - 62 {
            let end = page.contentSize.height - page.bounds.height
            if end > 40, page.contentOffset.y < 24 { return page.setContentOffset(CGPoint(x: 0, y: min(end, page.bounds.height * 0.8)), animated: !still) }
        }
        let way = spot.x > table.page.width - 44 ? 1 : spot.x < 44 ? -1 : 0
        guard way != 0, isHere, !issue.held else { return }
        guard flies else { return fade(to: issue.page + way) }
        have(turning.top + way, sharp: turning.isFlat, fresh: true)
        turning.tap(at: SIMD2(spot.x, spot.y), leftward: way > 0)
        if !turning.isFlat { shut(); lift(way > 0) }
    }

    private func asked(_ way: Int) { fade(to: issue.page + way) }

    private func go(to page: Int) {
        let page = min(Issue.count, max(1, page))
        guard page != turning.top, isHere else { return }
        guard flies else { return fade(to: page) }
        shut()
        // The one it's going to is the only one anybody gets a proper look at.
        have(page, sharp: true, fresh: true)
        turning.riffle(to: page)
        lift(page > issue.page)
        last = 0
    }

    /// For anybody who'd rather things didn't fly about: this one goes, and that one comes.
    private func fade(to page: Int) {
        guard (1...Issue.count).contains(page), page != issue.page, isHere else { return }
        turning = Turning(size: turning.size, page: page, count: Issue.count)
        hand = .off
        rest(on: page)
        (hole, wait) = (1, 0)
        real.wake(page)
        let view = real[page]
        view?.alpha = 0
        UIView.animate(withDuration: 0.2, delay: 0, options: [.curveEaseInOut, .allowUserInteraction]) { view?.alpha = 1 }
        quiet = now + 0.3
        land(.init(page: page, over: true, speed: 6, last: true))
    }

    /// The phone's ringing, or it's on its side, or you've gone somewhere else. Nothing's left standing up.
    @objc private func putDown() {
        hand = .off
        guard !turning.isFlat else { return }
        turning.settle()
        issue.band.rustle(0)
        rest(on: turning.top)
        paint()
    }

    private func putBack() {
        switch place {
        case .going, .gone: return
        // It never got as far as the light.
        case .rack: return gone()
        case .coming(let since): place = .going(since: now - Self.away * max(0, 1 - (now - since) / Self.long))
        // Anything that's still in the air comes down on the way.
        case .here:
            hand = .off
            turning.letGo(speed: .zero)
            shut()
            place = .going(since: now)
        }
        guard flies else { return gone() }
        issue.band.play(.away, 0.4)
    }

    private func gone() {
        place = .gone
        issue.band.rustle(0)
        home()
    }

    private func home() {
        guard !told else { return }
        told = true
        let done = onGone
        Task { done() }
    }

    // MARK: Time

    fileprivate func tick(_ link: CADisplayLink) {
        let next = link.targetTimestamp, time = last == 0 ? 0 : min(0.1, max(0, next - last))
        (last, now) = (next, next)
        guard glass != nil, table.page.width > 0 else { return }
        var pace: Float = 120
        switch place {
        case .rack: fetch()
        case .coming(let since): come(min(1, max(0, now - since) / Self.long))
        case .here where !turning.isFlat: fly(time)
        case .here where hole < 1: turning.rest(time); open(time)
        case .here: turning.rest(time); pace = idle()
        case .going(let since): leave(min(1, (now - since) / Self.away), time)
        case .gone: return
        }
        if !owed { light() }
        look(pace)
    }

    /// It's dark until there's something to see.
    private func light() {
        guard night.alpha == 1 else { return }
        UIView.animate(withDuration: 0.2) { self.night.alpha = 0 }
    }

    /// How many times a second. Not often when there's nothing going on, and as often as the phone can when there is.
    private func look(_ pace: Float) {
        guard let link, link.preferredFrameRateRange.preferred != pace else { return }
        link.preferredFrameRateRange = .init(minimum: pace / 2, maximum: max(60, pace), preferred: pace)
    }

    /// Nothing comes up the table until there's something to bring.
    private func fetch() {
        guard view.window != nil else { return }
        if flies { paint(slide: far, dark: 1) }
        guard ready() else { return }
        // The room's still going, and nobody should hear it before they can see it.
        let since = max(now + 0.05, arrived + 0.25)
        place = .coming(since: flies ? since : now - Self.long)
        if flies { issue.band.play(.slide, 0.6, after: since - now) }
    }

    /// Whether there's a picture of the one on top and the one under it. If there isn't, that's one thing nearer.
    private func ready() -> Bool {
        guard let press else { return false }
        for page in [turning.top, turning.top + 1] where page <= Issue.count && !press.has(page, sharp: true) {
            if real[page] == nil { real.slip(page, self) } else { print(page) }
            return false
        }
        return true
    }

    private static let long = 0.62, away = 0.44
    private var far: Double { table.size.height - table.page.minY + 30 }

    /// It's been given a push, and the table slows it down.
    private func come(_ part: Double) {
        // If the phone was on its side when it set off, it isn't the same shape any more.
        _ = ready()
        let left = 1 - part
        paint(slide: left * left * far, skew: 0.055 * pow(left, 1.6), dark: Turning.smooth(left / 0.45))
        guard part >= 1 else { return }
        if flies { issue.band.play(.pat, 0.7); issue.touch.feel(Touch.pat) }
        lie()
    }

    /// It's on the table, and it's yours.
    private func lie() {
        place = .here
        issue.down = true
        rest(on: turning.top)
        UIAccessibility.post(notification: .screenChanged, argument: real[turning.top])
        if glass == nil { hole = 1; real.wake(turning.top); light() }
        // Somebody asked for a page while it was on its way.
        if issue.wanted != nil { heard() }
    }

    private func fly(_ time: Double) {
        if case .edge(let from, let since) = hand, now - since > 1 { hand = .resting(from); turning.letGo(speed: .zero) }
        let down = turning.step(time)
        if let one = down.last { land(one, pages: down.count) }
        issue.band.rustle(turning.bustle)
        // Somebody's off through them all before they've all been printed. The next one's done on the way.
        if let page = next(turning.seen.filter { press?.picture($0) == nil }) { prepare(page) }
        if turning.isFlat { rest(on: turning.top) }
        paint()
    }

    /// It's landed. The picture gives way to the page, which looks just like it.
    private func open(_ time: Double) {
        if wait > 0 { wait -= 1 } else {
            real.wake(issue.page)
            hole = min(1, hole + time / 0.1)
        }
        paint()
    }

    /// There's nothing going on, so get the other pages ready. It says how often it'd like to be asked.
    private func idle() -> Float {
        let tilt = breeze.tilt - painted, page = due
        if owed || (tilt * tilt).sum() > 0.00002 { paint() }
        if now > quiet, now - landed > 0.15, hand.isFree, !issue.held, real[issue.page]?.scroller?.isMoving != true {
            if let page { prepare(page) } else { real.clear(around: issue.page); quiet = now + 0.5 }
        }
        // Left alone, the cover catches a draught, just the once. By then they've all been printed, wherever somebody goes next.
        if page == nil, !stirred, issue.page == 1, flies, now - landed > 0.9 {
            stirred = true
            shut()
            turning.stir()
        }
        return page != nil || now - touched < 1 ? 120 : 30
    }

    private func leave(_ part: Double, _ time: Double) {
        _ = turning.step(time)
        issue.band.rustle(turning.bustle)
        paint(slide: part * part * far, skew: -0.03 * part * part, dark: Turning.smooth(part / 0.45))
        // The light's off it, so the room can start coming back. Nobody wants to be left looking at an empty table.
        if part >= 0.3 { home() }
        if part >= 1 { gone() }
    }

    private func land(_ one: Turning.Landing, pages: Int = 1) {
        // No two come down the same, and a handful's lower and softer than a sheet. The last one's the one you hear.
        let hard = min(1, max(0.25, one.speed / 16)) * (one.last ? 0.9 : .random(in: 0.52...0.8)) * (one.over ? 1 : 0.7)
        issue.band.play(.page, Float(hard), bend: pages > 1 ? .random(in: 0.7...0.8) : one.last ? .random(in: 0.92...1.08) : .random(in: 1.05...1.4), side: one.over ? -0.3 : 0.2)
        issue.touch.feel(one.last ? Touch.page : Touch.leaf)
    }

    private func lift(_ over: Bool) { issue.band.play(.leaf, 0.5, bend: .random(in: 0.9...1.1), side: over ? 0.3 : -0.3) }

    private func paint(slide: Double = 0, skew: Double = 0, dark: Double = 0) {
        guard let glass, let press else { return }
        var scene = PaperScene(table: table)
        scene.lying = turning.lying
        scene.sheets = turning.onShow
        (scene.tilt, scene.slide, scene.skew, scene.dark, scene.open) = (breeze.tilt, slide, skew, dark, hole)
        painted = breeze.tilt
        glass.rough = scene.sheets.count > 2
        owed = !glass.paint(scene) { press.picture($0) }
    }

    /// A display link holds on to whatever it calls. This lets go.
    private final class Weakly: NSObject {
        weak var turner: PageTurner?
        init(_ turner: PageTurner) { self.turner = turner }
        @MainActor @objc func tick(_ link: CADisplayLink) { turner?.tick(link) }
    }
}

// MARK: Your hands

extension PageTurner: Grip.Hands {
    private func onPaper(_ spot: CGPoint) -> CGPoint { CGPoint(x: spot.x - table.page.minX, y: spot.y - table.page.minY) }

    func mine(_ spot: CGPoint) -> Bool {
        guard isHere, !issue.held, table.page.insetBy(dx: -table.page.minX, dy: 0).contains(spot) else { return false }
        let x = onPaper(spot).x
        return turning.isTurning || x < Leaf.margin || x > table.page.width - Leaf.margin
    }

    /// Nothing on the page hears a thing until it's lying there.
    fileprivate func takes(_ spot: CGPoint) -> Bool { mine(spot) || !isHere }

    func busy(_ spot: CGPoint) -> Bool { !isHere || !table.page.contains(spot) || issue.held || drawn != issue.sketch }

    func scrolls(_ spot: CGPoint) -> Bool { real[issue.page]?.scroller != nil }

    func touch(_ spot: CGPoint) {
        drawn = issue.sketch
        // It might be about to draw something. If it turns out to be the paper's, that's over when it lets go.
        quiet = max(quiet, now + 0.5)
        (stirred, touched) = (true, now)
        turning.quieten()
        look(120)
    }

    func hold(from: CGPoint, to: CGPoint) {
        hand = .waiting(from, since: CACurrentMediaTime())
        guard from == to else { return pull(to: to) }
        // At an edge there's only one way it can go, so the edge lifts to meet you.
        let x = onPaper(from).x, over = x > table.page.width - Leaf.margin
        guard flies, over || (x < Leaf.margin && turning.top > 1) else { return }
        take(from, leftward: over, lift: over ? 7 : 9)
        if case .pulling = hand { hand = .edge(from, since: CACurrentMediaTime()) }
    }

    private func take(_ spot: CGPoint, leftward: Bool, lift: Double = 0) {
        let spot = onPaper(spot)
        have(turning.top + (leftward ? 1 : -1), sharp: turning.isFlat, fresh: true)
        guard turning.take(at: SIMD2(spot.x, spot.y), leftward: leftward, lift: lift) else { return hand = .off }
        hand = .pulling
        shut()
    }

    func pull(to spot: CGPoint) {
        switch hand {
        case .waiting(let from, _), .resting(let from):
            let gone = spot.x - from.x
            guard abs(gone) > 8 else { return }
            guard flies else { hand = .off; return fade(to: issue.page + (gone < 0 ? 1 : -1)) }
            take(from, leftward: gone < 0)
        case .edge(let from, _): if abs(spot.x - from.x) > 8 { hand = .pulling }
        case .off, .pulling: break
        }
        let spot = onPaper(spot)
        turning.pull(to: SIMD2(spot.x, spot.y))
    }

    func letGo(_ spot: CGPoint, speed: CGVector, moved: Bool) {
        let was = hand
        (hand, quiet) = (.off, now)
        switch was {
        case .off, .resting: break
        // A quick touch turns it. A long one was only having a look.
        case .waiting(let from, let since): if !moved, CACurrentMediaTime() - since < 0.5 { tapped(onPaper(from)) }
        case .edge(_, let since) where !moved: turning.letGo(speed: .zero, tapped: CACurrentMediaTime() - since < 0.5)
        case .edge, .pulling: turning.letGo(speed: SIMD2(speed.dx, speed.dy))
        }
    }
}

/// Everything anybody's done to the pages. A page can say something's changed when nothing has, and that isn't worth printing it again for.
private struct Doings: Equatable {
    let reader: Reader, choosing: Choosing, fortnight: Fortnight, tuesday: Tuesday, squad: Squad, doors: Doors, sketch: Sketch
    @MainActor init(_ issue: Issue) {
        (reader, choosing, fortnight, tuesday) = (issue.reader, issue.choosing, issue.fortnight, issue.tuesday)
        (squad, doors, sketch) = (issue.squad, issue.doors, issue.sketch)
    }

    /// The pages that look different because of it.
    func pages(since old: Doings) -> [Int] {
        let all = [
            (1, reader != old.reader), (4, choosing != old.choosing), (6, fortnight != old.fortnight), (7, tuesday != old.tuesday),
            (9, squad != old.squad), (12, doors != old.doors), (13, sketch != old.sketch)
        ]
        return all.filter(\.1).map(\.0)
    }
}

/// The table under it all. The paper's own touches stop here, so nothing on the page ever hears about them.
private final class Desk: UIView {
    private weak var turner: PageTurner?
    init(turner: PageTurner) {
        self.turner = turner
        super.init(frame: .zero)
        accessibilityContainerType = .semanticGroup
    }
    @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }

    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        turner?.takes(point) == true ? self : super.hitTest(point, with: event)
    }
}

/// The same table the paper's painted on, only plainer, for a phone that can't paint it.
private final class Cloth: UIView {
    override class var layerClass: AnyClass { CAGradientLayer.self }
    init() {
        super.init(frame: .zero)
        guard let light = layer as? CAGradientLayer else { return }
        let steps = stride(from: 0.0, through: 1, by: 0.125).map { $0 }
        light.type = .radial
        (light.startPoint, light.endPoint) = (CGPoint(x: 0.5, y: 0.26), CGPoint(x: 1.65, y: 1.06))
        light.locations = steps.map { NSNumber(value: $0) }
        light.colors = steps.map { far in
            let glow = exp(-far * far * 2.6)
            return UIColor(red: 0.082 + 0.218 * glow, green: 0.054 + 0.151 * glow, blue: 0.037 + 0.103 * glow, alpha: 1).cgColor
        }
    }
    @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }
}
