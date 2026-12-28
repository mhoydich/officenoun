import SwiftUI

struct GuideScreen: View {
    private enum FilterMode: String, CaseIterable, Identifiable {
        case all = "All"
        case onNow = "On now"
        case reminders = "Reminders"
        var id: Self { self }
    }

    @ObservedObject var model: StationModel
    let layout: Layout
    @State private var search = ""
    @State private var selectedArtist: String?
    @State private var filter: FilterMode = .all
    @State private var expanded: Programme.ID?
    @AppStorage(StationPreferenceKey.showPacificTime) private var showPacificTime = true

    private var station: Channel { model.selectedStation }
    private var schedule: ChannelSchedule? { model.guide.channels[station] }
    private var artists: [ArtistCount] { model.guide.artists(on: station, at: model.now) }
    private var reminderIDs: Set<Programme.ID> { model.savedReminders.ids }
    private var groups: [GuideGroup] {
        model.guide.grouped(
            station,
            at: model.now,
            search: search,
            artist: selectedArtist,
            onNowOnly: filter == .onNow,
            reminderIDs: filter == .reminders ? reminderIDs : nil
        )
    }
    private var totalMatches: Int { groups.reduce(0) { $0 + $1.shows.count } }
    private var stacked: Bool { !layout.wide || layout.size.width < 850 }

