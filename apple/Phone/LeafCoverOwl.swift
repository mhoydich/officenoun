import SwiftUI

/// Him, with his own copy of this up in front of him, and the same cover on it.
struct CoverOwl: View {
    let reader: Reader
    let square: CGFloat
    @State private var eye = 1
    @Environment(\.onTop) private var onTop
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        Standing(who: drawing, square: square, hops: false)
            .task(id: onTop && reader.pose == .reading) {
                guard onTop, reader.pose == .reading, !still else { return eye = 1 }
                // Along the line, and back for the next one.
                while !Task.isCancelled {
                    for at in 0..<3 {
                        eye = at
                        try? await Task.sleep(for: .seconds(at == 2 ? 0.9 : 0.7))
                    }
                }
            }
    }

    private var drawing: Linocut? { reader.pose == .reading ? Self.drawn(.reading, eye: eye) : Self.drawn(reader.pose) }

    private static func drawn(_ pose: Reader.Pose, eye: Int = 1) -> Linocut? {
        Linocut.once("owl \(pose) \(eye)") {
            guard let him = Lino(Cast.owl?.standing) else { return nil }
            let open = posed(him, pose, eye)
            // Everything he does is cut to the same edges, or he'd jump about.
            return Linocut(open, shut: pose == .reading ? posed(him, pose, nil) : open, whole: true)
        }
    }

    /// He's thirty-two squares by thirty-two, and he gets one more to stretch into.
    private static func posed(_ him: Lino, _ pose: Reader.Pose, _ eye: Int?) -> Lino {
        var it = Lino(34, 33)
        if pose == .back || pose == .round {
            it.lay(open, 4, 18)
            it.lay(behind(him), 1, 1)
            guard pose == .round else { return it }
            // Everything above the collar. His wing's round the other side now.
            it.lay(him.cut(0..<32, 0..<21), 1, 0)
            it.look(Lino.ahead, 1, 0)
            return it
        }
        let tall = pose == .down || pose == .shush, up = tall ? 0 : 1, page = tall ? (pose == .shush ? 22 : 21) : 18
        it.lay(him, 1, 1)
        it.lay(him, 1, up)
        switch pose {
        case .reading: it.look(eye.map { ["bbbb", "dddd"] + Array(repeating: ["kkww", "wkkw", "wwkk"][$0], count: 2) } ?? ["bbbb", "bbbb", "dddd", "bbbb"], 1, up)
        case .stare: it.look(["dddd", "wkkw", "wkkw", "wkkw"], 1, up)
        default: it.look(Lino.ahead, 1, up)
        }
        it.lay(copy, 11, page)
        it.lay(["ee", "ea", "ee"], 9, page + 5)
        if pose == .shush { it.lay(wing, 16, up + 16) } else { it.lay(["ee", "ae", "ee"], 24, page + 5) }
        return it
    }

    /// This cover, thirteen squares across. It's got a pink title, a gold sticker, and six frames with somebody in each, and the last one's him.
    private static let copy = [
        "nnnnnnnnnnnnn", "npppnnnyyyynn", "nppppppyyyynn", "nppppppppnnnn", "nnnnnnnnnnnnn", "nmmmnyyynCCCn", "nmKmnygynCgCn", "nmKmnygynCgCn",
        "nnnnnnnnnnnnn", "npppnrrrnsssn", "npopnrlrnsasn", "npopnrlrnsasn", "nnnnnnnnnnnnn"
    ]
    /// One feather, up against his beak.
    private static let wing = [".ee....", ".ee....", ".ee....", ".ee....", ".eeaa..", "eeeaaa.", "eeeeaaa", "eeeeeaa", ".eeeeee", "..eeeee"]
    /// The inside of it, which is all you can see of it from behind him.
    private static let open = [
        "WWWWWWWWWWWWWWWWWWWWWWWW", "WsssssssssWWWWsssssssssW", "WWWWWWWWWWWWWWWWWWWWWWWW", "WssssssWWWWWWWssssssWWWW", "WWWWWWWWWWWWWWWWWWWWWWWW", "WsssssssssWWWWsssssssssW",
        "WWWWWWWWWWWWWWWWWWWWWWWW", "WsssssssWWWWWWsssssssWWW", "WWWWWWWWWWWWWWWWWWWWWWWW", "WssssssssWWWWWssssssssWW", "WWWWWWWWWWWWWWWWWWWWWWWW"
    ]

    /// The same shape the other way round, and nothing on it but feathers and a coat.
    private static func behind(_ him: Lino) -> Lino {
        var back = Lino(32, 32)
        for y in 0..<32 {
            for x in 0..<32 {
                guard let ink = him[31 - x, y] else { continue }
                back[x, y] = y >= 21 ? 0x5648ed : ink == 0xdb8323 ? ink : 0xf39d44
            }
        }
        for (x, y) in [(12, 6), (16, 5), (19, 7), (14, 9), (18, 10), (11, 12), (15, 13), (20, 13), (13, 16), (17, 16), (11, 18), (19, 18), (15, 19)] { back[x, y] = 0xdb8323 }
        for (x, y) in [(9, 13), (9, 14), (22, 13)] { back[x, y] = 0xd19a54 }
        return back
    }
}
