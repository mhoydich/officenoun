import SwiftUI

struct StationScreen: View {
    @ObservedObject var model: StationModel
    var television = Layout.isTV
    @Environment(\.dynamicTypeSize) private var textSize

    /// The games want the whole wall. A phone that's come to play has its own half of them, so it's only the television and the Mac that do.
    private var big: Bool {
        #if os(macOS)
        model.section == .arcade
        #else
        model.section == .arcade && television
        #endif
    }

    var body: some View {
        if big { BigHouse(coordinator: model.arcade, library: model.library) { model.section = .live } } else { station }
    }

    private var station: some View {
        GeometryReader { geometry in
            let layout = Layout(size: geometry.size, television: television, accessible: textSize.isAccessibilitySize)
            VStack(spacing: 0) {
                header(layout)
                    .frame(width: layout.width)
                    .padding(.top, television ? 0 : 6)
                    .padding(.bottom, television ? 24 : 10)
                Rule()
                Group {
                    switch model.section {
                    case .live: LiveScreen(model: model, layout: layout)
                    case .guide: GuideScreen(model: model, layout: layout)
                    case .arcade: ArcadeHubScreen(coordinator: model.arcade, model: model, layout: layout)
                    case .roster: RosterScreen(model: model, layout: layout)
                    case .school: SchoolScreen(model: model, layout: layout)
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
                if !layout.wide {
                    Rule()
                    navigation(layout).padding(.vertical, 5)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .overlay(alignment: .bottom) {
                if let toast = model.toastMessage {
                    StationToast(message: toast)
                        .padding(.bottom, layout.wide ? 28 : 80)
                        .transition(.move(edge: .bottom).combined(with: .opacity))
                }
            }
            .animation(.spring(response: 0.28, dampingFraction: 0.85), value: model.toastMessage)
        }
        .background(Color.night.ignoresSafeArea())
        .foregroundStyle(Color.paper)
        .tint(.gold)
        .environment(\.stationTV, television)
        .sheet(isPresented: $model.showSettings) {
            SettingsScreen(model: model) { model.showSettings = false }
        }
        #if os(iOS)
        .sensoryFeedback(.selection, trigger: model.section)
        .sensoryFeedback(.impact(weight: .light), trigger: model.playing)
        #endif
        #if os(tvOS)
        .modifier(ReturnToLive(model: model))
        #endif
    }

    @ViewBuilder private func header(_ layout: Layout) -> some View {
        HStack(spacing: 8) {
            HStack(spacing: 9 * layout.scale) {
                Flag(height: 22 * layout.scale)
                Text("Office Noun")
                    .font(.system(size: (layout.wide ? 27 : 25) * layout.scale, weight: .black, design: .rounded))
                    .tracking(-0.9 * layout.scale)
                    .minimumScaleFactor(0.72).lineLimit(1)
            }
            .accessibilityAddTraits(.isHeader)
            Spacer(minLength: 4)
            if layout.wide {
                navigation(layout)
                Spacer(minLength: 4)
            }
            Button { model.showSettings = true } label: {
                HStack(spacing: 7) {
                    if layout.size.width >= 335 && (!layout.wide || layout.size.width >= 930) {
                        Text("DAY \(model.today)")
                            .font(.system(size: 12 * layout.scale, weight: .bold, design: .monospaced))
                            .tracking(1).foregroundStyle(Color.silver)
                    }
                    Image(systemName: "gearshape").font(.system(size: 17 * layout.scale))
                }
                .padding(.horizontal, 6)
                .frame(minWidth: 44, minHeight: 44 * layout.scale)
            }
            .buttonStyle(PosterButton(radius: 12))
            .accessibilityLabel("Settings and about Office Noun, day \(model.today)")
        }
    }

    private func navigation(_ layout: Layout) -> some View {
        HStack(spacing: layout.television ? 28 : (layout.wide ? 8 : 0)) {
            ForEach(SectionID.allCases) { tab in
                let selected = model.section == tab
                Button {
                    model.section = tab
                } label: {
                    Group {
                        if layout.wide {
                            Text(tab.rawValue)
                                .font(.system(size: 16 * layout.scale, weight: .bold, design: .rounded))
                                .padding(.horizontal, layout.television ? 23 : 13)
                                .frame(minHeight: 43 * layout.scale)
                                .foregroundStyle(selected ? Color.night : Color.silver)
                                .background(selected ? Color.gold : .clear, in: Capsule())
                        } else {
                            VStack(spacing: 4) {
                                Image(systemName: tab.icon).font(.system(size: 19, weight: .semibold))
                                    .symbolVariant(selected ? .fill : .none)
                                Text(tab.shortTitle).font(.system(size: 11, weight: .bold, design: .rounded))
                                    .lineLimit(1)
                            }
                            .frame(maxWidth: .infinity, minHeight: 50)
                            .foregroundStyle(selected ? Color.gold : Color.silver)
                        }
                    }
                    .contentShape(Rectangle())
                }
                .buttonStyle(PosterButton(radius: layout.television ? 44 : 18))
                .accessibilityLabel(tab.rawValue)
                .accessibilityAddTraits(selected ? [.isSelected] : [])
                .accessibilityIdentifier("tab-" + tab.rawValue)
            }
        }
    }
}

#if os(tvOS)
private struct ReturnToLive: ViewModifier {
    @ObservedObject var model: StationModel
    @ViewBuilder func body(content: Content) -> some View {
        if model.section == .live {
            content
        } else {
            content.onExitCommand {
                if model.section == .arcade && model.arcade.activeGame != nil {
                    model.arcade.leaveGame()
                } else {
                    model.section = .live
                }
            }
        }
    }
}
#endif
