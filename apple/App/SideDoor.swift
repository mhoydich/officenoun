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
    private var host: String?, port = usual
    private var doorman: Doorman?
    private var road: NWPathMonitor?
    private var minding: Task<Void, Never>?
    private var looked = ContinuousClock.now
    private var drawn: [DoorTalk.Thing: DoorTalk.Answer] = [:]

    deinit {
        minding?.cancel()
        road?.cancel()
        listener?.cancel()
    }

    // MARK: Being open

    func open() {
        guard minding == nil else { return }
        BigHouse.unpack(library)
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
        if let doorman { Task { await doorman.shut() } }
        (minding, road, listener, doorman, host, place) = (nil, nil, nil, nil, nil, nil)
    }

    /// Is the door still where the square says it is? If it isn't, it's hung again somewhere else.
    private func look() {
        guard minding != nil else { return }
        let now = ContinuousClock.now, slept = now - looked > .seconds(8)
        looked = now
        let liked = road?.currentPath.availableInterfaces.filter { $0.type == .wifi || $0.type == .wiredEthernet }.map(\.name) ?? []
        let here = Self.only ?? DoorTalk.home(among: Self.addresses(), liking: liked)
        let hung = switch listener?.state { case .setup, .waiting, .ready: true; default: false }
        if here != host || slept || here != nil && !hung { hang(at: here, port) }
    }

    private func hang(at here: String?, _ port: NWEndpoint.Port) {
        listener?.cancel()
        (listener, host) = (nil, here)
        if place != nil, here == nil || place?.hasPrefix(here! + ":") == false { place = nil }
        guard let here else { return }
        let tcp = NWProtocolTCP.Options()
        (tcp.noDelay, tcp.enableKeepalive, tcp.keepaliveIdle, tcp.keepaliveInterval, tcp.keepaliveCount) = (true, true, 15, 5, 3)
        let parameters = NWParameters(tls: nil, tcp: tcp)
        parameters.acceptLocalOnly = true
        parameters.allowLocalEndpointReuse = true
        parameters.requiredLocalEndpoint = .hostPort(host: NWEndpoint.Host(here), port: port)
        guard let listener = try? NWListener(using: parameters) else { return }
        self.listener = listener
        let doorman = doorman ?? Doorman(box: library.directory.deletingLastPathComponent(), inside: self)
        self.doorman = doorman
        listener.stateUpdateHandler = { [weak self, weak listener] state in
            Task { @MainActor [weak self, weak listener] in
                guard let self, let listener, self.listener === listener else { return }
                switch state {
                case .ready:
                    guard let port = listener.port else { return }
                    self.port = port
                    let place = "\(here):\(port)"
                    if self.place != place { self.place = place }
                case .failed:
                    // Something else has got our number, so any other will do.
                    if port != .any { self.hang(at: here, .any) } else { self.place = nil }
                default: break
                }
            }
        }
        listener.newConnectionHandler = { [weak listener] caller in
            let place = "\(here):\(listener?.port?.rawValue ?? 0)"
            Task { await doorman.meet(caller, at: place) }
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

    // MARK: What there is to give out

    /// Everybody there's been so far, up to today.
    private var last: Int { max(Roster.departments.count, OfficeCalendar.day(at: .now)) }

    /// Whatever's at that path, if there's anything there.
    fileprivate func thing(at path: String) -> DoorTalk.Thing? {
        DoorTalk.thing(at: path) { day in day <= last || room.players.contains { $0.nounDay == day } }
    }

    fileprivate func welcome(_ caller: NWConnection) { room.welcome(caller) }

    fileprivate func make(_ thing: DoorTalk.Thing) -> DoorTalk.Answer? {
        if let known = drawn[thing] { return known }
        let picture: CGImage?
        switch thing {
        case .people: return people()
        case .plaster: picture = Look.plaster
        case .owl(let blinking): picture = Self.small([Cast.owl?.standing, blinking ? Cast.owl?.lids : nil], 32, 32)
        case .face(let day): picture = Squares(person(day)).image(side: 32)
        case .up(let day): picture = Self.small([Horse.noun(day, eyes: .up)], 32, 32)
        case .horse(let horse, let frame, let rider):
            picture = Self.small([Horse.picture(horse, rider: rider == 0 ? nil : rider, frame.map { .running($0) } ?? .standing)], Horse.wide, Horse.tall)
        case .file, .lettering, .room: return nil
        }
        guard let png = picture.flatMap(Self.png) else { return nil }
        if drawn.count >= 400 { drawn = [:] }
        drawn[thing] = DoorTalk.Answer(kind: "image/png", body: png)
        return drawn[thing]
    }

    private func person(_ day: Int) -> [UInt32?] {
        library.roster.noun(on: day).pixels.map { $0 == 0 ? nil : library.roster.palette[Int($0)] }
    }

    /// Two dozen people you might be. None of them's here already, and neither is anybody from their department, if that can be helped.
    private func people() -> DoorTalk.Answer? {
        struct Somebody: Encodable { let day: Int, name: String }
        let here = Set(room.players.map(\.nounDay)), names = Set(room.players.map(\.name))
        let free = (1...last).filter { !here.contains($0) }.map { Badge(day: $0) }
        let new = free.filter { !names.contains($0.department) }
        let some = (new.count >= 24 ? new : free).shuffled().prefix(24)
        return (try? JSONEncoder().encode(some.map { Somebody(day: $0.day, name: $0.name) })).map { DoorTalk.Answer(kind: "application/json", body: $0, keeps: false) }
    }

    /// The app draws a square twelve dots wide. The page makes them bigger by itself, so one's enough.
    private static func small(_ pictures: [CGImage?], _ wide: Int, _ tall: Int) -> CGImage? {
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
    #endif
}

#if !STATION_RENDER
/// He's on the step, seeing to whoever's there. He isn't in the room, so nobody out here can get in the way of a race.
private actor Doorman {
    nonisolated let step = DispatchQueue(label: "xyz.officenoun.door")
    /// Everything the app came with.
    private let box: URL
    private weak var inside: SideDoor?
    private var callers: [ObjectIdentifier: NWConnection] = [:]
    /// The ones who've stayed to talk. They're the room's now, but there's only so many of them.
    private var guests: [NWConnection] = []
    private static let mostCallers = 64, mostGuests = 16

    init(box: URL, inside: SideDoor) { (self.box, self.inside) = (box, inside) }

    func shut() {
        for caller in callers.values { caller.forceCancel() }
    }

    func meet(_ caller: NWConnection, at place: String) async {
        guests.removeAll { switch $0.state { case .cancelled, .failed: true; default: false } }
        guard callers.count + guests.count < Self.mostCallers else { return caller.forceCancel() }
        callers[ObjectIdentifier(caller)] = caller
        defer { callers[ObjectIdentifier(caller)] = nil }
        caller.start(queue: step)
        var patience = Self.wait(5, for: caller), asking = DoorTalk.Asking()
        defer { patience.cancel() }
        while let said = await caller.hear() {
            switch asking.hear(said) {
            case .more: continue
            case .nonsense: return caller.forceCancel()
            case .all(let request, _):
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
        // Only for somebody who came here on purpose. A page from anywhere else has a different name for us, or for itself.
        guard request.method == "GET", request.host == place, let thing = await inside?.thing(at: request.path) else { return await caller.finish(DoorTalk.say(nil, at: place)) }
        switch thing {
        case .file(let name): await caller.finish(DoorTalk.say(file("Door/" + name), at: place))
        case .lettering(let name): await caller.finish(DoorTalk.say(file("Phone/" + name), at: place))
        case .room:
            guard let key = request.key, request.origin == "http://" + place, guests.count < Self.mostGuests else { return await caller.finish(DoorTalk.say(nil, at: place)) }
            guests.append(caller)
            guard await caller.say(DoorTalk.welcome(key)) else { return caller.forceCancel() }
            await inside?.welcome(caller)
        default: await caller.finish(DoorTalk.say(inside?.make(thing), at: place))
        }
    }

    private func file(_ name: String) -> DoorTalk.Answer? {
        let file = box.appendingPathComponent(name)
        let kind = ["html": "text/html; charset=utf-8", "css": "text/css; charset=utf-8", "js": "text/javascript; charset=utf-8", "png": "image/png", "ttf": "font/ttf"][file.pathExtension]
        guard let kind, let body = try? Data(contentsOf: file) else { return nil }
        return DoorTalk.Answer(kind: kind, body: body, keeps: !kind.hasPrefix("text/"))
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
