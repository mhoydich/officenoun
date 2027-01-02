import SwiftUI

struct SettingsScreen: View {
    @ObservedObject var model: StationModel
    let close: () -> Void
    @AppStorage(StationPreferenceKey.autoIdentifyWalls) private var autoIdentifyWalls = false
    @AppStorage(StationPreferenceKey.autoReconnect) private var autoReconnect = true
    @AppStorage(StationPreferenceKey.showPacificTime) private var showPacificTime = true
    @AppStorage(StationPreferenceKey.dynamicSky) private var dynamicSky = true
    @State private var confirmReset = false

    private var versionString: String {
        let short = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.0.0"
        let build = Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "3"
        return "\(short) (\(build))"
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 22) {
                HStack(alignment: .center) {
                    Flag(height: 28)
                    Text("Office Noun").font(.largeTitle.bold())
                    Spacer()
                    Button("Done", action: close).buttonStyle(StationButton(active: true))
                }
                Text("An office in El Segundo with two television channels, a school and a new colleague every morning.")
                    .font(.title3.weight(.semibold))
                Rule()

                section("Playback") {
                    settingToggle("Auto-reconnect on stalls", isOn: $autoReconnect)
                    settingToggle("Auto-identify art on The Walls", isOn: $autoIdentifyWalls)
                    Text("When enabled, playback sends your video timestamp to the Walls credit service every few seconds.")
                        .font(.caption).foregroundStyle(Color.silver)
                    settingToggle("Remember last watched channel", isOn: $model.rememberLastChannel)
                }

                section("Display & Time") {
                    settingToggle("Match rooftop sky to El Segundo time", isOn: $dynamicSky)
                    settingToggle("Show Pacific time in Guide details", isOn: $showPacificTime)
                }

                #if !os(tvOS)
                section("Reminders") {
                    HStack {
                        Text("Upcoming reminders")
                        Spacer()
                        Text("\(model.savedReminders.count)").foregroundStyle(Color.silver).monospacedDigit()
                    }
                    HStack {
                        Text("Notification permission")
                        Spacer()
                        Text(model.reminderPermission.label)
                            .foregroundStyle(Color.silver)
                    }
                    if model.savedReminders.count > 0 {
                        Button("Clear all reminders") {
                            model.clearAllReminders()
                        }
                        .buttonStyle(StationButton(compact: true))
                    }
                }
                #endif

                section("Storage") {
                    let stats = model.cacheStats
                    HStack {
                        Text("Cached guide")
                        Spacer()
                        Text(stats.totalCount == 0
                             ? "Empty"
                             : "\(stats.totalCount) listings · \(ByteCountFormatter.string(fromByteCount: Int64(stats.byteCount), countStyle: .file))")
                            .foregroundStyle(Color.silver)
                    }
                    HStack(spacing: 12) {
                        Button("Clear guide cache") {
                            Task { await model.clearGuideCache() }
                        }
                        .buttonStyle(StationButton(compact: true))
                        Button("Reset local saves") {
                            confirmReset = true
                        }
                        .buttonStyle(StationButton(compact: true))
                    }
                }

                Rule()

                section("About & Privacy") {
                    Text("The Office shows short films around the clock. The Walls shows the collection and credits each artist. The guide uses your local time.")
                    Text("A new Noun joins at midnight in Los Angeles. The first ten are the original office drawings. The rest come from the same parts and day numbers as the website.")
                    Text("The University of El Segundo made the picture lessons. The office portraits use CC0 Nouns artwork. Art on The Walls belongs to the credited artists.")
                    Text("No sign-in, analytics, advertising ID or wallet integration. Saved Nouns, lesson progress and the last guide stay on this device.")
                        .foregroundStyle(Color.silver)
                    HStack(spacing: 16) {
                        Text("Version \(versionString)")
                            .font(.caption.monospacedDigit())
                            .foregroundStyle(Color.silver)
                        Spacer()
                        #if !os(tvOS)
                        Button {
                            StationClipboard.copy(model.diagnosticSummary())
                            model.showToast("Diagnostics copied")
                        } label: {
                            Label("Copy diagnostics", systemImage: "doc.on.doc")
                        }
                        .buttonStyle(ChipButton(active: false, tint: .surf))
                        #endif
                    }
                    #if !os(tvOS)
                    HStack(spacing: 18) {
                        Link("Website", destination: URL(string: "https://officenoun.xyz/")!)
                        Link("Privacy Policy", destination: URL(string: "https://officenoun.xyz/privacy/")!)
                        Link("Support", destination: URL(string: "https://officenoun.xyz/about/")!)
                    }
                    .font(.subheadline.bold())
                    .padding(.top, 2)
                    #else
                    Text("officenoun.xyz  ·  officenoun.xyz/privacy")
                        .font(.footnote)
                        .foregroundStyle(Color.silver)
                    #endif
                }
            }
            .frame(maxWidth: Layout.isTV ? 1320 : 650)
            .padding(32)
            .frame(maxWidth: .infinity, alignment: .center)
        }
        .overlay(alignment: .bottom) {
            // The main screen draws its message under this sheet, where nobody can see it.
            if let toast = model.toastMessage { StationToast(message: toast).padding(.bottom, 28) }
        }
        .background(Color.night.ignoresSafeArea())
        .foregroundStyle(Color.paper)
        .tint(.gold)
        .task {
            await model.refreshCacheStats()
        }
        .confirmationDialog(
            "Reset all saved Nouns, lesson progress and reminders?",
            isPresented: $confirmReset,
            titleVisibility: .visible
        ) {
            Button("Reset local saves", role: .destructive) {
                model.resetSavedCollection()
            }
            Button("Cancel", role: .cancel) {}
        }
        #if os(macOS)
        .frame(minWidth: 500, idealWidth: 580, minHeight: 540, idealHeight: 680)
        #endif
    }

    @ViewBuilder private func settingToggle(_ title: String, isOn: Binding<Bool>) -> some View {
        #if os(tvOS)
        Toggle(title, isOn: isOn)
        #else
        HStack {
            Text(title)
            Spacer(minLength: 12)
            Toggle(title, isOn: isOn)
                .labelsHidden()
                .toggleStyle(.switch)
        }
        #endif
    }

    private func section<Content: View>(_ title: String, @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Kicker(title, tint: .gold)
            VStack(alignment: .leading, spacing: 12) {
                content()
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.surface, in: RoundedRectangle(cornerRadius: 14))
            .overlay(RoundedRectangle(cornerRadius: 14).strokeBorder(Color.rule.opacity(0.6), lineWidth: 1))
        }
    }
}
