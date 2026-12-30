import SwiftUI

// How anybody or anything gets from one place to another. It's always in whole squares, and nothing's drawn again once it's stopped.

/// Draws something for as long as it's moving. It's told how long ago it started, and when it's over that's forever ago.
struct BigMoving<Inside: View>: View {
    let since: Date?
    let lasts: Double
    @ViewBuilder let inside: (_ age: Double) -> Inside
    @State private var over: Date?

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 60, paused: since == nil || over == since)) { time in
            inside(since.map { over == $0 ? .infinity : max(0, time.date.timeIntervalSince($0)) } ?? .infinity)
        }
        .task(id: since) {
            guard let since else { return }
            try? await Task.sleep(for: .seconds(max(0, lasts - Date.now.timeIntervalSince(since))))
            if !Task.isCancelled { over = since }
        }
    }
}

/// Up and down, whenever `hops` changes. A higher one takes a little longer.
struct BigHop<Inside: View>: View {
    let hops: Int, square: CGFloat
    var high = 2.0
    var still = false
    @ViewBuilder let inside: Inside
    @State private var since: Date?

    var body: some View {
        let lasts = 0.22 + 0.04 * high
        BigMoving(since: since, lasts: lasts) { age in inside.offset(y: age < lasts ? -(high * sin(age / lasts * .pi)).rounded() * square : 0) }
            .onChange(of: hops) { if !still { since = .now } }
    }
}

/// Gets somebody from one place to another the way anybody in squares would: one foot and then the other.
/// The first time they're seen they come in from wherever `from` is.
struct BigWalk<Inside: View>: View {
    let to: CGFloat
    let square: CGFloat
    var from: CGFloat?
    /// How long the longest walk there is takes.
    var most = 1.5
    var still = false
    /// What's walking, and which way, if it's going anywhere.
    @ViewBuilder let inside: (_ going: Int) -> Inside
    @State private var trip: Trip?

    private struct Trip: Equatable { let from: CGFloat, to: CGFloat, since: Date, lasts: Double }

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 60, paused: trip == nil)) { time in
            let (x, step, going) = here(time.date)
            inside(going).offset(x: x, y: step)
        }
        .onAppear { if let from, !still { set(from) } }
        .onChange(of: to) { old, _ in if !still { set(trip == nil ? old : here(.now).x) } }
        .task(id: trip) {
            guard let trip else { return }
            try? await Task.sleep(for: .seconds(trip.lasts - Date.now.timeIntervalSince(trip.since) + 0.02))
            if !Task.isCancelled { self.trip = nil }
        }
    }

    private func set(_ x: CGFloat) {
        guard abs(x - to) >= square else { return }
        trip = Trip(from: x, to: to, since: .now, lasts: min(most, max(0.3, abs(x - to) / 760)))
    }

    private func here(_ time: Date) -> (x: CGFloat, y: CGFloat, going: Int) {
        guard let trip else { return (to, 0, 0) }
        let age = max(0, time.timeIntervalSince(trip.since)), part = min(1, age / trip.lasts), eased = part * part * (3 - 2 * part), way = trip.to - trip.from
        guard part < 1 else { return (to, 0, 0) }
        // Whole squares, counted back from where they're going.
        let left = (way * (1 - eased) / square).rounded() * square
        return (trip.to - left, Int(age * 11) % 2 == 0 ? 0 : -square, way > 0 ? 1 : -1)
    }
}

extension GraphicsContext {
    /// A canvas's sheet is only as big as what's on it, so every time something moved it'd be a new one. Nobody can see this, and it keeps it the same size.
    func steady(_ size: CGSize) { fill(Path(CGRect(origin: .zero, size: size)), with: .color(.black.opacity(0.002))) }
}

extension View {
    /// For a big canvas. If it shares a layer with anything that comes and goes, it's drawn all over again every time, and an old television stumbles.
    func byItself() -> some View { compositingGroup() }

    /// Everybody blinks, and never all at once.
    func blinks(_ shut: Binding<Bool>, still: Bool) -> some View {
        task(id: still) {
            while !still, !Task.isCancelled {
                try? await Task.sleep(for: .seconds(.random(in: 2.2...5.6)))
                shut.wrappedValue = true
                try? await Task.sleep(for: .milliseconds(120))
                shut.wrappedValue = false
            }
        }
    }
}
