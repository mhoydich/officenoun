import Combine
import ImageIO
import Network
import SwiftUI

/// The way in for anybody who hasn't got the app. Their phone's camera reads the square on the television, and the phone's own browser comes here for the page.
/// It's a very small web server, and once somebody's in they're in the room like everybody else.
@MainActor
final class SideDoor: ObservableObject {
    /// Where it is, if there's a way in. It goes in the square.
    @Published private(set) var place: String?
    /// The only address it can use, for trying it on a desk where nobody else can get at it.
    static var only: String?

    private let library: StationLibrary
    private let room: PartyRoom

    init(library: StationLibrary, room: PartyRoom) { (self.library, self.room) = (library, room) }

    #if STATION_RENDER
    func open() {}
    func shut() {}
    #else
    private static let usual: NWEndpoint.Port = 8127
    private var listener: NWListener?
    private var host: String?, port = usual, stood = false
    private var doorman: Doorman?
    private var road: NWPathMonitor?
    private var minding: Task<Void, Never>?
    private var looked = ContinuousClock.now, canary: Canary?
    /// Everybody who's been in tonight, by their day. They can still be on a horse after they've gone home.
    private var here: Set<Int> = []
    private var arriving: AnyCancellable?

    deinit {
        minding?.cancel()
        road?.cancel()
        listener?.cancel()
    }

    // MARK: Being open

