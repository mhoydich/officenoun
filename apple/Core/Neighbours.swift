#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation
import Network

/// Who can come to the door. The games are for people in the same building, so somebody calling from anywhere else is turned away before anybody's said a word.
/// Apple has a switch for this, but in a simulator it turns everybody away, and then what's been tried isn't what goes out.
enum Neighbours {
    /// One of our own addresses, and how much of it everybody on the same network shares.
    struct Street: Equatable, Sendable { let address: [UInt8], mask: [UInt8] }

    static func have(_ them: NWEndpoint.Host?, on ours: @autoclosure () -> [Street] = streets()) -> Bool {
        let address: [UInt8]
        switch them {
        case .ipv4(let four): address = Array(four.rawValue)
        case .ipv6(let six): address = Array(six.isIPv4Mapped ? six.rawValue.suffix(4) : six.rawValue)
        default: return false
        }
        return isIndoors(address) || ours().contains { $0.has(address) }
    }

    /// These are only ever given out inside a building, and nobody can call from one of them unless they're in it.
    private static func isIndoors(_ address: [UInt8]) -> Bool {
        switch (address.count, address[0], address[1]) {
        case (4, 10, _), (4, 127, _), (4, 169, 254), (4, 172, 16...31), (4, 192, 168): true
        case (16, 0xfc...0xfd, _), (16, 0xfe, 0x80...0xbf): true
        case (16, 0, _): address.dropLast().allSatisfy { $0 == 0 } && address.last == 1
        default: false
        }
    }

    /// Every network we're on, for an office where everybody's address would work from anywhere.
    static func streets() -> [Street] {
        var first: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&first) == 0, let first else { return [] }
        defer { freeifaddrs(first) }
        return sequence(first: first, next: \.pointee.ifa_next).compactMap { one in
            let flags = Int32(one.pointee.ifa_flags)
            guard let address = one.pointee.ifa_addr, let mask = one.pointee.ifa_netmask,
                  flags & (IFF_UP | IFF_RUNNING) == IFF_UP | IFF_RUNNING, flags & (IFF_LOOPBACK | IFF_POINTOPOINT) == 0 else { return nil }
            switch Int32(address.pointee.sa_family) {
            case AF_INET:
                func bytes(_ of: UnsafeMutablePointer<sockaddr>) -> [UInt8] { of.withMemoryRebound(to: sockaddr_in.self, capacity: 1) { withUnsafeBytes(of: $0.pointee.sin_addr) { Array($0) } } }
                return Street(address: bytes(address), mask: bytes(mask))
            case AF_INET6:
                func bytes(_ of: UnsafeMutablePointer<sockaddr>) -> [UInt8] { of.withMemoryRebound(to: sockaddr_in6.self, capacity: 1) { withUnsafeBytes(of: $0.pointee.sin6_addr) { Array($0) } } }
                return Street(address: bytes(address), mask: bytes(mask))
            default: return nil
            }
        }
    }
}

private extension Neighbours.Street {
    func has(_ them: [UInt8]) -> Bool {
        // A network that says it's half the world isn't one you can know your neighbours in.
        guard them.count == address.count, mask.count == address.count, mask.prefix(address.count == 4 ? 1 : 6).allSatisfy({ $0 == 255 }) else { return false }
        return them.indices.allSatisfy { them[$0] & mask[$0] == address[$0] & mask[$0] }
    }
}
#endif
