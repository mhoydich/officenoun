import SwiftUI

struct RosterScreen: View {
    @ObservedObject var model: StationModel
    let layout: Layout
    @AppStorage("office.savedNouns") private var saved = ""
    @State private var savedOnly = false
    @FocusState private var saveFocused: Bool
    private var roster: Roster { model.library.roster }
    private var savedDays: SavedDays { SavedDays(saved, through: model.today) }
    private var days: [Int] { savedOnly ? savedDays.days : Array((1...model.today).reversed()) }

    var body: some View {
        ScrollViewReader { reader in
            ScrollView {
                VStack(alignment: .leading, spacing: layout.gap) {
                    let noun = roster.noun(on: model.day)
                    let flow = layout.wide ? AnyLayout(HStackLayout(spacing: layout.gap * 1.5))
                                           : AnyLayout(VStackLayout(alignment: .leading, spacing: 20))
                    flow {
                        largePortrait(noun)
                        details(noun)
                    }
                    .id("portrait")
                    Rule()
                    collection { day in
                        model.selectedDay = day == model.today ? nil : day
                        reader.scrollTo("portrait", anchor: .top)
                        if layout.television { saveFocused = true }
                    }
                }
                .frame(width: layout.width)
                .padding(.vertical, layout.television ? 42 : 24)
                .frame(maxWidth: .infinity)
            }
        }
    }

    private func largePortrait(_ noun: Noun) -> some View {
        let side = layout.wide ? min(layout.width * 0.42, layout.television ? 520 : 375) : min(layout.width, 330)
        let fills: [Color] = [.gold, .surf, .coral, Color(rgb: 0xb8b8ef), Color(rgb: 0x82baf2)]
        return ZStack(alignment: .bottom) {
            fills[(noun.day - 1) % fills.count]
            PixelArt(image: roster.portrait(noun, side: 1024))
                .padding(.horizontal, side * 0.09)
                .padding(.bottom, side * 0.032)
            Rectangle().fill(Color.ink).frame(height: side * 0.032)
        }
        .frame(width: side, height: side * 0.87)
        .clipShape(RoundedRectangle(cornerRadius: side * 0.06))
        .frame(maxWidth: layout.wide ? side : .infinity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Day \(noun.day). " + noun.traits)
    }

    private func details(_ noun: Noun) -> some View {
        let pinned = savedDays.days.contains(noun.day)
        return VStack(alignment: .leading, spacing: 13 * layout.scale) {
            Kicker(noun.day == model.today ? "Today in El Segundo" : OfficeCalendar.caption(for: noun.day), tint: .gold)
            Text("Day \(noun.day)")
                .font(layout.television ? .system(size: 64, weight: .black, design: .rounded) : .system(.largeTitle, design: .rounded, weight: .black))
                .accessibilityAddTraits(.isHeader)
            Text(noun.department).font(layout.television ? .system(size: 40, weight: .bold, design: .rounded) : .system(.title2, design: .rounded, weight: .bold))
            Text(noun.traits).font(layout.television ? .system(size: 29) : .body).foregroundStyle(Color.silver)
            HStack(spacing: 10 * layout.scale) {
                Button {
                    model.selectedDay = max(1, model.day - 1)
                } label: { Image(systemName: "chevron.left") }
                    .disabled(model.day == 1)
                    .accessibilityLabel("Previous day")
                Button("Today") { model.selectedDay = nil }
                    .disabled(model.day == model.today)
                Button {
                    let next = model.day + 1
                    model.selectedDay = next >= model.today ? nil : next
                } label: { Image(systemName: "chevron.right") }
                    .disabled(model.day == model.today)
                    .accessibilityLabel("Next day")
            }
            .buttonStyle(StationButton(compact: true))
            HStack(spacing: layout.television ? 20 : 10) {
                Button {
                    var selection = savedDays
                    selection.toggle(noun.day)
                    saved = selection.encoded
                } label: {
                    Label(pinned ? "Saved" : "Save Noun", systemImage: pinned ? "bookmark.fill" : "bookmark")
                }
                .buttonStyle(StationButton(active: pinned, compact: !layout.wide))
                .focused($saveFocused)
                .accessibilityLabel(pinned ? "Remove day \(noun.day) from saved Nouns" : "Save day \(noun.day)")
                #if !os(tvOS)
                if !layout.television, let drawing = roster.portrait(noun, side: 1024) {
                    let art = Image(decorative: drawing, scale: 1).interpolation(.none)
                    ShareLink(item: art, preview: SharePreview("Office Noun · Day \(noun.day)", image: art)) {
                        Image(systemName: "square.and.arrow.up")
                    }
                    .accessibilityLabel("Share Noun")
                    .buttonStyle(StationButton(compact: true))
                }
                #endif
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func collection(select: @escaping (Int) -> Void) -> some View {
        let minimum: CGFloat = layout.television ? 175 : (layout.accessible ? 116 : 82)
        let gap: CGFloat = layout.television ? 28 : 12
        return VStack(alignment: .leading, spacing: layout.gap) {
            HStack(spacing: gap) {
                Button("All days") { savedOnly = false }
                    .buttonStyle(StationButton(active: !savedOnly, compact: true))
                Button("Saved (\(savedDays.days.count))") { savedOnly = true }
                    .buttonStyle(StationButton(active: savedOnly, compact: true))
            }
            if savedOnly && savedDays.days.isEmpty {
                Text("Save a Noun to keep it here on this device.").foregroundStyle(Color.silver)
            }
            LazyVGrid(columns: [GridItem(.adaptive(minimum: minimum), spacing: gap)], spacing: gap + 8) {
                ForEach(days, id: \.self) { day in
                    Button { select(day) } label: {
                        VStack(spacing: 6) {
                            PixelArt(image: roster.portrait(roster.noun(on: day)))
                                .background(day == model.day ? Color.gold : Color(rgb: 0xd5d7e1))
                                .clipShape(RoundedRectangle(cornerRadius: 11))
                            Text("Day \(day)")
                                .font(layout.television ? .system(size: 27, weight: .bold, design: .rounded) : .system(.caption, design: .rounded, weight: .bold))
                                .foregroundStyle(day == model.day ? Color.gold : Color.paper)
                        }
                    }
                    .buttonStyle(PosterButton(radius: 11))
                    .accessibilityLabel("Day \(day), " + roster.noun(on: day).traits)
                    .accessibilityAddTraits(day == model.day ? [.isSelected] : [])
                }
            }
        }
    }
}