    func open() {
        guard minding == nil else { return }
        BigHouse.unpack(library)
        (doorman, canary, looked, port) = (Doorman(library, inside: self), Canary(), .now, Self.usual)
        arriving = room.$players.sink { [weak self] all in
            guard let self else { return }
            // Nobody's been this many people, unless they're only trying to fill it up.
            if here.count > 500 { here = [] }
            here.formUnion(all.map(\.nounDay))
        }
        let road = NWPathMonitor()
        road.pathUpdateHandler = { [weak self] _ in Task { @MainActor [weak self] in self?.look() } }
        road.start(queue: .main)
        self.road = road
        // The network doesn't always say when it's changed its mind, and a television that's been asleep has to be asked.
        minding = Task { [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(2))
                guard !Task.isCancelled else { return }
                self?.look()
            }
        }
    }

    func shut() {
        minding?.cancel()
        road?.cancel()
        listener?.cancel()
        if let doorman { Task { await doorman.goHome() } }
        (minding, road, arriving, listener, doorman, canary, host, place, here) = (nil, nil, nil, nil, nil, nil, nil, nil, [])
    }

    /// Is the door still where the square says it is? If it isn't, it's hung again somewhere else.
    private func look() {
        guard minding != nil else { return }
        let now = ContinuousClock.now, slept = now - looked > .seconds(8) || canary?.isDead == true
        looked = now
        if slept {
            canary = Canary()
            room.wake()
        }
        let liked = road?.currentPath.availableInterfaces.filter { $0.type == .wifi || $0.type == .wiredEthernet }.map(\.name) ?? []
        let home = Self.only ?? DoorTalk.home(among: Self.addresses(), liking: liked)
        let hung = switch listener?.state { case .setup, .waiting, .ready: true; default: false }
        if home != host || slept || home != nil && !hung { hang(at: home, port) }
    }

    private func hang(at home: String?, _ port: NWEndpoint.Port, goes: Int = 5) {
        listener?.cancel()
        (listener, host, stood) = (nil, home, false)
        if place != nil, home == nil || place?.hasPrefix(home! + ":") == false { place = nil }
        guard let home, let doorman else { return }
        let tcp = NWProtocolTCP.Options()
        (tcp.noDelay, tcp.enableKeepalive, tcp.keepaliveIdle, tcp.keepaliveInterval, tcp.keepaliveCount) = (true, true, 15, 5, 3)
        let parameters = NWParameters(tls: nil, tcp: tcp)
        parameters.acceptLocalOnly = true
        parameters.allowLocalEndpointReuse = true
        parameters.requiredLocalEndpoint = .hostPort(host: NWEndpoint.Host(home), port: port)
        guard let listener = try? NWListener(using: parameters) else { return }
        self.listener = listener
        listener.stateUpdateHandler = { [weak self, weak listener] state in
            Task { @MainActor [weak self, weak listener] in
                guard let self, let listener, self.listener === listener else { return }
                switch state {
                case .ready:
                    guard let port = listener.port else { return }
                    (self.port, stood) = (port, true)
                    let place = "\(home):\(port)"
                    if self.place != place { self.place = place }
                case .failed:
                    // If it's been open it's only been asleep, and it's hung again at the next look.
                    if stood { return }
                    // The last one takes a moment to let go of our number. If it's something else that's got it, any other will do.
                    if port != .any { try? await Task.sleep(for: .milliseconds(100)) }
                    guard self.listener === listener else { return }
                    if port != .any { self.hang(at: home, goes > 1 ? port : .any, goes: goes - 1) } else { self.place = nil }
                default: break
                }
            }
        }
        listener.newConnectionHandler = { [weak listener] caller in
            let place = "\(home):\(listener?.port?.rawValue ?? 0)"
            // However many there are at the door, the games come first.
            Task(priority: .utility) { await doorman.meet(caller, at: place) }
        }
        listener.start(queue: doorman.step)
    }

    /// Every address this television's got, and what each of them's plugged into.
    private static func addresses() -> [(name: String, address: [UInt8])] {
        var first: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&first) == 0, let first else { return [] }
        defer { freeifaddrs(first) }
        return sequence(first: first, next: \.pointee.ifa_next).compactMap { one in
            let flags = Int32(one.pointee.ifa_flags)
            guard let address = one.pointee.ifa_addr, address.pointee.sa_family == UInt8(AF_INET),
                  flags & (IFF_UP | IFF_RUNNING) == IFF_UP | IFF_RUNNING, flags & (IFF_LOOPBACK | IFF_POINTOPOINT) == 0 else { return nil }
            let four = address.withMemoryRebound(to: sockaddr_in.self, capacity: 1) { withUnsafeBytes(of: $0.pointee.sin_addr) { Array($0) } }
            return (String(cString: one.pointee.ifa_name), four)
        }
    }

    // MARK: What only the room knows

    private var last: Int { max(Roster.departments.count, OfficeCalendar.day(at: .now)) }

    fileprivate func thing(at path: String) -> DoorTalk.Thing? { DoorTalk.thing(at: path, last: last, here: here) }
    fileprivate func welcome(_ caller: NWConnection) { room.welcome(caller) }
    fileprivate func crowd() -> (last: Int, players: [PlayerIdentity]) { (last, room.players) }

    /// The ones the television draws for itself as well, and how long it was kept from everything else.
    fileprivate func picture(of thing: DoorTalk.Thing) -> (CGImage?, Duration) {
        var picture: CGImage?
        let took = ContinuousClock().measure {
            picture = switch thing {
            case .plaster: Look.plaster
            case .owl(let blinking): Doorman.small([Cast.owl?.standing, blinking ? Cast.owl?.lids : nil], 32, 32)
            case .horse(let horse, let frame, let rider): Horse.picture(horse, rider: rider == 0 ? nil : rider, frame.map { .running($0) } ?? .standing)
            default: nil
            }
        }
        return (picture, took)
    }
    #endif
}

#if !STATION_RENDER
/// A line that doesn't go anywhere. A sleep cuts every line an app's got, and the ones that matter don't always say so.
private final class Canary {
    private let line = socket(AF_INET, SOCK_DGRAM, 0)
    deinit { close(line) }
    var isDead: Bool {
        var word: UInt8 = 0
        return line >= 0 && (recv(line, &word, 1, MSG_PEEK | MSG_DONTWAIT) >= 0 || errno != EAGAIN)
    }
}

