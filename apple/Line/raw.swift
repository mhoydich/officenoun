import Foundation
import Network

/// Only for finding out: what a line from here to here does, a few different ways.
@MainActor var from = Date()
@MainActor func say(_ what: String) { print(String(format: "  %.3f ", Date().timeIntervalSince(from)) + what); fflush(stdout) }

struct How { let name: String, localOnly: Bool, loop: Bool, options: Bool }

@main enum Raw {
    static func tcp(_ how: How) -> NWParameters {
        let options = NWProtocolTCP.Options()
        if how.options {
            options.noDelay = true
            options.enableKeepalive = true
            options.keepaliveIdle = 15
            options.keepaliveInterval = 5
            options.keepaliveCount = 3
        }
        return NWParameters(tls: nil, tcp: options)
    }

    @MainActor static func listen(_ c: NWConnection, as who: String) {
        c.receive(minimumIncompleteLength: 1, maximumLength: 16_384) { data, _, done, error in
            MainActor.assumeIsolated {
                say("\(who) hears \(data.map { "\($0.count)" } ?? "nothing"), done \(done), error \(error.map { "\($0)" } ?? "none")")
                if !done, error == nil { listen(c, as: who) }
            }
        }
    }

    @MainActor static func go(_ how: How) async {
        from = Date()
        print("== \(how.name)")
        let p = tcp(how)
        p.acceptLocalOnly = how.localOnly
        if how.loop { p.requiredLocalEndpoint = .hostPort(host: .ipv4(.loopback), port: .any) }
        guard let door = try? NWListener(using: p) else { return say("no door") }
        var guests: [NWConnection] = []
        door.stateUpdateHandler = { state in MainActor.assumeIsolated { say("door \(state) \(door.port.map { "\($0)" } ?? "")") } }
        door.newConnectionHandler = { c in
            MainActor.assumeIsolated {
                say("somebody at the door, \(c.state), \(c.endpoint)")
                guests.append(c)
                c.stateUpdateHandler = { state in MainActor.assumeIsolated { say("door's end \(state) \(c.currentPath.map { "\($0)" } ?? "no path")") } }
                c.start(queue: .main)
                listen(c, as: "door's end")
                c.send(content: Data("hello\n".utf8), completion: .contentProcessed { error in MainActor.assumeIsolated { say("door said hello, error \(error.map { "\($0)" } ?? "none")") } })
            }
        }
        door.start(queue: .main)
        for _ in 0..<100 where door.state != .ready { try? await Task.sleep(for: .milliseconds(20)) }
        guard let port = door.port else { return say("no port") }
        let c = NWConnection(to: .hostPort(host: .ipv4(.loopback), port: port), using: tcp(how))
        c.stateUpdateHandler = { state in MainActor.assumeIsolated { say("phone's end \(state) \(c.currentPath.map { "\($0)" } ?? "no path")") } }
        c.start(queue: .main)
        listen(c, as: "phone's end")
        try? await Task.sleep(for: .seconds(2))
        c.cancel(); guests.forEach { $0.cancel() }; door.cancel()
        try? await Task.sleep(for: .milliseconds(200))
    }

    @MainActor static func main() async {
        print(ProcessInfo.processInfo.operatingSystemVersionString)
        await go(How(name: "plain", localOnly: false, loop: false, options: false))
        await go(How(name: "plain, with the app's options", localOnly: false, loop: false, options: true))
        await go(How(name: "only from this network", localOnly: true, loop: false, options: true))
        await go(How(name: "only from this machine", localOnly: false, loop: true, options: true))
        await go(How(name: "as the tests have it", localOnly: true, loop: true, options: true))
        exit(0)
    }
}
