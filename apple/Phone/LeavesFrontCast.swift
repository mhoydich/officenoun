import SwiftUI

// Who's on the front pages, and what they've got with them.

extension Issue {
    /// 2. He did both of them. He's looking up at where it says so.
    var stapler: Linocut? {
        Linocut.once("stapler") {
            // He's put a blue shirt on. You'd never see the white one on this paper.
            guard var him = Lino(who("stapler")?.poses.standing)?.inked(0xfffdf2, 0x5648ed) else { return nil }
            him.look(["wkkw", "wkkw", "wwww", "wwww"])
            return Linocut(him, shut: him.shut())
        }
    }

    /// 3. The cat, with a glass up to one eye. Everything you see through it is twice as big, and that's his eye.
    var looker: Linocut? {
        Linocut.once("cat") {
            guard let cat = Lino(who("cat")?.poses.standing) else { return nil }
            var him = Lino(36, 32), wink = him
            him.lay(cat, 0, 0)
            wink.lay(cat.shut(), 0, 0)
            let ring = ["....nnnnnnnn....", "..nnnnnnnnnnnn..", ".nnnoooooooonnn.", ".nnoooooooooonn."]
            let eye = Array(repeating: "nnoowwwwkkkkoonn", count: 8), lid = Array(repeating: "nnoooooooooooonn", count: 4) + Array(repeating: "nnoonnnnnnnnoonn", count: 2) + Array(repeating: "nnoooooooooooonn", count: 2)
            let stick = ["......hhH.......", "......hhH.......", "......hhH.......", ".....ggggg......", ".....ggggg......", ".....ggggg......", "......hhH.......", "......hhH......."]
            him.lay(ring + eye + ring.reversed() + stick, 16, 6)
            wink.lay(ring + lid + ring.reversed() + stick, 16, 6)
            return Linocut(him, shut: wink)
        }
    }

    /// 5. That's somebody's résumé in there, and the lid won't go down on it.
    var bin: Linocut? {
        Linocut.once("bin") {
            guard let can = Lino(who("trash can")?.poses.standing) else { return nil }
            let page = [
                ".wwwwwwwwwwwww", ".wwwwwwwwwwwww", ".wnnnnnnwwwwww", ".wwwwwwwwwwwww", ".wnnnnnnnnnnnw", ".wwwwwwwwwwwww",
                ".wnnnnnnnnnwww", ".wwwwwwwwwwwww", ".wnnnnnnnnnnnw", ".wwwwwwwwwwwww", ".wnnnnnnnwwwww", ".wwwwwwwwwwwww"
            ]
            func stood(_ can: Lino) -> Lino {
                var him = Lino(32, 41)
                him.lay(page, 7, 7)
                him.lay(can.cut(0..<32, 9..<32), 0, 18)
                him.lay(can.cut(0..<32, 0..<9), 1, 0)
                return him
            }
            return Linocut(stood(can), shut: stood(can.shut()))
        }
    }

    /// Anybody, with nothing in their hands. The cat, the stapler and the pencil have got pages of their own, and this isn't how they look there.
    func plain(_ name: String) -> Linocut? { Linocut.once("just the \(name)") { Lino(who(name)?.poses.standing).flatMap { Linocut($0, shut: $0.shut()) } } }

    /// 8 and 16. The office's own Noun, with a calculator for a head, so he does the sums. He's in with the television's drawings,
    /// and nobody's drawn his eyelids, so they're the colour of his frames.
    var office: Cast.Poses? {
        if let known = Self.known { return known }
        let file = folder.deletingLastPathComponent().appendingPathComponent("Station/Office.png")
        guard let squares = Look.sprite(file).flatMap(Squares.init) else { return nil }
        let rim = squares[11, 12] ?? 0x9cb4b8
        Self.known = Cast.poses(squares, glasses: squares, lid: rim, line: Squares.darker(rim))
        return Self.known
    }
    private static var known: Cast.Poses?

    var sums: Linocut? { Linocut.once("sums") { Lino(office?.standing).flatMap { Linocut($0, shut: $0.shut()) } } }
}
