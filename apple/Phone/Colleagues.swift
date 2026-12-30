import SwiftUI

/// Every Noun the office has ever had, from today back to day one.
/// Swipe or scrub with a thumb through time, pinch to see the whole wall of faces by department, or look up a birthday.
struct Colleagues: View {
    let roster: Roster
    let today: Int
    let onClose: () -> Void

    @State private var selectedDay: Int
    @State private var showingWall: Bool
    @State private var activeDepartment: String?
    @State private var findingDate = false
    @State private var pickedDate = Date.now
    @State private var scrubDay: Int?
    @State private var swipeOffset: CGFloat = 0
    @GestureState private var swiping = false
    @GestureState private var sliding = false
    @GestureState private var pinching = false
    @State private var pinchScale: CGFloat = 1
    @State private var touch = Touch()
    @State private var lastTick = Date.distantPast

    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.dynamicTypeSize) private var typeSize

    /// Opens on today's Noun with the whole staff stretching back behind them.
    init(roster: Roster, today: Int, onClose: @escaping () -> Void) {
        self.roster = roster
        self.today = max(1, today)
        self.onClose = onClose
        _selectedDay = State(initialValue: max(1, today))
        _showingWall = State(initialValue: false)
    }

    /// Internal convenience for rendering the department wall directly in previews.
    init(roster: Roster, today: Int, startOnWall: Bool, onClose: @escaping () -> Void) {
        self.roster = roster
        self.today = max(1, today)
        self.onClose = onClose
        _selectedDay = State(initialValue: max(1, today))
        _showingWall = State(initialValue: startOnWall)
    }

    private var staffCount: Int { max(1, today) }
    private var visibleDay: Int { scrubDay ?? selectedDay }
    private var referenceNow: Date { OfficeCalendar.date(for: staffCount).addingTimeInterval(43_200) }
    private static let tick = [Touch.Bump(strength: 0.28, sharpness: 0.88)]
    /// What's on the wall is cream, and what matters less is a bit less of it. Whoever's in today is gilt.
    private static let quiet = Look.cream.opacity(0.74), rule = Look.cream.opacity(0.16)
    fileprivate static let paper = LinearGradient(colors: [Look.paper, Color(rgb: 0xf1e6d0)], startPoint: .top, endPoint: .bottom)

    var body: some View {
        GeometryReader { space in
            let inset: CGFloat = space.size.width < 350 ? 18 : 22
            let compact = space.size.height < 640
            VStack(spacing: 0) {
                masthead(inset: inset, compact: compact, level: WayOut.level(under: space.safeAreaInsets.top))
                ZStack {
                    if showingWall {
                        wallView(inset: inset, width: space.size.width, roomy: space.glass.roomy)
                            .scaleEffect(still ? 1 : max(0.94, min(1.06, pinchScale)))
                            .transition(still ? .identity : .opacity.combined(with: .scale(scale: 0.96)))
                    } else {
                        singleView(inset: space.margin(inset), space: space.size, compact: compact, most: space.glass.roomy ? 448 : 288)
                            .scaleEffect(still ? 1 : max(0.92, min(1.06, pinchScale)))
                            .transition(still ? .identity : .opacity.combined(with: .scale(scale: 1.03)))
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .contentShape(Rectangle())
                .simultaneousGesture(
                    MagnifyGesture()
                        .updating($pinching) { _, on, _ in on = true }
                        .onChanged { value in
                            pinchScale = value.magnification
                        }
                        .onEnded { value in
                            let scale = value.magnification
                            pinchScale = 1
                            if !showingWall && scale < 0.84 {
                                setWall(true)
                            } else if showingWall && scale > 1.18 {
                                setWall(false)
                            }
                        }
                )
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .wayOut(act: onClose)
        .background { Indoors(door: .colleagues) }
        .foregroundStyle(Look.cream)
        .accessibilityAction(.escape, onClose)
        // If the phone takes the touch away halfway, whatever you were pushing goes home by itself.
        .onChange(of: swiping) { if !swiping, swipeOffset != 0 { withAnimation(still ? nil : .spring(response: 0.34, dampingFraction: 0.84)) { swipeOffset = 0 } } }
        .onChange(of: pinching) { if !pinching { pinchScale = 1 } }
        .onChange(of: sliding) { if !sliding, let day = scrubDay { (selectedDay, scrubDay) = (day, nil) } }
        .preferredColorScheme(.dark)
        .sheet(isPresented: $findingDate) {
            ColleagueDateSheet(
                roster: roster,
                today: staffCount,
                date: $pickedDate
            ) { day in
                findingDate = false
                showingWall = false
                jump(to: day)
            }
            .presentationDetents([.medium, .large])
            .presentationBackground(Look.paper)
            .presentationDragIndicator(.visible)
            .presentationCornerRadius(6)
        }
    }

    // MARK: Masthead

    private func masthead(inset: CGFloat, compact: Bool, level: CGFloat) -> some View {
        VStack(spacing: compact ? 8 : 10) {
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .center, spacing: 6) {
                    titleBlock
                    Spacer(minLength: 8)
                    headerActions
                }
                VStack(alignment: .leading, spacing: 6) {
                    titleBlock.padding(.trailing, WayOut.wide)
                    HStack(spacing: 12) {
                        wallToggleButton
                        dateFinderButton
                        Spacer(minLength: 0)
                    }
                    .padding(.leading, -11)
                }
            }
            Rectangle().fill(Self.rule).frame(height: 1)
        }
        .padding(.horizontal, inset)
        .padding(.top, level)
    }

    private var titleBlock: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text("colleagues")
                .font(Look.bold(24, .title2))
                .lineLimit(1)
                .minimumScaleFactor(0.5)
                .accessibilityAddTraits(.isHeader)
            Text(showingWall ? "\(String(staffCount)) staff · \(Roster.departments.count) departments" : subtitle(for: visibleDay))
                .font(Look.medium(13, .caption))
                .monospacedDigit()
                .lineLimit(2)
                .minimumScaleFactor(0.5)
                .foregroundStyle(visibleDay == staffCount && !showingWall ? Look.gilt : Self.quiet)
        }
    }

    private var headerActions: some View {
        HStack(spacing: 2) {
            wallToggleButton
            dateFinderButton
        }
        .padding(.trailing, WayOut.wide)
    }

    private var wallToggleButton: some View {
        Button {
            setWall(!showingWall)
        } label: {
            Image(systemName: showingWall ? "rectangle.portrait" : "square.grid.3x3")
                .font(.system(size: 16, weight: .semibold))
                .frame(minWidth: 44, minHeight: 44)
                .contentShape(Rectangle())
        }
        .buttonStyle(Pressed())
        .accessibilityLabel(showingWall ? "one colleague at a time" : "wall of faces by department")
        .accessibilityHint(showingWall ? "zooms back to one colleague" : "shows every department together")
    }

    private var dateFinderButton: some View {
        Button {
            findingDate = true
        } label: {
            Image(systemName: "calendar")
                .font(.system(size: 16, weight: .semibold))
                .frame(minWidth: 44, minHeight: 44)
                .contentShape(Rectangle())
        }
        .buttonStyle(Pressed())
        .accessibilityLabel("find a date or birthday")
        .accessibilityHint("picks any day on the calendar to meet its noun")
    }

    private func subtitle(for day: Int) -> String {
        if day == staffCount { return "today · no. \(day)" }
        if day > staffCount { return "no. \(day) · not started yet" }
        return "no. \(day) of \(staffCount)"
    }

    // MARK: Single Colleague

    private func singleView(inset: CGFloat, space: CGSize, compact: Bool, most: CGFloat) -> some View {
        let day = visibleDay
        let noun = roster.noun(on: day)
        let isToday = day == staffCount
        let isFuture = day > staffCount
        let cap = typeSize.isAccessibilitySize
            ? min(184, space.width - inset * 2)
            : compact
                ? min(150, space.width - inset * 2)
                : min(space.width - inset * 2, space.height * 0.34)
        let portraitSide = max(128, min(most, floor(cap / 32) * 32)), less = typeSize.isAccessibilitySize ? portraitSide : max(128, portraitSide - 32)

        // While your thumb's on the ruler there's a note over it, and whichever line is last makes way for that.
        let scrubbing = scrubDay != nil

        func page(roll: Bool, side: CGFloat) -> some View {
            VStack(alignment: .leading, spacing: 0) {
                portrait(noun: noun, side: side, compact: compact)
                    .padding(.top, compact ? 8 : 14)
                    .offset(x: still ? 0 : swipeOffset * 0.28)
                    .gesture(
                        DragGesture(minimumDistance: 18)
                            .updating($swiping) { _, on, _ in on = true }
                            .onChanged { move in
                                guard abs(move.translation.width) > abs(move.translation.height) else { return }
                                swipeOffset = max(-84, min(84, move.translation.width))
                            }
                            .onEnded { move in
                                let dx = move.predictedEndTranslation.width
                                withAnimation(still ? nil : .spring(response: 0.34, dampingFraction: 0.84)) {
                                    swipeOffset = 0
                                }
                                guard abs(move.translation.width) > abs(move.translation.height) else { return }
                                // Today is first; swiping left steps further back in time, swiping right returns toward today.
                                if dx < -70 {
                                    step(by: -1)
                                } else if dx > 70 {
                                    step(by: 1)
                                }
                            }
                    )

                VStack(alignment: .leading, spacing: compact ? 3 : 5) {
                    metaPair(
                        Text("no. \(String(day))\(noun.isOriginal ? " · original" : "")")
                            .font(Look.bold(15, .subheadline))
                            .monospacedDigit()
                            .foregroundStyle(isToday ? Look.gilt : Self.quiet),
                        Text("\(isFuture ? "starts" : "started") \(PassCopy.quiet(OfficeCalendar.caption(for: day)))")
                            .font(Look.medium(14, .subheadline))
                            .foregroundStyle(Self.quiet)
                    )
                    Text(PassCopy.quiet(noun.headLabel))
                        .font(Look.bold(space.width < 350 ? 24 : 28, .title))
                        .fixedSize(horizontal: false, vertical: true)
                    Text(captionLine(for: noun))
                        .font(Look.medium(15, .subheadline))
                        .foregroundStyle(Self.quiet)
                        .fixedSize(horizontal: false, vertical: true)
                }
                .padding(.top, compact ? 12 : 16)

                Rectangle().fill(Self.rule).frame(height: 1).padding(.vertical, compact ? 6 : 13)

                Button {
                    activeDepartment = noun.department
                    setWall(true)
                } label: {
                    metaPair(
                        Text("department")
                            .font(Look.medium(14, .footnote))
                            .foregroundStyle(Self.quiet),
                        HStack(spacing: 5) {
                            Text(PassCopy.quiet(noun.department))
                                .font(Look.bold(15, .footnote))
                            Image(systemName: "arrow.up.right")
                                .font(.system(size: 11, weight: .semibold))
                                .foregroundStyle(Self.quiet)
                                .accessibilityHidden(true)
                        }
                    )
                    .frame(minHeight: 36)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .opacity(scrubbing && !roll ? 0 : 1)
                .accessibilityLabel("department, \(PassCopy.quiet(noun.department))")
                .accessibilityHint("opens the wall of faces for \(PassCopy.quiet(noun.department))")

                if roll {
                    Rectangle().fill(Self.rule).frame(height: 1).padding(.vertical, compact ? 6 : 11)

                    metaPair(
                        Text("staff roll")
                            .font(Look.medium(14, .footnote))
                            .foregroundStyle(Self.quiet),
                        Text(staffNote(for: day, isToday: isToday, isFuture: isFuture))
                            .font(Look.medium(14, .footnote))
                            .monospacedDigit()
                            .foregroundStyle(isToday ? Look.gilt : Self.quiet)
                    )
                    .opacity(scrubbing ? 0 : 1)
                }

                if typeSize.isAccessibilitySize {
                    footerControls(day: day, compact: compact)
                        .padding(.top, 16)
                }
            }
            .padding(.horizontal, inset)
            .accessibilityElement(children: .contain)
        }

        return VStack(spacing: 0) {
            // If there isn't the room for the last line there isn't one, because you've been told when they started. After that the portrait's a size smaller, and after that the page moves.
            ViewThatFits(in: .vertical) {
                page(roll: true, side: portraitSide)
                page(roll: false, side: portraitSide)
                page(roll: false, side: less)
                ScrollView(.vertical) { page(roll: true, side: less).padding(.bottom, Indoors.hem) }.scrollIndicators(.hidden).hemmed()
            }
            .frame(maxHeight: .infinity, alignment: .top)
            .accessibilityAdjustableAction { direction in
                if direction == .increment { step(by: 1) } else if direction == .decrement { step(by: -1) }
            }

            if !typeSize.isAccessibilitySize {
                VStack(spacing: compact ? 8 : 10) {
                    thumbScrubber(inset: inset)
                    footerControls(day: day, compact: compact)
                        .padding(.horizontal, inset)
                }
                .padding(.bottom, compact ? 10 : 14)
            }
        }
    }

    /// Hung up the way a picture is in the museum, with a lamp over it and the light on the wall behind. Whoever it is, they're on paper of their own.
    private func portrait(noun: Noun, side: CGFloat, compact: Bool) -> some View {
        let paint = NextDoor.colleagues.paint
        return VStack(spacing: compact ? 8 : 14) {
            Lamp(width: Plan.lamp(CGRect(x: 0, y: 0, width: side, height: side)), lit: true)
            ZStack {
                Rectangle().fill(Look.wood).shadow(color: .black.opacity(0.5), radius: 12, y: 10)
                Rectangle().strokeBorder(Look.edge, lineWidth: 1.5)
                Rectangle().strokeBorder(Look.gilt, lineWidth: 1).padding(Plan.frame - 3)
                Rectangle().fill(Self.paper).frame(width: side, height: side)
                if let image = roster.portrait(noun, side: 512) {
                    Image(decorative: image, scale: 1)
                        .resizable()
                        .interpolation(.none)
                        .frame(width: side, height: side)
                }
            }
            .frame(width: side + Plan.frame * 2, height: side + Plan.frame * 2)
        }
        .background { EllipticalGradient(colors: [Look.color(paint * 1.6 + 0.05), Look.color(paint).opacity(0)]).frame(width: side * 2.3, height: side * 1.7) }
        .frame(maxWidth: .infinity)
        .contentShape(Rectangle())
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(spokenSummary(for: noun))
        .accessibilityHint("swipe left for earlier staff, or pinch for the wall of faces")
    }

    private func thumbScrubber(inset: CGFloat) -> some View {
        let clampedDay = min(staffCount, max(1, visibleDay))
        let fraction: Double = staffCount <= 1 ? 0 : Double(staffCount - clampedDay) / Double(staffCount - 1)
        let active = scrubDay != nil

        return VStack(spacing: 5) {
            GeometryReader { rail in
                let width = max(1, rail.size.width)
                let thumbX = width * fraction
                let tickCount = min(staffCount, 48)
                ZStack(alignment: .leading) {
                    HStack(spacing: 0) {
                        ForEach(0..<max(1, tickCount), id: \.self) { i in
                            let major = i == 0 || i == tickCount - 1 || i.isMultiple(of: 8)
                            Rectangle()
                                .fill(Look.cream.opacity(major ? 0.62 : 0.3))
                                .frame(width: 1, height: major ? 14 : 8)
                            if i < tickCount - 1 { Spacer(minLength: 0) }
                        }
                    }
                    .frame(height: 24)

                    VStack(spacing: 0) {
                        Circle()
                            .fill(clampedDay == staffCount ? Look.gilt : Look.cream)
                            .frame(width: active ? 8 : 6, height: active ? 8 : 6)
                        Rectangle()
                            .fill(clampedDay == staffCount ? Look.gilt : Look.cream)
                            .frame(width: active ? 3 : 2.5, height: active ? 22 : 18)
                    }
                    .offset(x: max(0, min(width - 8, thumbX - 4)))
                }
                .frame(maxWidth: .infinity, minHeight: 36)
                .contentShape(Rectangle())
                .gesture(
                    DragGesture(minimumDistance: 0)
                        .updating($sliding) { _, on, _ in on = true }
                        .onChanged { move in
                            let ratio = min(1, max(0, move.location.x / width))
                            let mapped = staffCount - Int((ratio * Double(staffCount - 1)).rounded())
                            let next = min(staffCount, max(1, mapped))
                            if next != (scrubDay ?? selectedDay) {
                                scrubDay = next
                                tickFeedback()
                            } else if scrubDay == nil {
                                scrubDay = next
                            }
                        }
                        .onEnded { _ in
                            if let final = scrubDay {
                                selectedDay = final
                            }
                            withAnimation(still ? nil : .easeOut(duration: 0.18)) {
                                scrubDay = nil
                            }
                        }
                )
            }
            .frame(height: 36)
            // Over your thumb. Nothing on the page moves for it.
            .overlay(alignment: .top) {
                if active {
                    HStack(spacing: 8) {
                        if let thumb = roster.portrait(roster.noun(on: clampedDay), side: 96) {
                            Image(decorative: thumb, scale: 1)
                                .resizable()
                                .interpolation(.none)
                                .frame(width: 32, height: 32)
                        }
                        Text("no. \(String(clampedDay)) · \(PassCopy.quiet(OfficeCalendar.caption(for: clampedDay)))")
                            .font(Look.bold(13, .caption))
                            .monospacedDigit()
                            .foregroundStyle(Look.ink)
                    }
                    .padding(.leading, 5)
                    .padding(.trailing, 12)
                    .background { Rectangle().fill(Self.paper).shadow(color: .black.opacity(0.4), radius: 4, y: 3) }
                    .fixedSize()
                    .offset(y: -34)
                    .transition(still ? .identity : .opacity)
                }
            }

            HStack {
                Text("today · no. \(String(staffCount))")
                Spacer()
                Text("scrub through time")
                Spacer()
                Text("day 1")
            }
            .font(Look.medium(11, .caption2))
            .monospacedDigit()
            .foregroundStyle(Self.quiet)
        }
        .padding(.horizontal, inset)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("staff timeline")
        .accessibilityValue("day \(clampedDay) of \(staffCount), \(PassCopy.quiet(OfficeCalendar.caption(for: clampedDay)))")
        .accessibilityAdjustableAction { direction in
            if direction == .increment { step(by: 1) } else if direction == .decrement { step(by: -1) }
        }
    }

    private func footerControls(day: Int, compact: Bool) -> some View {
        let picture = PassPicture(roster: roster, day: day, now: referenceNow)
        let preview = roster.portrait(roster.noun(on: day), side: 256).map { Image(decorative: $0, scale: 1) }
        func share(_ words: String) -> some View {
            let label = HStack(spacing: 6) {
                Image(systemName: "square.and.arrow.up")
                Text(words)
            }
            .font(Look.bold(15, .subheadline))
            .frame(minHeight: compact ? 38 : 44)
            return Group {
                if let preview {
                    ShareLink(item: picture, preview: SharePreview("office noun · no. \(day)", image: preview)) { label }
                } else {
                    ShareLink(item: picture, preview: SharePreview("office noun · no. \(day)")) { label }
                }
            }
            .buttonStyle(.plain)
            .accessibilityLabel("share colleague no. \(day) as a picture")
        }
        // The way back to today always has its place, so nothing else in the row moves when you leave.
        func row(_ words: String) -> some View {
            HStack(spacing: 10) {
                share(words)
                Spacer(minLength: 8)
                Button { jump(to: staffCount) } label: {
                    HStack(spacing: 4) {
                        Text("today")
                        Image(systemName: "arrow.uturn.left")
                    }
                    .font(Look.bold(14, .subheadline))
                    .foregroundStyle(Look.gilt)
                    .frame(minHeight: 44)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel("back to today, day \(staffCount)")
                .opacity(day == staffCount ? 0 : 1)
                .disabled(day == staffCount)
                .accessibilityHidden(day == staffCount)
                HStack(spacing: 4) {
                    Button { step(by: -1) } label: {
                        Image(systemName: "chevron.left")
                            .font(.system(size: 14, weight: .semibold))
                            .foregroundStyle(Look.cream.opacity(day > 1 ? 1 : 0.24))
                            .frame(width: 40, height: 44)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .disabled(day <= 1)
                    .accessibilityLabel("earlier colleague")

                    Button { step(by: 1) } label: {
                        Image(systemName: "chevron.right")
                            .font(.system(size: 14, weight: .semibold))
                            .foregroundStyle(Look.cream.opacity(day < staffCount ? 1 : 0.24))
                            .frame(width: 40, height: 44)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .disabled(day >= staffCount)
                    .accessibilityLabel("newer colleague")
                }
            }
        }

        return VStack(alignment: .leading, spacing: compact ? 6 : 8) {
            Rectangle().fill(Self.rule).frame(height: 1)
            ViewThatFits(in: .horizontal) {
                row("share colleague")
                row("share")
                VStack(alignment: .leading, spacing: 6) {
                    share("share colleague")
                    if day != staffCount {
                        Button { jump(to: staffCount) } label: {
                            Text("back to today").font(Look.bold(15, .subheadline)).foregroundStyle(Look.gilt).frame(minHeight: 44).contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
    }

    // MARK: Wall of Faces by Department

    private func wallView(inset: CGFloat, width: CGFloat, roomy: Bool) -> some View {
        let departments = activeDepartment.map { [$0] } ?? Roster.departments
        // On an iPad there are as many across as there's room for, at the size they are on a big phone.
        let columns = typeSize.isAccessibilitySize ? 2 : roomy ? Int((width - inset * 2 + 10) / 122) : (width < 350 ? 3 : 4)
        let grid = Array(repeating: GridItem(.flexible(), spacing: 10, alignment: .top), count: columns)
        let side = max(32, floor(((width - inset * 2 - 10 * CGFloat(columns - 1)) / CGFloat(columns) - 8) / 32) * 32)

        return VStack(spacing: 0) {
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 14) {
                    departmentChip(label: "all", selected: activeDepartment == nil) {
                        activeDepartment = nil
                    }
                    ForEach(Roster.departments, id: \.self) { dept in
                        departmentChip(label: PassCopy.quiet(dept), selected: activeDepartment == dept) {
                            activeDepartment = activeDepartment == dept ? nil : dept
                        }
                    }
                }
                .padding(.horizontal, inset)
                .padding(.vertical, 5)
            }
            Rectangle().fill(Self.rule).frame(height: 1)

            ScrollView(.vertical) {
                LazyVStack(alignment: .leading, spacing: 22) {
                    ForEach(departments, id: \.self) { dept in
                        let days = ColleagueDate.days(forDepartment: dept, through: staffCount)
                        if !days.isEmpty {
                            VStack(alignment: .leading, spacing: 10) {
                                HStack(alignment: .firstTextBaseline) {
                                    Text(PassCopy.quiet(dept))
                                        .font(Look.bold(20, .headline))
                                        .lineLimit(1)
                                        .minimumScaleFactor(0.5)
                                        .accessibilityAddTraits(.isHeader)
                                    Spacer()
                                    Text("\(days.count)")
                                        .font(Look.medium(13, .caption))
                                        .monospacedDigit()
                                        .foregroundStyle(Self.quiet)
                                }
                                Rectangle().fill(Self.rule).frame(height: 1)

                                LazyVGrid(columns: grid, spacing: 12) {
                                    ForEach(days, id: \.self) { day in
                                        WallTile(
                                            roster: roster,
                                            day: day,
                                            side: side,
                                            isToday: day == staffCount,
                                            isSelected: day == selectedDay
                                        ) {
                                            selectedDay = day
                                            setWall(false)
                                        }
                                    }
                                }
                            }
                        }
                    }
                    Text("touch anybody to read their card.")
                        .font(Look.medium(13, .caption))
                        .foregroundStyle(Self.quiet)
                        .padding(.top, 4)
                }
                .padding(.horizontal, inset)
                .padding(.top, 14)
                .padding(.bottom, 28)
            }
            .scrollIndicators(.hidden)
        }
    }

    private func departmentChip(label: String, selected: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: 4) {
                Text(label)
                    .font(selected ? Look.bold(14, .subheadline) : Look.medium(14, .subheadline))
                    .foregroundStyle(selected ? Look.cream : Self.quiet)
                Rectangle()
                    .fill(selected ? Look.gilt : .clear)
                    .frame(height: 2)
            }
            .frame(minHeight: 44)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? [.isSelected] : [])
    }

    // MARK: Actions & Formatting

    private func setWall(_ on: Bool) {
        guard on != showingWall else { return }
        touch.feel(Touch.page)
        if still {
            showingWall = on
        } else {
            withAnimation(.spring(response: 0.4, dampingFraction: 0.86)) {
                showingWall = on
            }
        }
    }

    private func step(by delta: Int) {
        let base = min(staffCount, max(1, selectedDay))
        let target = min(staffCount, max(1, base + delta))
        guard target != selectedDay else { return }
        jump(to: target)
    }

    private func jump(to day: Int) {
        let clamped = max(1, day)
        if still {
            selectedDay = clamped
        } else {
            withAnimation(.spring(response: 0.32, dampingFraction: 0.86)) {
                selectedDay = clamped
            }
        }
        tickFeedback()
    }

    private func tickFeedback() {
        let now = Date.now
        guard now.timeIntervalSince(lastTick) >= 0.028 else { return }
        lastTick = now
        touch.feel(Self.tick)
    }

    @ViewBuilder
    private func metaPair<A: View, B: View>(_ left: A, _ right: B) -> some View {
        if typeSize.isAccessibilitySize {
            VStack(alignment: .leading, spacing: 2) { left; right }
                .frame(maxWidth: .infinity, alignment: .leading)
        } else {
            HStack(alignment: .firstTextBaseline, spacing: 10) {
                left
                Spacer(minLength: 8)
                right.multilineTextAlignment(.trailing)
            }
        }
    }

    private func captionLine(for noun: Noun) -> String {
        if let details = PassCopy.details(for: noun) { return details }
        return PassCopy.quiet(noun.traits)
    }

    private func staffNote(for day: Int, isToday: Bool, isFuture: Bool) -> String {
        if isToday { return "on duty today" }
        if isFuture { return "in \(day - staffCount) \(day - staffCount == 1 ? "day" : "days")" }
        let ago = staffCount - day
        return ago == 1 ? "yesterday" : "\(ago) days ago"
    }

    private func spokenSummary(for noun: Noun) -> String {
        let dateText = PassCopy.quiet(OfficeCalendar.caption(for: noun.day))
        let when = noun.day > staffCount ? "starts \(dateText)" : "started \(dateText)"
        return "colleague number \(noun.day), \(PassCopy.quiet(noun.headLabel)), \(PassCopy.quiet(noun.department)) department. \(captionLine(for: noun)). \(when)."
    }
}

/// One face on the wall of everybody, on a small piece of paper with its number. Drawn when it's needed, and kept by Roster.portrait.
private struct WallTile: View {
    let roster: Roster
    let day: Int
    /// A whole number of points to a square, whatever's left over.
    let side: CGFloat
    let isToday: Bool
    let isSelected: Bool
    let onTap: () -> Void

    var body: some View {
        let noun = roster.noun(on: day)
        Button(action: onTap) {
            VStack(spacing: 0) {
                Group { if let face = roster.portrait(noun, side: 128) { Image(decorative: face, scale: 1).resizable().interpolation(.none) } }.frame(width: side, height: side)
                Text(isToday ? "today" : "no. \(String(day))")
                    .font(isToday || isSelected ? Look.bold(12, .caption2) : Look.medium(12, .caption2))
                    .monospacedDigit()
                    .foregroundStyle(isToday ? Look.rust : isSelected ? Look.ink : Look.pencil)
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                    .padding(.vertical, 3)
            }
            .padding(.top, 5)
            .padding(.horizontal, 4)
            .frame(maxWidth: .infinity)
            .background { Rectangle().fill(.black.opacity(0.3)).offset(y: 2); Rectangle().fill(Colleagues.paper) }
            .overlay { if isToday || isSelected { Rectangle().strokeBorder(isToday ? Look.rust : Look.ink, lineWidth: 2) } }
            .contentShape(Rectangle())
        }
        .buttonStyle(Pressed())
        .accessibilityLabel("colleague \(day)\(isToday ? ", today" : ""), \(PassCopy.quiet(noun.headLabel)), \(PassCopy.quiet(noun.department))")
        .accessibilityHint("opens this colleague’s card")
        .accessibilityAddTraits(isSelected ? [.isSelected] : [])
    }
}

/// Date and birthday lookup sheet in the same warm paper voice.
private struct ColleagueDateSheet: View {
    let roster: Roster
    let today: Int
    @Binding var date: Date
    let onPick: (Int) -> Void
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        let match = ColleagueDate.lookup(date)
        let noun = roster.noun(on: match.day)
        let caption = PassCopy.quiet(OfficeCalendar.caption(for: match.day))

        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                HStack(alignment: .firstTextBaseline) {
                    Text("find a date")
                        .font(Look.bold(24, .title2))
                        .foregroundStyle(Look.ink)
                        .accessibilityAddTraits(.isHeader)
                    Spacer()
                    Button { dismiss() } label: {
                        Text("close").font(Look.medium(15, .subheadline)).foregroundStyle(Look.pencil).frame(minWidth: 44, minHeight: 44, alignment: .trailing).contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                }
                Text("pick a birthday, or any day on the calendar.")
                    .font(Look.medium(15, .subheadline))
                    .foregroundStyle(Look.pencil)
                    .fixedSize(horizontal: false, vertical: true)

                DatePicker("calendar date", selection: $date, displayedComponents: .date)
                    #if os(iOS)
                    .datePickerStyle(.wheel)
                    #else
                    .datePickerStyle(.graphical)
                    #endif
                    .labelsHidden()
                    .tint(Look.rust)
                    .environment(\.calendar, OfficeCalendar.calendar)
                    .environment(\.timeZone, OfficeCalendar.pacific)
                    .frame(maxWidth: .infinity)
                    .accessibilityLabel("choose a date or birthday")

                HStack(spacing: 12) {
                    ZStack {
                        Rectangle().fill(Look.pencil.opacity(0.09))
                        if let image = roster.portrait(noun, side: 192) {
                            Image(decorative: image, scale: 1)
                                .resizable()
                                .interpolation(.none)
                        }
                        Rectangle().strokeBorder(Look.ink, lineWidth: 1)
                    }
                    .frame(width: 72, height: 72)

                    VStack(alignment: .leading, spacing: 2) {
                        Text(match.fromBirthday ? "your birthday’s noun · no. \(String(match.day))" : "no. \(String(match.day))")
                            .font(Look.bold(13, .caption))
                            .monospacedDigit()
                            .foregroundStyle(Look.rust)
                        Text(PassCopy.quiet(noun.headLabel))
                            .font(Look.bold(18, .headline))
                            .foregroundStyle(Look.ink)
                            .fixedSize(horizontal: false, vertical: true)
                        Text("\(PassCopy.quiet(noun.department)) · \(match.day > today ? "starts" : "started") \(caption)")
                            .font(Look.medium(13, .caption))
                            .foregroundStyle(Look.pencil)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    Spacer(minLength: 0)
                }
                .padding(12)
                .overlay(Rectangle().strokeBorder(Look.ink.opacity(0.25), lineWidth: 1))

                HStack(spacing: 10) {
                    Button {
                        onPick(match.day)
                    } label: {
                        Text("meet no. \(String(match.day))")
                            .font(Look.bold(16, .body))
                            .foregroundStyle(Look.paper)
                            .frame(maxWidth: .infinity, minHeight: 46)
                            .background(Look.ink)
                    }
                    .buttonStyle(Pressed())

                    Button {
                        date = OfficeCalendar.date(for: today)
                    } label: {
                        Text("today")
                            .font(Look.medium(15, .subheadline))
                            .foregroundStyle(Look.ink)
                            .padding(.horizontal, 14)
                            .frame(minHeight: 46)
                            .overlay(Rectangle().strokeBorder(Look.ink.opacity(0.35), lineWidth: 1))
                    }
                    .buttonStyle(Pressed())
                    .accessibilityLabel("jump picker to today")
                }
            }
            .padding(22)
        }
        .background(Look.paper.ignoresSafeArea())
        .environment(\.colorScheme, .light)
    }
}

/// Pure date and department helpers for the colleague roll.
enum ColleagueDate {
    /// Maps any date on or after August 24, 2026 to its exact staff day, and any earlier birthday
    /// to the first matching month and day on or after opening (including Feb 29 -> Feb 29, 2028).
    static func lookup(_ date: Date, calendar: Calendar = OfficeCalendar.calendar) -> (day: Int, fromBirthday: Bool) {
        let start = calendar.startOfDay(for: date)
        if start >= OfficeCalendar.opening {
            return (OfficeCalendar.day(at: start), false)
        }
        let parts = calendar.dateComponents([.month, .day], from: date)
        let month = parts.month ?? 8
        let dayOfMonth = parts.day ?? 24
        for year in 2026...2030 {
            var target = DateComponents()
            target.year = year
            target.month = month
            target.day = dayOfMonth
            if let candidate = calendar.date(from: target),
               calendar.component(.month, from: candidate) == month,
               calendar.component(.day, from: candidate) == dayOfMonth,
               candidate >= OfficeCalendar.opening {
                return (OfficeCalendar.day(at: candidate), true)
            }
        }
        return (1, true)
    }

    /// Every day in a given department up through `today`, newest first, without allocating Nouns.
    static func days(forDepartment department: String, through today: Int) -> [Int] {
        guard let deptIndex = Roster.departments.firstIndex(of: department), today >= 1 else { return [] }
        let count = Roster.departments.count
        let first = deptIndex + 1
        guard first <= today else { return [] }
        let last = first + ((today - first) / count) * count
        return Array(stride(from: last, through: first, by: -count))
    }
}
