import SwiftUI

struct StationScreen: View {
    @ObservedObject var model: StationModel
    var television = Layout.isTV
    @Environment(\.dynamicTypeSize) private var textSize
    @State private var showInfo = false

    var body: some View {
        GeometryReader { geometry in
            let layout = Layout(size: geometry.size, television: television, accessible: textSize.isAccessibilitySize)
            VStack(spacing: 0) {
                header(layout)
                    .frame(width: layout.width)
                    .padding(.top, television ? 0 : 6)
                    .padding(.bottom, television ? 26 : 10)
                Rule()
                Group {
                    switch model.section {
                    case .live: LiveScreen(model: model, layout: layout)
                    case .guide: GuideScreen(model: model, layout: layout)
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
        }
        .background(Color.night.ignoresSafeArea())
        .foregroundStyle(Color.paper)
        .tint(.gold)
        .environment(\.stationTV, television)
        .sheet(isPresented: $showInfo) {
            AboutScreen { showInfo = false }
        }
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
            Button { showInfo = true } label: {
                HStack(spacing: 7) {
                    if layout.size.width >= 335 && (!layout.wide || layout.size.width >= 930) {
                        Text("DAY \(model.today)")
                            .font(.system(size: 12 * layout.scale, weight: .bold, design: .monospaced))
                            .tracking(1).foregroundStyle(Color.silver)
                    }
                    Image(systemName: "info.circle").font(.system(size: 18 * layout.scale))
                }
                .padding(.horizontal, 6)
                .frame(minWidth: 44, minHeight: 44 * layout.scale)
            }
            .buttonStyle(PosterButton(radius: 12))
            .accessibilityLabel("About Office Noun, day \(model.today)")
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
                            VStack(spacing: 5) {
                                Image(systemName: tab.icon).font(.system(size: 20, weight: .semibold))
                                    .symbolVariant(selected ? .fill : .none)
                                Text(tab.rawValue).font(.system(size: 12, weight: .bold, design: .rounded))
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
            content.onExitCommand { model.section = .live }
        }
    }
}
#endif

struct AboutScreen: View {
    let close: () -> Void
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 22) {
                HStack {
                    Flag(height: 28)
                    Text("Office Noun").font(.largeTitle.bold())
                    Spacer()
                    Button("Done", action: close).buttonStyle(StationButton(active: true))
                }
                Text("An office in El Segundo with two television channels, a school and a new colleague every morning.")
                    .font(.title2.weight(.semibold))
                Rule()
                Text("The Office shows short films around the clock. The Walls shows the collection and credits each artist. The guide uses your local time.")
                Text("A new Noun joins at midnight in Los Angeles. The first ten are the original office drawings. The rest come from the same parts and day numbers as the website.")
                Text("The University of El Segundo made the picture lessons. The office portraits use CC0 Nouns artwork. Art on The Walls belongs to the credited artists.")
                Rule()
                Text("No sign-in. Saved Nouns and the last guide stay on this device. Watching TV connects to Office Noun’s streaming servers. The collection and school work offline.")
                    .foregroundStyle(Color.silver)
                #if !os(tvOS)
                Link("Visit officenoun.xyz", destination: URL(string: "https://officenoun.xyz/")!)
                #else
                Text("officenoun.xyz")
                #endif
            }
            .frame(maxWidth: Layout.isTV ? 1300 : 650)
            .padding(32).frame(maxWidth: .infinity, alignment: .center)
        }
        .background(Color.night.ignoresSafeArea())
        .foregroundStyle(Color.paper)
        .tint(.gold)
        #if os(macOS)
        .frame(minWidth: 480, idealWidth: 560, minHeight: 460, idealHeight: 530)
        #endif
    }
}
