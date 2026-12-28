import SwiftUI

struct GuideScreen: View {
    @ObservedObject var model: StationModel
    let layout: Layout
    @State private var search = ""
    @State private var expanded: Programme.ID?

    private var station: Channel { model.selectedStation }
    private var schedule: ChannelSchedule? { model.guide.channels[station] }
    private var results: [Programme] {
        schedule?.shows.filter { $0.end > model.now && $0.matches(search) } ?? []
    }
    private var stacked: Bool { !layout.wide || layout.size.width < 850 }

    var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 0) {
                controls
                    .padding(.bottom, 17 * layout.scale)
                if model.offline.contains(station), let schedule, schedule.available(at: model.now) {
                    Text("Showing the guide saved \(schedule.updated.formatted(date: .abbreviated, time: .shortened)).")
                        .foregroundStyle(Color.gold).padding(.bottom, 12)
                        .accessibilityIdentifier("cached-guide")
                }
                let shows = results
                if shows.isEmpty {
                    emptyGuide
                } else {
                    ForEach(shows) { show in
                        row(show)
                        Rule()
                    }
                }
            }
            .frame(width: layout.width)
            .padding(.vertical, layout.television ? 46 : 24)
            .frame(maxWidth: .infinity)
        }
        .onChange(of: station) { _, _ in expanded = nil }
    }

    private var controls: some View {
        let flow = stacked ? AnyLayout(VStackLayout(alignment: .leading, spacing: 12))
                           : AnyLayout(HStackLayout(spacing: 24))
        return VStack(alignment: .leading, spacing: 15 * layout.scale) {
            HStack(alignment: .center) {
                Text("Programme guide")
                    .font(layout.television ? .system(size: 53, weight: .heavy, design: .rounded) : .system(.largeTitle, design: .rounded, weight: .heavy))
                    .accessibilityAddTraits(.isHeader)
                Spacer()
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
                            model.selectedStation = channel
                        }
                        .buttonStyle(StationButton(active: channel == station, compact: !layout.wide))
                        .accessibilityAddTraits(channel == station ? [.isSelected] : [])
                    }
                }
                searchBar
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
                    Image(systemName: "xmark.circle.fill").frame(width: 44, height: 44)
                }
                .buttonStyle(.plain).accessibilityLabel("Clear search")
            }
        }
        .font(layout.television ? .system(size: 28) : .body)
        .padding(.horizontal, 14)
        .frame(minHeight: layout.buttonHeight)
        .background(Color.well, in: RoundedRectangle(cornerRadius: 12))
        #endif
    }

    private func row(_ show: Programme) -> some View {
        let live = show.contains(model.now)
        let open = expanded == show.id
        let accent = show.channel == .office ? Color.gold : .surf
        let flow = layout.accessible ? AnyLayout(VStackLayout(alignment: .leading, spacing: 8))
                                     : AnyLayout(HStackLayout(alignment: .top, spacing: 14 * layout.scale))
        return Button {
            if live { model.playing = station }
            else { expanded = open ? nil : show.id }
        } label: {
            flow {
                VStack(alignment: .leading, spacing: 3) {
                    if !Calendar.current.isDate(show.start, inSameDayAs: model.now) {
                        Text(show.start.formatted(.dateTime.month().day())).foregroundStyle(Color.silver)
                    }
                    Text(show.start, style: .time)
                        .fontWeight(.semibold).monospacedDigit()
                    if live { Kicker("On now", tint: accent) }
                }
                .font(layout.television ? .system(size: 29, design: .rounded) : .system(.subheadline, design: .rounded))
                .frame(minWidth: layout.television ? 183 : 76, alignment: .leading)
                VStack(alignment: .leading, spacing: 6) {
                    Text(show.title)
                        .font(layout.television ? .system(size: 33, weight: .bold, design: .rounded)
                                                : .system(.headline, design: .rounded, weight: .bold))
                        .foregroundStyle(live ? accent : Color.paper)
                    if !show.information.isEmpty {
                        Text(show.information.components(separatedBy: "In this part: ").last ?? show.information)
                            .font(layout.television ? .system(size: 27) : .subheadline)
                            .lineLimit(open || live || layout.accessible || !search.isEmpty ? nil : 2)
                            .foregroundStyle(Color.silver)
                    }
                    if open || live {
                        Text(show.start.formatted(date: .abbreviated, time: .shortened) + " – " +
                             show.end.formatted(date: .omitted, time: .shortened))
                            .font(layout.television ? .system(size: 26) : .subheadline).foregroundStyle(Color.silver)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                Image(systemName: live ? "play.circle.fill" : (open ? "chevron.up" : "chevron.down"))
                    .font(layout.television ? .system(size: live ? 41 : 28) : (live ? .title2 : .body))
                    .foregroundStyle(live ? accent : Color.silver)
            }
            .foregroundStyle(Color.paper)
            .multilineTextAlignment(.leading)
            .padding(.vertical, layout.television ? 30 : 16)
            .contentShape(Rectangle())
        }
        .buttonStyle(PosterButton(radius: 12))
        .accessibilityHint(live ? "Watch live" : (open ? "Hide details" : "Show programme details"))
    }

    @ViewBuilder private var emptyGuide: some View {
        VStack(alignment: .leading, spacing: 14) {
            if !search.isEmpty {
                Text("No matches on \(station.name).").font(.headline)
                Button("Clear search") { search = "" }.buttonStyle(StationButton())
            } else if model.updating {
                ProgressView("Getting the guide…")
            } else {
                Text("The guide for \(station.name) is unavailable.").font(.headline)
                Text("You can still try the broadcast.").foregroundStyle(Color.silver)
                Button("Watch \(station.name)") { model.playing = station }
                    .buttonStyle(StationButton(prominent: true))
            }
        }
        .padding(.top, 22)
    }
}
