import Foundation
import SwiftUI

enum SectionID: String, CaseIterable, Identifiable {
    case live = "Live TV", guide = "Guide", roster = "Nouns", school = "School"
    var id: Self { self }
    var icon: String {
        switch self {
        case .live: "tv"
        case .guide: "list.bullet.rectangle"
        case .roster: "person.2"
        case .school: "book"
        }
    }
}

@MainActor
final class StationModel: ObservableObject {
    let library: StationLibrary
    let service: BroadcastService
    @Published var now: Date
    @Published var section = SectionID.live
    @Published var playing: Channel?
    @Published var selectedStation = Channel.office
    @Published var selectedDay: Int?
    @Published var selectedLesson: Int?
    @Published private(set) var guide = Guide()
    @Published private(set) var updating = false
    @Published private(set) var offline = Set<Channel>()

    init(library: StationLibrary, now: Date = Date(), service: BroadcastService = BroadcastService()) {
        self.library = library
        self.now = now
        self.service = service
    }

    var today: Int { OfficeCalendar.day(at: now) }
    var day: Int { min(selectedDay ?? today, today) }

    #if STATION_RENDER
    func preview(_ schedule: Guide) { guide = schedule }
    #endif

    func schedule(for station: Channel) {
        selectedStation = station
        section = .guide
    }

    func open(_ url: URL) {
        guard let route = Route(url: url, today: today, lessons: library.lessons) else { return }
        switch route {
        case .watch(let channel):
            playing = channel
        case .day(let number):
            playing = nil
            selectedDay = number == today ? nil : number
            section = .roster
        case .lesson(let index):
            playing = nil
            selectedLesson = index
            section = .school
        case .guide(let channel):
            playing = nil
            schedule(for: channel)
        }
    }

    func update() async {
        guard !updating else { return }
        updating = true
        defer { updating = false }
        do {
            let fresh = try await service.guide()
            try Task.checkCancellation()
            now = Date()
            guide.merge(fresh, at: now)
            offline = Set(Channel.allCases).subtracting(fresh.channels.keys)
            await service.store(guide)
        } catch {
            guard !Task.isCancelled else { return }
            now = Date()
            guide.discardExpired(at: now)
            offline = Set(Channel.allCases)
        }
    }

    func listen() async {
        now = Date()
        if guide.channels.isEmpty {
            let recent = await service.cached(at: now)
            guard !Task.isCancelled else { return }
            if guide.channels.isEmpty { guide = recent }
        }
        while !Task.isCancelled {
            await update()
            do {
                try await Task.sleep(for: .seconds(offline.isEmpty ? 300 : 60))
            } catch { return }
        }
    }
}
