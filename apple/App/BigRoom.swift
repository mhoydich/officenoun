import SwiftUI

/// The room, before anybody's playing anything. It's a wall in the museum at night with four pictures on it, and there's one lamp on.
/// Move it, and whatever's under it wakes up, and everybody who's come in goes and stands there to have a look.
struct BigRoom: View {
    let evening: Evening
    @StateObject private var floor = BigRoomFloor()
    @StateObject private var voice = BigRoomVoice()
    /// What the remote was on last. A mouse can be nowhere, and the lamp stays where it was.
    @State private var at: Spot?
    /// The lamps come on one after the other: the one by the door, and then the one over the picture.
    @State private var up = 0
    @State private var hops = 0
    private static var been = false

    private enum Spot: Equatable { case picture(BigRoomScene), door }

    private var first: BigRoomScene { BigRoomScene.allCases.first { $0.game == evening.world.room.activeGame } ?? .race }
    private var spot: Spot { let spot = at ?? .picture(first); return spot == .door && evening.door != nil ? .picture(first) : spot }
    private var crowd: Int { evening.phones.count }
    private var looking: BigRoomScene? { if case .picture(let scene) = spot { scene } else { nil } }

    var body: some View {
        let spot = spot
        ZStack {
            BigWall()
            ForEach(BigRoomScene.allCases, id: \.self) { scene in
                let lit = up > 1 && spot == .picture(scene)
                BigRoomPool(scene: scene, lit: lit)
                BigRoomTitle(scene: scene, lit: lit)
            }
            ForEach(BigRoomScene.allCases, id: \.self) { scene in
                BigButton(name: scene.button, says: "\(scene.bill.name). \(scene.bill.line)", first: scene == first, act: { evening.turn(.play(scene.game)) }) {
                    BigRoomPicture(scene: scene, lit: up > 1 && spot == .picture(scene), still: evening.still, told: { at = .picture(scene) }) {
                        // It's about to start, and they all know it.
                        floor.jump(now: ProcessInfo.processInfo.systemUptime)
                        hops += 1
                    }
                }
                .position(x: scene.place.midX, y: scene.place.midY)
            }
            BigRoomPeople(floor: floor, lit: up > 1, still: evening.still)
            BigRoomNear(evening: evening, up: up, aimed: spot == .door, full: crowd >= BigRoomFloor.holds, line: line) { at = .door }
            BigRoomKeeper(ticks: evening.phones.map(\.colorHex), lit: up > 0, hops: hops, says: voice.line, still: evening.still).position(x: 616 + 128, y: 1012 - 128)
        }
        .frame(width: Big.size.width, height: Big.size.height)
        .saidAloud(evening.stuck ? BigRoomVoice.stuck : evening.door == nil ? "" : voice.aloud)
        .task {
            floor.tell = { news, crowd in
                voice.hear(news, crowd: crowd)
                switch news { case .came, .back: hops += 1; case .bumped, .went: break }
            }
            meet()
            move()
            // If there's just been a game on, the lights have to come back up first.
            try? await Task.sleep(for: .seconds(Self.been ? 0.65 : 0.45))
            up = 1
            try? await Task.sleep(for: .seconds(0.4))
            up = 2
            try? await Task.sleep(for: .seconds(1.2))
            if !Task.isCancelled { up = 3 }
        }
        .onChange(of: up) {
            guard up == 3 else { return }
            // Unless he's already talking to somebody.
            if evening.door != nil, voice.line == nil { voice.say(crowd > 0 ? .again : Self.been ? .nobody : .hello) }
            Self.been = true
            voice.idle(crowd, looking)
        }
        .onChange(of: evening.phones) { meet() }
        .onChange(of: evening.still) { meet() }
        .onChange(of: spot) {
            move()
            voice.idle(crowd, looking)
        }
        .onChange(of: evening.door != nil) { _, open in if open, up > 2 { voice.say(.opened) } }
        .onDisappear { voice.hush() }
    }

    /// What he's saying, or if he isn't saying anything, the one thing worth knowing.
    private var line: String? {
        // On a television the door's open before anybody could have read that it was shut.
        guard evening.door != nil else { return up > 1 ? (evening.stuck ? BigRoomVoice.stuck : BigRoomVoice.shut) : nil }
        return voice.line ?? (up > 2 ? (crowd >= BigRoomFloor.holds ? BigRoomVoice.house : BigRoomVoice.open) : nil)
    }

    private func meet() { floor.hear(evening.phones, still: evening.still, now: ProcessInfo.processInfo.systemUptime) }
    private func move() { if let looking { floor.look(at: looking.place.midX, now: ProcessInfo.processInfo.systemUptime) } }
}
