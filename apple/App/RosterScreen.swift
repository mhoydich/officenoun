import SwiftUI

struct RosterScreen: View {
    @ObservedObject var model: StationModel
    let layout: Layout
    @State private var search = ""
    @State private var selectedDepartment: String?
    @State private var originalsOnly = false
    @FocusState private var saveFocused: Bool
    @State private var swipeOffset: CGFloat = 0

    private var roster: Roster { model.library.roster }
    private var savedDays: SavedDays { model.savedDays }
    private var days: [Int] {
        roster.filteredDays(
            through: model.today,
            department: selectedDepartment,
            query: search,
            savedOnly: model.rosterSavedOnly,
            originalsOnly: originalsOnly,
            saved: savedDays
        )
    }

    var body: some View {
        ScrollViewReader { reader in
            ScrollView {
                VStack(alignment: .leading, spacing: layout.gap) {
                    let noun = roster.noun(on: model.day)
                    let flow = layout.wide ? AnyLayout(HStackLayout(alignment: .top, spacing: layout.gap * 1.4))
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
                .padding(.vertical, layout.television ? 40 : 22)
                .frame(maxWidth: .infinity)
            }
        }
    }

    private func largePortrait(_ noun: Noun) -> some View {
        let side = layout.wide ? min(layout.width * 0.40, layout.television ? 500 : 365) : min(layout.width, 330)
        let fills = CardExporter.fillPalette.map(Color.init(rgb:))
        return ZStack(alignment: .bottom) {
            fills[(noun.day - 1) % fills.count]
            PixelArt(image: roster.portrait(noun, side: 1024))
                .padding(.horizontal, side * 0.09)
                .padding(.bottom, side * 0.032)
            Rectangle().fill(Color.ink).frame(height: side * 0.032)
        }
        .overlay(alignment: .topLeading) {
            if noun.isOriginal {
                Text("ORIGINAL")
                    .font(layout.television ? .system(size: 19, weight: .bold, design: .monospaced) : .system(size: 10, weight: .bold, design: .monospaced))
                    .tracking(1.4)
                    .foregroundStyle(Color.paper)
                    .padding(.horizontal, layout.television ? 14 : 8)
                    .padding(.vertical, layout.television ? 6 : 4)
                    .background(Color.ink.opacity(0.84), in: Capsule())
                    .padding(layout.television ? 18 : 11)
            }
        }
        .overlay(alignment: .topTrailing) {
            if savedDays.days.contains(noun.day) {
                Image(systemName: "bookmark.fill")
                    .font(layout.television ? .title2 : .subheadline)
                    .foregroundStyle(Color.ink)
                    .padding(layout.television ? 14 : 8)
                    .background(Color.gold, in: Circle())
                    .padding(layout.television ? 18 : 11)
                    .accessibilityHidden(true)
            }
        }
        .frame(width: side, height: side * 0.87)
        .clipShape(RoundedRectangle(cornerRadius: side * 0.06, style: .continuous))
        .shadow(color: .black.opacity(0.28), radius: 16, y: 8)
        .offset(x: swipeOffset * 0.35)
        .modifier(PortraitSwipeModifier(enabled: !layout.television, offset: $swipeOffset, onStep: stepDay))
        .frame(maxWidth: layout.wide ? side : .infinity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Day \(noun.day)\(noun.isOriginal ? ", original drawing" : ""). " + noun.traits)
    }

    private func stepDay(_ delta: Int) {
        let next = max(1, min(model.today, model.day + delta))
        model.selectedDay = next == model.today ? nil : next
    }

    private func surpriseDay() {
        let pool = days.isEmpty ? Array(1...model.today) : days
        let candidates = pool.filter { $0 != model.day }
        let pick = (candidates.isEmpty ? pool : candidates).randomElement() ?? model.today
        model.selectedDay = pick == model.today ? nil : pick
    }

    private func details(_ noun: Noun) -> some View {
        let pinned = savedDays.days.contains(noun.day)
        let countdown = OfficeCalendar.countdownToNextDay(at: model.now)
        return VStack(alignment: .leading, spacing: 12 * layout.scale) {
            Kicker(
                noun.day == model.today
                    ? "Today in El Segundo  ·  Next in \(countdown)"
                    : OfficeCalendar.caption(for: noun.day),
                tint: .gold
            )
            HStack(alignment: .firstTextBaseline, spacing: 12) {
                Text("Day \(noun.day)")
                    .font(layout.television ? .system(size: 62, weight: .black, design: .rounded) : .system(.largeTitle, design: .rounded, weight: .black))
                    .accessibilityAddTraits(.isHeader)
                Text(noun.department)
                    .font(layout.television ? .system(size: 36, weight: .bold, design: .rounded) : .system(.title3, design: .rounded, weight: .bold))
                    .foregroundStyle(Color.surf)
            }
            Text(noun.traits)
                .font(layout.television ? .system(size: 27) : .body)
                .foregroundStyle(Color.silver)

            // Tappable trait pills to discover matching colleagues
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8 * layout.scale) {
                    ForEach(noun.traitParts) { part in
                        let isDept = part.category == "Department"
                        let active = isDept ? selectedDepartment == part.value : search.caseInsensitiveCompare(part.value) == .orderedSame
                        Button {
                            if isDept {
                                selectedDepartment = selectedDepartment == part.value ? nil : part.value
                            } else {
                                search = active ? "" : part.value
                            }
                        } label: {
                            Text(part.category == "Department" ? part.value : "\(part.category): \(part.value)")
                        }
                        .buttonStyle(ChipButton(active: active, tint: isDept ? .surf : .gold))
                    }
                }
            }

            HStack(spacing: 10 * layout.scale) {
                Button { stepDay(-1) } label: { Image(systemName: "chevron.left") }
                    .disabled(model.day == 1)
                    .accessibilityLabel("Previous day")
                Button("Today") { model.selectedDay = nil }
                    .disabled(model.day == model.today)
                Button { stepDay(1) } label: { Image(systemName: "chevron.right") }
                    .disabled(model.day == model.today)
                    .accessibilityLabel("Next day")
                Button(action: surpriseDay) {
                    Image(systemName: "shuffle")
                }
                .accessibilityLabel("Random day")
            }
            .buttonStyle(StationButton(compact: true))

            HStack(spacing: layout.television ? 18 : 10) {
                Button {
                    model.toggleSavedNoun(noun.day)
                } label: {
                    Label(pinned ? "Saved" : "Save Noun", systemImage: pinned ? "bookmark.fill" : "bookmark")
                }
                .buttonStyle(StationButton(active: pinned, compact: !layout.wide))
                .focused($saveFocused)
                .accessibilityLabel(pinned ? "Remove day \(noun.day) from saved Nouns" : "Save day \(noun.day)")

                #if !os(tvOS)
                if !layout.television {
                    Menu {
                        if let cardData = CardExporter.cardPNG(roster: roster, noun: noun) {
                            let card = StationPNG(data: cardData, filename: "office-noun-day-\(noun.day)-card.png")
                            ShareLink(item: card, preview: SharePreview("Office Noun · Day \(noun.day) Card")) {
                                Label("Share collector card (PNG)", systemImage: "rectangle.portrait.on.rectangle.portrait")
                            }
                        }
                        if let portraitData = CardExporter.portraitPNG(roster: roster, noun: noun, side: 1024) {
                            let portrait = StationPNG(data: portraitData, filename: "office-noun-day-\(noun.day).png")
                            ShareLink(item: portrait, preview: SharePreview("Office Noun · Day \(noun.day) Portrait")) {
                                Label("Share portrait (PNG)", systemImage: "square")
                            }
                            Button {
                                StationClipboard.copyPNG(portraitData)
                                model.showToast("Copied Day \(noun.day) portrait")
                            } label: {
                                Label("Copy portrait image", systemImage: "doc.on.doc")
                            }
                        }
                    } label: {
                        Image(systemName: "square.and.arrow.up")
                            .frame(minWidth: 44, minHeight: 45)
                            .foregroundStyle(Color.paper)
                            .background(Color.well, in: Circle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Share or copy Day \(noun.day)")
                }
                #endif
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func collection(select: @escaping (Int) -> Void) -> some View {
        let minimum: CGFloat = layout.television ? 175 : (layout.accessible ? 116 : 84)
        let gap: CGFloat = layout.television ? 26 : 12
        let deptsCollected = savedDays.departmentsCollected(using: roster)
        let visibleDays = days
        return VStack(alignment: .leading, spacing: 14 * layout.scale) {
            HStack(alignment: .center) {
                Kicker("Collection  ·  \(savedDays.days.count) saved  ·  \(deptsCollected)/\(Roster.departments.count) departments", tint: .silver)
                Spacer()
                if !search.isEmpty || selectedDepartment != nil || originalsOnly || model.rosterSavedOnly {
                    Button("Clear") {
                        search = ""
                        selectedDepartment = nil
                        originalsOnly = false
                        model.rosterSavedOnly = false
                    }
                    .font(.caption.bold())
                    .foregroundStyle(Color.gold)
                    .buttonStyle(.plain)
                }
            }

            HStack(spacing: 8 * layout.scale) {
                Button("All days") {
                    model.rosterSavedOnly = false
                    originalsOnly = false
                }
                .buttonStyle(ChipButton(active: !model.rosterSavedOnly && !originalsOnly, tint: .gold))
                Button("Saved (\(savedDays.days.count))") {
                    model.rosterSavedOnly = true
                    originalsOnly = false
                }
                .buttonStyle(ChipButton(active: model.rosterSavedOnly, tint: .gold))
                Button("Originals (1–10)") {
                    model.rosterSavedOnly = false
                    originalsOnly.toggle()
                }
                .buttonStyle(ChipButton(active: originalsOnly, tint: .surf))
            }

            #if !os(tvOS)
            HStack(spacing: 10) {
                Image(systemName: "magnifyingglass").foregroundStyle(Color.silver)
                TextField("Search day, department or trait", text: $search)
                    .textFieldStyle(.plain)
                    .autocorrectionDisabled()
                if !search.isEmpty {
                    Button { search = "" } label: {
                        Image(systemName: "xmark.circle.fill").frame(width: 34, height: 34)
                    }
                    .buttonStyle(.plain).accessibilityLabel("Clear search")
                }
            }
            .padding(.horizontal, 14)
            .frame(minHeight: 44)
            .background(Color.well, in: RoundedRectangle(cornerRadius: 12))
            .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(Color.rule.opacity(0.6), lineWidth: 1))
            #endif

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8 * layout.scale) {
                    Button("All departments") { selectedDepartment = nil }
                        .buttonStyle(ChipButton(active: selectedDepartment == nil, tint: .surf))
                    ForEach(Roster.departments, id: \.self) { dept in
                        Button(dept) {
                            selectedDepartment = selectedDepartment == dept ? nil : dept
                        }
                        .buttonStyle(ChipButton(active: selectedDepartment == dept, tint: .surf))
                    }
                }
            }

            if visibleDays.isEmpty {
                VStack(alignment: .leading, spacing: 10) {
                    Text(model.rosterSavedOnly && savedDays.days.isEmpty
                         ? "Save a Noun to keep it here on this device."
                         : "No Nouns match those filters.")
                        .foregroundStyle(Color.silver)
                }
                .padding(.vertical, 10)
            } else {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: minimum), spacing: gap)], spacing: gap + 8) {
                    ForEach(visibleDays, id: \.self) { day in
                        let item = roster.noun(on: day)
                        let isSaved = savedDays.days.contains(day)
                        Button { select(day) } label: {
                            VStack(spacing: 6) {
                                PixelArt(image: roster.portrait(item))
                                    .background(day == model.day ? Color.gold : Color(rgb: 0xd5d7e1))
                                    .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))
                                    .overlay(alignment: .topTrailing) {
                                        if isSaved {
                                            Image(systemName: "bookmark.fill")
                                                .font(layout.television ? .caption : .system(size: 9, weight: .bold))
                                                .foregroundStyle(Color.ink)
                                                .padding(layout.television ? 6 : 4)
                                                .background(Color.gold, in: Circle())
                                                .padding(4)
                                        }
                                    }
                                Text("Day \(day)")
                                    .font(layout.television ? .system(size: 25, weight: .bold, design: .rounded) : .system(.caption, design: .rounded, weight: .bold))
                                    .foregroundStyle(day == model.day ? Color.gold : Color.paper)
                            }
                        }
                        .buttonStyle(PosterButton(radius: 11))
                        .accessibilityLabel("Day \(day), \(item.department), \(item.traits)\(isSaved ? ", saved" : "")")
                        .accessibilityAddTraits(day == model.day ? [.isSelected] : [])
                    }
                }
            }
        }
    }
}

private struct PortraitSwipeModifier: ViewModifier {
    let enabled: Bool
    @Binding var offset: CGFloat
    let onStep: (Int) -> Void

    @ViewBuilder func body(content: Content) -> some View {
        #if os(tvOS)
        content
        #else
        content.gesture(
            DragGesture(minimumDistance: 24)
                .onChanged { value in
                    if enabled && abs(value.translation.width) > abs(value.translation.height) {
                        offset = max(-90, min(90, value.translation.width))
                    }
                }
                .onEnded { value in
                    let dx = value.translation.width
                    withAnimation(.spring(response: 0.25, dampingFraction: 0.82)) { offset = 0 }
                    guard enabled, abs(dx) > 60 else { return }
                    if dx < 0 { onStep(1) } else { onStep(-1) }
                }
        )
        #endif
    }
}
