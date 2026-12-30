import Foundation

/// The rooms you can get to from the front desk, besides the ones with pictures in.
enum NextDoor: String, CaseIterable, Identifiable, Sendable {
    case colleagues, lecture, films, track
    var id: Self { self }
}

/// What a link to the desk's side of the building is asking for. Everything else goes where it always went.
enum Errand: Hashable, Sendable {
    case desk, paper, watch(Channel), visit(NextDoor)

    /// Not every copy of the app has the channels. If you ask one of those for the office, well, you're in it, so it's the front desk. And if you ask for the walls, you're in front of one.
    init?(_ link: URL, channels: [Channel] = Channel.allCases) {
        guard link.scheme == "officenoun", let host = link.host() else { return nil }
        switch host {
        case "desk": self = .desk
        case "paper": self = .paper
        case "office": self = channels.contains(.office) ? .watch(.office) : .desk
        case "walls", "tv":
            guard channels.contains(.walls) else { return nil }
            self = .watch(.walls)
        default:
            guard let room = NextDoor(rawValue: host) else { return nil }
            self = .visit(room)
        }
    }

    /// The same place in here, for a page of the website that's got one. Nothing if it hasn't, and most haven't.
    init?(page: URL, channels: [Channel] = Channel.allCases) {
        guard page.scheme == "https", page.host() == "officenoun.xyz" else { return nil }
        switch page.path().split(separator: "/").map(String.init) {
        case ["track"]: self = .visit(.track)
        case ["films"]: self = .visit(.films)
        case ["nouns"]: self = .visit(.colleagues)
        case ["live"] where page.fragment() == "walls" && channels.contains(.walls): self = .watch(.walls)
        case ["live"] where channels.contains(.office): self = .watch(.office)
        default: return nil
        }
    }

    var link: URL {
        let host = switch self {
        case .desk: "desk"
        case .paper: "paper"
        case .watch(let channel): channel.rawValue
        case .visit(let room): room.rawValue
        }
        return URL(string: "officenoun://" + host)!
    }
}