    var body: some View {
        ScrollViewReader { reader in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 0) {
                    controls(reader: reader)
                        .padding(.bottom, 14 * layout.scale)
                    if model.offline.contains(station), let schedule, schedule.available(at: model.now) {
                        HStack(spacing: 8) {
                            Image(systemName: "clock.arrow.circlepath").foregroundStyle(Color.gold)
                            Text("Showing the guide saved \(schedule.updated.formatted(date: .abbreviated, time: .shortened)).")
                                .foregroundStyle(Color.gold)
                        }
                        .padding(.bottom, 12)
                        .accessibilityIdentifier("cached-guide")
                    }
                    let currentGroups = groups
                    if currentGroups.isEmpty {
                        emptyGuide
                    } else {
                        if !search.isEmpty || selectedArtist != nil || filter != .all {
                            HStack {
                                Kicker("\(totalMatches) listing\(totalMatches == 1 ? "" : "s")", tint: .surf)
                                Spacer()
                                Button("Reset filters") {
                                    search = ""
                                    selectedArtist = nil
                                    filter = .all
                                }
                                .font(.caption.bold())
                                .foregroundStyle(Color.gold)
                                .buttonStyle(.plain)
                            }
                            .padding(.bottom, 8)
                        }
                        ForEach(currentGroups) { group in
                            sectionHeader(group)
                                .id("section-" + group.section.rawValue)
                            ForEach(group.shows) { show in
                                row(show)
                                Rule()
                            }
                        }
                        if let updated = schedule?.updated {
                            Text("Schedule updated \(updated.formatted(date: .omitted, time: .shortened))  ·  All times local\(showPacificTime && !OfficeCalendar.viewerIsPacific(at: model.now) ? " (Pacific shown in details)" : "").")
                                .font(layout.television ? .system(size: 22) : .caption)
                                .foregroundStyle(Color.silver.opacity(0.8))
                                .padding(.top, 18)
                        }
                    }
                }
                .frame(width: layout.width)
                .padding(.vertical, layout.television ? 40 : 22)
                .frame(maxWidth: .infinity)
            }
            .refreshable {
                await model.update()
            }
        }
        .onAppear {
            if model.guideFilterReminders {
                filter = .reminders
                model.guideFilterReminders = false
            }
        }
        .onChange(of: model.guideFilterReminders) { _, requested in
            if requested {
                filter = .reminders
                model.guideFilterReminders = false
            }
        }
        .onChange(of: station) { _, _ in
            expanded = nil
            selectedArtist = nil
        }
    }

    private func controls(reader: ScrollViewProxy) -> some View {
        let flow = stacked ? AnyLayout(VStackLayout(alignment: .leading, spacing: 12))
                           : AnyLayout(HStackLayout(spacing: 22))
        return VStack(alignment: .leading, spacing: 14 * layout.scale) {
            HStack(alignment: .center, spacing: 10) {
                Text("Programme guide")
                    .font(layout.television ? .system(size: 51, weight: .heavy, design: .rounded) : .system(.largeTitle, design: .rounded, weight: .heavy))
                    .accessibilityAddTraits(.isHeader)
                Spacer()
                if groups.contains(where: { $0.section == .onNow }) {
                    Button {
                        withAnimation { reader.scrollTo("section-" + GuideSection.onNow.rawValue, anchor: .top) }
                    } label: {
                        Image(systemName: "dot.radiowaves.left.and.right")
                    }
                    .accessibilityLabel("Jump to now")
                    .buttonStyle(StationButton(compact: true))
                }
                Button {
                    Task { await model.update() }
                } label: {
                    Image(systemName: "arrow.clockwise")
                }
                .accessibilityLabel("Refresh schedules")
                .buttonStyle(StationButton(compact: true))
                .disabled(model.updating)
            }

            flow {
                let options = layout.accessible ? AnyLayout(VStackLayout(alignment: .leading))
                                                : AnyLayout(HStackLayout(spacing: 10 * layout.scale))
                options {
                    ForEach(Channel.allCases) { channel in
                        Button(channel.name) {
                            search = ""
                            selectedArtist = nil
                            model.selectedStation = channel
                        }
                        .buttonStyle(StationButton(active: channel == station, compact: !layout.wide))
                        .accessibilityAddTraits(channel == station ? [.isSelected] : [])
                    }
                }
                searchBar
            }

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8 * layout.scale) {
                    ForEach(FilterMode.allCases) { mode in
                        if mode == .reminders && layout.television {
                            EmptyView()
                        } else {
                            let label = mode == .reminders && model.savedReminders.count > 0
                                ? "Reminders (\(model.savedReminders.count))"
                                : mode.rawValue
                            Button(label) { filter = mode }
                                .buttonStyle(ChipButton(active: filter == mode, tint: station == .office ? .gold : .surf))
                        }
                    }
                    if station == .walls && !artists.isEmpty {
                        Rectangle().fill(Color.rule).frame(width: 1, height: layout.television ? 30 : 20).padding(.horizontal, 4)
                        ForEach(artists.prefix(layout.television ? 8 : 12)) { artist in
                            let active = selectedArtist == artist.name
                            Button(active ? artist.name : "\(artist.name) · \(artist.count)") {
                                selectedArtist = active ? nil : artist.name
                            }
                            .buttonStyle(ChipButton(active: active, tint: .surf))
                        }
                    }
                }
            }

            Kicker("Local time  ·  " + model.now.formatted(.dateTime.weekday(.wide).month().day()))
        }
    }

    @ViewBuilder private var searchBar: some View {
        let prompt = station == .office ? "Search programmes" : "Search artists or parts"
        #if os(tvOS)
        TextField(prompt, text: $search)
            .accessibilityLabel(prompt)
        #else
        HStack(spacing: 10) {
            Image(systemName: "magnifyingglass").foregroundStyle(Color.silver)
            TextField(prompt, text: $search)
                .textFieldStyle(.plain).accessibilityLabel(prompt)
                .autocorrectionDisabled()
            if !search.isEmpty {
                Button { search = "" } label: {
                    Image(systemName: "xmark.circle.fill").frame(width: 38, height: 38)
                }
                .buttonStyle(.plain).accessibilityLabel("Clear search")
            }
        }
        .font(layout.television ? .system(size: 28) : .body)
        .padding(.horizontal, 14)
        .frame(minHeight: layout.buttonHeight)
        .background(Color.well, in: RoundedRectangle(cornerRadius: 12))
        .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(Color.rule.opacity(0.6), lineWidth: 1))
        #endif
    }

    private func sectionHeader(_ group: GuideGroup) -> some View {
        HStack(spacing: 10) {
            Kicker(group.section.rawValue, tint: group.section == .onNow ? (station == .office ? .gold : .surf) : .silver)
            if group.section != .onNow {
                Text("\(group.shows.count)")
                    .font(layout.television ? .system(size: 20, weight: .bold, design: .monospaced) : .system(.caption2, design: .monospaced, weight: .bold))
                    .foregroundStyle(Color.silver.opacity(0.7))
            }
            Rectangle().fill(Color.rule.opacity(0.6)).frame(height: 1)
        }
        .padding(.top, group.section == .onNow ? 6 : 22)
        .padding(.bottom, 4)
    }

    private func row(_ show: Programme) -> some View {
        let live = show.contains(model.now)
        let open = expanded == show.id
        let reminded = model.savedReminders.contains(show.id)
        let accent = show.channel == .office ? Color.gold : .surf
        let flow = layout.accessible ? AnyLayout(VStackLayout(alignment: .leading, spacing: 8))
                                     : AnyLayout(HStackLayout(alignment: .top, spacing: 14 * layout.scale))
        return VStack(alignment: .leading, spacing: 0) {
            Button {
                if live { model.tune(station) }
                else { expanded = open ? nil : show.id }
            } label: {
                flow {
                    VStack(alignment: .leading, spacing: 3) {
                        if !Calendar.current.isDate(show.start, inSameDayAs: model.now) {
                            Text(show.start.formatted(.dateTime.month().day())).foregroundStyle(Color.silver)
                        }
                        Text(show.start, style: .time)
                            .fontWeight(.semibold).monospacedDigit()
                        if live {
                            Kicker("On now", tint: accent)
                        } else if let inText = show.startsInLabel(at: model.now), show.start.timeIntervalSince(model.now) < 3600 {
                            Text(inText)
                                .font(layout.television ? .system(size: 20, weight: .semibold, design: .monospaced) : .caption2.monospacedDigit())
                                .foregroundStyle(accent)
                        } else {
                            Text(show.durationLabel).font(layout.television ? .system(size: 20) : .caption2).foregroundStyle(Color.silver.opacity(0.8))
                        }
                    }
                    .font(layout.television ? .system(size: 28, design: .rounded) : .system(.subheadline, design: .rounded))
                    .frame(minWidth: layout.television ? 185 : 80, alignment: .leading)

                    VStack(alignment: .leading, spacing: 6) {
                        HStack(spacing: 6) {
                            Text(show.title)
                                .font(layout.television ? .system(size: 32, weight: .bold, design: .rounded)
                                                        : .system(.headline, design: .rounded, weight: .bold))
                                .foregroundStyle(live ? accent : Color.paper)
                            if reminded {
                                Image(systemName: "bell.fill")
                                    .font(.caption)
                                    .foregroundStyle(Color.gold)
                                    .accessibilityLabel("Reminder set")
                            }
                        }
                        if live {
                            ProgressTrack(fraction: show.progress(at: model.now), tint: accent)
                                .frame(maxWidth: layout.television ? 520 : 280)
                        }
                        if !show.summaryText.isEmpty && show.featuredArtists.isEmpty {
                            Text(show.summaryText)
                                .font(layout.television ? .system(size: 26) : .subheadline)
                                .lineLimit(open || live || layout.accessible || !search.isEmpty ? nil : 2)
                                .foregroundStyle(Color.silver)
                        } else if !show.featuredArtists.isEmpty && !open {
                            Text(show.featuredArtists.joined(separator: ", "))
                                .font(layout.television ? .system(size: 25) : .subheadline)
                                .lineLimit(live || layout.accessible || !search.isEmpty || selectedArtist != nil ? nil : 2)
                                .foregroundStyle(Color.silver)
                        }
                        if open || live {
                            Text(show.start.formatted(date: .abbreviated, time: .shortened) + " – " +
                                 show.end.formatted(date: .omitted, time: .shortened) + "  ·  " + show.durationLabel)
                                .font(layout.television ? .system(size: 24) : .caption)
                                .foregroundStyle(Color.silver)
                            if showPacificTime && !OfficeCalendar.viewerIsPacific(at: show.start) {
                                Text("El Segundo: " + OfficeCalendar.pacificRangeLabel(start: show.start, end: show.end))
                                    .font(layout.television ? .system(size: 22) : .caption2)
                                    .foregroundStyle(Color.silver.opacity(0.85))
                            }
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)

                    Image(systemName: live ? "play.circle.fill" : (open ? "chevron.up" : "chevron.down"))
                        .font(layout.television ? .system(size: live ? 40 : 26) : (live ? .title2 : .body))
                        .foregroundStyle(live ? accent : Color.silver)
                }
                .foregroundStyle(Color.paper)
                .multilineTextAlignment(.leading)
                .padding(.vertical, layout.television ? 26 : 15)
                .contentShape(Rectangle())
            }
            .buttonStyle(PosterButton(radius: 12))
            .accessibilityHint(live ? "Watch live" : (open ? "Hide details" : "Show programme details"))

            if live && !show.featuredArtists.isEmpty {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8 * layout.scale) {
                        ForEach(show.featuredArtists, id: \.self) { artist in
                            Button(artist) {
                                selectedArtist = selectedArtist == artist ? nil : artist
                            }
                            .buttonStyle(ChipButton(active: selectedArtist == artist, tint: .surf))
                        }
                    }
                }
                .padding(.leading, layout.accessible ? 0 : (layout.television ? 199 : 94))
                .padding(.bottom, 14)
            } else if open && !live {
                VStack(alignment: .leading, spacing: 12) {
                    if !show.featuredArtists.isEmpty {
                        Text("Featured artists").font(.caption.bold()).foregroundStyle(Color.surf)
                        LazyVGrid(columns: [GridItem(.adaptive(minimum: layout.television ? 210 : 120), spacing: 8)], alignment: .leading, spacing: 8) {
                            ForEach(show.featuredArtists, id: \.self) { artist in
                                Button(artist) {
                                    selectedArtist = selectedArtist == artist ? nil : artist
                                }
                                .buttonStyle(ChipButton(active: selectedArtist == artist, tint: .surf))
                            }
                        }
                    }
                    HStack(spacing: 10) {
                        #if !os(tvOS)
                        Button {
                            Task { await model.toggleReminder(for: show) }
                        } label: {
                            Label(reminded ? "Reminder set" : "Remind me", systemImage: reminded ? "bell.fill" : "bell")
                        }
                        .buttonStyle(StationButton(active: reminded, compact: true))
                        ShareLink(item: "\(show.channel.name) · \(show.title) at \(show.start.formatted(date: .abbreviated, time: .shortened)) — \(show.channel.webpage.absoluteString)") {
                            Label("Share", systemImage: "square.and.arrow.up")
                        }
                        .buttonStyle(StationButton(compact: true))
                        #endif
                        Button("Watch live now") { model.tune(station) }
                            .buttonStyle(StationButton(compact: true))
                    }
                }
                .padding(.leading, layout.accessible ? 0 : (layout.television ? 199 : 94))
                .padding(.bottom, 16)
            }
        }
    }

    @ViewBuilder private var emptyGuide: some View {
        VStack(alignment: .leading, spacing: 14) {
            if filter == .reminders {
                Text("No reminders yet for \(station.name).").font(.headline)
                Text("Expand any upcoming programme to get a local reminder 1 minute before it airs.")
                    .foregroundStyle(Color.silver)
                Button("Show all programmes") { filter = .all }.buttonStyle(StationButton())
            } else if !search.isEmpty || selectedArtist != nil || filter != .all {
                Text("No matches on \(station.name).").font(.headline)
                Button("Reset filters") {
                    search = ""
                    selectedArtist = nil
                    filter = .all
                }
                .buttonStyle(StationButton())
            } else if model.updating {
                ProgressView("Getting the guide…")
            } else {
                Text("The guide for \(station.name) is unavailable.").font(.headline)
                Text("You can still try the broadcast.").foregroundStyle(Color.silver)
                Button("Watch \(station.name)") { model.tune(station) }
                    .buttonStyle(StationButton(prominent: true))
            }
        }
        .padding(.top, 22)
    }
}
