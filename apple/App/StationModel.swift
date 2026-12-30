import Foundation
import SwiftUI

enum SectionID: String, CaseIterable, Identifiable {
    case live = "Live TV", guide = "Guide", arcade = "Play", roster = "Nouns", school = "School"
    var id: Self { self }
    var shortTitle: String {
        switch self {
        case .live: "Live"
        case .guide: "Guide"
        case .arcade: "Play"
        case .roster: "Nouns"
        case .school: "School"
        }
    }
    var icon: String {
        switch self {
        case .live: "tv"
        case .guide: "list.bullet.rectangle"
        case .arcade: "gamecontroller"
        case .roster: "person.2"
        case .school: "book"
        }
    }
}

enum PlayerCommand: Equatable {
    case togglePlayPause
    case toggleMute
    case identifyArtwork
    case switchChannel
    case setSleep(SleepOption)
}

@MainActor
final class StationModel: ObservableObject {
    let library: StationLibrary
    let service: BroadcastService
    let reminders = ReminderManager.shared
    let arcade: ArcadeCoordinator

    @Published var now: Date
    @Published var section = SectionID.live { didSet { settle() } }
    @Published var playing: Channel? { didSet { settle() } }
    @Published var selectedStation = Channel.office
    @Published var selectedDay: Int?
    @Published var selectedLesson: Int?
    @Published var showSettings = false
    @Published var rosterSavedOnly = false
    @Published var guideFilterReminders = false
    @Published var activeCommand: PlayerCommand?
    @Published var toastMessage: String?
    @Published var reminderPermission: ReminderPermission = .notDetermined
    @Published var cacheStats = GuideCacheStats(byteCount: 0, updated: nil, officeCount: 0, wallsCount: 0)
    @Published private(set) var guide = Guide()
    @Published private(set) var updating = false
    @Published private(set) var offline = Set<Channel>()

    @AppStorage(StationPreferenceKey.savedNouns) var savedNounsRaw = ""
    @AppStorage(StationPreferenceKey.completedLessons) var completedLessonsRaw = ""
    @AppStorage(StationPreferenceKey.savedReminders) var savedRemindersRaw = ""
    @AppStorage(StationPreferenceKey.lastChannel) var lastChannel = Channel.office.rawValue
    @AppStorage(StationPreferenceKey.rememberLastChannel) var rememberLastChannel = true

    private var toastTask: Task<Void, Never>?

    init(library: StationLibrary, now: Date = Date(), service: BroadcastService = BroadcastService()) {
        self.library = library
        self.now = now
        self.service = service
        self.arcade = ArcadeCoordinator(library: library, today: OfficeCalendar.day(at: now))
        if rememberLastChannel, let last = Channel(rawValue: lastChannel) { selectedStation = last }
        settle()
    }

    var today: Int { OfficeCalendar.day(at: now) }
    var day: Int { min(selectedDay ?? today, today) }
    var savedDays: SavedDays { SavedDays(savedNounsRaw, through: today) }
    var completedLessons: CompletedLessons { CompletedLessons(completedLessonsRaw, validLessons: library.lessons) }
    var savedReminders: SavedReminders { SavedReminders(encoded: savedRemindersRaw, now: now) }

    var skyMood: SkyMood {
        SkyMood.current(pacificHour: OfficeCalendar.pacificHour(at: now))
    }

    #if STATION_RENDER
    func preview(_ schedule: Guide) { guide = schedule }
    #endif

    /// The games are only heard while they're what's on, and they only go on then.
    private func settle() {
        let up = section == .arcade && playing == nil
        StationSynth.shared.isUp = up
        arcade.isUp = up
    }

    func showToast(_ message: String) {
        toastTask?.cancel()
        toastMessage = message
        toastTask = Task { [weak self] in
            do { try await Task.sleep(for: .seconds(2.6)) } catch { return }
            self?.toastMessage = nil
        }
    }

    func tune(_ channel: Channel) {
        if rememberLastChannel { lastChannel = channel.rawValue }
        playing = channel
    }

    func schedule(for station: Channel) {
        selectedStation = station
        guideFilterReminders = false
        section = .guide
    }

    func stepActiveItem(_ delta: Int) {
        switch section {
        case .roster:
            let next = max(1, min(today, day + delta))
            selectedDay = next == today ? nil : next
        case .school:
            let count = max(1, library.lessons.count)
            let base = selectedLesson ?? LessonClock(date: now, count: count).index
            selectedLesson = (base + delta + count) % count
        case .guide:
            selectedStation = selectedStation.other
        case .live, .arcade:
            break
        }
    }

    func toggleSavedNoun(_ day: Int) {
        var selection = savedDays
        let wasSaved = selection.days.contains(day)
        selection.toggle(day)
        savedNounsRaw = selection.encoded
        showToast(wasSaved ? "Removed Day \(day) from Saved" : "Saved Day \(day)")
    }

    func toggleLessonComplete(_ lesson: Lesson) {
        var progress = completedLessons
        let wasDone = progress.contains(lesson.slug)
        progress.toggle(lesson.slug)
        completedLessonsRaw = progress.encoded
        showToast(wasDone ? "Marked unread" : "Lesson completed")
    }