/// He's on the step, seeing to whoever's there. He isn't in the room, so nobody out here can get in the way of a race.
private actor Doorman {
    nonisolated let step = DispatchQueue(label: "xyz.officenoun.door")
    private let library: StationLibrary
    private weak var inside: SideDoor?
    private var working = true
    /// In the order they came.
    private var callers: [NWConnection] = []
    /// The ones who've stayed to talk. They're the room's now, but there's only so many of them.
    private var guests: [NWConnection] = []
    private static let mostCallers = 64, mostGuests = 16

    init(_ library: StationLibrary, inside: SideDoor) { (self.library, self.inside) = (library, inside) }

    func goHome() {
        working = false
        for caller in callers { caller.forceCancel() }
    }

    func meet(_ caller: NWConnection, at place: String) async {
        guard working else { return caller.forceCancel() }
        guests.removeAll { switch $0.state { case .cancelled, .failed: true; default: false } }
        callers.append(caller)
        defer { callers.removeAll { $0 === caller } }
        // In a crowd, whoever's brought the most people sends one home, and it's the one who's been standing there longest.
        if callers.count + guests.count > Self.mostCallers, let one = Dictionary(grouping: callers, by: \.caller).values.max(by: { $0.count < $1.count })?.first {
            callers.removeAll { $0 === one }
            one.forceCancel()
        }
        caller.start(queue: step)
        var patience = Self.wait(5, for: caller), asking = DoorTalk.Asking()
        defer { patience.cancel() }
        while let said = await caller.hear() {
            switch asking.hear(said) {
            case .more: continue
            case .nonsense: return caller.forceCancel()
            case .all(let request):
                patience.cancel()
                patience = Self.wait(15, for: caller)
                return await answer(request, to: caller, at: place)
            }
        }
        caller.forceCancel()
    }

    /// However slow somebody is, there's an end to it.
    private static func wait(_ seconds: Double, for caller: NWConnection) -> Task<Void, Never> {
        Task {
            try? await Task.sleep(for: .seconds(seconds))
            if !Task.isCancelled { caller.forceCancel() }
        }
    }

    private func answer(_ request: DoorTalk.Request, to caller: NWConnection, at place: String) async {
        // Only for somebody who came here on purpose. A page from anywhere else has another name for us, or for itself.
        guard request.method == "GET", request.host == place, let thing = await inside?.thing(at: request.path) else { return await caller.finish(DoorTalk.say(nil, at: place)) }
        guard thing == .room else { return await caller.finish(DoorTalk.say(find(thing), at: place)) }
        guard let key = request.key, request.origin == "http://" + place, guests.count < Self.mostGuests else { return await caller.finish(DoorTalk.say(nil, at: place)) }
        guests.append(caller)
        guard await caller.say(DoorTalk.welcome(key)) else { return caller.forceCancel() }
        await inside?.welcome(caller)
    }

    // MARK: What there is to give out

    private var drawn: [DoorTalk.Thing: DoorTalk.Answer] = [:]
    private var pencil: Task<Void, Never>?

    private func find(_ thing: DoorTalk.Thing) async -> DoorTalk.Answer? {
        switch thing {
        case .room: nil
        case .file(let name): file("Door/" + name)
        case .lettering(let name): file("Phone/" + name)
        case .people: await people()
        case .face(let day): drawn[thing] ?? keep(somebody(day), as: thing)
        case .up(let day): drawn[thing] ?? keep(somebody(day, up: true), as: thing)
        case .plaster, .owl, .horse: if let known = drawn[thing] { known } else { await borrow(thing) }
        }
    }

    private func file(_ name: String) -> DoorTalk.Answer? {
        let file = library.directory.deletingLastPathComponent().appendingPathComponent(name)
        let kind = ["html": "text/html; charset=utf-8", "css": "text/css; charset=utf-8", "js": "text/javascript; charset=utf-8", "png": "image/png", "ttf": "font/ttf"][file.pathExtension]
        guard let kind, let body = try? Data(contentsOf: file) else { return nil }
        return DoorTalk.Answer(kind: kind, body: body, keeps: !kind.hasPrefix("text/"))
    }

    /// People they might be, who aren't anybody that's here.
    private func people() async -> DoorTalk.Answer? {
        struct Somebody: Encodable { let day: Int, name: String }
        guard let (last, players) = await inside?.crowd() else { return nil }
        var dice = SystemRandomNumberGenerator()
        let some = DoorTalk.people(upTo: last, days: Set(players.map(\.nounDay)), names: Set(players.map(\.name)), using: &dice)
        guard let body = try? JSONEncoder().encode(some.map { Somebody(day: $0.day, name: $0.name) }) else { return nil }
        return DoorTalk.Answer(kind: "application/json", body: body, keeps: false)
    }

    /// The television's busy with the same pencils. So it's one at a time, and then a rest that's longer than the drawing took.
    private func borrow(_ thing: DoorTalk.Thing) async -> DoorTalk.Answer? {
        let before = pencil
        let mine = Task { () -> (DoorTalk.Answer?, Duration) in
            await before?.value
            if let known = drawn[thing] { return (known, .zero) }
            guard let (picture, took) = await inside?.picture(of: thing) else { return (nil, .zero) }
            return (keep(picture, as: thing), took * 4)
        }
        pencil = Task { try? await Task.sleep(for: min(mine.value.1, .milliseconds(200))) }
        return await mine.value.0
    }

    /// Somebody from one of the days. If they're looking up, the black halves of their eyes are at the top, the way `Horse` does it.
    private func somebody(_ day: Int, up: Bool = false) -> CGImage? {
        var cells = library.roster.noun(on: day).pixels.map { $0 == 0 ? nil : library.roster.palette[Int($0)] }
        for left in up ? [11, 18] : [] {
            let white = cells[12 * 32 + left], black = cells[12 * 32 + left + 3]
            for i in 0..<16 { cells[(12 + i / 4) * 32 + left + i % 4] = i < 8 ? black : white }
        }
        return Squares(cells).image(side: 32)
    }

    private func keep(_ picture: CGImage?, as thing: DoorTalk.Thing) -> DoorTalk.Answer? {
        guard var picture else { return nil }
        // The app draws a square twelve dots wide. The page makes them bigger by itself, so one's enough.
        if case .horse = thing, let small = Self.small([picture], picture.width / 12, picture.height / 12) { picture = small }
        guard let png = Self.png(picture) else { return nil }
        // Enough for everybody there's been, and every horse with a full room on him.
        if drawn.count >= 1_500 { drawn = [:] }
        let answer = DoorTalk.Answer(kind: "image/png", body: png)
        drawn[thing] = answer
        return answer
    }

    static func small(_ pictures: [CGImage?], _ wide: Int, _ tall: Int) -> CGImage? {
        guard let page = CGContext(data: nil, width: wide, height: tall, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        page.interpolationQuality = .none
        for picture in pictures { if let picture { page.draw(picture, in: CGRect(x: 0, y: 0, width: wide, height: tall)) } }
        return page.makeImage()
    }

    private static func png(_ picture: CGImage) -> Data? {
        let data = NSMutableData()
        guard let out = CGImageDestinationCreateWithData(data, "public.png" as CFString, 1, nil) else { return nil }
        CGImageDestinationAddImage(out, picture, nil)
        return CGImageDestinationFinalize(out) ? data as Data : nil
    }
}

private extension NWConnection {
    /// The next thing they say, or nothing if they've gone.
    func hear() async -> Data? {
        await withCheckedContinuation { next in
            receive(minimumIncompleteLength: 1, maximumLength: DoorTalk.mostAsked) { said, _, _, _ in next.resume(returning: said) }
        }
    }

    func say(_ words: Data) async -> Bool {
        await withCheckedContinuation { next in
            send(content: words, completion: .contentProcessed { next.resume(returning: $0 == nil) })
        }
    }

    /// Say it and hang up.
    func finish(_ words: Data) async {
        await withCheckedContinuation { next in
            send(content: words, contentContext: .finalMessage, isComplete: true, completion: .contentProcessed { _ in next.resume() })
        }
        cancel()
    }
}
#endif
