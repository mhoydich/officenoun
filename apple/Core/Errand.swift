import Foundation

/// The rooms you can get to from the front desk, besides the ones with pictures in.
enum NextDoor: String, CaseIterable, Identifiable, Sendable {
    case colleagues, lecture, films, track
    var id: Self { self }
}

/// What a link to the desk's side of the building is asking for. Everything else goes where it always went.
enum Errand: Equatable, Sendable {
    case desk, paper, watch(Channel), visit(NextDoor)

    init?(_ link: URL) {
        guard link.scheme == "officenoun", let host = link.host() else { return nil }
        switch host {
        case "desk": self = .desk
        case "paper": self = .paper
        case "office": self = .watch(.office)
        case "walls", "tv": self = .watch(.walls)
        default:
            guard let room = NextDoor(rawValue: host) else { return nil }
            self = .visit(room)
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