    func toggleReminder(for programme: Programme) async {
        var list = savedReminders
        if list.contains(programme.id) {
            list.remove(programme.id)
            savedRemindersRaw = list.encoded
            reminders.remove(programmeID: programme.id)
            showToast("Reminder removed")
            return
        }
        guard programme.start > Date() else {
            showToast("Programme has already started")
            return
        }
        guard let status = try? await reminders.schedule(for: programme) else {
            showToast("That reminder didn’t take. Try it again")
            return
        }
        reminderPermission = status
        if status == .authorized {
            list.add(programme)
            savedRemindersRaw = list.encoded
            showToast("Reminder set for \(programme.start.formatted(date: .omitted, time: .shortened))")
        } else if status == .denied {
            showToast("Enable notifications in Settings for reminders")
        } else {
            showToast("Reminders unavailable on this build")
        }
    }

    func clearAllReminders() {
        reminders.removeAll()
        savedRemindersRaw = ""
        showToast("Cleared all reminders")
    }

    func refreshCacheStats() async {
        cacheStats = await service.cacheStats(at: now)
        reminderPermission = await reminders.permissionStatus()
    }

    func clearGuideCache() async {
        await service.clearCache()
        cacheStats = GuideCacheStats(byteCount: 0, updated: nil, officeCount: 0, wallsCount: 0)
        showToast("Guide cache cleared")
    }

    func resetSavedCollection() {
        savedNounsRaw = ""
        completedLessonsRaw = ""
        clearAllReminders()
        showToast("Local saves reset")
    }

    func open(_ url: URL) {
        guard let route = Route(url: url, today: today, lessons: library.lessons) else { return }
        switch route {
        case .watch(let channel):
            showSettings = false
            tune(channel)
        case .day(let number):
            playing = nil
            showSettings = false
            rosterSavedOnly = false
            selectedDay = number == today ? nil : number
            section = .roster
        case .lesson(let index):
            playing = nil
            showSettings = false
            selectedLesson = index
            section = .school
        case .guide(let channel):
            playing = nil
            showSettings = false
            schedule(for: channel)
        case .saved:
            playing = nil
            showSettings = false
            rosterSavedOnly = true
            section = .roster
        case .settings:
            playing = nil
            showSettings = true
        case .play(let game):
            playing = nil
            showSettings = false
            section = .arcade
            if let game {
                arcade.openGame(game)
            }
        case .join(let code, let pin):
            playing = nil
            showSettings = false
            section = .arcade
            arcade.join(code: code, pin: pin)
            showToast("Joining room \(code)…")
        }
    }

    func pruneExpiredReminders() {
        var list = savedReminders
        let before = list.count
        list.pruneExpired(at: now)
        if list.count != before {
            savedRemindersRaw = list.encoded
        }
    }

    func diagnosticSummary() -> String {
        let version = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.0.0"
        let build = Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "3"
        return [
            "Office Noun \(version) (\(build))",
            "Day: \(today) (El Segundo: \(OfficeCalendar.pacificTimeLabel(at: now)))",
            "Office listings: \(guide.channels[.office]?.shows.count ?? 0)",
            "Walls listings: \(guide.channels[.walls]?.shows.count ?? 0)",
            "Saved Nouns: \(savedDays.days.count)",
            "Lessons completed: \(completedLessons.count)/\(library.lessons.count)",
            "Reminders: \(savedReminders.count)",
            "Offline channels: \(offline.isEmpty ? "none" : offline.map(\.rawValue).sorted().joined(separator: ", "))",
        ].joined(separator: "\n")
    }

    func update() async {
        guard !updating else { return }
        updating = true
        defer { updating = false }
        do {
            let fresh = try await service.guide(at: Date())
            try Task.checkCancellation()
            now = Date()
            guide.merge(fresh, at: now)
            offline = Set(Channel.allCases).subtracting(fresh.channels.keys)
            await followMovedReminders(in: fresh)
            await service.store(guide)
            cacheStats = await service.cacheStats(at: now)
        } catch {
            guard !Task.isCancelled else { return }
            now = Date()
            guide.discardExpired(at: now)
            offline = Set(Channel.allCases)
            cacheStats = await service.cacheStats(at: now)
        }
    }

    /// A programme that moves is a new listing, so its old reminder would announce whatever took its place.
    private func followMovedReminders(in fresh: Guide) async {
        for (old, new) in savedReminders.moved(in: fresh, at: now) {
            reminders.remove(programmeID: old.id)
            var followed: Programme?
            if let new, reminderPermission == .authorized, (try? await reminders.schedule(for: new)) == .authorized { followed = new }
            var list = savedReminders
            list.remove(old.id)
            if let followed { list.add(followed) }
            savedRemindersRaw = list.encoded
        }
    }

    func listen() async {
        now = Date()
        pruneExpiredReminders()
        #if !os(iOS)
        reminders.attach { [weak self] url in
            self?.open(url)
        }
        #endif
        reminderPermission = await reminders.permissionStatus()
        if guide.channels.isEmpty {
            let recent = await service.cached(at: now)
            guard !Task.isCancelled else { return }
            if guide.channels.isEmpty { guide = recent }
        }
        cacheStats = await service.cacheStats(at: now)
        while !Task.isCancelled {
            await update()
            do {
                try await Task.sleep(for: .seconds(offline.isEmpty ? 300 : 60))
            } catch { return }
        }
    }
}
